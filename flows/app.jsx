// Top-level flow controller — auth-aware, server-backed
const { useState: useStateApp, useEffect: useEffectApp } = React;

function FlowsApp() {
  // route: 'signup' | 'signin' | 'dashboard' | 'celebrate' | 'loading'
  const initialRoute = (() => {
    const h = (window.location.hash || "").replace("#","");
    if (["signup","signin","dashboard"].includes(h)) return h;
    return "signup";
  })();
  const [route, setRoute] = useStateApp("loading");
  const [intendedRoute, setIntendedRoute] = useStateApp(initialRoute);
  const [device, setDevice] = useStateApp("desktop");
  const [userData, setUserData] = useStateApp(null);
  const [confettiOn, setConfettiOn] = useStateApp(false);

  // Bootstrap: who are we?
  useEffectApp(() => {
    let cancelled = false;
    fetch("/api/auth/me", { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(body => {
        if (cancelled) return;
        if (body?.user) {
          setUserData(body.user);
          // Logged in → land on dashboard unless they explicitly asked for signup/signin
          setRoute(intendedRoute === "signin" || intendedRoute === "signup" ? "dashboard" : intendedRoute);
        } else {
          // Not logged in → can't go to dashboard
          setRoute(intendedRoute === "dashboard" ? "signin" : intendedRoute);
        }
      })
      .catch(() => { if (!cancelled) setRoute(intendedRoute); });
    return () => { cancelled = true; };
  }, []);

  const goTo = (r) => {
    setRoute(r);
    setIntendedRoute(r);
    window.location.hash = r;
    window.scrollTo(0,0);
  };

  const finishSignup = (user) => {
    setUserData(user);
    setConfettiOn(true);
    setRoute("celebrate");
    setTimeout(() => { setConfettiOn(false); goTo("dashboard"); }, 3200);
  };

  const finishSignin = (user) => {
    setUserData(user);
    goTo("dashboard");
  };

  const handleSignout = async () => {
    try { await fetch("/api/auth/signout", { method: "POST", credentials: "include" }); } catch (e) {}
    setUserData(null);
    goTo("signin");
  };

  if (route === "loading") {
    return (
      <div className="flows-root">
        <div className="flows-body" style={{justifyContent:"center", alignItems:"center"}}>
          <div className="coach-portrait" style={{opacity:.6}}><HaloFace/></div>
        </div>
      </div>
    );
  }

  const screen = (() => {
    if (route === "signup") return <SignupFlow onDone={finishSignup} onSignin={()=>goTo("signin")} onBack={()=>{}}/>;
    if (route === "signin") return <SigninFlow onDone={finishSignin} onSignup={()=>goTo("signup")} onBack={()=>{}}/>;
    if (route === "celebrate") return <Celebrate confettiOn={confettiOn} data={userData}/>;
    if (route === "dashboard") {
      if (!userData) { goTo("signin"); return null; }
      return <Dashboard data={userData} onSignout={handleSignout}/>;
    }
    return null;
  })();

  return (
    <div className="flows-root">
      <div className="flows-top">
        <div className="brand"><div className="brand-mark"/>Halo</div>
        <div className="flows-switch">
          {!userData && <button className={route==="signup"?"on":""} onClick={()=>goTo("signup")}>Sign up</button>}
          {!userData && <button className={route==="signin"?"on":""} onClick={()=>goTo("signin")}>Sign in</button>}
          {userData && <button className={route==="dashboard"?"on":""} onClick={()=>goTo("dashboard")}>Dashboard</button>}
          {userData && <button onClick={handleSignout}>Sign out</button>}
        </div>
        <div className="device-toggle">
          <button className={device==="desktop"?"on":""} onClick={()=>setDevice("desktop")} title="Desktop" aria-label="Desktop preview" aria-pressed={device==="desktop"}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 20h8M12 18v2"/></svg>
          </button>
          <button className={device==="mobile"?"on":""} onClick={()=>setDevice("mobile")} title="Mobile" aria-label="Mobile preview" aria-pressed={device==="mobile"}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>
          </button>
        </div>
      </div>

      <div className="flows-body" style={{justifyContent:"center"}}>
        {device === "desktop" ? (
          <div className="browser-frame">
            <div className="browser-bar">
              <span className="tlight" style={{background:"#FF6058"}}/>
              <span className="tlight" style={{background:"#FFBD2E"}}/>
              <span className="tlight" style={{background:"#28C940"}}/>
              <div className="url">halo.app/{route === "celebrate" ? "welcome" : route}</div>
              <div style={{width:60}}/>
            </div>
            <div className="browser-content">{screen}</div>
          </div>
        ) : (
          <div className="mobile-wrap">
            <div className="mobile-shell">
              <div className="mobile-screen">
                <div className="mobile-notch"/>
                <div className="mobile-status">
                  <span>9:41</span>
                  <span style={{display:"flex",gap:6,alignItems:"center"}}>
                    <svg width="16" height="10" viewBox="0 0 16 10" fill="currentColor"><rect x="0" y="6" width="3" height="4" rx="0.5"/><rect x="4" y="4" width="3" height="6" rx="0.5"/><rect x="8" y="2" width="3" height="8" rx="0.5"/><rect x="12" y="0" width="3" height="10" rx="0.5"/></svg>
                    <svg width="22" height="11" viewBox="0 0 22 11" fill="none" stroke="currentColor" strokeWidth="1"><rect x="0.5" y="0.5" width="18" height="10" rx="2"/><rect x="2" y="2" width="14" height="7" rx="1" fill="currentColor"/><rect x="20" y="3.5" width="1.5" height="4" rx="0.5" fill="currentColor"/></svg>
                  </span>
                </div>
                {screen}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Celebrate({ confettiOn, data }) {
  return (
    <div className="done-stage">
      {confettiOn && (
        <div className="confetti">
          {Array.from({length: 60}).map((_, i) => (
            <i key={i} style={{
              left: `${Math.random()*100}%`,
              top: `-${Math.random()*40}px`,
              animationDelay: `${Math.random()*1.5}s`,
              animationDuration: `${2.5 + Math.random()*1.5}s`,
              transform: `rotate(${Math.random()*360}deg)`
            }}/>
          ))}
        </div>
      )}
      <div className="coach-portrait" style={{marginBottom:24}}><HaloFace/></div>
      <div style={{fontFamily:"var(--font-mono)",fontSize:11,color:"var(--ink-3)",textTransform:"uppercase",letterSpacing:".15em",marginBottom:8}}>You're in</div>
      <h1 style={{fontSize:"clamp(36px,5vw,56px)",fontWeight:600,letterSpacing:"-0.025em",margin:0,lineHeight:1.05}}>
        Welcome to <span style={{fontFamily:"var(--font-serif)",fontStyle:"italic",fontWeight:400}}>Halo</span>, {data?.name?.split(" ")[0] || "friend"}.
      </h1>
      <p style={{fontSize:17,color:"var(--ink-2)",marginTop:14,maxWidth:"40ch",lineHeight:1.5}}>
        I'm setting up your workspace. Coffee in 3, 2, 1…
      </p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<FlowsApp/>);
