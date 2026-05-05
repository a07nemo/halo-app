// Live demo — interactive product preview
function Demo() {
  const [tab, setTab] = React.useState("home");
  const [todos, setTodos] = React.useState([
    { id: 1, label: "Record studio tour b-roll", when: "9:00", done: true },
    { id: 2, label: "Reply to Notion sponsorship email", when: "11:30", done: true },
    { id: 3, label: "Edit Tuesday's reel", when: "14:00", done: false },
    { id: 4, label: "Schedule newsletter draft", when: "16:00", done: false },
    { id: 5, label: "Pitch 2 podcast guests", when: "17:30", done: false },
  ]);
  const [composing, setComposing] = React.useState("");
  const [aiTyping, setAiTyping] = React.useState(false);

  const toggleTodo = (id) => {
    setTodos(t => t.map(x => x.id === id ? {...x, done: !x.done} : x));
  };

  const askAI = () => {
    if (!composing.trim()) return;
    setAiTyping(true);
    setTimeout(() => { setAiTyping(false); setComposing(""); }, 1400);
  };

  return (
    <section id="demo" className="sec" style={{paddingTop:0}}>
      <div className="shell">
        <div className="sec-eyebrow">03 — see it move</div>
        <h2 className="sec-title">A workspace where <span className="serif">Halo runs the show</span>.</h2>
        <p className="sec-sub">
          Click around — it's a real workspace. Halo's already drafted your todos, queued posts, and prepped a reply. Imagine your whole creator life this calm.
        </p>

        <div className="demo-shell">
          <div className="demo-window">
            <div className="demo-tabs">
              <span className="tlight"/><span className="tlight"/><span className="tlight"/>
              <div className="demo-url">halo.app — your-handle's workspace</div>
              <div style={{width:64}}/>
            </div>
            <div className="demo-body">
              <aside className="demo-side">
                <div className="side-user">
                  <div className="av">M</div>
                  <div>
                    <div className="name">Mira Solis</div>
                    <div className="h">@mira · creator</div>
                  </div>
                </div>
                <div className="side-nav">
                  <NavItem icon={<IconHome size={16}/>} label="Today" id="home" tab={tab} setTab={setTab}/>
                  <NavItem icon={<IconSpark size={16}/>} label="Ideas" id="ideas" tab={tab} setTab={setTab} badge="12"/>
                  <NavItem icon={<IconCal size={16}/>} label="Calendar" id="cal" tab={tab} setTab={setTab}/>
                  <NavItem icon={<IconChart size={16}/>} label="Analytics" id="stats" tab={tab} setTab={setTab}/>
                </div>
                <div className="side-section-h">Money</div>
                <div className="side-nav">
                  <NavItem icon={<IconHandshake size={16}/>} label="Deals" id="deals" tab={tab} setTab={setTab} badge="3"/>
                  <NavItem icon={<IconCash size={16}/>} label="Income" id="inc" tab={tab} setTab={setTab}/>
                </div>
                <div className="side-section-h">More</div>
                <div className="side-nav">
                  <NavItem icon={<IconUsers size={16}/>} label="Fans" id="fans" tab={tab} setTab={setTab}/>
                  <NavItem icon={<IconTarget size={16}/>} label="Goals" id="goals" tab={tab} setTab={setTab}/>
                  <NavItem icon={<IconSettings size={16}/>} label="Settings" id="set" tab={tab} setTab={setTab}/>
                </div>
              </aside>

              <main className="demo-main">
                <DemoMain tab={tab}/>
              </main>

              <aside className="demo-aside">
                <div className="aside-h">Today, Tue · May 5</div>
                <div>
                  {todos.map(t => (
                    <div key={t.id} className={`todo-row ${t.done?"done":""}`}>
                      <div className={`todo-check ${t.done?"done":""}`} onClick={()=>toggleTodo(t.id)}>
                        {t.done && <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3 8.5l3 3L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <div className="label">{t.label}</div>
                      <div className="when">{t.when}</div>
                    </div>
                  ))}
                </div>
                <div className="composer">
                  <div className="aside-h" style={{margin:0,marginBottom:6,display:"flex",alignItems:"center",gap:6}}>
                    <span style={{width:14,height:14,borderRadius:"50%",background:"var(--c1)",display:"inline-block"}}/>
                    Halo is listening
                  </div>
                  <textarea
                    value={composing}
                    onChange={e=>setComposing(e.target.value)}
                    placeholder={aiTyping ? "thinking…" : "give me 3 hooks for my studio tour reel"}
                    onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();askAI();}}}
                  />
                  <div className="composer-bar">
                    <button className="icon-btn" title="Attach"><IconImg size={14}/></button>
                    <button className="icon-btn" title="Link"><IconLink size={14}/></button>
                    <button className="icon-btn" title="Tag"><IconHash size={14}/></button>
                    <button className="send" onClick={askAI}>{aiTyping ? "…" : "Send"}</button>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function NavItem({ icon, label, id, tab, setTab, badge }) {
  return (
    <div className={`item ${tab===id?"active":""}`} onClick={()=>setTab(id)}>
      <span className="ico">{icon}</span>
      {label}
      {badge && <span className="badge">{badge}</span>}
    </div>
  );
}

