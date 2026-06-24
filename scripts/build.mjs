// Production build — additive and non-destructive.
//
// The dev setup compiles JSX in the browser via @babel/standalone (~3 MB) and
// loads React's development UMD builds. That's fine for iteration but slow for
// users. This script pre-compiles every JSX file to plain JS (preserving the
// existing global-script model — no module rewrite, low risk) and emits a
// `dist/` that loads React's *production* builds with NO in-browser Babel.
//
// It does not touch the source HTML or the dev server, so `npm run dev` keeps
// working exactly as before. Cutover (serving dist/ in prod) is a separate,
// browser-verified step — see README/PRD.
//
//   node scripts/build.mjs   (or: npm run build)

import { transformSync } from "@babel/core";
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");

// React production UMD builds (drop-in for the dev builds the HTML uses).
const REACT_PROD = {
  "react.development.js": "https://unpkg.com/react@18.3.1/umd/react.production.min.js",
  "react-dom.development.js": "https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js",
};

const ENTRIES = [
  { src: "Halo.html", out: "index.html" },
  { src: "Halo App.html", out: "app.html" },
];

const compiled = new Set();

function compileJsx(relPath) {
  if (compiled.has(relPath)) return;
  const abs = path.join(ROOT, relPath);
  const code = readFileSync(abs, "utf8");
  // sourceType:"script" keeps top-level declarations as globals — same scope
  // model the in-browser Babel produces, so behavior is unchanged.
  const out = transformSync(code, {
    presets: [["@babel/preset-react"]],
    sourceType: "script",
    comments: false,
    compact: true,
    filename: abs,
  });
  const outRel = relPath.replace(/\.jsx$/, ".js");
  const outAbs = path.join(DIST, outRel);
  mkdirSync(path.dirname(outAbs), { recursive: true });
  writeFileSync(outAbs, out.code);
  compiled.add(relPath);
  return outRel;
}

async function sriFor(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const { createHash } = await import("node:crypto");
    return "sha384-" + createHash("sha384").update(buf).digest("base64");
  } catch {
    return null; // offline: emit without SRI rather than fail the build
  }
}

function transformHtml(html) {
  // 1. Drop the in-browser Babel runtime entirely.
  html = html.replace(/\s*<script[^>]*@babel\/standalone[^>]*><\/script>/g, "");

  // 2. Swap React dev builds for production builds (SRI fixed up later).
  for (const [dev, prod] of Object.entries(REACT_PROD)) {
    html = html.replace(new RegExp(`https://unpkg\\.com/[^"]*${dev.replace(".", "\\.")}`), prod);
  }

  // 3. Compile each text/babel module and point at the compiled .js.
  html = html.replace(
    /<script\s+type="text\/babel"\s+src="([^"]+\.jsx)"\s*><\/script>/g,
    (_m, src) => {
      const outRel = compileJsx(src);
      return `<script src="${outRel}"></script>`;
    },
  );
  return html;
}

async function fixSri(html) {
  // Recompute SRI for the production React URLs we just swapped in.
  for (const url of Object.values(REACT_PROD)) {
    const hash = await sriFor(url);
    // Replace any stale integrity on the matching tag, or add one if missing.
    const tagRe = new RegExp(`(<script[^>]*src="${url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*)>`, "g");
    html = html.replace(tagRe, (_m, tag) => {
      let t = tag.replace(/\s+integrity="[^"]*"/, "");
      if (hash) t += ` integrity="${hash}"`;
      if (!/crossorigin/.test(t)) t += ` crossorigin="anonymous"`;
      return t + ">";
    });
  }
  return html;
}

async function main() {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });

  for (const { src, out } of ENTRIES) {
    let html = readFileSync(path.join(ROOT, src), "utf8");
    html = transformHtml(html);
    html = await fixSri(html);
    writeFileSync(path.join(DIST, out), html);
    console.log(`✔ ${src} → dist/${out}`);
  }

  // Copy referenced static assets (stylesheets) verbatim.
  for (const css of ["styles.css", "app-flows.css"]) {
    cpSync(path.join(ROOT, css), path.join(DIST, css));
  }

  console.log(`✔ compiled ${compiled.size} JSX modules → dist/ (no in-browser Babel)`);
}

main().catch(e => { console.error("[build] failed:", e); process.exit(1); });
