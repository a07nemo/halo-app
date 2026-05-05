// Stats + testimonials
function Social() {
  return (
    <>
      <section className="sec" style={{paddingTop:0}}>
        <div className="shell">
          <div className="sec-eyebrow">04 — by the numbers</div>
          <h2 className="sec-title">Creators are <span className="serif">shipping more</span><br/> with less stress.</h2>
          <div className="stats-grid">
            <Stat n="12.4k" l="creators using Halo daily" cls="c1"/>
            <Stat n="3.2M" l="ideas captured & shipped" cls="c2"/>
            <Stat n="$48M" l="brand-deal revenue tracked" cls="c3"/>
            <Stat n="6 hrs" l="saved per week, on average" cls="c4"/>
          </div>
        </div>
      </section>

      <section className="sec" style={{paddingTop:0}}>
        <div className="shell">
          <div className="sec-eyebrow">05 — the loud minority</div>
          <h2 className="sec-title">A few words from <span className="serif">creators who hired her</span>.</h2>
          <div className="testi-grid">
            <Testi
              q="Halo replaced Notion, Buffer, a half-broken Airtable, and the post-it on my monitor. It's the first creator tool that doesn't feel like a spreadsheet wearing makeup."
              n="Jules Park" r="@julespark · 412k YouTube"
              avBg="linear-gradient(135deg,#FF6B3D,#E94CC8)"/>
            <Testi
              q="The deal pipeline alone closed me an extra $18k last quarter. I stopped losing brands in my inbox the day I switched."
              n="Devon Reyes" r="@devondoes · TikTok creator"
              avBg="linear-gradient(135deg,#6B5BFF,#2BC4A8)"/>
            <Testi
              q="The AI sounds like me, not like a press release. I drafted a whole newsletter on the train this morning. From my phone. While caffeinated."
              n="Aanya Mehta" r="newsletter, 28k subs"
              avBg="linear-gradient(135deg,#FFB13C,#FF6B3D)"/>
          </div>
        </div>
      </section>
    </>
  );
}

function Stat({ n, l, cls }) {
  return (
    <div className="stat-cell">
      <div className={`stat-num ${cls}`}>{n}</div>
      <div className="stat-lbl">{l}</div>
    </div>
  );
}

function Testi({ q, n, r, avBg }) {
  return (
    <div className="testi">
      <div className="quote">{q}</div>
      <div className="testi-meta">
        <div className="testi-av" style={{background: avBg}}>{n[0]}</div>
        <div>
          <div className="testi-name">{n}</div>
          <div className="testi-role">{r}</div>
        </div>
      </div>
    </div>
  );
}

window.Social = Social;
