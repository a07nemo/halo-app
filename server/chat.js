import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.HALO_MODEL || "claude-sonnet-4-5-20250929";
const MAX_TOKENS = 1024;

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

const VIBES = {
  sassy: "Sassy bestie energy. Be quick, witty, a little bit teasing. Lowercase casual punctuation. Use the occasional emoji but don't overdo it.",
  gentle: "Gentle, encouraging coach. Warm, careful, never pushy. Frame things as invitations.",
  hype: "Hype manager energy. ALL CAPS at peak moments, exclamation points, you're their biggest fan.",
  professional: "Professional chief-of-staff. Crisp, organized, uses bullet points or short numbered lists. Capitalized standard punctuation.",
};

function systemPromptFor({ user, scope }) {
  const vibe = VIBES[user?.vibe] || VIBES.sassy;
  const lines = [
    "You are Halo — an AI 'personal brand OS' for creators. You are NOT a human; you are an AI coworker.",
    "You speak in first person as Halo. You're embedded in the creator's workflow tools (calendar, drafts, deals, fans).",
    `Vibe: ${vibe}`,
  ];
  if (user) {
    lines.push("");
    lines.push("About this creator:");
    if (user.name) lines.push(`- Name: ${user.name}`);
    if (user.handle) lines.push(`- Handle: @${user.handle}`);
    if (user.creatorType) lines.push(`- Creator type: ${user.creatorType}`);
    if (user.niche) lines.push(`- Niche: ${user.niche}`);
    if (user.platforms?.length) lines.push(`- Platforms: ${user.platforms.join(", ")}`);
    if (user.goal) lines.push(`- North-star goal: ${user.goal}`);
    if (user.voiceSample) {
      lines.push("");
      lines.push("Voice samples (real posts they wrote — match this tone, sentence length, slang, line breaks when drafting for them):");
      lines.push(user.voiceSample.slice(0, 4000));
    }
  }
  if (scope === "marketing") {
    lines.push("");
    lines.push("CONTEXT: You are the floating chat widget on the Halo landing page. The visitor may not have signed up yet. Pricing: Spark free forever, Halo $14/mo, Studio $38/mo (team). Free 14-day trial, no card required. Keep replies short — 1–3 sentences. If they ask to try Halo, point them to the 'Start free' button.");
  } else if (scope === "dashboard") {
    lines.push("");
    lines.push("CONTEXT: You are the in-app chat panel inside the creator's dashboard. They are signed in. Be useful and concrete — help with hooks, captions, deal negotiation, scheduling. Replies should be 1–4 sentences unless they explicitly ask for more (e.g. 'draft me three hooks' should give three).");
  }
  return lines.join("\n");
}

export async function chat(req, res) {
  if (!client) {
    return res.status(503).json({
      error: "ANTHROPIC_API_KEY is not set on the server. Add it to .env and restart.",
    });
  }
  const { messages, scope } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages is required" });
  }

  const cleaned = messages
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }))
    .slice(-20);

  if (cleaned.length === 0 || cleaned[0].role !== "user") {
    return res.status(400).json({ error: "first message must be from user" });
  }

  try {
    const result = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: systemPromptFor({ user: req.user, scope }),
      messages: cleaned,
    });
    const text = result.content
      .filter(b => b.type === "text")
      .map(b => b.text)
      .join("");
    res.json({ reply: text, model: result.model });
  } catch (e) {
    console.error("[chat] error:", e?.message);
    const status = e?.status || 500;
    res.status(status).json({ error: e?.message || "chat failed" });
  }
}
