// ====================================================================
// Halo Dashboard — full-fledged: 9 tabs, modals, drawers, real chat,
// working CTAs, localStorage persistence
// ====================================================================
const { useState: uS, useEffect: uE, useRef: uR } = React;

// --------- DATA STORE (server-backed) ---------
async function fetchServerState() {
  const res = await fetch("/api/state", { credentials: "include" });
  if (!res.ok) return null;
  const body = await res.json().catch(() => ({}));
  return body.state || null;
}
async function pushServerState(state) {
  const res = await fetch("/api/state", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ state }),
  });
  return res.ok;
}
async function fetchPlatformStats() {
  try {
    const res = await fetch("/api/stats", { credentials: "include" });
    if (!res.ok) return null;
    const body = await res.json().catch(() => ({}));
    return body.stats || null;
  } catch (e) { return null; }
}
// Compact number formatting: 68420 -> "68.4k", 2_400_000 -> "2.4M"
function fmtNum(n) {
  if (n == null || isNaN(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (abs >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}

// ---- Per-deal currency helpers ----
// A deal may be priced in its own currency; totals roll up to the home currency.
function dealCur(d) { return (d && d.currency) || getHaloCurrency(); }
function dealHome(d) { return window.convert ? window.convert(d.amount, dealCur(d), getHaloCurrency()) : (d.amount || 0); }
function sumDealsHome(arr) { return (arr || []).reduce((a, d) => a + dealHome(d), 0); }

// ---- Posting streak ----
// Increments when the creator ships/schedules on a new day; resets if a day is skipped.
function bumpStreak(streak) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const key = today.toISOString().slice(0, 10);
  const prev = streak || { count: 0, lastDay: null };
  if (prev.lastDay === key) return prev; // already counted today
  const y = new Date(today); y.setDate(y.getDate() - 1);
  const count = prev.lastDay === y.toISOString().slice(0, 10) ? (prev.count || 0) + 1 : 1;
  return { count, lastDay: key };
}
const MILESTONES = [1000, 10000, 50000, 100000, 500000, 1000000];

// A brand-new creator starts with an empty, honest workspace — Halo invents no
// deals, income, or fans on their behalf. The rich demo dataset below is used
// only for the anonymous preview (no signed-in user).
function emptyStore(user) {
  return {
    user,
    drafts: [],
    ideas: [],
    deals: [],
    fans: [],
    income: { mtd: 0, prev: 0, sources: [] },
    // Keep the week skeleton so the calendar renders; no invented events.
    cal: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day => ({ day, items: [] })),
    todos: [
      { id: "t1", t: "Connect a platform so Halo can pull your real stats", done: false, tag: "setup" },
      { id: "t2", t: "Capture your first content idea", done: false, tag: "idea" },
      { id: "t3", t: "Set your north-star goal", done: false, tag: "goal" },
    ],
    chat: [],
    notifs: 0,
  };
}

function seedStore(user) {
  if (user) return emptyStore(user);
  return {
    user: { name: "Mira Solis", handle: "mira", vibe: "sassy", goal: "100k", platforms: ["ig","yt","tt"], theme: "sunrise" },
    drafts: [
      { id: "d1", t: "Reel: studio tour part 2", platform: "IG + TikTok", body: "POV: you've spent 6 months building a home studio in a 600 sqft apartment. here's what I'd do differently — and the thing I got right that I would NEVER change.", hooks: ["the thing I'd never change about my home studio →","6 months in. here's everything I got wrong.","you don't need a $5k mic. you need this →"], status: "ready", thumb: 1 },
      { id: "d2", t: "Newsletter: brand deal honest math", platform: "Substack", body: "Most creators tell you what they earned. Nobody tells you what they almost left on the table. Here's the actual negotiation with Notion — line by line.", hooks: ["the brand deal that almost cost me $1.3k","what nobody tells you about negotiating with Notion","the email that doubled my rate"], status: "draft", thumb: 2 },
      { id: "d3", t: "Tweet thread: 5 things I wish I knew", platform: "X", body: "5 things nobody tells you about going full-time as a creator. (number 4 still keeps me up at night)", hooks: ["5 things nobody tells you about going full-time","what year 1 of full-time creating actually looks like","the lie everyone tells about creator income"], status: "queued", thumb: 3 },
    ],
    ideas: [
      { id: "i1", t: "Behind the scenes: my desk evolution over 3 years", tag: "video", date: "today" },
      { id: "i2", t: "Reply guy energy: what I learned answering 1000 DMs", tag: "newsletter", date: "today" },
      { id: "i3", t: "Reaction: the worst studio advice on YouTube", tag: "video", date: "yesterday" },
      { id: "i4", t: "Tool I quietly stopped using and why", tag: "thread", date: "2d ago" },
    ],
    deals: [
      { id: "b1", brand: "Notion", logo: "linear-gradient(135deg,#000,#444)", amount: 5500, currency: "USD", status: "negotiating", note: "I countered 5.5k. They asked for two Stories instead of one. Awaiting response.", lastTouch: "2h ago" },
      { id: "b2", brand: "Figma", logo: "linear-gradient(135deg,#FF7262,#A259FF)", amount: 4200, currency: "USD", status: "signed", note: "Locked in. First deliverable due Friday.", lastTouch: "yesterday" },
      { id: "b3", brand: "Linear", logo: "linear-gradient(135deg,#5E6AD2,#26298A)", amount: 1700, currency: "EUR", status: "pitched", note: "Outbound pitch sent Mon. Following up Thursday.", lastTouch: "Mon" },
      { id: "b4", brand: "Riverside", logo: "linear-gradient(135deg,#A855F7,#6D28D9)", amount: 2800, currency: "USD", status: "negotiating", note: "Asked for usage rights extension. Working on it.", lastTouch: "3d ago" },
    ],
    fans: [
      { id: "f1", n: "@mayalovesvinyl", note: "Bought course · 4 comments this wk", aff: 94 },
      { id: "f2", n: "@dj_lowkey", note: "DM'd asking for a collab", aff: 87 },
      { id: "f3", n: "@home_studio_kev", note: "Quoted your reel on his pod", aff: 82 },
      { id: "f4", n: "@sara.makes.things", note: "Top commenter · 12 comments", aff: 79 },
    ],
    income: { mtd: 12400, prev: 9650, sources: [
      { k: "Brand deals", v: 7200, c: "var(--c1)" },
      { k: "Course sales", v: 3100, c: "var(--c4)" },
      { k: "Sponsors", v: 1400, c: "var(--c5)" },
      { k: "Tips", v: 700, c: "var(--c3)" },
    ]},
    cal: [
      { day: "Mon", items: [{t:"Reel · studio tour pt 2",time:"9:00",c:"c1"}, {t:"Notion follow-up",time:"14:00",c:"c4"}] },
      { day: "Tue", items: [{t:"Newsletter goes out",time:"7:00",c:"c5"}, {t:"Pod recording w/ Kev",time:"15:00",c:"c2"}] },
      { day: "Wed", items: [{t:"Tweet thread",time:"10:00",c:"c3"}] },
      { day: "Thu", items: [{t:"Figma deliverable due",time:"end of day",c:"c4"}, {t:"YT short edit",time:"morning",c:"c1"}] },
      { day: "Fri", items: [{t:"IG carousel",time:"11:00",c:"c5"}, {t:"Riverside follow-up",time:"14:00",c:"c2"}] },
      { day: "Sat", items: [{t:"Rest day · go outside",time:"all day",c:"c3"}] },
      { day: "Sun", items: [{t:"Plan next week w/ Halo",time:"19:00",c:"c1"}] },
    ],
    todos: [
      { id: "t1", t: "Pick a hook for the studio tour reel", done: false, tag: "draft" },
      { id: "t2", t: "Reply to Notion (I drafted it for you)", done: false, tag: "deal" },
      { id: "t3", t: "Approve newsletter intro", done: false, tag: "draft" },
      { id: "t4", t: "Comment back to top 5 fans", done: false, tag: "fans" },
      { id: "t5", t: "Drink water, dummy 💧", done: false, tag: "self" },
    ],
    chat: [],
    notifs: 3,
  };
}
// Fire a transient toast (see Toaster). kind: "info" | "ok" | "error".
function toast(message, kind = "info") {
  window.dispatchEvent(new CustomEvent("halo:toast", { detail: { message, kind } }));
}

// Debounced server sync — avoid hammering the API on every keystroke. Surfaces
// failures (and recovery) instead of swallowing them, so users know if a change
// didn't save.
function useServerSync(store, ready) {
  const timer = uR(null);
  const failing = uR(false);
  uE(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      let ok = false;
      try { ok = await pushServerState(store); } catch { ok = false; }
      if (!ok && !failing.current) {
        failing.current = true;
        toast("Couldn't save your changes — we'll keep retrying.", "error");
      } else if (ok && failing.current) {
        failing.current = false;
        toast("Back online — your changes are saved.", "ok");
      }
    }, 400);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [store, ready]);
}

