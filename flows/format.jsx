// ====================================================================
// Money + locale formatting. Currency is auto-detected from the browser
// locale, overridable in Settings, and stored on the user profile.
// Uses Intl so each region gets native grouping + compact notation
// (e.g. en-IN renders ₹12.4L / ₹1.2Cr, en-US renders $12.4K).
// Loaded before hub.jsx / dashboard.jsx so money() is a global.
// ====================================================================

const HALO_CURRENCIES = [
  { code: "USD", label: "US Dollar", locale: "en-US" },
  { code: "INR", label: "Indian Rupee", locale: "en-IN" },
  { code: "EUR", label: "Euro", locale: "en-IE" },
  { code: "GBP", label: "British Pound", locale: "en-GB" },
  { code: "CAD", label: "Canadian Dollar", locale: "en-CA" },
  { code: "AUD", label: "Australian Dollar", locale: "en-AU" },
  { code: "JPY", label: "Japanese Yen", locale: "ja-JP" },
  { code: "SGD", label: "Singapore Dollar", locale: "en-SG" },
  { code: "AED", label: "UAE Dirham", locale: "en-AE" },
  { code: "BRL", label: "Brazilian Real", locale: "pt-BR" },
  { code: "ZAR", label: "South African Rand", locale: "en-ZA" },
  { code: "NGN", label: "Nigerian Naira", locale: "en-NG" },
  { code: "IDR", label: "Indonesian Rupiah", locale: "id-ID" },
  { code: "PHP", label: "Philippine Peso", locale: "en-PH" },
  { code: "MXN", label: "Mexican Peso", locale: "es-MX" },
];

const REGION_CURRENCY = {
  US: "USD", IN: "INR", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "AUD",
  JP: "JPY", SG: "SGD", AE: "AED", BR: "BRL", ZA: "ZAR", NG: "NGN",
  ID: "IDR", PH: "PHP", MX: "MXN", CH: "CHF", SE: "SEK", NO: "NOK",
  DK: "DKK", PL: "PLN", KR: "KRW", MY: "MYR", TH: "THB", VN: "VND",
  PK: "PKR", BD: "BDT", TR: "TRY", SA: "SAR", IL: "ILS", EG: "EGP",
  KE: "KES", HK: "HKD", CN: "CNY", RU: "RUB",
  DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", IE: "EUR",
  PT: "EUR", AT: "EUR", BE: "EUR", FI: "EUR", GR: "EUR",
};

function detectCurrency() {
  try {
    const loc = new Intl.Locale(navigator.language || "en-US");
    const region = (loc.maximize ? loc.maximize().region : loc.region) || "US";
    return REGION_CURRENCY[region] || "USD";
  } catch (e) { return "USD"; }
}

let __HALO_CUR = "USD";
try { __HALO_CUR = detectCurrency(); } catch (e) {}

function setHaloCurrency(code) { if (code && typeof code === "string") __HALO_CUR = code; }
function getHaloCurrency() { return __HALO_CUR; }

function currencyLocale(code) {
  const f = HALO_CURRENCIES.find(x => x.code === code);
  return (f && f.locale) || navigator.language || "en-US";
}

// money(1234) -> "$1,234"; money(12400,{compact:true}) -> "$12.4K" / "₹12.4L"
function money(amount, opts) {
  opts = opts || {};
  const code = opts.currency || __HALO_CUR || "USD";
  const n = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(currencyLocale(code), {
      style: "currency",
      currency: code,
      notation: opts.compact ? "compact" : "standard",
      maximumFractionDigits: opts.compact ? 1 : (opts.cents ? 2 : 0),
      minimumFractionDigits: 0,
    }).format(n);
  } catch (e) {
    return (opts.compact ? (n / 1000).toFixed(1) + "k" : n.toLocaleString());
  }
}

// Approximate FX rates: units of currency per 1 USD. Used to roll deals in
// mixed currencies up to the creator's home currency. Estimates — for exact
// accounting a creator should use their bank's settled rate.
const FX_PER_USD = {
  USD: 1, EUR: 0.92, GBP: 0.79, INR: 83, CAD: 1.36, AUD: 1.52, JPY: 157,
  SGD: 1.35, AED: 3.67, BRL: 5.4, ZAR: 18.5, NGN: 1500, IDR: 16200,
  PHP: 58, MXN: 18, CHF: 0.9, SEK: 10.6, NOK: 10.8, DKK: 6.9, PLN: 4,
  KRW: 1370, MYR: 4.7, THB: 36, VND: 25400, PKR: 278, BDT: 117, TRY: 32,
  SAR: 3.75, ILS: 3.7, EGP: 48, KES: 130, HKD: 7.8, CNY: 7.2, RUB: 92,
};
// convert(1000, "USD", "INR") -> ~83000
function convert(amount, from, to) {
  const n = Number(amount) || 0;
  if (!from || !to || from === to) return n;
  const f = FX_PER_USD[from], t = FX_PER_USD[to];
  if (!f || !t) return n;
  return (n / f) * t;
}

// Upgrade the hardcoded estimates to live rates (server-cached daily). Falls
// back silently to the built-in table if the endpoint is unreachable. Dispatches
// "halo:fx" so already-rendered totals can recompute.
function refreshFxRates() {
  return fetch("/api/fx", { credentials: "include" })
    .then(r => (r.ok ? r.json() : null))
    .then(body => {
      if (!body?.rates) return;
      for (const [code, rate] of Object.entries(body.rates)) {
        if (typeof rate === "number" && rate > 0) FX_PER_USD[code] = rate;
      }
      window.__HALO_FX_SOURCE = body.source || "live";
      window.dispatchEvent(new CustomEvent("halo:fx", { detail: { source: body.source } }));
    })
    .catch(() => { /* keep fallback estimates */ });
}
refreshFxRates();

window.FX_PER_USD = FX_PER_USD;
window.convert = convert;
window.refreshFxRates = refreshFxRates;
window.HALO_CURRENCIES = HALO_CURRENCIES;
window.detectCurrency = detectCurrency;
window.setHaloCurrency = setHaloCurrency;
window.getHaloCurrency = getHaloCurrency;
window.money = money;
