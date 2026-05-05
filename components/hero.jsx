// Hero — Halo as a female AI manager persona
function Hero({ heroAnim }) {
  return (
    <section className="hero">
      <div className="shell">
        <div className="hero-grid">
          <div>
            <div className="eyebrow fade-up d1">
              <span className="dot">✦</span>
              <span>meet your new manager — she works for ~$0.60/hr</span>
            </div>
            <h1 className="hero-title fade-up d2">
              Hi, I'm <span className="serif">Halo</span>.<br/>
              I run the <span className="underline-ish">boring half</span><br/>
              of your <span className="serif">creator life</span>.
            </h1>
            <p className="hero-sub fade-up d3">
              I'm an AI manager built for creators. I capture your ideas, schedule your posts,
              negotiate brand deals, chase invoices, and remember every superfan's name —
              so you can just make stuff. We start at "hi."
            </p>
            <div className="hero-ctas fade-up d4">
              <button className="btn btn-pill" onClick={()=>window.location.href="Halo App.html"}>Hire Halo — free <IconArrow size={16}/></button>
              <button className="btn" onClick={()=>window.location.href="Halo App.html#signin"}><IconPlay size={14}/> Sign in</button>
            </div>
            <div className="hero-meta fade-up d5">
              <div className="avatar-stack">
                {[
                  "linear-gradient(135deg,#FF6B3D,#E94CC8)",
                  "linear-gradient(135deg,#6B5BFF,#2BC4A8)",
                  "linear-gradient(135deg,#FFB13C,#FF6B3D)",
                  "linear-gradient(135deg,#E94CC8,#6B5BFF)",
                  "linear-gradient(135deg,#2BC4A8,#F8E16C)"
                ].map((bg,i) => (
                  <div key={i} className="av" style={{background: bg}}/>
                ))}
              </div>
              <span>She's already managing <strong style={{color:"var(--ink)"}}>12,400+ creators</strong> across IG, YT, TikTok, Substack & more</span>
            </div>
          </div>

          <div className={`hero-visual ${heroAnim}`}>
            <HaloPersona variant={heroAnim}/>
          </div>
        </div>
      </div>
    </section>
  );
}

