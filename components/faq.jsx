// FAQ
function Faq() {
  const [open, setOpen] = React.useState(0);
  const items = [
    { q: "Which platforms does Halo connect to?",
      a: "Instagram, TikTok, YouTube (Shorts + long-form), X/Twitter, LinkedIn, Substack, Beehiiv, Threads, and Pinterest. New integrations ship roughly every two weeks — and you can vote on what's next from inside the app." },
    { q: "Will my voice sound like generic AI?",
      a: "No. Halo AI is fine-tuned on your last ~200 posts before it ever drafts a thing. It learns your sentence length, slang, opinions, and even how you use line breaks. Most creators say drafts come back 80–90% ready to ship." },
    { q: "How does the brand-deal pipeline work?",
      a: "Forward any sponsor email to deals@halo.app and Halo extracts the brand, scope, deliverables, and offer. From there you can counter, negotiate, and e-sign in-app. Once it's signed, an invoice fires automatically and the income lands on your dashboard." },
    { q: "Is my data exported anywhere?",
      a: "Halo never sells your data. Everything you save lives on your Halo workspace and you can wipe it any time from Settings → Reset workspace." },
    { q: "How much does Halo cost?",
      a: "Halo is free right now. We're focused on making it genuinely useful before we start charging — when that changes, we'll tell you with plenty of notice." },
  ];
  return (
    <section id="faq" className="sec" style={{paddingTop:0}}>
      <div className="shell">
        <div className="sec-eyebrow">07 — questions</div>
        <h2 className="sec-title">The <span className="serif">honest</span> answers.</h2>
        <div className="faq-list">
          {items.map((it, i) => (
            <div key={i} className={`faq-item ${open===i?"open":""}`}>
              <div className="faq-q" onClick={()=>setOpen(open===i?-1:i)}>
                <span>{it.q}</span>
                <span className="plus">+</span>
              </div>
              <div className="faq-a"><div><p>{it.a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

window.Faq = Faq;