function DemoMain({ tab }) {
  return (
    <>
      <div className="main-h">
        <div>
          <div className="main-title">{TabMeta[tab]?.title || "Today"}</div>
          <div className="main-sub">{TabMeta[tab]?.sub || "Tuesday · May 5"}</div>
        </div>
        <div className="main-actions">
          <button className="chip active">Week</button>
          <button className="chip">Month</button>
          <button className="chip">All time</button>
        </div>
      </div>

      <div className="kpi-grid">
        <Kpi lbl="Views (7d)" v="248k" delta="+18%" sparkColor="var(--c1)"/>
        <Kpi lbl="Followers" v="68,420" delta="+612" sparkColor="var(--c4)"/>
        <Kpi lbl="Revenue (mo)" v="$12.4k" delta="+28%" sparkColor="var(--c5)"/>
      </div>

      <div className="aside-h" style={{marginBottom:10}}>Recent posts</div>
      {[
        {t:"5 things I wish I knew before going full-time", s:"YouTube · 2d ago", v:"42.1k views", c:"linear-gradient(135deg,var(--c1),var(--c2))"},
        {t:"My exact morning routine (it's boring)", s:"TikTok · 4d ago", v:"180k plays", c:"linear-gradient(135deg,var(--c3),var(--c4))"},
        {t:"On burnout & boundaries — newsletter", s:"Substack · 1w ago", v:"3.4k opens", c:"linear-gradient(135deg,var(--c5),var(--c6))"},
      ].map((p,i)=>(
        <div key={i} className="feed-card">
          <div className="thumb" style={{background:p.c}}/>
          <div className="meta">
            <div className="t">{p.t}</div>
            <div className="s">{p.s}</div>
          </div>
          <div className="stat">{p.v}</div>
        </div>
      ))}
    </>
  );
}

const TabMeta = {
  home:   { title: "Good morning, Mira ✦", sub: "You have 3 things on deck today" },
  ideas:  { title: "Ideas", sub: "12 unsorted · 4 in pipeline" },
  cal:    { title: "Calendar", sub: "Week of May 5" },
  stats:  { title: "Analytics", sub: "Last 7 days" },
  deals:  { title: "Deal pipeline", sub: "$11,400 in motion" },
  inc:    { title: "Income", sub: "April · $12,480" },
  fans:   { title: "Audience CRM", sub: "1,204 contacts" },
  goals:  { title: "Goals", sub: "On track for Q2" },
  set:    { title: "Settings", sub: "Connected accounts" },
};

function Kpi({ lbl, v, delta, sparkColor }) {
  const pts = "0,18 8,12 16,15 24,8 32,11 40,4 48,7";
  return (
    <div className="kpi">
      <div className="lbl">{lbl}</div>
      <div className="v">{v}<span className="delta up">{delta}</span></div>
      <svg className="spark" width="50" height="22" viewBox="0 0 50 22">
        <polyline points={pts} fill="none" stroke={sparkColor} strokeWidth="1.6" strokeLinecap="round"/>
      </svg>
    </div>
  );
}

window.Demo = Demo;
