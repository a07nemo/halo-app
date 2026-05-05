// Meet Halo — her personality / what she does for you
function MeetHalo() {
  const [active, setActive] = React.useState(0);
  const moments = [
    {
      time: "8:14 AM",
      title: "She gets in before you do.",
      msg: "morning ✦ overnight you got 2 brand DMs, 412 new followers, and an idea you voice-noted at 1am. I sorted it. coffee first?",
      vibe: "morning brief",
      color: "var(--c1)"
    },
    {
      time: "11:30 AM",
      title: "She drafts, you decide.",
      msg: "wrote 3 caption options for the studio reel — A is your usual voice, B is funnier, C is a soft sell for the course. I'm voting B 💅",
      vibe: "writing",
      color: "var(--c4)"
    },
    {
      time: "2:08 PM",
      title: "She negotiates so you don't.",
      msg: "Notion came back at $4.2k for one Reel + one Story. I countered $5.5k bundled with usage rights for 90 days. they're thinking.",
      vibe: "deals",
      color: "var(--c3)"
    },
    {
      time: "4:45 PM",
      title: "She remembers what you forget.",
      msg: "Maya (the one who bought your course in Feb) just left a really sweet comment. want me to send her a thank-you DM in your voice?",
      vibe: "fans",
      color: "var(--c5)"
    },
    {
      time: "9:30 PM",
      title: "She closes the loop.",
      msg: "today: shipped 1 reel · banked $1,840 · gained 612 followers · talked to 3 fans · one brand pending. proud of you. log off 💜",
      vibe: "wind down",
      color: "var(--c2)"
    },
  ];

  return (
    <section id="meet" className="sec">
      <div className="shell">
        <div className="sec-eyebrow">01 — meet halo</div>
        <h2 className="sec-title">She's <span className="serif">opinionated</span>,<br/>
          organized, and fully <span className="serif">on your side</span>.</h2>
        <p className="sec-sub">
          Halo isn't a dashboard pretending to be helpful. She's an AI manager with a personality —
          a little sassy, deeply attentive, and obsessed with making your day easier.
          Tap a moment from her workday to see how she shows up.
        </p>

        <div className="meet-grid">
          <div className="meet-timeline">
            {moments.map((m, i) => (
              <button key={i} className={`meet-tick ${i===active?"on":""}`} onClick={()=>setActive(i)}>
                <span className="t-time">{m.time}</span>
                <span className="t-title">{m.title}</span>
                <span className="t-vibe">{m.vibe}</span>
              </button>
            ))}
          </div>

          <div className="meet-stage">
            <div className="meet-blob" style={{background: moments[active].color}}/>
            <div className="meet-portrait">
              <HaloFace/>
            </div>
            <div className="meet-bubble" key={active}>
              <div className="bubble-from">Halo · {moments[active].time}</div>
              <div className="bubble-text">{moments[active].msg}</div>
              <div className="bubble-actions">
                <button className="bubble-act primary">{["see brief","pick one","approve","yes please","goodnight"][active]}</button>
                <button className="bubble-act">later</button>
              </div>
            </div>
            <div className="meet-typing">
              <span/><span/><span/>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

window.MeetHalo = MeetHalo;
