// Sign in flow
function SigninFlow({ onDone, onSignup, onBack }) {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [googleConfigured, setGoogleConfigured] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/oauth/status", { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(b => setGoogleConfigured(!!b?.connections?.google?.configured))
      .catch(()=>{});
  }, []);

  const submit = async (e) => {
    e?.preventDefault();
    if (!email || !password || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Could not sign you in.");
        return;
      }
      onDone(body.user);
    } catch (err) {
      setError("Network error — is the server running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signin-page">
      <div className="signin-left">
        <div className="brand" style={{marginBottom:48}}><div className="brand-mark"/>Halo</div>
        <h1 className="signin-h">Welcome <span className="ser">back</span>.</h1>
        <p className="signin-sub">She's been keeping things tidy. Sign in to see what she got up to.</p>
        <form className="signin-form" onSubmit={submit}>
          <div className="field">
            <label>Email</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@you.com" autoFocus/>
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/>
          </div>
          {error && (
            <div style={{marginTop:4, padding:"10px 14px", background:"rgba(255,80,80,.08)", border:"1px solid rgba(255,80,80,.25)", borderRadius:10, color:"#c0392b", fontSize:13}}>
              {error}
            </div>
          )}
          <div className="signin-cta">
            <button className="btn btn-pill" type="submit" disabled={loading || !email || !password}
              style={{opacity: (!email||!password)?.4:1}}>
              {loading ? "Signing in…" : <>Sign in <IconArrow size={16}/></>}
            </button>
          </div>
        </form>
        {googleConfigured && (
          <>
            <div className="divider" style={{margin:"20px 0", textAlign:"center", color:"var(--ink-3)", fontSize:12, fontFamily:"var(--font-mono)", textTransform:"uppercase", letterSpacing:".1em"}}>or</div>
            <button
              type="button"
              className="btn"
              style={{width:"100%", justifyContent:"center", display:"flex", alignItems:"center", gap:10}}
              onClick={()=>{ window.location.href = "/api/oauth/google/start"; }}
            >
              <GoogleGlyph/> Continue with Google
            </button>
          </>
        )}
        <div className="signin-foot">
          New here? <a onClick={onSignup}>Hire Halo →</a>
        </div>
      </div>

      <div className="signin-right">
        <div className="signin-greet">
          <div className="coach-portrait"><HaloFace/></div>
          <div>
            <div style={{fontFamily:"var(--font-mono)",fontSize:11,color:"var(--ink-3)",textTransform:"uppercase",letterSpacing:".1em",marginBottom:6}}>Halo · while you were away</div>
            <div style={{fontSize:18,lineHeight:1.45,fontWeight:500}}>
              <span className="ser" style={{fontFamily:"var(--font-serif)",fontStyle:"italic"}}>3 brand DMs</span> came in,
              your Tuesday Reel hit <strong>42k views</strong>, and Maya bought your course.
              I made coffee. ☕
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.62z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z"/>
      <path fill="#FBBC05" d="M3.97 10.71A5.41 5.41 0 0 1 3.68 9c0-.59.1-1.17.29-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l3.01-2.33z"/>
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/>
    </svg>
  );
}

window.SigninFlow = SigninFlow;
