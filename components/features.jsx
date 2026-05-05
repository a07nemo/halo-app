// Features grid
function Features() {
  return (
    <section id="features" className="sec">
      <div className="shell">
        <div className="sec-eyebrow">02 — what's inside</div>
        <h2 className="sec-title">
          Eight jobs Halo does <span className="serif">while you sleep</span>.
        </h2>
        <p className="sec-sub">
          She's not a dashboard — she's a coworker. Here's what's on her job description, and how she shows up for each part of your creator life.
        </p>

        <div className="feat-grid">
          <FeatCard span={6} accent="var(--c1)" name="01 — Capture" icon={<IconSpark size={20}/>}
            h="Catch every idea the moment it sparks."
            p="Voice notes, text, links, screenshots — toss anything into Halo and it gets tagged, sorted, and pulled into your content pipeline automatically.">
            <div className="feat-art">
              <div className="idea-pill"><span className="dot"/>POV: morning gym routine reel</div>
              <div className="idea-pill"><span className="dot" style={{background:"var(--c4)"}}/>Newsletter — what no one tells you about brand deals</div>
              <div className="idea-pill"><span className="dot" style={{background:"var(--c5)"}}/>Tweet thread on creator burnout</div>
            </div>
          </FeatCard>

          <FeatCard span={6} accent="var(--c4)" name="02 — Schedule" icon={<IconCal size={20}/>}
            h="One calendar. Every platform."
            p="Drag, drop, queue. Halo cross-posts to IG, TikTok, YouTube, X, LinkedIn & Substack — with platform-specific formatting handled for you.">
            <div className="feat-art">
              <div className="cal-row">
                {["M","T","W","T","F","S","S"].map((d,i)=>(
                  <div key={i} className={`cal-day ${i===1?"has-post p1":""} ${i===3?"has-post p2":""} ${i===5?"has-post p3":""}`}>{d}</div>
                ))}
              </div>
              <div style={{display:"flex",gap:8,marginTop:10,flexWrap:"wrap"}}>
                <span className="pill pill-blue" style={{padding:"4px 10px"}}>● TikTok</span>
                <span className="pill pill-green" style={{padding:"4px 10px"}}>● Reel</span>
                <span className="pill pill-yellow" style={{padding:"4px 10px"}}>● Newsletter</span>
              </div>
            </div>
          </FeatCard>

          <FeatCard span={4} accent="var(--c3)" name="03 — Analytics" icon={<IconChart size={20}/>}
            h="Every metric, in one chart."
            p="See what actually moved the needle this week.">
            <div className="feat-art">
              <div className="bars">
                {[40,62,28,80,55,90,72].map((h,i)=>(
                  <div key={i} className="bar" style={{height:`${h}%`,animationDelay:`${i*.08}s`}}/>
                ))}
              </div>
            </div>
          </FeatCard>

          <FeatCard span={4} accent="var(--c2)" name="04 — Deals" icon={<IconHandshake size={20}/>}
            h="A pipeline for sponsorships."
            p="From cold pitch to wire transfer, never lose a deal in your inbox.">
            <div className="feat-art">
              {[
                {n:"Notion",c:"linear-gradient(135deg,#000,#444)",p:"Negotiating",k:"pill-yellow"},
                {n:"Figma",c:"linear-gradient(135deg,#FF7262,#A259FF)",p:"Signed",k:"pill-green"},
                {n:"Linear",c:"linear-gradient(135deg,#5E6AD2,#26298A)",p:"Pitched",k:"pill-blue"},
              ].map((d,i)=>(
                <div key={i} className="deal-row">
                  <div className="logo" style={{background:d.c}}>{d.n[0]}</div>
                  <div className="name">{d.n}</div>
                  <div className={`pill ${d.k}`}>{d.p}</div>
                </div>
              ))}
            </div>
          </FeatCard>

          <FeatCard span={4} accent="var(--c5)" name="05 — Income" icon={<IconCash size={20}/>}
            h="Money in, on autopilot."
            p="Auto-invoicing, tax set-aside, multi-currency. You make. We track.">
            <div className="feat-art">
              <div className="income-num">$12,480</div>
              <div style={{fontSize:13,color:"var(--ink-3)",marginTop:6}}>April · across 7 streams</div>
              <div style={{display:"flex",gap:4,marginTop:10,height:6,borderRadius:100,overflow:"hidden"}}>
                <div style={{flex:5,background:"var(--c1)"}}/>
                <div style={{flex:3,background:"var(--c4)"}}/>
                <div style={{flex:2,background:"var(--c5)"}}/>
                <div style={{flex:1.5,background:"var(--c2)"}}/>
              </div>
            </div>
          </FeatCard>

          <FeatCard span={8} accent="var(--c4)" name="06 — AI Assistant" icon={<IconAi size={20}/>} tall
            h="A co-writer that actually sounds like you."
            p="Halo learns your voice from your past posts. Ask for hooks, captions, replies, or whole drafts — and they come back ready to ship, not generic AI mush.">
            <div className="feat-art" style={{gap:10}}>
              <div className="ai-bubble you">draft a caption for the studio tour reel</div>
              <div className="ai-bubble bot">
                here are 3 hooks in your voice — punchy, slightly self-deprecating:<br/><br/>
                1. "this room produces 80% of my income (and 100% of my back pain)"<br/>
                2. "the studio tour you didn't ask for"<br/>
                3. "everything in here cost less than my last vacation. yes really."<span className="ai-cursor"/>
              </div>
            </div>
          </FeatCard>

          <FeatCard span={4} accent="var(--c1)" name="07 — Audience CRM" icon={<IconUsers size={20}/>}
            h="Your superfans, remembered."
            p="Top commenters, repeat buyers, podcast guests — Halo keeps a contact card for everyone who matters.">
            <div className="feat-art">
              {[
                {n:"Maya",l:"sent DM · 2h ago"},
                {n:"Jordan",l:"bought course · this wk"},
                {n:"Priya",l:"podcast pitch sent"},
              ].map((p,i)=>(
                <div key={i} className="crm-row">
                  <div className="av">{p.n[0]}</div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:600}}>{p.n}</div>
                    <div style={{fontSize:11,color:"var(--ink-3)",fontFamily:"var(--font-mono)"}}>{p.l}</div>
                  </div>
                </div>
              ))}
            </div>
          </FeatCard>

          <FeatCard span={12} accent="var(--c5)" name="08 — Goals" icon={<IconTarget size={20}/>}
            h="Big audacious goals — broken into Tuesday-sized actions."
            p="Set a yearly goal (10k subs, $100k revenue, ship a course). Halo reverse-engineers the weekly habits and shows you a single number every morning.">
            <div className="feat-art" style={{gap:14,flexDirection:"row",flexWrap:"wrap"}}>
              <GoalRow label="100k YouTube subs" val="68,420" pct={0.68} c="var(--c1)"/>
              <GoalRow label="$100k revenue" val="$48,200" pct={0.48} c="var(--c4)"/>
              <GoalRow label="Course launch" val="11/14 tasks" pct={0.78} c="var(--c5)"/>
            </div>
          </FeatCard>
        </div>
      </div>
    </section>
  );
}

function FeatCard({ span, accent, name, icon, h, p, tall, children }) {
  return (
    <div className={`feat-card span-${span} ${tall?"tall":""}`}>
      <div className="feat-icon" style={{background: accent}}>{icon}</div>
      <div className="feat-name">{name}</div>
      <div className="feat-h">{h}</div>
      <div className="feat-p">{p}</div>
      {children}
    </div>
  );
}

function GoalRow({ label, val, pct, c }) {
  return (
    <div style={{flex:"1 1 240px"}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:6}}>
        <span style={{fontWeight:600}}>{label}</span>
        <span style={{color:"var(--ink-3)",fontFamily:"var(--font-mono)",fontSize:12}}>{val}</span>
      </div>
      <div className="goal-bar">
        <div className="fill" style={{"--pct":pct, background:`linear-gradient(90deg, ${c}, var(--c3))`}}/>
      </div>
    </div>
  );
}

window.Features = Features;
