// CTA + footer
function Cta() {
  return (
    <>
      <div className="cta-band">
        <div className="cta-portrait">
          <HaloFace/>
        </div>
        <h2>I'm <span className="serif">ready when you are</span>.</h2>
        <p>Two minutes to set up. I'll handle the boring half from there. Promise — and I keep them.</p>
        <div style={{display:"flex",justifyContent:"center",gap:12,flexWrap:"wrap"}}>
          <button className="btn btn-pill" onClick={()=>window.location.href="Halo App.html"}>Hire Halo — free <IconArrow size={16}/></button>
          <button className="btn" style={{background:"transparent",color:"var(--bg)",borderColor:"color-mix(in oklab, var(--bg) 30%, transparent)"}}
            onClick={()=>{ window.location.href="Halo App.html#signin"; }}>
            <IconPlay size={14}/> Sign in
          </button>
        </div>
        <div className="cta-sig">— Halo ✦</div>
      </div>

      <footer className="footer">
        <div className="shell">
          <div className="foot-grid">
            <div className="foot-col">
              <div className="brand"><div className="brand-mark"/>Halo</div>
              <p style={{color:"var(--ink-3)",fontSize:14,lineHeight:1.5,maxWidth:"32ch",marginTop:14}}>
                The personal brand operating system for creators who'd rather create than configure.
              </p>
            </div>
            <div className="foot-col">
              <h5>Product</h5>
              <a href="#features">Features</a>
              <a href="#demo">Demo</a>
              <a href="#faq">FAQ</a>
            </div>
            <div className="foot-col">
              <h5>Account</h5>
              <a href="Halo App.html">Hire Halo</a>
              <a href="Halo App.html#signin">Sign in</a>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© 2026 Halo Creator OS, Inc.</span>
            <span>Made with ✦ for people who post on the internet.</span>
          </div>
        </div>
      </footer>
    </>
  );
}

window.Cta = Cta;
