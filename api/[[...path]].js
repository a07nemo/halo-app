// Vercel serverless entry. Routes everything not handled by static
// asset rules (see vercel.json) through the Express app.
import app from "../server/app.js";
export default app;
