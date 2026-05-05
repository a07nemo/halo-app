// Top-level app
const { useState, useEffect } = React;

function App() {
  const [tweaks, setTweak] = useTweaks(window.__TWEAK_DEFAULTS);
  const [tweaksOpen, setTweaksOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", tweaks.theme);
  }, [tweaks.theme]);

  useEffect(() => {
    const onMsg = (e) => {
      if (e.data?.type === "__activate_edit_mode") setTweaksOpen(true);
      if (e.data?.type === "__deactivate_edit_mode") setTweaksOpen(false);
    };
    window.addEventListener("message", onMsg);
    window.parent.postMessage({type: "__edit_mode_available"}, "*");
    return () => window.removeEventListener("message", onMsg);
  }, []);

  return (
    <>
      <Nav/>
      <Hero heroAnim={tweaks.heroAnim}/>
      <Marquee/>
      <MeetHalo/>
      <Features/>
      <Demo/>
      <Social/>
      <Faq/>
      <Cta/>
      <HaloChat/>

      {tweaksOpen && (
        <TweaksPanel title="Tweaks" onClose={() => {
          setTweaksOpen(false);
          window.parent.postMessage({type: "__edit_mode_dismissed"}, "*");
        }}>
          <TweakSection title="Color theme">
            <TweakRadio
              value={tweaks.theme}
              onChange={v => setTweak("theme", v)}
              options={[
                {value: "sunrise", label: "Sunrise"},
                {value: "midnight", label: "Midnight"},
                {value: "meadow", label: "Meadow"},
                {value: "bubblegum", label: "Bubblegum"},
              ]}
            />
          </TweakSection>
          <TweakSection title="Hero animation">
            <TweakRadio
              value={tweaks.heroAnim}
              onChange={v => setTweak("heroAnim", v)}
              options={[
                {value: "constellation", label: "Constellation"},
                {value: "cards", label: "Floating cards"},
                {value: "mesh", label: "Mesh orb"},
              ]}
            />
          </TweakSection>
        </TweaksPanel>
      )}
    </>
  );
}

function Nav() {
  return (
    <nav className="nav">
      <div className="shell nav-inner">
        <div className="brand"><div className="brand-mark"/>Halo</div>
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#demo">Live demo</a>
          <a href="#faq">FAQ</a>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button className="btn" onClick={()=>window.location.href="Halo App.html#signin"}>Sign in</button>
          <button className="btn btn-primary" onClick={()=>window.location.href="Halo App.html"}>Start free</button>
        </div>
      </div>
    </nav>
  );
}

function Marquee() {
  const items = [
    "✦ Capture", "Schedule", "Analyze", "Negotiate",
    "Invoice", "Remember fans", "Hit goals", "Repeat",
    "✦ Capture", "Schedule", "Analyze", "Negotiate",
    "Invoice", "Remember fans", "Hit goals", "Repeat",
  ];
  return (
    <div className="marquee-strip">
      <div className="marquee-track">
        {items.map((t, i) => (
          <span key={i} className="marquee-item">
            <span className="star">✦</span>{t}
          </span>
        ))}
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App/>);
