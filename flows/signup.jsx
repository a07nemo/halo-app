// Sign up / Hire Halo flow — mix of chat personality + form data
const { useState: useStateSU, useEffect: useEffectSU } = React;

function SignupFlow({ onDone, onSignin, onBack }) {
  const [step, setStep] = useStateSU(0);
  const [submitting, setSubmitting] = useStateSU(false);
  const [submitError, setSubmitError] = useStateSU(null);
  const [googleConfigured, setGoogleConfigured] = useStateSU(false);
  const [data, setData] = useStateSU({
    name: "", email: "", password: "",
    handle: "", creatorType: "", niche: "",
    platforms: [], vibe: "",
    theme: "sunrise", goal: "",
    voiceSample: "",
  });

  useEffectSU(() => {
    fetch("/api/oauth/status", { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(b => setGoogleConfigured(!!b?.connections?.google?.configured))
      .catch(()=>{});
  }, []);

  const set = (k, v) => setData(d => ({...d, [k]: v}));
  const next = () => setStep(s => Math.min(s+1, STEPS.length-1));
  const back = () => step === 0 ? onBack?.() : setStep(s => s-1);

  const submitSignup = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(body.error || "Could not create your account.");
        if (res.status === 409) setStep(0); // email exists → back to step 1
        return;
      }
      onDone(body.user);
    } catch (e) {
      setSubmitError("Network error — is the server running?");
    } finally {
      setSubmitting(false);
    }
  };

  useEffectSU(() => {
    document.documentElement.setAttribute("data-theme", data.theme);
  }, [data.theme]);

  const STEPS = [
    {
      eyebrow: "step 1 of 9 · the basics",
      coach: <>Hi! I'm <span className="ser">Halo</span>. Before I take over your creator life — what should I call you?</>,
      content: (
        <>
          <h2 className="step-h">Let's start with <span className="ser">you</span>.</h2>
          <p className="step-sub">Your name and email. Standard stuff. I'll take it from here.</p>
          <div className="field">
            <label>Your name</label>
            <input value={data.name} onChange={e=>set("name",e.target.value)} placeholder="e.g. Mira Solis" autoFocus/>
          </div>
          <div className="field">
            <label>Email</label>
            <input value={data.email} onChange={e=>set("email",e.target.value)} placeholder="you@you.com" type="email"/>
          </div>
          <div className="field">
            <label>Password</label>
            <input value={data.password} onChange={e=>set("password",e.target.value)} type="password" placeholder="at least 8 chars"/>
            <span className="hint">no special characters required. it's 2026.</span>
          </div>
        </>
      ),
      canNext: () => data.name && data.email && data.password.length >= 8
    },
    {
      eyebrow: "step 2 of 9 · the handle",
      coach: <>Nice to meet you, <span className="ser">{data.name.split(" ")[0] || "friend"}</span>. What handle do you go by online?</>,
      content: (
        <>
          <h2 className="step-h">What's your <span className="ser">@</span>?</h2>
          <p className="step-sub">I'll use this to find your past content and tune myself to your voice.</p>
          <div className="field">
            <label>Your handle</label>
            <input value={data.handle} onChange={e=>set("handle",e.target.value.replace(/^@/,""))} placeholder="@yourname" autoFocus/>
            <span className="hint">we'll match across platforms when you connect them.</span>
          </div>
        </>
      ),
      canNext: () => data.handle.length >= 2
    },
    {
      eyebrow: "step 3 of 9 · what kind of creator",
      coach: <>I tune myself differently for different creators. <span className="ser">What's your beat?</span></>,
      content: (
        <>
          <h2 className="step-h">What kind of creator are you?</h2>
          <p className="step-sub">Pick the one that fits best. I'll specialize for it.</p>
          <div className="opt-grid cols-2">
            {[
              {k:"yt-long", emoji:"🎬", t:"Long-form video", d:"YouTube, podcasts, deep dives"},
              {k:"short", emoji:"⚡️", t:"Short-form", d:"TikTok, Reels, Shorts"},
              {k:"writer", emoji:"✍️", t:"Writer", d:"Newsletter, blog, threads"},
              {k:"educator", emoji:"📚", t:"Educator", d:"Courses, workshops, tutorials"},
              {k:"lifestyle", emoji:"🌿", t:"Lifestyle / IG", d:"Photo, daily life, aesthetics"},
              {k:"multi", emoji:"🎭", t:"Multi-hyphenate", d:"All of the above, honestly"},
            ].map(o => (
              <button key={o.k} className={`opt-card ${data.creatorType===o.k?"on":""}`} onClick={()=>set("creatorType",o.k)}>
                <span className="opt-emoji">{o.emoji}</span>
                <span className="opt-title">{o.t}</span>
                <span className="opt-desc">{o.d}</span>
              </button>
            ))}
          </div>
        </>
      ),
      canNext: () => !!data.creatorType
    },
    {
      eyebrow: "step 4 of 9 · the niche",
      coach: <>Got it. Now — <span className="ser">what's it about?</span> One sentence.</>,
      content: (
        <>
          <h2 className="step-h">Your niche, in your words.</h2>
          <p className="step-sub">No buzzwords. Just describe what you make like you'd tell a friend.</p>
          <div className="field">
            <label>What you create about</label>
            <textarea value={data.niche} onChange={e=>set("niche",e.target.value)} rows="3" placeholder="e.g. I make videos about home studios for self-taught musicians" autoFocus/>
            <span className="hint">I'll use this to suggest hooks, draft captions, and pitch you to the right brands.</span>
          </div>
        </>
      ),
      canNext: () => data.niche.length >= 10
    },
    {
      eyebrow: "step 5 of 9 · pick my vibe",
      coach: <>Now the fun part — <span className="ser">how should I sound</span> when I talk to you?</>,
      content: (
        <>
          <h2 className="step-h">Pick my <span className="ser">vibe</span>.</h2>
          <p className="step-sub">You can change this any time. I won't take it personally. (mostly.)</p>
          <div className="vibe-grid">
            {[
              {k:"sassy", emoji:"💅", n:"Sassy bestie", q:"hooks are mid. let me rewrite — give me a sec"},
              {k:"gentle", emoji:"🌸", n:"Gentle coach", q:"that's a beautiful idea. let's give it room to breathe."},
              {k:"hype", emoji:"🚀", n:"Hype manager", q:"OKAY this is a banger. POSTING IT. immediately."},
              {k:"professional", emoji:"📋", n:"Pro chief-of-staff", q:"Ready when you are. Three drafts and one decision needed."},
            ].map(v => (
              <button key={v.k} className={`vibe-card ${data.vibe===v.k?"on":""}`} onClick={()=>set("vibe",v.k)}>
                <div className="v-name"><span className="v-emoji">{v.emoji}</span>{v.n}</div>
                <div className="v-quote">"{v.q}"</div>
              </button>
            ))}
          </div>
        </>
      ),
      canNext: () => !!data.vibe
    },
    {
      eyebrow: "step 6 of 9 · pick a color",
      coach: <>And what should our home <span className="ser">feel like</span>? Pick a palette.</>,
      content: (
        <>
          <h2 className="step-h">Pick a <span className="ser">palette</span>.</h2>
          <p className="step-sub">Sets the mood for your dashboard. Easy to change later.</p>
          <div className="theme-row">
            {[
              {k:"sunrise", n:"Sunrise", g:"linear-gradient(135deg,#FF6B3D,#E94CC8,#FFB13C)"},
              {k:"midnight", n:"Midnight", g:"linear-gradient(135deg,#0E0B1A,#6B5BFF,#FF6BD9)"},
              {k:"meadow", n:"Meadow", g:"linear-gradient(135deg,#2BC48A,#F8C44A,#4FB6E3)"},
              {k:"bubblegum", n:"Bubblegum", g:"linear-gradient(135deg,#FF4D9D,#FFB13C,#B14CFF)"},
            ].map(t => (
              <button key={t.k} className={`theme-swatch ${data.theme===t.k?"on":""}`} onClick={()=>set("theme",t.k)}>
                <div className="theme-orb" style={{background: t.g}}/>
                <div className="theme-name">{t.n}</div>
              </button>
            ))}
          </div>
        </>
      ),
      canNext: () => !!data.theme
    },
    {
      eyebrow: "step 7 of 9 · your platforms",
      coach: <>Where do you post? <span className="ser">Pick all that apply</span> — I'll tune myself for those formats.</>,
      content: (
        <>
          <h2 className="step-h">Pick your <span className="ser">platforms</span>.</h2>
          <p className="step-sub">Select the ones you create on. (Real account-syncing is on the roadmap — for now this just helps me give better-tailored advice.)</p>
          <div className="plat-grid">
            {[
              {k:"ig", n:"Instagram", h:"Reels, stories, DMs", c:"linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)", l:"IG"},
              {k:"tt", n:"TikTok", h:"Videos & analytics", c:"linear-gradient(135deg,#000,#FF0050,#00F2EA)", l:"TT"},
              {k:"yt", n:"YouTube", h:"Long-form & Shorts", c:"linear-gradient(135deg,#FF0000,#CC0000)", l:"YT"},
              {k:"x", n:"X / Twitter", h:"Posts & replies", c:"linear-gradient(135deg,#000,#444)", l:"X"},
              {k:"li", n:"LinkedIn", h:"Posts & DMs", c:"linear-gradient(135deg,#0A66C2,#004182)", l:"in"},
              {k:"sb", n:"Substack", h:"Newsletter & subs", c:"linear-gradient(135deg,#FF6719,#E55100)", l:"S"},
            ].map(p => {
              const on = data.platforms.includes(p.k);
              return (
                <button key={p.k} className={`plat-card ${on?"connected":""}`}
                  onClick={()=>set("platforms", on ? data.platforms.filter(x=>x!==p.k) : [...data.platforms, p.k])}>
                  <div className="plat-logo" style={{background: p.c}}>{p.l}</div>
                  <div className="plat-name">
                    <div className="n">{p.n}</div>
                    <div className="h">{p.h}</div>
                  </div>
                  <div className="plat-status">{on ? "✓ Selected" : "Select"}</div>
                </button>
              );
            })}
          </div>
        </>
      ),
      canNext: () => data.platforms.length >= 1
    },
    {
      eyebrow: "step 8 of 9 · learn your voice",
      coach: <>Paste me a few of your <span className="ser">favorite posts</span>. I'll mirror your voice from there.</>,
      content: (
        <>
          <h2 className="step-h">Train me on your <span className="ser">voice</span>.</h2>
          <p className="step-sub">Paste 2–5 of your best captions, threads, or newsletter intros — anything that sounds like you. I'll use them as a reference whenever I draft.</p>
          <div className="field">
            <label>Voice samples</label>
            <textarea
              value={data.voiceSample}
              onChange={e=>set("voiceSample", e.target.value)}
              rows="8"
              placeholder={"Paste a few real posts here, separated by blank lines.\n\nExample:\nthe thing nobody tells you about home studios is...\n\n6 months in, here's everything I got wrong..."}
            />
            <span className="hint">{data.voiceSample.length} characters · skip if you'd rather train me later from Settings.</span>
          </div>
        </>
      ),
      canNext: () => true
    },
    {
      eyebrow: "step 9 of 9 · the goal",
      coach: <>Last big thing — <span className="ser">what are we chasing</span> together?</>,
      content: (
        <>
          <h2 className="step-h">Set your <span className="ser">north star</span>.</h2>
          <p className="step-sub">One big goal for the next 12 months. I'll reverse-engineer it into Tuesday-sized steps.</p>
          <div className="opt-grid cols-2">
            {[
              {k:"100k", emoji:"🎯", t:"100k followers", d:"Cross-platform growth"},
              {k:"100k$", emoji:"💰", t:"$100k revenue", d:"Diversified income"},
              {k:"course", emoji:"📚", t:"Launch a course", d:"Or product, or book"},
              {k:"daily", emoji:"📅", t:"Post daily, sustainably", d:"Without burnout"},
            ].map(o => (
              <button key={o.k} className={`opt-card ${data.goal===o.k?"on":""}`} onClick={()=>set("goal",o.k)}>
                <span className="opt-emoji">{o.emoji}</span>
                <span className="opt-title">{o.t}</span>
                <span className="opt-desc">{o.d}</span>
              </button>
            ))}
          </div>
          <button className="btn-skip" onClick={()=>{set("goal","other"); next();}}>I'll set it later →</button>
        </>
      ),
      canNext: () => !!data.goal
    },
  ];

  const cur = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="signup">
      <div className="signup-left">
        <div className="brand"><div className="brand-mark"/>Halo</div>
        <div className="halo-coach">
          <div className="coach-portrait"><HaloFace/></div>
          <div className="coach-bubble" key={step}>
            <div className="from">Halo · just now</div>
            {cur.coach}
          </div>
        </div>
        <div>
          <div className="coach-progress">
            {STEPS.map((_, i) => (
              <div key={i} className={`dot ${i<step?"done":""} ${i===step?"now":""}`}/>
            ))}
          </div>
          <div style={{fontSize:12, color:"var(--ink-3)", marginTop:10, fontFamily:"var(--font-mono)"}}>
            {step+1} of {STEPS.length}
          </div>
        </div>
      </div>
      <div className="signup-right">
        <div className="step-eyebrow">{cur.eyebrow}</div>
        {cur.content}
        {submitError && (
          <div style={{marginTop:12, padding:"10px 14px", background:"rgba(255,80,80,.08)", border:"1px solid rgba(255,80,80,.25)", borderRadius:10, color:"#c0392b", fontSize:13}}>
            {submitError}
          </div>
        )}
        <div className="step-actions">
          <button className="btn-back" onClick={back} disabled={submitting}>← Back</button>
          <button
            className="btn btn-pill"
            disabled={!cur.canNext() || submitting}
            style={{opacity: (cur.canNext() && !submitting)?1:.4, cursor: (cur.canNext() && !submitting)?"pointer":"not-allowed"}}
            onClick={() => isLast ? submitSignup() : next()}
          >
            {isLast ? (submitting ? "Creating your space…" : "Take me in ✦") : "Continue"} <IconArrow size={16}/>
          </button>
          {step === 0 && (
            <span style={{marginLeft:"auto", fontSize:13, color:"var(--ink-3)"}}>
              Already have an account? <a onClick={onSignin} style={{color:"var(--ink)", fontWeight:600, cursor:"pointer", textDecoration:"underline", textUnderlineOffset:3}}>Sign in</a>
            </span>
          )}
        </div>
        {step === 0 && googleConfigured && (
          <>
            <div style={{margin:"24px 0 12px", textAlign:"center", color:"var(--ink-3)", fontSize:12, fontFamily:"var(--font-mono)", textTransform:"uppercase", letterSpacing:".1em"}}>or</div>
            <button
              type="button"
              className="btn"
              style={{width:"100%", justifyContent:"center", display:"flex", alignItems:"center", gap:10}}
              onClick={()=>{ window.location.href = "/api/oauth/google/start"; }}
            >
              <SignupGoogleGlyph/> Continue with Google · skip the form
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function SignupGoogleGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.62z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z"/>
      <path fill="#FBBC05" d="M3.97 10.71A5.41 5.41 0 0 1 3.68 9c0-.59.1-1.17.29-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l3.01-2.33z"/>
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/>
    </svg>
  );
}

window.SignupFlow = SignupFlow;
