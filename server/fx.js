// Live FX rates (units of currency per 1 USD), cached server-side for a day.
//
// The frontend ships a hardcoded fallback table (flows/format.jsx) so money
// always renders; this endpoint upgrades those estimates to live rates when
// reachable. We cache for 24h to avoid hammering the upstream and to stay well
// within free-tier limits. On any failure we serve the last good cache, or the
// built-in fallback — getRates never throws.

// Baseline estimates — mirror of the frontend fallback. Used until the first
// successful fetch and whenever upstream is unreachable.
const FALLBACK = {
  USD: 1, EUR: 0.92, GBP: 0.79, INR: 83, CAD: 1.36, AUD: 1.52, JPY: 157,
  SGD: 1.35, AED: 3.67, BRL: 5.4, ZAR: 18.5, NGN: 1500, IDR: 16200,
  PHP: 58, MXN: 18, CHF: 0.9, SEK: 10.6, NOK: 10.8, DKK: 6.9, PLN: 4,
  KRW: 1370, MYR: 4.7, THB: 36, VND: 25400, PKR: 278, BDT: 117, TRY: 32,
  SAR: 3.75, ILS: 3.7, EGP: 48, KES: 130, HKD: 7.8, CNY: 7.2, RUB: 92,
};

const TTL_MS = 24 * 60 * 60 * 1000;
let cache = { rates: FALLBACK, fetchedAt: 0, source: "fallback" };
let inflight = null;

async function fetchLive() {
  // open.er-api.com is keyless and CORS-open; base USD matches our convention.
  const res = await fetch("https://open.er-api.com/v6/latest/USD", {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`fx upstream ${res.status}`);
  const data = await res.json();
  if (data?.result !== "success" || !data.rates?.USD) throw new Error("fx upstream payload invalid");
  // Keep only the currencies we know how to display, plus anything live.
  return data.rates;
}

export async function getRates() {
  const fresh = Date.now() - cache.fetchedAt < TTL_MS;
  if (fresh && cache.source === "live") return cache;
  if (inflight) return inflight.then(() => cache).catch(() => cache);

  inflight = (async () => {
    try {
      const rates = await fetchLive();
      cache = { rates: { ...FALLBACK, ...rates }, fetchedAt: Date.now(), source: "live" };
    } catch (e) {
      // Keep serving whatever we have (last live cache, or fallback).
      if (cache.source !== "live") cache = { ...cache, fetchedAt: Date.now() };
      console.warn("[fx] live fetch failed, serving", cache.source, "—", e.message);
    } finally {
      inflight = null;
    }
  })();

  await inflight;
  return cache;
}
