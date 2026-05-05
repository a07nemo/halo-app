// Local-dev entry: starts the Express app on a real port.
// On Vercel, api/[[...path]].js is used instead.

import app from "./app.js";
import { STORE_BACKEND } from "./store.js";

const PORT = Number(process.env.PORT || 8000);

app.listen(PORT, () => {
  console.log(`Halo server listening on http://localhost:${PORT}`);
  console.log(`[store] backend: ${STORE_BACKEND}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log("[chat] ANTHROPIC_API_KEY not set — chat will return 503 until you add it to .env");
  }
});
