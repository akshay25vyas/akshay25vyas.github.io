// Renders ../og-card.png, the 1200 by 630 link preview, from the site's own fonts.
//   node og.mjs <output-dir> <site-root-url>     e.g. node og.mjs .. http://127.0.0.1:8765
import path from "node:path";
import { launch } from "./test/browser.mjs";
const outDir = path.resolve(process.argv[2] || "..");
const root = (process.argv[3] || "http://127.0.0.1:8765").replace(/\/$/, "");
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: N; src: url("${root}/newsreader-latin-var.woff2"); font-weight: 200 800; }
@font-face { font-family: P; src: url("${root}/ibm-plex-sans-latin-400-normal.woff2"); font-weight: 400; }
@font-face { font-family: P; src: url("${root}/ibm-plex-sans-latin-600-normal.woff2"); font-weight: 600; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; background: #F5F7FA; color: #111A2E; font-family: P, sans-serif; padding: 64px 72px; position: relative; overflow: hidden; }
.venue { display: flex; gap: 14px; align-items: center; font-size: 26px; font-weight: 600; }
.badge { font-size: 19px; padding: 7px 14px; border-radius: 999px; background: #E7ECFD; color: #2645C4; }
h1 { font-family: N, serif; font-weight: 500; font-size: 84px; line-height: 1; letter-spacing: -0.02em; margin-top: 34px; }
h2 { font-family: N, serif; font-weight: 400; font-size: 36px; line-height: 1.2; color: #46516A; margin-top: 16px; max-width: 760px; }
.facts { position: absolute; left: 72px; right: 72px; bottom: 64px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; border-top: 2px solid #DDE2EA; padding-top: 24px; }
.facts b { display: block; font-size: 25px; font-weight: 600; }
.facts span { display: block; margin-top: 6px; font-size: 20px; color: #46516A; line-height: 1.35; }
svg { position: absolute; right: 64px; top: 64px; width: 220px; height: auto; }
</style></head><body>
<p class="venue">AAAI 2027 <span class="badge">Main Technical Track</span></p>
<h1>Learning to Bound</h1>
<h2>Monotonic, Calibrated Neural Upper Bounds for MPE Inference</h2>
<svg width="280" height="190" viewBox="0 0 280 190" fill="none" stroke-linejoin="round">
  <path d="M10 30H60V62H110V62H160V104H210V126H270" stroke="#2F50D8" stroke-width="6"/>
  <path d="M10 48H60V18H110V80H160V50H210V118H270" stroke="#76819A" stroke-width="4"/>
  <line x1="60" y1="48" x2="60" y2="18" stroke="#C23A2F" stroke-width="6" stroke-linecap="round"/>
  <line x1="160" y1="80" x2="160" y2="50" stroke="#C23A2F" stroke-width="6" stroke-linecap="round"/>
  <line x1="10" y1="160" x2="270" y2="160" stroke="#111A2E" stroke-width="3" stroke-dasharray="9 7"/>
</svg>
<div class="facts">
  <div><b>Monotone by construction</b><span>The bound rose on 0 of 3,000 sampled search steps</span></div>
  <div><b>Calibrated</b><span>Valid with a probability you set, by conformal prediction</span></div>
  <div><b>Milliseconds per bound</b><span>Inside AND/OR branch-and-bound</span></div>
</div>
</body></html>`;
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(root + "/robots.txt");  // same origin, so the site fonts load
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(outDir, "og-card.png") });
await browser.close();
console.log("wrote", path.join(outDir, "og-card.png"));