// Animated SVG portrait of Halo + chat bubbles around her
function HaloPersona({ variant }) {
  const messages = [
    { side: "left", top: "8%",  delay: 0,   text: "morning ✦ I drafted 3 hooks for the studio reel — pick a fave?", from: "Halo" },
    { side: "right", top: "26%", delay: 1.5, text: "👀 ok let's see them", from: "you", small: true },
    { side: "left", top: "46%", delay: 3,   text: "Notion replied — they'll do $4.2k. I countered at $5k.", from: "Halo" },
    { side: "right", top: "68%", delay: 4.5, text: "you're a wizard", from: "you", small: true },
    { side: "left", top: "80%", delay: 6,   text: "reminder: edit Tuesday's reel by 2pm. don't let me down 💅", from: "Halo" },
  ];

  return (
    <>
      <div className="blob blob-a"/>
      <div className="blob blob-b"/>
      <div className="blob blob-c"/>

      <div className="halo-stage">
        <div className="halo-portrait">
          <HaloFace/>
          <div className="halo-ring"/>
          <div className="halo-glow"/>
          <div className="halo-name-tag">
            <span className="status-dot"/>
            <span>Halo · online</span>
          </div>
        </div>

        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.side} ${m.small?"small":""}`}
               style={{top: m.top, animationDelay: `${m.delay}s`}}>
            {!m.small && <div className="bubble-from">{m.from}</div>}
            <div className="bubble-text">{m.text}</div>
          </div>
        ))}

        <div className="float-icon fi-1" style={{animationDelay:"0s"}}>
          <div className="fi-inner" style={{background:"var(--c1)"}}><IconSpark size={14}/></div>
        </div>
        <div className="float-icon fi-2" style={{animationDelay:"1.2s"}}>
          <div className="fi-inner" style={{background:"var(--c4)"}}><IconCal size={14}/></div>
        </div>
        <div className="float-icon fi-3" style={{animationDelay:"2.4s"}}>
          <div className="fi-inner" style={{background:"var(--c5)"}}><IconCash size={14}/></div>
        </div>
      </div>
    </>
  );
}

// Stylized SVG portrait — abstract, friendly, not photorealistic
function HaloFace() {
  return (
    <svg className="halo-face-svg" viewBox="0 0 220 240" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--c1)"/>
          <stop offset="100%" stopColor="var(--c3)"/>
        </linearGradient>
        <linearGradient id="hairGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A1320"/>
          <stop offset="100%" stopColor="#3A2540"/>
        </linearGradient>
        <linearGradient id="skinGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5C8A8"/>
          <stop offset="100%" stopColor="#E8A684"/>
        </linearGradient>
        <radialGradient id="cheekGrad">
          <stop offset="0%" stopColor="#FF8AA8" stopOpacity="0.7"/>
          <stop offset="100%" stopColor="#FF8AA8" stopOpacity="0"/>
        </radialGradient>
      </defs>

      {/* circle backdrop */}
      <circle cx="110" cy="120" r="105" fill="url(#bgGrad)" opacity="0.18"/>

      {/* hair back */}
      <path d="M40 130 C 40 60, 80 30, 110 30 C 140 30, 180 60, 180 130 L 175 200 C 170 215, 155 220, 150 200 L 150 150 C 150 150, 145 165, 110 165 C 75 165, 70 150, 70 150 L 70 200 C 65 220, 50 215, 45 200 Z"
            fill="url(#hairGrad)"/>

      {/* face */}
      <ellipse cx="110" cy="125" rx="48" ry="58" fill="url(#skinGrad)"/>

      {/* neck */}
      <path d="M92 175 L 92 195 L 128 195 L 128 175 Z" fill="url(#skinGrad)"/>

      {/* hair front bangs */}
      <path d="M62 95 C 80 60, 140 60, 158 95 C 158 105, 145 95, 130 100 C 120 92, 95 92, 85 105 C 75 100, 62 105, 62 95 Z"
            fill="url(#hairGrad)"/>

      {/* cheeks */}
      <ellipse cx="82" cy="138" rx="11" ry="7" fill="url(#cheekGrad)"/>
      <ellipse cx="138" cy="138" rx="11" ry="7" fill="url(#cheekGrad)"/>

      {/* eyes — animated blinks */}
      <g className="eyes">
        <ellipse cx="92" cy="122" rx="3.5" ry="5" fill="#1A1320"/>
        <ellipse cx="128" cy="122" rx="3.5" ry="5" fill="#1A1320"/>
        <circle cx="93" cy="120" r="1.2" fill="white"/>
        <circle cx="129" cy="120" r="1.2" fill="white"/>
      </g>

      {/* eyebrows */}
      <path d="M84 110 Q 92 107 100 111" stroke="#1A1320" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <path d="M120 111 Q 128 107 136 110" stroke="#1A1320" strokeWidth="2" fill="none" strokeLinecap="round"/>

      {/* smile — gently animated */}
      <path className="mouth" d="M98 150 Q 110 158 122 150" stroke="#1A1320" strokeWidth="2.4" fill="none" strokeLinecap="round"/>

      {/* halo above head */}
      <ellipse cx="110" cy="38" rx="42" ry="8" fill="none" stroke="var(--c2)" strokeWidth="3" opacity="0.9"/>
      <ellipse cx="110" cy="38" rx="42" ry="8" fill="none" stroke="var(--c2)" strokeWidth="6" opacity="0.3"/>

      {/* sparkles */}
      <g className="sparkles">
        <path d="M170 70 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" fill="var(--c2)"/>
        <path d="M50 80 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z" fill="var(--c3)"/>
        <path d="M180 160 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z" fill="var(--c4)"/>
      </g>
    </svg>
  );
}

window.Hero = Hero;
window.HaloPersona = HaloPersona;
window.HaloFace = HaloFace;
