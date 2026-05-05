// ====================================================================
// Halo Hub — Halo at center, 8 floating door cards.
// Click a door → full-screen takeover with door-swing animation.
// ====================================================================
const { useState: hS, useEffect: hE, useRef: hR } = React;

function HaloHub({ ctx }) {
  const { store, setTab, setModal, firstName } = ctx;
  const [hovered, setHovered] = hS(null);
  const [opening, setOpening] = hS(null); // door key being opened
  const [narration, setNarration] = hS(null); // {key, text}
  const [pointDir, setPointDir] = hS(0); // angle Halo points

  const doors = [
    { k: "ideas", label: "Ideas", icon: "✦", status: `${store.ideas.length} waiting`, narr: `${store.ideas.length} half-baked thoughts in the vault. wanna polish one?`, color: "var(--c1)", goTab: "ideas" },
    { k: "drafts", label: "Posts", icon: "✎", status: `${store.drafts.length} drafts ready`, narr: `${store.drafts.length} drafts. one's 80% there — needs your eyes.`, color: "var(--c2)", goTab: "ideas", openModal: { type: "draft", payload: store.drafts[0] } },
    { k: "cal", label: "Calendar", icon: "▦", status: "5 things this week", narr: "your week's mapped. monday's the heavy day.", color: "var(--c3)", goTab: "cal" },
    { k: "stats", label: "Analytics", icon: "▲", status: "+18% views", narr: "tuesday's reel did 4.2x your average. want me to draft 3 more in that pattern?", color: "var(--c4)", goTab: "stats" },
    { k: "deals", label: "Deals", icon: "$", status: `$${(store.deals.reduce((a,b)=>a+b.amount,0)/1000).toFixed(1)}k in motion`, narr: "notion replied. counter-offer waiting on you.", color: "var(--c5)", goTab: "deals" },
    { k: "inc", label: "Income", icon: "₿", status: `$${(store.income.mtd/1000).toFixed(1)}k MTD`, narr: "you're up 28% this month. brand deals are the big lever.", color: "var(--c1)", goTab: "inc" },
    { k: "fans", label: "Fans", icon: "♥", status: `${store.fans.length} top fans`, narr: "maya bought your course AND commented 4 times. she deserves a reply.", color: "var(--c4)", goTab: "fans" },
    { k: "goals", label: "Goals", icon: "◎", status: "68% there", narr: `${goalLabel(store.user?.goal)}. ~6 months at current pace. let's keep going.`, color: "var(--c2)", goTab: "goals" },
  ];

  // Auto-narration cycle
  hE(() => {
    if (hovered || opening) return;
    let i = 0;
    const id = setInterval(() => {
      const d = doors[i % doors.length];
      setNarration({ key: d.k, text: d.narr });
      // Calculate pointing angle
      const angle = (i % doors.length) * (360 / doors.length) - 90;
      setPointDir(angle);
      i++;
    }, 4500);
    // initial
    const d0 = doors[0];
    setNarration({ key: d0.k, text: `morning ${firstName} ✦ where shall we start? tap a door, or just tell me.` });
    return () => clearInterval(id);
  }, [hovered, opening]);

  hE(() => {
    if (hovered) {
      const d = doors.find(x=>x.k===hovered);
      if (d) {
        setNarration({ key: hovered, text: d.narr });
        const idx = doors.findIndex(x=>x.k===hovered);
        setPointDir(idx * (360 / doors.length) - 90);
      }
    }
  }, [hovered]);

  const openDoor = (door) => {
    setOpening(door.k);
    setNarration({ key: door.k, text: `opening ${door.label.toLowerCase()}…` });
    setTimeout(() => {
      if (door.openModal) { setModal(door.openModal); setOpening(null); }
      else { setTab(door.goTab); }
    }, 700);
  };

  // Position doors in a circle
  const radius = 280;
  const total = doors.length;

  return (
    <div className={`halo-hub ${opening ? "opening" : ""}`}>
      <div className="hub-bg-orb hub-bg-orb-1"/>
      <div className="hub-bg-orb hub-bg-orb-2"/>
      <div className="hub-bg-orb hub-bg-orb-3"/>

      {/* Center: Halo */}
      <div className="hub-center">
        <div className="hub-halo-stack">
          <div className="hub-pointer" style={{transform: `rotate(${pointDir}deg)`}}>
            <div className="pointer-line"/>
            <div className="pointer-arrow"/>
          </div>
          <div className="hub-portrait">
            <HaloFace/>
          </div>
        </div>
        {narration && (
          <div className="hub-bubble" key={narration.text}>
            <div className="hb-from">Halo · {store.user?.vibe || "sassy"}</div>
            <div className="hb-text">{narration.text}</div>
          </div>
        )}
      </div>

      {/* Doors orbiting */}
      <div className="hub-doors">
        {doors.map((d, i) => {
          const angle = (i / total) * Math.PI * 2 - Math.PI/2;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          const isHovered = hovered === d.k;
          const isOpening = opening === d.k;
          const isPointed = narration?.key === d.k;
          return (
            <button
              key={d.k}
              className={`hub-door ${isHovered ? "hovered" : ""} ${isOpening ? "opening" : ""} ${isPointed ? "pointed" : ""}`}
              style={{
                "--x": `${x}px`,
                "--y": `${y}px`,
                "--door-color": d.color,
                "--delay": `${i * 0.08}s`,
              }}
              onMouseEnter={()=>setHovered(d.k)}
              onMouseLeave={()=>setHovered(null)}
              onClick={()=>openDoor(d)}
            >
              <div className="door-frame">
                <div className="door-leaf">
                  <div className="door-icon">{d.icon}</div>
                  <div className="door-label">{d.label}</div>
                  <div className="door-status">{d.status}</div>
                </div>
                <div className="door-shine"/>
              </div>
              {isPointed && <div className="door-glow"/>}
            </button>
          );
        })}
      </div>

      {/* Bottom prompt */}
      <div className="hub-prompt">
        <span style={{opacity:.6}}>or just tell Halo →</span>
      </div>
    </div>
  );
}

window.HaloHub = HaloHub;