// Minimal toast host: listens for "halo:toast" and auto-dismisses.
function Toaster() {
  const [items, setItems] = uS([]);
  uE(() => {
    let n = 0;
    const onToast = (e) => {
      const t = { id: ++n, message: e.detail?.message || "", kind: e.detail?.kind || "info" };
      setItems(list => [...list, t]);
      setTimeout(() => setItems(list => list.filter(x => x.id !== t.id)), 4200);
    };
    window.addEventListener("halo:toast", onToast);
    return () => window.removeEventListener("halo:toast", onToast);
  }, []);
  if (!items.length) return null;
  const bg = { error: "#c0392b", ok: "#1e8e54", info: "#333" };
  return (
    <div role="status" aria-live="polite" style={{ position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)", display: "flex", flexDirection: "column", gap: 8, zIndex: 9999, pointerEvents: "none" }}>
      {items.map(t => (
        <div key={t.id} style={{ padding: "10px 16px", borderRadius: 10, fontSize: 14, color: "#fff", boxShadow: "0 6px 20px rgba(0,0,0,.18)", background: bg[t.kind] || bg.info }}>{t.message}</div>
      ))}
    </div>
  );
}

// --------- DASHBOARD ROOT ---------
function Dashboard({ data, onSignout }) {
  const [store, setStore] = uS(null);
  const [tab, setTab] = uS("home");
  const [modal, setModal] = uS(null); // {type, payload}
  const [ready, setReady] = uS(false);
  const [stats, setStats] = uS(null); // real platform stats, or null while loading
  const [statsLoaded, setStatsLoaded] = uS(false);

  // Pull live platform stats (YouTube/IG/TikTok) once on mount.
  uE(() => {
    let cancelled = false;
    (async () => {
      const s = await fetchPlatformStats();
      if (!cancelled) {
        setStats(s); setStatsLoaded(true);
        // A signed-in dashboard request returns an object even with no
        // connections; null means the request actually failed.
        if (s === null) toast("Couldn't load your platform stats — pull to retry.", "error");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Apply the user's currency (falls back to locale-detected) for money().
  uE(() => { setHaloCurrency(store?.user?.currency || detectCurrency()); }, [store?.user?.currency]);

  // Live FX rates land asynchronously (flows/format.jsx); recompute money totals
  // that were first rendered with the fallback estimates.
  const [, forceFx] = uS(0);
  uE(() => {
    const onFx = () => forceFx(n => n + 1);
    window.addEventListener("halo:fx", onFx);
    return () => window.removeEventListener("halo:fx", onFx);
  }, []);

  // Load initial state from server, seed if empty.
  uE(() => {
    let cancelled = false;
    (async () => {
      const remote = await fetchServerState();
      if (cancelled) return;
      if (remote && remote.user) {
        setStore(remote);
      } else {
        const seeded = seedStore(data);
        setStore(seeded);
        // Don't await — fire-and-forget so the UI shows immediately.
        pushServerState(seeded).catch(() => {});
      }
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  useServerSync(store, ready);

  if (!store) {
    return (
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",minHeight:400}}>
        <div className="coach-portrait" style={{opacity:.6}}><HaloFace/></div>
      </div>
    );
  }

  const update = (patch) => setStore(s => ({...s, ...(typeof patch === "function" ? patch(s) : patch)}));
  const firstName = store.user?.name?.split(" ")[0] || "friend";

  const ctx = { store, update, setTab, setModal, firstName, stats, statsLoaded };

  return (
    <div className="dash">
      <DashSide ctx={ctx} tab={tab} onSignout={onSignout}/>
      <main className="dash-main">
        {tab === "home" && <HaloHub ctx={ctx}/>}
        {tab === "today" && <TabHome ctx={ctx}/>}
        {tab === "ideas" && <TabIdeas ctx={ctx}/>}
        {tab === "cal" && <TabCalendar ctx={ctx}/>}
        {tab === "stats" && <TabAnalytics ctx={ctx}/>}
        {tab === "deals" && <TabDeals ctx={ctx}/>}
        {tab === "inc" && <TabIncome ctx={ctx}/>}
        {tab === "fans" && <TabFans ctx={ctx}/>}
        {tab === "goals" && <TabGoals ctx={ctx}/>}
        {tab === "set" && <TabSettings ctx={ctx} onSignout={onSignout}/>}
      </main>
      <HaloChatPanel ctx={ctx}/>
      <Toaster/>
      {modal && <Modal modal={modal} ctx={ctx} onClose={()=>setModal(null)}/>}
    </div>
  );
}

// --------- SIDEBAR ---------
function DashSide({ ctx, tab, onSignout }) {
  const { store, setTab, firstName } = ctx;
  const setT = (id) => setTab(id);
  return (
    <aside className="dash-side">
      <div className="dash-user" onClick={()=>setT("set")} style={{cursor:"pointer"}}>
        <div className="av">{firstName[0]?.toUpperCase()}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13,fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{firstName}</div>
          <div style={{fontSize:11,color:"var(--ink-3)",fontFamily:"var(--font-mono)"}}>@{store.user?.handle||"you"}</div>
        </div>
      </div>
      <div className="side-nav">
        <DItem icon={<IconHome size={16}/>} label="Hub" id="home" tab={tab} setTab={setT}/>
        <DItem icon={<IconSpark size={16}/>} label="Today" id="today" tab={tab} setTab={setT}/>
        <DItem icon={<IconSpark size={16}/>} label="Ideas" id="ideas" tab={tab} setTab={setT} badge={String(store.ideas.length)}/>
        <DItem icon={<IconCal size={16}/>} label="Calendar" id="cal" tab={tab} setTab={setT}/>
        <DItem icon={<IconChart size={16}/>} label="Analytics" id="stats" tab={tab} setTab={setT}/>
      </div>
      <div className="side-section-h">Money</div>
      <div className="side-nav">
        <DItem icon={<IconHandshake size={16}/>} label="Deals" id="deals" tab={tab} setTab={setT} badge={String(store.deals.filter(d=>d.status!=="signed").length)}/>
        <DItem icon={<IconCash size={16}/>} label="Income" id="inc" tab={tab} setTab={setT}/>
      </div>
      <div className="side-section-h">More</div>
      <div className="side-nav">
        <DItem icon={<IconUsers size={16}/>} label="Fans" id="fans" tab={tab} setTab={setT}/>
        <DItem icon={<IconTarget size={16}/>} label="Goals" id="goals" tab={tab} setTab={setT}/>
        <DItem icon={<IconSettings size={16}/>} label="Settings" id="set" tab={tab} setTab={setT}/>
      </div>
      <div style={{marginTop:"auto",paddingTop:18}}>
        <div className="item" onClick={()=>{ if(confirm("Sign out?")) onSignout?.(); }} style={{color:"var(--ink-3)",fontSize:13}}>
          <span className="ico">↩</span>Sign out
        </div>
      </div>
    </aside>
  );
}

function DItem({ icon, label, id, tab, setTab, badge }) {
  return (
    <div className={`item ${tab===id?"active":""}`} onClick={()=>setTab(id)}>
      <span className="ico">{icon}</span>{label}
      {badge && <span className="badge">{badge}</span>}
    </div>
  );
}

// --------- TAB: HOME (expressive, real-data) ---------
const PLAT_META = {
  youtube:   { short: "YT", color: "#FF0033" },
  instagram: { short: "IG", color: "var(--c3)" },
  tiktok:    { short: "TT", color: "var(--ink)" },
};

function TabHome({ ctx }) {
  const { store, update, setTab, setModal, firstName, stats, statsLoaded } = ctx;
  const openTodos = store.todos.filter(t=>!t.done).length;
  const live = stats?.connected?.length ? stats : null;

  // Goal: prefer the real live follower count for follower goals.
  const followerGoal = (store.user?.goal ?? "100k") === "100k";
  const goalCurrent = store.goalCurrent ?? (live && followerGoal ? live.totals.followers : 0);
  const goalTarget = store.goalTarget ?? 100000;
  const goalPct = goalTarget > 0 ? goalCurrent / goalTarget : 0;

  // Real income breakdown (signed deals roll up + manual sources).
  const signed = (store.deals||[]).filter(d=>d.status==="signed");
  const dealBooked = sumDealsHome(signed);
  const incomeSegments = [
    ...(dealBooked>0 ? [{label:"Deals", value:dealBooked, color:"var(--c1)"}] : []),
    ...((store.income?.sources)||[]).map(s=>({label:s.k, value:s.v, color:s.c})),
  ];
  const revenue = incomeSegments.reduce((a,s)=>a+s.value,0);

  // Real content cadence — calendar items per day.
  const cadence = (store.cal||[]).map(d=>({label:d.day[0], value:d.items.length, color:"var(--c4)"}));

  // Real pipeline by stage ($ in each stage).
  const pipeline = [
    {st:"pitched", color:"var(--c4)"},
    {st:"negotiating", color:"var(--c2)"},
    {st:"signed", color:"var(--c5)"},
  ].map(({st,color})=>({
    label: st.slice(0,4),
    value: sumDealsHome((store.deals||[]).filter(d=>d.status===st)),
    color,
  }));
  const pipelineTotal = pipeline.reduce((a,b)=>a+b.value,0);

  // Real per-platform follower comparison.
  const platBars = live ? Object.entries(live.platforms)
    .filter(([,p])=>p.status==="ok" && typeof p.followers==="number")
    .map(([k,p])=>({label:(PLAT_META[k]||{}).short||k, value:p.followers, color:(PLAT_META[k]||{}).color||"var(--c1)"})) : [];

  // Streak + follower milestones.
  const streak = store.streak?.count || 0;
  const followersNow = live ? live.totals.followers : (store.goalCurrent ?? 0);
  const nextMilestone = MILESTONES.find(m => followersNow < m);

  // Pick the deal most worth surfacing (in-negotiation first, else most recent).
  const openDeal = (store.deals||[]).find(d=>d.status==="negotiating") || (store.deals||[])[0] || null;
  const hasData = !!(live || (store.deals||[]).length || (store.drafts||[]).length);

  return (
    <div className="today">
      {/* HERO */}
      <div className="today-hero">
        <span className="th-orb th-orb-1"/><span className="th-orb th-orb-2"/><span className="th-orb th-orb-3"/>
        <div className="th-inner">
          <div className="th-eyebrow-row">
            <span className="th-eyebrow" style={{margin:0}}>your day · live ✦</span>
            {streak > 0
              ? <span className="streak-chip">🔥 {streak}-day streak</span>
              : <span className="streak-chip streak-cold">schedule a post to start a streak</span>}
          </div>
          <h1 className="th-title">Good morning,<br/><span className="ser">{firstName}</span>.</h1>
          <p className="th-sub">
            {hasData
              ? <>{live ? <><b>{fmtNum(live.totals.followers)} followers</b> across your platforms. </> : null}{openTodos} to-do{openTodos===1?"":"s"} queued — let's move.</>
              : <>Welcome in. Connect a platform and capture your first idea — I'll take it from there.</>}
          </p>
          <div className="th-cta">
            <button className="xbtn xbtn-light" onClick={()=>setModal({type:"daybrief"})}>Show me the day →</button>
            {openDeal
              ? <button className="xbtn xbtn-ghost" onClick={()=>setModal({type:"deal", payload: openDeal})}>Open {openDeal.brand} thread</button>
              : <button className="xbtn xbtn-ghost" onClick={()=>setTab("deals")}>Pitch a brand</button>}
            <button className="xbtn xbtn-ghost" onClick={()=>setTab("ideas")}>Capture an idea</button>
          </div>
        </div>
      </div>

      {/* BIG STAT TILES */}
      <div className="xtiles">
        <div className="xtile xtile-c1" onClick={()=>setTab("stats")}>
          <div className="xt-label">Followers {live ? "· live" : ""}</div>
          <div className="xt-num">{live ? fmtNum(live.totals.followers) : (statsLoaded ? "—" : "·")}</div>
          {platBars.length
            ? <div style={{marginTop:"auto"}}><Bars data={platBars} height={56}/></div>
            : <div className="xt-cta" onClick={(e)=>{e.stopPropagation(); setTab("set");}}>{statsLoaded ? "Connect a platform →" : "checking…"}</div>}
        </div>

        <div className="xtile xtile-c5" onClick={()=>setTab("inc")}>
          <div className="xt-label">Revenue · booked</div>
          <div className="xt-num">{money(revenue,{compact:true})}</div>
          {incomeSegments.length
            ? <div style={{marginTop:"auto", display:"flex", justifyContent:"center"}}><Donut segments={incomeSegments} size={84} stroke={13}/></div>
            : <div className="xt-cta" onClick={(e)=>{e.stopPropagation(); setModal({type:"logIncome"});}}>Log income →</div>}
        </div>

        <div className="xtile xtile-c4" onClick={()=>setTab("goals")}>
          <div className="xt-label">{goalLabel(store.user?.goal)}</div>
          <div style={{display:"flex", alignItems:"center", gap:16, marginTop:"auto"}}>
            <Ring pct={goalPct} size={88} stroke={11} grad={["var(--c1)","var(--c3)"]}>
              <div style={{fontWeight:700, fontSize:20}}>{Math.round(Math.max(0,Math.min(1,goalPct))*100)}%</div>
            </Ring>
            <div>
              <div className="xt-num" style={{fontSize:26}}>{fmtNum(goalCurrent)}</div>
              <div className="xt-label" style={{margin:0}}>of {fmtNum(goalTarget)}{live && followerGoal ? " · live" : ""}</div>
            </div>
          </div>
        </div>
      </div>

      {/* CHART ROW — all real data */}
      <div className="xcharts">
        <div className="xcard">
          <div className="xcard-h"><span>Content cadence</span><span className="xcard-sub" onClick={()=>setTab("cal")}>this week →</span></div>
          <Bars data={cadence} height={130}/>
        </div>
        <div className="xcard">
          <div className="xcard-h"><span>Brand pipeline</span><span className="xcard-sub" onClick={()=>setTab("deals")}>{money(pipelineTotal,{compact:true})} in motion →</span></div>
          {pipelineTotal > 0
            ? <Bars data={pipeline} height={130}/>
            : <div className="xempty">No deals yet. Pitch one this week.</div>}
        </div>
      </div>

      {/* FOLLOWER MILESTONES */}
      <div className="xcard">
        <div className="xcard-h">
          <span>Follower milestones</span>
          <span className="xcard-sub">{nextMilestone ? `${fmtNum(nextMilestone - followersNow)} to ${fmtNum(nextMilestone)}` : "all unlocked ✦"}</span>
        </div>
        <div className="ms-track">
          {MILESTONES.map(m => {
            const hit = followersNow >= m;
            const isNext = m === nextMilestone;
            return (
              <div key={m} className={`ms-badge ${hit ? "hit" : ""} ${isNext ? "next" : ""}`}>
                <div className="ms-dot">{hit ? "✓" : fmtNum(m)}</div>
                <div className="ms-label">{fmtNum(m)}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* DRAFTS STRIP */}
      <div className="xcard">
        <div className="xcard-h"><span>✦ Halo's drafts for today</span><span className="xcard-sub" onClick={()=>setTab("ideas")}>view all →</span></div>
        {store.drafts.slice(0,3).map((d,i)=>(
          <div key={d.id} className="feed-card" style={{marginBottom:8,cursor:"pointer"}} onClick={()=>setModal({type:"draft", payload:d})}>
            <div className="thumb" style={{background:`linear-gradient(135deg, var(--c${(i%5)+1}), var(--c${((i+2)%5)+1}))`}}/>
            <div className="meta"><div className="t">{d.t}</div><div className="s">{d.platform} · {d.status}</div></div>
            <div className="stat">Open</div>
          </div>
        ))}
        {store.drafts.length === 0 && <div className="xempty">No drafts yet. Capture an idea and I'll draft it.</div>}
      </div>

      {/* TODOS */}
      <div className="xcard">
        <div className="xcard-h"><span>Today · from Halo</span><span className="xcard-sub">{openTodos} open</span></div>
        {store.todos.map(t=>(
          <label key={t.id} className="todo-row">
            <input type="checkbox" checked={t.done} onChange={()=>update(s=>({todos:s.todos.map(x=>x.id===t.id?{...x,done:!x.done}:x)}))}/>
            <span className={t.done?"done":""}>{t.t}</span>
            <span className="todo-tag">{t.tag}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function goalLabel(g) {
  if (!g) return "100k followers";
  if (g === "100k") return "100k followers";
  if (g === "100k$") return "$100k revenue";
  if (g === "course") return "Launch a course";
  if (g === "daily") return "Post daily, sustainably";
  if (g === "other") return "Goal coming soon";
  return g;
}

function PlatformStatsPanel({ stats, statsLoaded, setTab }) {
  if (!statsLoaded) {
    return (
      <div className="dash-card" style={{marginBottom:14, padding:18, fontSize:13, color:"var(--ink-3)"}}>
        Loading live platform stats…
      </div>
    );
  }
  const platforms = stats?.platforms || {};
  const entries = Object.entries(platforms);
  const anyConnected = (stats?.connected?.length || 0) > 0;

  return (
    <div className="dash-card" style={{marginBottom:14}}>
      <div className="dc-h">
        <div className="dc-title">Live platform stats</div>
        <div className="dc-link" onClick={()=>setTab("set")} style={{cursor:"pointer"}}>manage connections →</div>
      </div>
      {!anyConnected && (
        <div style={{padding:"6px 0 12px", fontSize:13, color:"var(--ink-2)"}}>
          No platforms returning live numbers yet. Connect one in Settings — YouTube works right away; Instagram & TikTok need their app reviews approved first.
        </div>
      )}
      {entries.map(([key, p]) => {
        const ok = p.status === "ok";
        const dot = ok ? "var(--c3)" : p.status === "disconnected" ? "var(--ink-3)" : "#E8A33D";
        const right = ok
          ? `${fmtNum(p.followers)} followers${p.views != null ? ` · ${fmtNum(p.views)} views` : ""}`
          : p.status === "disconnected" ? "not connected"
          : p.status === "empty" ? "no channel"
          : "needs approval";
        return (
          <div key={key} className="deal-row" style={{padding:"12px 0", borderBottom:"1px solid var(--line)", cursor:"default"}}>
            <div className="logo" style={{background: providerLogo(key === "youtube" ? "google" : key)}}>{p.label?.[0] || "?"}</div>
            <div style={{flex:1, minWidth:0}}>
              <div style={{fontWeight:600, fontSize:14}}>{p.label}{p.handle ? ` · ${p.handle}` : ""}</div>
              {!ok && p.reason && <div style={{fontSize:12, color:"var(--ink-3)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis"}}>{p.reason}</div>}
            </div>
            <div style={{display:"flex", alignItems:"center", gap:8, whiteSpace:"nowrap"}}>
              <span style={{width:8, height:8, borderRadius:"50%", background:dot, display:"inline-block"}}/>
              <span style={{fontSize:13, fontWeight: ok?600:400, color: ok?"var(--ink)":"var(--ink-3)"}}>{right}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ConnectStatCard({ loaded, onClick }) {
  return (
    <div className="dash-card" style={{padding:18, cursor:"pointer", gridColumn:"span 2", display:"flex", alignItems:"center", gap:14}} onClick={onClick}>
      <div className="coach-portrait" style={{width:44,height:44,flexShrink:0}}><HaloFace/></div>
      <div style={{flex:1}}>
        <div style={{fontWeight:600, fontSize:15, marginBottom:2}}>
          {loaded ? "Connect a platform for real stats" : "Checking your platforms…"}
        </div>
        <div style={{fontSize:13, color:"var(--ink-3)"}}>
          {loaded ? "Link YouTube, Instagram, or TikTok in Settings — I'll pull your real followers & views." : "one sec ✦"}
        </div>
      </div>
      {loaded && <div className="stat" style={{whiteSpace:"nowrap"}}>Connect →</div>}
    </div>
  );
}

function DCard({ title, v, delta, col, onClick }) {
  return (
    <div className="dash-card" style={{padding:18, cursor: onClick?"pointer":"default"}} onClick={onClick}>
      <div className="dc-title" style={{marginBottom:8}}>{title}</div>
      <div style={{fontSize:28,fontWeight:600,letterSpacing:"-0.02em"}}>{v}<span style={{fontSize:13,color:col,marginLeft:8,fontWeight:500}}>{delta}</span></div>
      <svg width="100%" height="40" viewBox="0 0 200 40" style={{marginTop:8}}>
        <polyline points="0,32 25,22 50,28 75,14 100,20 125,8 150,12 175,4 200,8" fill="none" stroke={col} strokeWidth="2" strokeLinecap="round"/>
      </svg>
    </div>
  );
}

// --------- TAB: IDEAS ---------
function TabIdeas({ ctx }) {
  const { store, update, setModal } = ctx;
  const [newIdea, setNewIdea] = uS("");
  const add = () => {
    if (!newIdea.trim()) return;
    update(s => ({ ideas: [{id:"i"+Date.now(), t:newIdea.trim(), tag:"new", date:"now"}, ...s.ideas] }));
    setNewIdea("");
  };
  return (
    <>
      <PageHead title={<>Ideas <span className="ser">vault</span></>} sub="Drop something half-formed. Halo will turn it into 3 hooks, a draft, and a ship date."/>
      <div className="dash-card" style={{marginBottom:14}}>
        <div className="goal-input-row">
          <div className="field" style={{margin:0}}>
            <input value={newIdea} onChange={e=>setNewIdea(e.target.value)} placeholder="e.g. that thing nobody tells you about brand deals…" onKeyDown={e=>e.key==="Enter"&&add()}/>
          </div>
          <button className="btn btn-pill" onClick={add}>Capture <IconArrow size={14}/></button>
        </div>
      </div>
      <div className="dash-card">
        <div className="dc-h"><div className="dc-title">{store.ideas.length} ideas waiting</div><div className="dc-link">sorted by newest</div></div>
        {store.ideas.map((i,n)=>(
          <div key={i.id} className="feed-card" style={{marginBottom:8,cursor:"pointer"}} onClick={()=>setModal({type:"ideaExpand",payload:i})}>
            <div className="thumb" style={{background:`linear-gradient(135deg, var(--c${(n%5)+1}), var(--c${((n+3)%5)+1}))`,fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",color:"white"}}>✦</div>
            <div className="meta">
              <div className="t">{i.t}</div>
              <div className="s">{i.tag} · {i.date}</div>
            </div>
            <div className="stat">Expand →</div>
          </div>
        ))}
      </div>
    </>
  );
}

// --------- TAB: CALENDAR ---------
function TabCalendar({ ctx }) {
  const { store, setModal } = ctx;
  return (
    <>
      <PageHead title={<>This <span className="ser">week</span></>} sub="Click any day to add an event. Click an item to edit or delete it."/>
      <div className="cal-grid">
        {store.cal.map((d,i) => (
          <div key={d.day} className="cal-day">
            <div className="cd-h" style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span>{d.day} <span style={{color:"var(--ink-3)",fontWeight:400}}>{i+10}</span></span>
              <button
                onClick={()=>setModal({type:"calEvent", payload:{ day: d.day }})}
                title={`Add to ${d.day}`}
                style={{background:"none",border:"none",color:"var(--ink-3)",cursor:"pointer",fontSize:18,lineHeight:1,padding:"2px 6px",borderRadius:6}}
              >+</button>
            </div>
            {d.items.map((it,n)=>(
              <div
                key={n}
                className="cal-item"
                style={{borderLeftColor:`var(--${it.c})`,cursor:"pointer"}}
                onClick={()=>setModal({type:"calEvent", payload:{ day: d.day, index: n, item: it }})}
              >
                <div className="ci-time">{it.time}</div>
                <div className="ci-t">{it.t}</div>
              </div>
            ))}
            {d.items.length === 0 && (
              <div
                onClick={()=>setModal({type:"calEvent", payload:{ day: d.day }})}
                style={{padding:"10px 8px",fontSize:12,color:"var(--ink-3)",cursor:"pointer",border:"1px dashed var(--line)",borderRadius:8,textAlign:"center"}}
              >+ add</div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

// --------- TAB: ANALYTICS ---------
function TabAnalytics({ ctx }) {
  const { store, stats, statsLoaded, setTab } = ctx;
  const drafts = store.drafts || [];
  const scheduled = drafts.filter(d => d.status === "scheduled").length;
  const ready = drafts.filter(d => d.status === "ready").length;
  const inFlight = (store.deals || []).filter(d => d.status === "negotiating" || d.status === "pitched");
  const inFlightTotal = sumDealsHome(inFlight);
  const calItems = (store.cal || []).reduce((a, c) => a + c.items.length, 0);

  const askToDraftMore = () => {
    const top = drafts[0];
    if (!top) return;
    const prompt = top.hooks?.length
      ? `Draft 3 more hooks in the same template as: "${top.hooks[0]}". Same format, different angles for "${top.t}".`
      : `Give me 3 fresh hook variations for "${top.t}" — same vibe, different angles.`;
    window.dispatchEvent(new CustomEvent("halo-chat-send", { detail: { text: prompt } }));
  };

  return (
    <>
      <PageHead title={<>Activity, <span className="ser">translated</span></>} sub="Your real platform numbers, plus what you've moved this week. Link accounts in Settings to pull live stats."/>
      <PlatformStatsPanel stats={stats} statsLoaded={statsLoaded} setTab={setTab}/>
      <div className="dash-greet" style={{marginBottom:14}}>
        <div className="coach-portrait" style={{width:54,height:54}}><HaloFace/></div>
        <div className="greet-text">
          <div className="greet-h" style={{fontSize:18}}>Quick read</div>
          <div className="greet-s">
            You've got <strong>{drafts.length} drafts</strong> in motion ({scheduled} scheduled, {ready} ready), <strong>{calItems} events</strong> on the calendar, and <strong>{money(inFlightTotal,{compact:true})}</strong> across {inFlight.length} open deals. Want me to draft 3 more hooks in the template that's working?
          </div>
          <div className="greet-cta" style={{marginTop:10}}>
            <button className="primary" onClick={askToDraftMore} disabled={!drafts.length}>Draft 3 more →</button>
          </div>
        </div>
      </div>
      <div className="dash-cards">
        <DCard title="Drafts" v={String(drafts.length)} delta={`${scheduled} scheduled`} col="var(--c1)"/>
        <DCard title="Open deals" v={String(inFlight.length)} delta={`${money(inFlightTotal,{compact:true})} in motion`} col="var(--c4)"/>
        <DCard title="This week" v={String(calItems)} delta="events on calendar" col="var(--c5)"/>
      </div>
      <div className="dash-card" style={{marginTop:14}}>
        <div className="dc-h"><div className="dc-title">Recent drafts</div><div className="dc-link">{drafts.length} total</div></div>
        {drafts.length === 0 && (
          <div style={{padding:"20px 0",fontSize:13,color:"var(--ink-3)",textAlign:"center"}}>No drafts yet. Capture an idea and ask me to make a draft.</div>
        )}
        {drafts.slice(0,5).map((p,i)=>(
          <div key={p.id} className="feed-card" style={{marginBottom:8}}>
            <div className="thumb" style={{background:`linear-gradient(135deg, var(--c${(i%5)+1}), var(--c${((i+2)%5)+1}))`}}/>
            <div className="meta">
              <div className="t">{p.t}</div>
              <div className="s">{p.platform} · {p.status}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// --------- TAB: DEALS ---------
function TabDeals({ ctx }) {
  const { store, update, setModal } = ctx;
  const [filter, setFilter] = uS("all");
  const fd = filter==="all"?store.deals:store.deals.filter(d=>d.status===filter);
  return (
    <>
      <PageHead title={<>Brand <span className="ser">pipeline</span></>} sub={`${money(sumDealsHome(store.deals))} in motion. Halo is doing the back-and-forth.`}/>
      <div className="filter-row">
        {["all","pitched","negotiating","signed"].map(f=>(
          <button key={f} className={`fbtn ${filter===f?"on":""}`} onClick={()=>setFilter(f)}>
            {f} <span className="fcount">{f==="all"?store.deals.length:store.deals.filter(d=>d.status===f).length}</span>
          </button>
        ))}
        <button className="btn" style={{marginLeft:"auto"}} onClick={()=>setModal({type:"rateCard"})}>✦ Rate card</button>
        <button className="btn btn-pill" onClick={()=>setModal({type:"newDeal"})}>+ Add deal</button>
      </div>
      <div className="dash-card">
        {fd.map(d=>(
          <div key={d.id} className="deal-row deal-row-lg" onClick={()=>setModal({type:"deal",payload:d})}>
            <div className="logo" style={{background:d.logo}}>{d.brand[0]}</div>
            <div style={{flex:1,minWidth:0}}>
              <div className="name" style={{fontSize:15}}>{d.brand}</div>
              <div style={{fontSize:12,color:"var(--ink-3)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{d.note}</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontWeight:600}}>{money(d.amount,{currency:dealCur(d)})}</div>
              <div className={`pill ${d.status==="signed"?"pill-green":d.status==="negotiating"?"pill-yellow":"pill-blue"}`} style={{marginTop:4}}>{d.status}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// --------- TAB: INCOME ---------
function TabIncome({ ctx }) {
  const { store, setModal } = ctx;
  const signedDeals = (store.deals || []).filter(d => d.status === "signed");
  const dealBooked = sumDealsHome(signedDeals);
  const manualSources = store.income?.sources || [];
  const manualTotal = manualSources.reduce((a,b)=>a+b.v,0);
  const mtd = dealBooked + manualTotal;
  const totalForBars = Math.max(mtd, 1);
  const allSources = [
    ...(dealBooked > 0 ? [{ k: "Brand deals (signed)", v: dealBooked, c: "var(--c1)" }] : []),
    ...manualSources,
  ];

  return (
    <>
      <PageHead title={<>Where the <span className="ser">money</span> comes from</>} sub="Signed brand deals roll up automatically. Log everything else (tips, course sales, sponsors) by hand."/>
      <div className="dash-cards">
        <DCard title="This month · booked" v={money(mtd,{compact:true})} delta={`${signedDeals.length} signed deal${signedDeals.length===1?"":"s"}`} col="var(--c5)"/>
        <DCard title="In motion" v={money(sumDealsHome((store.deals||[]).filter(d=>d.status!=="signed")),{compact:true})} delta="across pipeline" col="var(--c1)"/>
        <DCard title="Manual log" v={money(manualTotal,{compact:true})} delta={`${manualSources.length} entr${manualSources.length===1?"y":"ies"}`} col="var(--c4)"/>
      </div>
      <div className="dash-card" style={{marginTop:14}}>
        <div className="dc-h">
          <div className="dc-title">By source · this month</div>
          <button className="btn btn-pill" style={{padding:"6px 14px",fontSize:13}} onClick={()=>setModal({type:"logIncome"})}>+ Log income</button>
        </div>
        {allSources.length === 0 && (
          <div style={{padding:"20px 0",fontSize:13,color:"var(--ink-3)",textAlign:"center"}}>No income yet. Sign a deal or log one manually.</div>
        )}
        <div className="bar-stack">
          {allSources.map(s=>(
            <div key={s.k} className="bar-row">
              <div className="br-name">{s.k}</div>
              <div className="br-bar"><div style={{width:`${(s.v/totalForBars)*100}%`,background:s.c}}/></div>
              <div className="br-v">{money(s.v)}</div>
            </div>
          ))}
        </div>
      </div>
      {signedDeals.length > 0 && (
        <div className="dash-card" style={{marginTop:14}}>
          <div className="dc-h"><div className="dc-title">Signed brand deals</div></div>
          {signedDeals.map(d => (
            <div key={d.id} className="deal-row" style={{marginBottom:8}}>
              <div className="logo" style={{background:d.logo}}>{d.brand[0]}</div>
              <div className="name">{d.brand}</div>
              <div className="pill pill-green">{money(d.amount,{currency:dealCur(d)})}</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// --------- TAB: FANS ---------
function TabFans({ ctx }) {
  const { store } = ctx;
  const askForReply = (f) => {
    const askText = `Draft a warm, brief personal reply to ${f.n} — context: ${f.note}.`;
    window.dispatchEvent(new CustomEvent("halo-chat-send", { detail: { text: askText } }));
  };
  return (
    <>
      <PageHead title={<>Your <span className="ser">people</span></>} sub="The ones who show up every time. Halo flags when they need a personal reply."/>
      <div className="dash-card">
        {store.fans.map((f,i)=>(
          <div key={f.id} className="fan-row">
            <div className="fan-av" style={{background:`linear-gradient(135deg, var(--c${(i%5)+1}), var(--c${((i+2)%5)+1}))`}}>{f.n[1]?.toUpperCase()}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontWeight:600,fontSize:14}}>{f.n}</div>
              <div style={{fontSize:12,color:"var(--ink-3)"}}>{f.note}</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontFamily:"var(--font-mono)",fontSize:11,color:"var(--ink-3)"}}>affinity</div>
              <div style={{fontWeight:600}}>{f.aff}</div>
            </div>
            <button className="btn" style={{padding:"6px 12px",fontSize:12}} onClick={()=>askForReply(f)}>Draft reply</button>
          </div>
        ))}
      </div>
    </>
  );
}

// --------- TAB: GOALS ---------
function TabGoals({ ctx }) {
  const { store, setModal, setTab } = ctx;
  const current = store.goalCurrent ?? 68420;
  const target = store.goalTarget ?? 100000;
  const pct = Math.max(0, Math.min(1, target > 0 ? current / target : 0));
  const drafts = store.drafts || [];
  const cal = (store.cal || []).reduce((a,c)=>a+c.items.length,0);
  const signed = (store.deals || []).filter(d=>d.status==="signed").length;

  const evidence = [
    { label: "Drafts in motion", value: drafts.length, hint: drafts.length ? "keep shipping" : "capture an idea today", to: "ideas" },
    { label: "Events on the week", value: cal, hint: cal >= 5 ? "great cadence" : "schedule the next one", to: "cal" },
    { label: "Signed brand deals", value: signed, hint: signed ? "lock in deliverables" : "pitch one this week", to: "deals" },
  ];

  return (
    <>
      <PageHead title={<>Your <span className="ser">north star</span></>} sub="The big one. Edit it any time — Halo will adjust the plan."/>
      <div className="dash-card" style={{marginBottom:14}}>
        <div className="dc-h">
          <div className="dc-title">Main goal</div>
          <button className="btn" style={{padding:"4px 10px",fontSize:12}} onClick={()=>setModal({type:"editGoal"})}>Edit</button>
        </div>
        <div style={{fontSize:24,fontWeight:600,letterSpacing:"-0.02em",marginBottom:6}}>{goalLabel(store.user?.goal)}</div>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:8}}>
          <span style={{fontWeight:600}}>{current.toLocaleString()} / {target.toLocaleString()}</span>
          <span style={{color:"var(--ink-3)",fontFamily:"var(--font-mono)",fontSize:12}}>{Math.round(pct*100)}% there</span>
        </div>
        <div className="goal-bar"><div className="fill" style={{"--pct":pct, background:"linear-gradient(90deg, var(--c1), var(--c3))"}}/></div>
      </div>
      <div className="dash-card">
        <div className="dc-h"><div className="dc-title">What you've moved this week</div></div>
        {evidence.map((s,i)=>(
          <div key={i} className="feed-card" style={{marginBottom:8,cursor:"pointer"}} onClick={()=>setTab(s.to)}>
            <div className="thumb" style={{background:`linear-gradient(135deg, var(--c${(i%5)+1}), var(--c${((i+2)%5)+1}))`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:14}}>{s.value}</div>
            <div className="meta"><div className="t">{s.label}</div><div className="s">{s.hint}</div></div>
            <div className="stat">Open →</div>
          </div>
        ))}
      </div>
    </>
  );
}

// --------- TAB: SETTINGS ---------
async function patchProfileServer(patch) {
  try {
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(patch),
    });
  } catch (e) { /* best-effort */ }
}

function TabSettings({ ctx, onSignout }) {
  const { store, update } = ctx;
  const u = store.user || {};
  // Debounce server profile sync for text fields.
  const profTimer = uR(null);
  const queueProfileSync = (patch) => {
    if (profTimer.current) clearTimeout(profTimer.current);
    profTimer.current = setTimeout(() => patchProfileServer(patch), 600);
  };

  const setUser = (k, v, opts = {}) => {
    update(s => ({ user: { ...s.user, [k]: v } }));
    if (opts.immediate) patchProfileServer({ [k]: v });
    else queueProfileSync({ [k]: v });
  };

  const resetWorkspace = async () => {
    if (!confirm("Reset all data? This clears your workspace and seeds a fresh demo.")) return;
    const seeded = seedStore(store.user);
    update(() => seeded);
    await pushServerState(seeded);
  };

  return (
    <>
      <PageHead title={<>Your <span className="ser">settings</span></>} sub="Tweak Halo's vibe, theme, and what she's allowed to do."/>
      <div className="dash-card" style={{marginBottom:14}}>
        <div className="dc-h"><div className="dc-title">You</div></div>
        <div className="field"><label>Name</label>
          <input value={u.name||""} onChange={e=>setUser("name", e.target.value)}/></div>
        <div className="field"><label>Handle</label>
          <input value={u.handle||""} onChange={e=>setUser("handle", e.target.value)}/></div>
        <div className="field"><label>Niche · what you create about</label>
          <textarea rows="2" value={u.niche||""} onChange={e=>setUser("niche", e.target.value)}/></div>
        <div className="field"><label>Currency · how Halo shows money</label>
          <select value={u.currency || getHaloCurrency()} onChange={e=>setUser("currency", e.target.value, {immediate:true})}>
            {(window.HALO_CURRENCIES||[]).map(c=>(
              <option key={c.code} value={c.code}>{c.code} · {c.label} · {money(1234,{currency:c.code})}</option>
            ))}
          </select>
          <span className="hint">auto-detected from your region. amounts use this everywhere.</span>
        </div>
      </div>
      <div className="dash-card" style={{marginBottom:14}}>
        <div className="dc-h"><div className="dc-title">Halo's vibe</div></div>
        <div className="opt-grid cols-4" style={{marginBottom:0}}>
          {[["sassy","💅"],["gentle","🌸"],["hype","🚀"],["professional","📋"]].map(([k,e])=>(
            <button key={k} className={`opt-card compact ${u.vibe===k?"on":""}`} onClick={()=>setUser("vibe", k, {immediate:true})}>
              <span className="opt-emoji">{e}</span><span className="opt-title">{k}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="dash-card" style={{marginBottom:14}}>
        <div className="dc-h"><div className="dc-title">Theme</div></div>
        <div className="theme-row">
          {[
            {k:"sunrise", n:"Sunrise", g:"linear-gradient(135deg,#FF6B3D,#E94CC8,#FFB13C)"},
            {k:"midnight", n:"Midnight", g:"linear-gradient(135deg,#0E0B1A,#6B5BFF,#FF6BD9)"},
            {k:"meadow", n:"Meadow", g:"linear-gradient(135deg,#2BC48A,#F8C44A,#4FB6E3)"},
            {k:"bubblegum", n:"Bubblegum", g:"linear-gradient(135deg,#FF4D9D,#FFB13C,#B14CFF)"},
          ].map(t=>(
            <button key={t.k} className={`theme-swatch ${u.theme===t.k?"on":""}`} onClick={()=>{ setUser("theme", t.k, {immediate:true}); document.documentElement.setAttribute("data-theme", t.k); }}>
              <div className="theme-orb" style={{background:t.g}}/>
              <div className="theme-name">{t.n}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="dash-card" style={{marginBottom:14}}>
        <div className="dc-h"><div className="dc-title">Voice samples</div><div className="dc-link">used when I draft for you</div></div>
        <div className="field" style={{margin:0}}>
          <textarea rows="6" value={u.voiceSample||""} onChange={e=>setUser("voiceSample", e.target.value)} placeholder="Paste a few of your real posts here, separated by blank lines. I'll mirror your voice when I draft."/>
          <span className="hint">{(u.voiceSample||"").length} / 8000 characters</span>
        </div>
      </div>
      <ConnectionsPanel/>
      <div className="dash-card">
        <div className="dc-h"><div className="dc-title">Danger zone</div></div>
        <button className="btn" onClick={resetWorkspace}>Reset workspace</button>
        <button className="btn" style={{marginLeft:8}} onClick={()=>{ if(confirm("Sign out?")) onSignout?.(); }}>Sign out</button>
      </div>
    </>
  );
}

function ConnectionsPanel() {
  const [status, setStatus] = uS(null);
  const [busy, setBusy] = uS(null);

  const load = async () => {
    try {
      const res = await fetch("/api/oauth/status", { credentials: "include" });
      const body = await res.json().catch(() => ({}));
      setStatus(body.connections || {});
    } catch (e) { setStatus({}); }
  };

  uE(() => { load(); }, []);

  const connect = (provider) => {
    setBusy(provider);
    window.location.href = `/api/oauth/${provider}/start`;
  };
  const disconnect = async (provider) => {
    if (!confirm(`Disconnect ${provider}?`)) return;
    setBusy(provider);
    try {
      await fetch(`/api/oauth/${provider}/disconnect`, { method: "POST", credentials: "include" });
      await load();
    } finally { setBusy(null); }
  };

  if (!status) return null;
  const order = ["google", "instagram", "tiktok"];

  return (
    <div className="dash-card" style={{marginBottom:14}}>
      <div className="dc-h"><div className="dc-title">Connections</div><div className="dc-link">link your platforms</div></div>
      {order.map(key => {
        const s = status[key];
        if (!s) return null;
        return (
          <div key={key} className="deal-row" style={{padding:"12px 0", borderBottom:"1px solid var(--line)", cursor:"default"}}>
            <div className="logo" style={{background: providerLogo(key)}}>{s.label[0]}</div>
            <div style={{flex:1, minWidth:0}}>
              <div style={{fontWeight:600, fontSize:14}}>{s.label}</div>
              <div style={{fontSize:12, color:"var(--ink-3)"}}>
                {!s.configured && "Not configured on the server. Add credentials to .env and restart."}
                {s.configured && !s.connected && (key === "google" ? "Sign in or link your Google account." : `Link your ${s.label} account (you must be signed in to Halo).`)}
                {s.configured && s.connected && (s.account?.name || s.account?.email || "Connected")}
              </div>
            </div>
            {s.configured && !s.connected && (
              <button className="btn" disabled={busy===key} onClick={()=>connect(key)}>
                {busy===key ? "…" : "Connect"}
              </button>
            )}
            {s.configured && s.connected && (
              <button className="btn" disabled={busy===key} onClick={()=>disconnect(key)} style={{color:"#c0392b"}}>
                {busy===key ? "…" : "Disconnect"}
              </button>
            )}
          </div>
        );
      })}
      <div style={{padding:"12px 0 0", fontSize:12, color:"var(--ink-3)"}}>
        Linking stores an access token I can use to pull your content & stats. Each provider needs developer-app registration — see <code>OAUTH_SETUP.md</code> in the repo.
      </div>
    </div>
  );
}

function providerLogo(key) {
  if (key === "google") return "linear-gradient(135deg,#4285F4,#34A853,#FBBC05,#EA4335)";
  if (key === "instagram") return "linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)";
  if (key === "tiktok") return "linear-gradient(135deg,#000,#FF0050,#00F2EA)";
  return "var(--c1)";
}

function PageHead({ title, sub }) {
  return (
    <div style={{marginBottom:20}}>
      <h1 style={{fontSize:32,fontWeight:600,letterSpacing:"-0.025em",margin:0,lineHeight:1.1}}>{title}</h1>
      {sub && <p style={{fontSize:14,color:"var(--ink-2)",margin:"6px 0 0",maxWidth:"56ch"}}>{sub}</p>}
    </div>
  );
}

// --------- HALO CHAT (real, with claude.complete) ---------
function HaloChatPanel({ ctx }) {
  const { store, update, firstName } = ctx;
  const [input, setInput] = uS("");
  const [loading, setLoading] = uS(false);
  const scrollRef = uR(null);

  const initial = store.chat?.length ? store.chat : [
    { from: "halo", text: `welcome in, ${firstName} ✦ I set up your workspace. ask me anything — drafts, deals, calendar, you name it.` }
  ];
  const chat = store.chat?.length ? store.chat : initial;

  uE(() => { if (!store.chat?.length) update({ chat: initial }); }, []);
  uE(() => { scrollRef.current?.scrollTo(0, 9e9); }, [chat.length]);

  const sendingRef = uR(false);
  const send = async (override) => {
    if (sendingRef.current) return;
    const t = (override ?? input).trim();
    if (!t) return;
    sendingRef.current = true;
    const history = (store.chat || []).filter(m => m.from === "you" || m.from === "halo");
    update(s => ({ chat: [...(s.chat||[]), {from:"you", text:t}] }));
    if (override == null) setInput("");
    setLoading(true);

    const apiMessages = [
      ...history.map(m => ({ role: m.from === "you" ? "user" : "assistant", content: m.text })),
      { role: "user", content: t },
    ];

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ scope: "dashboard", messages: apiMessages }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const text = res.status === 503
          ? "my chat brain isn't switched on yet — add an OpenAI API key on the server and I'll come alive. everything else in here works ✦"
          : `couldn't reach me just now — ${body.error || `request failed (${res.status})`}`;
        update(s => ({ chat: [...(s.chat||[]), {from:"halo", text}] }));
      } else {
        update(s => ({ chat: [...(s.chat||[]), {from:"halo", text: (body.reply || "").trim() || "…"}] }));
      }
    } catch (e) {
      update(s => ({ chat: [...(s.chat||[]), {from:"halo", text: "hmm, signal blip. try again? ✦"}] }));
    }
    setLoading(false);
    sendingRef.current = false;
  };

  uE(() => {
    const onExternalSend = (e) => { send(e.detail?.text); };
    window.addEventListener("halo-chat-send", onExternalSend);
    return () => window.removeEventListener("halo-chat-send", onExternalSend);
  }, [store.chat]);

  return (
    <aside className="dash-aside">
      <div className="aside-halo">
        <div className="coach-portrait"><HaloFace/></div>
        <div>
          <div style={{fontWeight:600,fontSize:14}}>Halo</div>
          <div style={{fontSize:11,color:"var(--ink-3)",display:"flex",alignItems:"center",gap:6,justifyContent:"center"}}>
            <span className="status-dot"/>online · {store.user?.vibe || "sassy"} mode
          </div>
        </div>
      </div>
      <div className="aside-chat" ref={scrollRef}>
        {chat.map((m,i) => (
          <div key={i} className={`hw-msg ${m.from}`}>
            {m.from==="halo" && <div className="hw-msg-av"><HaloFace/></div>}
            <div className="hw-bubble">{m.text}</div>
          </div>
        ))}
        {loading && <div className="hw-msg halo"><div className="hw-msg-av"><HaloFace/></div><div className="hw-bubble"><span className="typing"><i/><i/><i/></span></div></div>}
      </div>
      <div style={{padding:"8px 0",display:"flex",gap:6,flexWrap:"wrap"}}>
        {["draft a reel hook","what's on today?","follow up with Notion"].map(q=>(
          <button key={q} onClick={()=>send(q)} className="quick-q" disabled={loading}>{q}</button>
        ))}
      </div>
      <div className="aside-input">
        <input value={input} onChange={e=>setInput(e.target.value)} placeholder="ask Halo…" onKeyDown={e=>{if(e.key==="Enter")send();}} disabled={loading}/>
        <button onClick={send} disabled={loading} aria-label="Send message"><IconArrow size={14}/></button>
      </div>
    </aside>
  );
}

// --------- MODAL system ---------
function Modal({ modal, ctx, onClose }) {
  const panelRef = uR(null);
  // Close on Escape; move focus into the dialog on open (restore on close).
  uE(() => {
    const prev = document.activeElement;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      if (prev && prev.focus) prev.focus();
    };
  }, []);
  return (
    <div className="halo-modal-bg" onClick={onClose}>
      <div className="halo-modal" role="dialog" aria-modal="true" tabIndex={-1} ref={panelRef} onClick={e=>e.stopPropagation()}>
        <button className="hm-close" onClick={onClose} aria-label="Close dialog">×</button>
        {modal.type === "draft" && <DraftModal d={modal.payload} ctx={ctx} onClose={onClose}/>}
        {modal.type === "deal" && <DealModal d={modal.payload} ctx={ctx} onClose={onClose}/>}
        {modal.type === "ideaExpand" && <IdeaModal i={modal.payload} ctx={ctx} onClose={onClose}/>}
        {modal.type === "daybrief" && <DayBriefModal ctx={ctx} onClose={onClose}/>}
        {modal.type === "newDeal" && <NewDealModal ctx={ctx} onClose={onClose}/>}
        {modal.type === "calEvent" && <CalEventModal payload={modal.payload} ctx={ctx} onClose={onClose}/>}
        {modal.type === "logIncome" && <LogIncomeModal ctx={ctx} onClose={onClose}/>}
        {modal.type === "editGoal" && <EditGoalModal ctx={ctx} onClose={onClose}/>}
        {modal.type === "rateCard" && <RateCardModal ctx={ctx} onClose={onClose}/>}
      </div>
    </div>
  );
}

function DraftModal({ d, ctx, onClose }) {
  const { update } = ctx;
  const [hook, setHook] = uS(d.hooks?.[0] || "");
  const [body, setBody] = uS(d.body);

  const saveDraft = (patch) => {
    update(s => ({
      drafts: s.drafts.map(x => x.id === d.id ? { ...x, ...patch } : x),
    }));
  };

  const saveAndClose = () => {
    saveDraft({ hook, body });
    onClose();
  };

  const schedule = () => {
    const today = new Date();
    const dayName = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][today.getDay()];
    const time = today.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    update(s => ({
      drafts: s.drafts.map(x => x.id === d.id ? { ...x, hook, body, status: "scheduled" } : x),
      cal: s.cal.map(c => c.day === dayName
        ? { ...c, items: [...c.items, { t: d.t, time, c: "c1" }] }
        : c),
      streak: bumpStreak(s.streak),
    }));
    onClose();
  };

  return (
    <>
      <div className="hm-eyebrow">{d.platform} · {d.status}</div>
      <h2 className="hm-h">{d.t}</h2>
      <div className="hm-section">
        <label>Pick a hook (Halo wrote 3)</label>
        <div className="opt-grid" style={{gridTemplateColumns:"1fr",marginBottom:0}}>
          {d.hooks.map(h => (
            <button key={h} className={`opt-card compact ${hook===h?"on":""}`} onClick={()=>setHook(h)}>
              <span className="opt-title" style={{fontWeight:500}}>{h}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="hm-section">
        <label>Body</label>
        <textarea className="hm-textarea" value={body} onChange={e=>setBody(e.target.value)} rows="5"/>
      </div>
      <div className="hm-actions">
        <button className="btn" onClick={saveAndClose}>Save & close</button>
        <button className="btn btn-primary" onClick={schedule}>Schedule <IconArrow size={14}/></button>
      </div>
    </>
  );
}

function DealModal({ d, ctx, onClose }) {
  const { update } = ctx;
  const draftedReply = `Hi! Thanks for the quick turn. I can do the two Stories add-on if we land at ${money(d.amount,{currency:dealCur(d)})}. Same timeline. — ${ctx.firstName}`;
  const [reply, setReply] = uS(d.lastReply || draftedReply);
  const [confirmation, setConfirmation] = uS(null);

  const send = () => {
    if (!reply.trim()) return;
    const now = new Date();
    const stamp = now.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    update(s => ({
      deals: s.deals.map(x => x.id === d.id ? {
        ...x,
        status: x.status === "pitched" ? "negotiating" : x.status,
        lastTouch: "just now",
        lastReply: reply,
        history: [...(x.history || []), { sentAt: stamp, body: reply }],
      } : x),
    }));
    setConfirmation(`Saved. Last touch: ${stamp}.`);
  };

  return (
    <>
      <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:14}}>
        <div className="logo" style={{width:48,height:48,borderRadius:12,background:d.logo,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:18}}>{d.brand[0]}</div>
        <div>
          <h2 className="hm-h" style={{margin:0}}>{d.brand}</h2>
          <div className="hm-eyebrow" style={{margin:0}}>{money(d.amount,{currency:dealCur(d)})}{dealCur(d)!==getHaloCurrency() ? ` (≈${money(dealHome(d),{compact:true})})` : ""} · {d.status} · last touch {d.lastTouch}</div>
        </div>
      </div>
      <div className="hm-section">
        <label>Halo's notes</label>
        <p style={{fontSize:14,color:"var(--ink-2)",lineHeight:1.5}}>{d.note}</p>
      </div>
      <div className="hm-section">
        <label>Reply</label>
        <textarea className="hm-textarea" value={reply} onChange={e=>{setReply(e.target.value); setConfirmation(null);}} rows="4"/>
      </div>
      {confirmation && (
        <div style={{marginBottom:10, padding:"8px 12px", background:"rgba(43,196,138,.1)", border:"1px solid rgba(43,196,138,.3)", borderRadius:8, color:"var(--ink-2)", fontSize:13}}>
          {confirmation}
        </div>
      )}
      <div className="hm-actions">
        <select className="btn" value={d.status} onChange={e=>{update(s=>({deals:s.deals.map(x=>x.id===d.id?{...x,status:e.target.value}:x)})); }}>
          <option value="pitched">pitched</option>
          <option value="negotiating">negotiating</option>
          <option value="signed">signed</option>
        </select>
        <button className="btn btn-primary" style={{marginLeft:"auto"}} disabled={!reply.trim()} onClick={send}>Save reply <IconArrow size={14}/></button>
        <button className="btn" onClick={onClose}>Close</button>
      </div>
    </>
  );
}

function IdeaModal({ i, ctx, onClose }) {
  const { update, setTab } = ctx;
  const [working, setWorking] = uS(false);
  const [error, setError] = uS(null);
  const [drafted, setDrafted] = uS(null); // { hooks: [], body: "" }

  const generate = async () => {
    setWorking(true);
    setError(null);
    const prompt = `I have this content idea: "${i.t}".

Please respond ONLY with a JSON object in this exact shape, no prose, no markdown fence:
{"hooks": ["hook 1", "hook 2", "hook 3"], "body": "the post body, 2-4 short paragraphs, in my voice"}

Three short, scroll-stopping hooks plus a body that fits my voice. No emoji unless my voice samples use them.`;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ scope: "dashboard", messages: [{ role: "user", content: prompt }] }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(res.status === 503
          ? "Halo's drafting brain needs an OpenAI API key on the server. Add one and I'll write this for you."
          : (body.error || `request failed (${res.status})`));
        return;
      }
      const text = (body.reply || "").trim();
      const m = text.match(/\{[\s\S]*\}/);
      const parsed = m ? JSON.parse(m[0]) : null;
      if (!parsed || !Array.isArray(parsed.hooks) || typeof parsed.body !== "string") {
        setError("I gave a weird response — try again?");
        return;
      }
      setDrafted({ hooks: parsed.hooks.slice(0, 5), body: parsed.body });
    } catch (e) {
      setError("Network error talking to me.");
    } finally {
      setWorking(false);
    }
  };

  const saveAsDraft = () => {
    const newDraft = {
      id: "d" + Date.now(),
      t: i.t,
      platform: "Pick when scheduling",
      body: drafted.body,
      hooks: drafted.hooks,
      status: "draft",
      thumb: 1,
    };
    update(s => ({
      drafts: [newDraft, ...s.drafts],
      ideas: s.ideas.filter(x => x.id !== i.id),
    }));
    onClose();
    setTab("ideas");
  };

  return (
    <>
      <div className="hm-eyebrow">Idea · {i.tag}</div>
      <h2 className="hm-h">{i.t}</h2>
      {!drafted && (
        <div className="hm-section">
          <label>Halo's take</label>
          <p style={{fontSize:14,color:"var(--ink-2)",lineHeight:1.55}}>
            Hit "Make a draft" and I'll write three hooks + a body in your voice. (Needs OPENAI_API_KEY set on the server.)
          </p>
        </div>
      )}
      {drafted && (
        <>
          <div className="hm-section">
            <label>Hooks Halo wrote</label>
            {drafted.hooks.map((h, n) => (
              <div key={n} style={{padding:"8px 12px", background:"var(--bg-2)", borderRadius:8, marginBottom:6, fontSize:14}}>{h}</div>
            ))}
          </div>
          <div className="hm-section">
            <label>Body</label>
            <textarea className="hm-textarea" rows="6" value={drafted.body} onChange={e=>setDrafted({...drafted, body: e.target.value})}/>
          </div>
        </>
      )}
      {error && (
        <div style={{marginBottom:10, padding:"8px 12px", background:"rgba(255,80,80,.08)", border:"1px solid rgba(255,80,80,.25)", borderRadius:8, color:"#c0392b", fontSize:13}}>
          {error}
        </div>
      )}
      <div className="hm-actions">
        <button className="btn" onClick={()=>{update(s=>({ideas:s.ideas.filter(x=>x.id!==i.id)})); onClose();}}>Delete</button>
        {!drafted && (
          <button className="btn btn-primary" style={{marginLeft:"auto"}} onClick={generate} disabled={working}>
            {working ? "Drafting…" : <>Make a draft <IconArrow size={14}/></>}
          </button>
        )}
        {drafted && (
          <>
            <button className="btn" onClick={()=>{setDrafted(null); generate();}} disabled={working} style={{marginLeft:"auto"}}>Try again</button>
            <button className="btn btn-primary" onClick={saveAsDraft}>Save to drafts <IconArrow size={14}/></button>
          </>
        )}
      </div>
    </>
  );
}

function DayBriefModal({ ctx, onClose }) {
  const { store } = ctx;
  return (
    <>
      <div className="hm-eyebrow">Today · {new Date().toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"})}</div>
      <h2 className="hm-h">Here's your <span className="ser" style={{fontFamily:"var(--font-serif)",fontStyle:"italic",fontWeight:400}}>day</span>.</h2>
      <div className="hm-section">
        <label>Big rocks</label>
        {store.todos.slice(0,3).map(t => (
          <div key={t.id} style={{padding:"10px 14px",background:"var(--bg-2)",borderRadius:10,marginBottom:6,fontSize:14}}>{t.t}</div>
        ))}
      </div>
      <div className="hm-section">
        <label>What's posting</label>
        <div style={{padding:"10px 14px",background:"var(--bg-2)",borderRadius:10,fontSize:14}}>9:00 AM — Studio tour Reel (IG + TikTok)</div>
      </div>
      <div className="hm-actions">
        <button className="btn btn-primary" onClick={onClose}>Got it ✦</button>
      </div>
    </>
  );
}

function NewDealModal({ ctx, onClose }) {
  const { update } = ctx;
  const [brand, setBrand] = uS("");
  const [amount, setAmount] = uS("");
  const [currency, setCurrency] = uS(getHaloCurrency());
  return (
    <>
      <div className="hm-eyebrow">New deal</div>
      <h2 className="hm-h">Add to <span className="ser" style={{fontFamily:"var(--font-serif)",fontStyle:"italic",fontWeight:400}}>pipeline</span></h2>
      <div className="hm-section">
        <div className="field"><label>Brand</label><input value={brand} onChange={e=>setBrand(e.target.value)} placeholder="e.g. Loom" autoFocus/></div>
        <div style={{display:"flex",gap:10}}>
          <div className="field" style={{flex:1}}><label>Amount</label><input value={amount} onChange={e=>setAmount(e.target.value)} placeholder="3500" type="number"/></div>
          <div className="field" style={{width:120}}><label>Currency</label>
            <select value={currency} onChange={e=>setCurrency(e.target.value)}>
              {(window.HALO_CURRENCIES||[]).map(c=>(<option key={c.code} value={c.code}>{c.code}</option>))}
            </select>
          </div>
        </div>
        {currency !== getHaloCurrency() && amount > 0 && (
          <span className="hint">≈ {money(window.convert ? window.convert(Number(amount), currency, getHaloCurrency()) : Number(amount))} in your currency</span>
        )}
      </div>
      <div className="hm-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" style={{marginLeft:"auto"}} disabled={!brand||!amount}
          onClick={()=>{
            update(s=>({deals:[{id:"b"+Date.now(),brand,logo:`linear-gradient(135deg,var(--c${Math.floor(Math.random()*5)+1}),var(--c${Math.floor(Math.random()*5)+1}))`,amount:Number(amount),currency,status:"pitched",note:"Just added — Halo will draft an outreach.",lastTouch:"now"},...s.deals]}));
            onClose();
          }}>Add to pipeline <IconArrow size={14}/></button>
      </div>
    </>
  );
}

function RateCardModal({ ctx, onClose }) {
  const { store, stats } = ctx;
  const live = stats?.connected?.length ? stats : null;
  const liveFollowers = live ? live.totals.followers : null;
  const [followers, setFollowers] = uS(liveFollowers ?? (store.goalCurrent ?? 25000));
  const [engagement, setEngagement] = uS(3.5);
  const [copied, setCopied] = uS(false);

  const f = Math.max(0, Number(followers) || 0);
  const eng = Math.max(0.5, Number(engagement) || 3.5);
  const cur = getHaloCurrency();
  // Heuristic: ~$15 per 1k followers for a feed post (USD), scaled by engagement
  // vs a 3% baseline, then converted to the creator's currency.
  const baseUSD = (f / 1000) * 15 * Math.min(2.2, Math.max(0.5, eng / 3));
  const formats = [
    { k: "Feed post", m: 1 },
    { k: "Reel / Short", m: 1.5 },
    { k: "Story (3 frames)", m: 0.45 },
    { k: "YouTube integration", m: 2.4 },
    { k: "TikTok video", m: 1.3 },
  ];
  const toHome = (usd) => (window.convert ? window.convert(usd, "USD", cur) : usd);
  const rangeHome = (usd) => `${money(toHome(usd) * 0.75)} – ${money(toHome(usd) * 1.3)}`;

  const kitText = () => [
    `${store.user?.name || "Creator"} — media kit`,
    store.user?.handle ? `@${store.user.handle}` : null,
    store.user?.niche || null,
    `Followers: ${f.toLocaleString()} · Engagement: ${eng}%`,
    "",
    "Suggested rates:",
    ...formats.map(ft => `• ${ft.k}: ${rangeHome(baseUSD * ft.m)}`),
    "",
    "via Halo",
  ].filter(v => v !== null).join("\n");

  const copy = async () => {
    try { await navigator.clipboard.writeText(kitText()); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch (e) {}
  };

  return (
    <>
      <div className="hm-eyebrow">Rate card · what to charge</div>
      <h2 className="hm-h">Your <span className="ser" style={{fontFamily:"var(--font-serif)",fontStyle:"italic",fontWeight:400}}>media kit</span></h2>
      <div className="hm-section">
        <div style={{display:"flex",gap:10}}>
          <div className="field" style={{flex:1}}><label>Followers</label>
            <input type="number" value={followers} onChange={e=>setFollowers(e.target.value)}/></div>
          <div className="field" style={{width:130}}><label>Engagement %</label>
            <input type="number" step="0.1" value={engagement} onChange={e=>setEngagement(e.target.value)}/></div>
        </div>
        {liveFollowers != null
          ? <span className="hint">prefilled from your live {live.connected.join(", ")} stats.</span>
          : <span className="hint">connect a platform to prefill this from real numbers.</span>}
      </div>
      <div className="hm-section">
        <label>Suggested rates · {cur}</label>
        <div>
          {formats.map(ft => (
            <div key={ft.k} className="deal-row" style={{padding:"11px 0",borderBottom:"1px solid var(--line)",cursor:"default"}}>
              <div style={{flex:1,fontWeight:600,fontSize:14}}>{ft.k}</div>
              <div style={{fontFamily:"var(--font-mono)",fontSize:13,whiteSpace:"nowrap"}}>{rangeHome(baseUSD*ft.m)}</div>
            </div>
          ))}
        </div>
        <span className="hint">estimates from your reach & engagement — push higher for usage rights, exclusivity, or whitelisting.</span>
      </div>
      <div className="hm-actions">
        <button className="btn" onClick={onClose}>Close</button>
        <button className="btn btn-primary" style={{marginLeft:"auto"}} onClick={copy}>{copied ? "Copied ✓" : "Copy media kit"}</button>
      </div>
    </>
  );
}

function CalEventModal({ payload, ctx, onClose }) {
  const { update } = ctx;
  const editing = payload.item != null;
  const [title, setTitle] = uS(payload.item?.t || "");
  const [time, setTime] = uS(payload.item?.time || "9:00");
  const [color, setColor] = uS(payload.item?.c || "c1");
  const day = payload.day;

  const save = () => {
    if (!title.trim()) return;
    update(s => ({
      cal: s.cal.map(c => c.day !== day ? c : {
        ...c,
        items: editing
          ? c.items.map((it, n) => n === payload.index ? { t: title.trim(), time, c: color } : it)
          : [...c.items, { t: title.trim(), time, c: color }],
      }),
    }));
    onClose();
  };

  const remove = () => {
    if (!editing) return;
    update(s => ({
      cal: s.cal.map(c => c.day !== day ? c : { ...c, items: c.items.filter((_, n) => n !== payload.index) }),
    }));
    onClose();
  };

  return (
    <>
      <div className="hm-eyebrow">{day} · {editing ? "edit event" : "new event"}</div>
      <h2 className="hm-h">{editing ? "Edit" : "Add"} <span className="ser" style={{fontFamily:"var(--font-serif)",fontStyle:"italic",fontWeight:400}}>{day}</span></h2>
      <div className="hm-section">
        <div className="field"><label>Title</label>
          <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Reel · studio tour pt 2" autoFocus/></div>
        <div className="field"><label>Time</label>
          <input value={time} onChange={e=>setTime(e.target.value)} placeholder="9:00, 14:00, all day, etc."/></div>
        <div className="field" style={{marginBottom:0}}>
          <label>Color</label>
          <div style={{display:"flex",gap:8}}>
            {["c1","c2","c3","c4","c5"].map(k => (
              <button key={k} type="button"
                onClick={()=>setColor(k)}
                style={{
                  width:32,height:32,borderRadius:8,
                  background:`var(--${k})`,
                  cursor:"pointer",
                  border: color===k ? "2px solid var(--ink)" : "2px solid transparent",
                }}/>
            ))}
          </div>
        </div>
      </div>
      <div className="hm-actions">
        {editing && <button className="btn" onClick={remove} style={{color:"#c0392b"}}>Delete</button>}
        <button className="btn" style={{marginLeft: editing ? 0 : "auto"}} onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" style={{marginLeft: editing ? "auto" : 0}} disabled={!title.trim()} onClick={save}>
          {editing ? "Save" : "Add"} <IconArrow size={14}/>
        </button>
      </div>
    </>
  );
}

function LogIncomeModal({ ctx, onClose }) {
  const { update } = ctx;
  const [source, setSource] = uS("");
  const [amount, setAmount] = uS("");
  const save = () => {
    const n = Number(amount);
    if (!source.trim() || !Number.isFinite(n) || n <= 0) return;
    update(s => {
      const existing = s.income.sources.find(x => x.k.toLowerCase() === source.trim().toLowerCase());
      const palette = ["var(--c1)","var(--c2)","var(--c3)","var(--c4)","var(--c5)"];
      const sources = existing
        ? s.income.sources.map(x => x.k === existing.k ? { ...x, v: x.v + n } : x)
        : [...s.income.sources, { k: source.trim(), v: n, c: palette[s.income.sources.length % palette.length] }];
      return { income: { ...s.income, mtd: (s.income.mtd || 0) + n, sources } };
    });
    onClose();
  };
  return (
    <>
      <div className="hm-eyebrow">Log income</div>
      <h2 className="hm-h">Add to <span className="ser" style={{fontFamily:"var(--font-serif)",fontStyle:"italic",fontWeight:400}}>this month</span></h2>
      <div className="hm-section">
        <div className="field"><label>Source</label>
          <input value={source} onChange={e=>setSource(e.target.value)} placeholder="e.g. Course sales, Tips, Patreon" autoFocus/></div>
        <div className="field"><label>Amount ({getHaloCurrency()})</label>
          <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="500"/></div>
      </div>
      <div className="hm-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" style={{marginLeft:"auto"}} disabled={!source.trim() || !Number(amount)} onClick={save}>Log it <IconArrow size={14}/></button>
      </div>
    </>
  );
}

function EditGoalModal({ ctx, onClose }) {
  const { store, update } = ctx;
  const [label, setLabel] = uS(store.user?.goal || "");
  const [current, setCurrent] = uS(String(store.goalCurrent ?? 68420));
  const [target, setTarget] = uS(String(store.goalTarget ?? 100000));
  const save = () => {
    update(s => ({
      user: { ...s.user, goal: label.trim() || s.user?.goal },
      goalCurrent: Number(current) || 0,
      goalTarget: Number(target) || 1,
    }));
    onClose();
  };
  return (
    <>
      <div className="hm-eyebrow">Goal · 12 month horizon</div>
      <h2 className="hm-h">Edit <span className="ser" style={{fontFamily:"var(--font-serif)",fontStyle:"italic",fontWeight:400}}>north star</span></h2>
      <div className="hm-section">
        <div className="field"><label>Goal</label>
          <input value={label} onChange={e=>setLabel(e.target.value)} placeholder="e.g. 100k followers, $100k revenue, ship a course"/></div>
        <div className="field"><label>Current progress</label>
          <input type="number" value={current} onChange={e=>setCurrent(e.target.value)}/></div>
        <div className="field"><label>Target</label>
          <input type="number" value={target} onChange={e=>setTarget(e.target.value)}/></div>
      </div>
      <div className="hm-actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" style={{marginLeft:"auto"}} onClick={save}>Save <IconArrow size={14}/></button>
      </div>
    </>
  );
}

window.Dashboard = Dashboard;
