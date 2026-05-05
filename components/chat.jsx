// Floating Halo chat widget — she follows you down the page
function HaloChat() {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState([
    { from: "halo", text: "hi! I'm Halo. I'd run your creator life if you let me. anything I can answer about myself?" }
  ]);
  const [input, setInput] = React.useState("");
  const [thinking, setThinking] = React.useState(false);
  const scrollRef = React.useRef(null);

  // proactive nudge after some time
  React.useEffect(() => {
    const t = setTimeout(() => {
      if (!open) setOpen("nudge");
    }, 18000);
    return () => clearTimeout(t);
  }, []);

  React.useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, thinking]);

  const send = async (text) => {
    const t = (text ?? input).trim();
    if (!t || thinking) return;
    const prior = messages.filter(m => m.from === "you" || m.from === "halo");
    setMessages(m => [...m, { from: "you", text: t }]);
    setInput("");
    setThinking(true);

    const apiMessages = [
      ...prior.map(m => ({ role: m.from === "you" ? "user" : "assistant", content: m.text })),
      { role: "user", content: t },
    ];

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ scope: "marketing", messages: apiMessages }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const reason = body.error || `request failed (${res.status})`;
        setMessages(m => [...m, { from: "halo", text: `i can't reach my brain right now — ${reason}` }]);
      } else {
        setMessages(m => [...m, { from: "halo", text: (body.reply || "").trim() || "…" }]);
      }
    } catch (e) {
      setMessages(m => [...m, { from: "halo", text: "hmm, signal blip. try again in a sec?" }]);
    }
    setThinking(false);
  };

  const quickReplies = ["what do you actually do?", "how much?", "are you a real person?", "show me 🎬"];

  if (open === "nudge") {
    return (
      <div className="halo-fab nudge" onClick={()=>setOpen(true)}>
        <div className="fab-portrait"><HaloFace/></div>
        <div className="fab-bubble">
          <div className="bubble-from">Halo</div>
          <div>psst — got a sec? I'll show you around.</div>
        </div>
        <button className="fab-x" onClick={(e)=>{e.stopPropagation(); setOpen(false);}}>×</button>
      </div>
    );
  }

  if (!open) {
    return (
      <button className="halo-fab" onClick={()=>setOpen(true)}>
        <div className="fab-portrait"><HaloFace/></div>
        <div className="fab-pulse"/>
      </button>
    );
  }

  return (
    <div className="halo-window">
      <div className="hw-head">
        <div className="hw-av"><HaloFace/></div>
        <div style={{flex:1}}>
          <div style={{fontWeight:600, fontSize:14}}>Halo</div>
          <div style={{fontSize:11, color:"var(--ink-3)", display:"flex", alignItems:"center", gap:6}}>
            <span className="status-dot"/> online · usually replies in seconds
          </div>
        </div>
        <button className="icon-btn" onClick={()=>setOpen(false)}>×</button>
      </div>
      <div className="hw-body" ref={scrollRef}>
        {messages.map((m, i) => (
          <div key={i} className={`hw-msg ${m.from}`}>
            {m.from === "halo" && <div className="hw-msg-av"><HaloFace/></div>}
            <div className="hw-bubble">{m.text}</div>
          </div>
        ))}
        {thinking && (
          <div className="hw-msg halo">
            <div className="hw-msg-av"><HaloFace/></div>
            <div className="hw-bubble">
              <div className="meet-typing" style={{position:"static",boxShadow:"none",border:"none",background:"transparent",padding:0}}>
                <span/><span/><span/>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="hw-quick">
        {quickReplies.map(q => (
          <button key={q} className="qr" onClick={()=>send(q)}>{q}</button>
        ))}
      </div>
      <div className="hw-input">
        <input
          placeholder="ask Halo anything…"
          value={input}
          onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{if(e.key==="Enter") send();}}
        />
        <button className="hw-send" onClick={()=>send()}><IconArrow size={14}/></button>
      </div>
    </div>
  );
}

window.HaloChat = HaloChat;
