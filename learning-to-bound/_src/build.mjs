// Builds learning-to-bound/index.html from src/ and data/tables.json.
//   node build.mjs <output-dir>
// Figures are drawn here as SVG and HTML, so the page is complete without JavaScript.
// Every number quoted in the prose is computed from data/tables.json and checked below,
// so a wrong count stops the build instead of reaching the page.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const katex = require("katex");
const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(here, p), "utf8");
const outDir = path.resolve(process.argv[2] || path.join(here, "out/learning-to-bound"));

const D = JSON.parse(read("data/tables.json"));
const check = (cond, msg) => { if (!cond) throw new Error("check failed: " + msg); };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MINUS = "−", TIMES = "×";
const fmt = (v, d = 2) => (v < 0 ? MINUS : "") + Math.abs(v).toFixed(d);
const G = ["0.95", "0.99", "0.999"];

/* ---------- numbers quoted in the text, with their checks ---------- */
const B = D.bounds;
check(B.length === 30, "30 benchmark models in Table 15");
const famOrder = ["bn", "grid", "seg", "rus", "wcsp", "objdet", "pf"];
const famName = { bn: "Bayesian networks", grid: "Grids", seg: "Segmentation", rus: "Random uniform", wcsp: "WCSP", objdet: "Object detection", pf: "Protein folding" };
check(famOrder.every((f) => B.some((r) => r.fam === f)), "seven families");
const N = {};
for (const g of G) {
  const k = g.replace("0.", "");
  N["vsJ" + k] = B.filter((r) => r.g[g].smnn.gap < r.jglp[0]).length;
  N["vsMB" + k] = B.filter((r) => r.g[g].smnn.gap < r.mb[0]).length;
  N["short" + k] = B.filter((r) => r.g[g].smnn.cov < +g).length;
}
check(N.vsJ999 === 23 && B.filter((r) => r.g["0.999"].smnn.gap >= r.jglp[0]).every((r) => r.fam === "grid"), "at 0.999 SMNN beats JGLP on 23 of 30, and loses only on grids");
check(B.filter((r) => r.fam === "grid").length === 7, "7 grids");
check(N.vsMB999 === 28 && N.vsMB95 === 30, "SMNN tighter than MB on 30 of 30 at 0.95 and 28 of 30 at 0.999");
check(N.vsJ95 === 30, "SMNN tighter than JGLP on all 30 at 0.95");
const cov999 = B.map((r) => r.g["0.999"].smnn.cov);
check(Math.min(...cov999) === 0.99 && cov999.filter((c) => c === 1).length === 28, "at 0.999 SMNN test coverage is 1.00 on 28 models and 0.99 on 2");
check(N.short95 === 6, "6 models below 0.95 coverage at 0.95");
const low95 = B.filter((r) => r.g["0.95"].smnn.cov < 0.95).map((r) => r.g["0.95"].smnn.cov);
check(Math.min(...low95) === 0.17, "lowest coverage at 0.95 is 0.17 (grid80x80.f10)");
const nonGrid = B.filter((r) => r.fam !== "grid");
const ratios999 = nonGrid.map((r) => r.jglp[0] / r.g["0.999"].smnn.gap).sort((a, b) => a - b);
const median = (a) => (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2);
N.med999 = median(ratios999).toFixed(1);
check(N.med999 === "2.8", "median JGLP/SMNN gap ratio off the grids at 0.999 is 2.8, got " + median(ratios999));

const P = D.paths, tot = (k) => P.reduce((s, r) => s + r[k], 0);
check(tot("pairs") === 3000 && tot("smnn_raw") === 0 && tot("smnn_cal") === 0, "SMNN 0 of 3000, raw and calibrated");
check(tot("umlp_raw") === 849 && tot("umlp_cal") === 823, "UMLP 849 raw and 823 calibrated");
const pct = (a, b) => (100 * a / b).toFixed(1);
const famRate = P.map((r) => r.umlp_raw / r.pairs);
check(pct(Math.min(...famRate) * 100, 100) === "15.7" && pct(Math.max(...famRate) * 100, 100) === "59.0", "per-family raw UMLP rates span 15.7% to 59.0%");

const A = D.aobb;
check(A.length === 11, "11 high-treewidth instances in Table 3");
const s10 = A.map((r) => r.smnn[2]), s10b = A.map((r) => r.smnn[5]);
check(s10.every((v) => v > 1e-4) && s10b.every((v) => v > 1e-4), "SMNN ahead of MBE at 10 minutes on all 11, both gammas");
check(Math.min(...s10) === 0.0013 && Math.max(...s10) === 0.0567, "range 0.13% to 5.67%");
const meanS10 = s10.reduce((a, b) => a + b, 0) / s10.length;
N.aobbMean = (100 * meanS10).toFixed(1);
check(N.aobbMean === "2.2", "mean 2.2%");
const u10neg = A.filter((r) => r.umlp[2] < -1e-4).length;
check(u10neg === 5 && A.filter((r) => r.umlp[2] < -1e-4).every((r) => r.name.startsWith("rus")), "UMLP behind MBE at 10 minutes on 5 rus instances");
const s1neg = A.filter((r) => r.smnn[0] < -1e-4).length;
check(s1neg === 4, "SMNN behind MBE at 1 minute on 4 instances at 0.95");

/* ---------- figure: bound quality dot plot ---------- */
function boundsPlot(g, W) {
  const narrow = W < 600;
  const L = narrow ? 104 : 168, R = narrow ? 50 : 100, rowH = narrow ? 19 : 21, famH = narrow ? 24 : 26, top = 30;
  const x0 = L, x1 = W - R;
  const lo = Math.log10(0.001), hi = Math.log10(1);
  const X = (v) => x0 + (Math.log10(Math.max(v, 0.001)) - lo) / (hi - lo) * (x1 - x0);
  let y = top, body = "";
  for (const f of famOrder) {
    body += `<text class="strong" x="0" y="${y + 16}">${famName[f]}</text>`;
    y += famH;
    for (const r of B.filter((r) => r.fam === f)) {
      const c = r.g[g], cy = y + rowH / 2;
      const vals = [r.mb[0], r.jglp[0], c.smnn.gap, c.umlp.gap];
      const short = c.smnn.cov < +g;
      const label = narrow ? r.name.replace("Segmentation_", "Seg_").replace("ObjectDetection_", "ObjDet_").replace("ProteinFolding_", "PF_").replace("rus_100_200_", "rus_").replace(".wrap", ".w") : r.name;
      const tip = `${r.name}|MB ${fmt(r.mb[0], 3)}|JGLP ${fmt(r.jglp[0], 3)}|L2B (SMNN) ${fmt(c.smnn.gap, 3)}, coverage ${c.smnn.cov.toFixed(2)}|UMLP ${fmt(c.umlp.gap, 3)}, coverage ${c.umlp.cov.toFixed(2)}`;
      body += `<g class="row" data-tip="${esc(tip)}"><rect class="rowband" x="0" y="${y}" width="${W}" height="${rowH}" rx="4"/>`;
      body += `<text class="lab" x="8" y="${cy + 4}">${esc(label)}</text>`;
      body += `<line class="cross" x1="${X(Math.min(...vals)).toFixed(1)}" x2="${X(Math.max(...vals)).toFixed(1)}" y1="${cy}" y2="${cy}"/>`;
      body += `<circle class="dot-ctx" cx="${X(r.mb[0]).toFixed(1)}" cy="${cy}" r="4.5"/>`;
      body += `<circle class="dot-ctx-fill" cx="${X(r.jglp[0]).toFixed(1)}" cy="${cy}" r="5"/>`;
      body += `<rect class="dot-alt" x="${(X(c.umlp.gap) - 4.5).toFixed(1)}" y="${cy - 4.5}" width="9" height="9" transform="rotate(45 ${X(c.umlp.gap).toFixed(1)} ${cy})"/>`;
      body += `<circle class="dot-ours" cx="${X(c.smnn.gap).toFixed(1)}" cy="${cy}" r="5.5"/>`;
      body += `<text class="tick cov${short ? " short" : ""}" x="${W}" y="${cy + 4}" text-anchor="end">${c.smnn.cov.toFixed(2)}</text>`;
      body += `<rect class="hit" x="0" y="${y}" width="${W}" height="${rowH}"/></g>`;
      y += rowH;
    }
  }
  const H = y + 8;
  let axis = "";
  for (const t of [0.001, 0.01, 0.1, 1]) {
    const tx = X(t).toFixed(1);
    axis += `<line class="gridline" x1="${tx}" x2="${tx}" y1="${top - 6}" y2="${H}"/>`;
    axis += `<text class="tick" x="${tx}" y="${top - 12}" text-anchor="middle">${t >= 0.01 ? (t * 100) + "%" : "0.1%"}</text>`;
  }
  axis += `<text class="tick" x="${W}" y="${top - 12}" text-anchor="end">${narrow ? "Cov." : "Coverage"}</text>`;
  return `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="Relative gap to the true MPE value for 30 models at confidence ${g}, on a log scale, for mini-bucket, JGLP, L2B and the unconstrained network.">${axis}${body}</svg>`;
}
const boundsFig = G.map((g) => `<div class="gv" data-g="${g}"${g === "0.999" ? "" : " hidden"}><div class="v-wide">${boundsPlot(g, 920)}</div><div class="v-narrow">${boundsPlot(g, 420)}</div></div>`).join("");

/* ---------- figure: path violations by family ---------- */
function pathsPlot(W) {
  const narrow = W < 600;
  const L = narrow ? 118 : 170, R = narrow ? 64 : 120, rowH = 40, top = 26;
  const x0 = L, x1 = W - R, X = (p) => x0 + p / 0.6 * (x1 - x0);
  let out = "", y = top;
  for (const t of [0, 0.2, 0.4, 0.6]) {
    out += `<line class="gridline" x1="${X(t)}" x2="${X(t)}" y1="${top - 6}" y2="${top + rowH * P.length}"/><text class="tick" x="${X(t)}" y="${top - 12}" text-anchor="middle">${t * 100}%</text>`;
  }
  for (const r of P) {
    const u = r.umlp_cal / r.pairs;
    out += `<text class="lab" x="0" y="${y + 17}">${esc(r.family)}</text>`;
    out += `<rect class="bar-ctx" x="${x0}" y="${y + 6}" width="${(X(u) - x0).toFixed(1)}" height="13" rx="2"/>`;
    out += `<text class="tick" x="${(X(u) + 6).toFixed(1)}" y="${y + 17}">${r.umlp_cal} of ${r.pairs}</text>`;
    out += `<rect class="bar-ours" x="${x0}" y="${y + 22}" width="2.5" height="13" rx="1"/>`;
    out += `<text class="tick strong-ours" x="${x0 + 8}" y="${y + 33}">0 of ${r.pairs}</text>`;
    y += rowH;
  }
  return `<svg class="viz" viewBox="0 0 ${W} ${y + 4}" role="img" aria-label="Share of parent and child pairs where the calibrated bound rose, by family: L2B none, the unconstrained network 27.4 percent overall.">${out}</svg>`;
}
const pathsFig = `<div class="v-wide">${pathsPlot(900)}</div><div class="v-narrow">${pathsPlot(420)}</div>`;

/* ---------- figure: anytime AOBB table ---------- */
const cellCls = (v) => (v === null ? "na" : v > 1e-4 ? "up" : v < -1e-4 ? "down" : "flat");
const pctCell = (v) => (v === null ? "–" : v === 0 ? "0%" : (v > 0 ? "+" : v < 0 ? MINUS : "") + Math.abs(100 * v).toFixed(Math.abs(v) >= 0.1 ? 0 : Math.abs(v) >= 0.01 ? 1 : 2) + "%");
function aobbTable(gi) {
  const o = gi * 3;
  let rows = A.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${r.w}</td>${[0, 1, 2].map((k) => `<td class="${cellCls(r.smnn[o + k])}">${pctCell(r.smnn[o + k])}</td>`).join("")}${[0, 1, 2].map((k) => `<td class="${cellCls(r.umlp[o + k])}">${pctCell(r.umlp[o + k])}</td>`).join("")}</tr>`).join("");
  return `<table class="data heat"><thead><tr><th rowspan="2">Instance</th><th rowspan="2">Induced width</th><th colspan="3" class="grp-ours">L2B (SMNN)</th><th colspan="3">Unconstrained (UMLP)</th></tr><tr><th>1 min</th><th>5 min</th><th>10 min</th><th>1 min</th><th>5 min</th><th>10 min</th></tr></thead><tbody>${rows}</tbody></table>`;
}
const aobbFig = [0, 1].map((gi) => `<div class="gv" data-g="${gi ? "0.999" : "0.95"}"${gi ? " hidden" : ""}><div class="table-wrap">${aobbTable(gi)}</div></div>`).join("");

/* ---------- full table of bound quality ---------- */
const boundsTable = (() => {
  let h = `<table class="data"><thead><tr><th>Model</th><th>MB</th><th>JGLP</th>${G.map((g) => `<th>L2B, γ = ${g}</th><th>Cov.</th>`).join("")}</tr></thead><tbody>`;
  for (const f of famOrder) {
    h += `<tr class="grp"><td colspan="9">${famName[f]}</td></tr>`;
    for (const r of B.filter((r) => r.fam === f)) h += `<tr><td>${esc(r.name)}</td><td>${r.mb[0].toFixed(3)}</td><td>${r.jglp[0].toFixed(3)}</td>${G.map((g) => `<td>${r.g[g].smnn.gap.toFixed(3)}</td><td${r.g[g].smnn.cov < +g ? ' class="short"' : ""}>${r.g[g].smnn.cov.toFixed(2)}</td>`).join("")}</tr>`;
  }
  return h + `</tbody></table>`;
})();

/* ---------- hero schematic ---------- */
function heroPlot() {
  const W = 460, H = 228, x0 = 34, x1 = W - 12, y0 = 16, y1 = H - 34;
  const ours = [9.4, 8.9, 8.9, 8.4, 8.0, 8.0, 7.6, 7.3];
  const free = [9.0, 9.5, 8.6, 9.1, 7.9, 8.4, 7.7, 7.5];
  const opt = 7.0, lo = 6.2, hi = 9.8;
  const X = (i) => x0 + i / (ours.length - 1) * (x1 - x0), Y = (v) => y1 - (v - lo) / (hi - lo) * (y1 - y0);
  const step = (a) => a.map((v, i) => (i ? `H${X(i).toFixed(1)}V${Y(v).toFixed(1)}` : `M${X(0).toFixed(1)},${Y(v).toFixed(1)}`)).join("") + `H${(X(a.length - 1) + 10).toFixed(1)}`;
  let s = `<line class="axis" x1="${x0}" x2="${x1 + 10}" y1="${y1}" y2="${y1}"/>`;
  s += `<line class="wall" x1="${x0}" x2="${x1 + 10}" y1="${Y(opt)}" y2="${Y(opt)}" stroke-dasharray="5 4"/>`;
  s += `<text class="lab halo" x="${x0 + 2}" y="${Y(opt) + 15}">best completion h*</text>`;
  s += `<path class="line ctx" d="${step(free)}"/>`;
  s += `<path class="line ours" d="${step(ours)}" style="stroke-width:2.5"/>`;
  free.forEach((v, i) => { if (i && v > free[i - 1]) s += `<line class="rise" x1="${X(i)}" x2="${X(i)}" y1="${Y(free[i - 1])}" y2="${Y(v)}"/><circle class="rise-dot" cx="${X(i)}" cy="${Y(v)}" r="4"/>`; });
  for (let i = 0; i < ours.length; i++) s += `<circle class="node" cx="${X(i)}" cy="${y1}" r="4"/><text class="tick" x="${X(i)}" y="${y1 + 20}" text-anchor="middle">${i}</text>`;
  s += `<text class="tick" x="${x1 + 10}" y="${H - 1}" text-anchor="end">variables assigned along one search path</text>`;
  s += `<text class="tick" x="0" y="${y0 + 4}">bound</text>`;
  return `<svg class="viz proof-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Schematic: along one root-to-leaf search path the L2B bound only steps down, while an unconstrained network's bound rises three times.">${s}</svg>`;
}

/* ---------- render ---------- */
const MATH = { "\\(": "\\)", "\\[": "\\]" };
function renderMath(html) {
  return html.replace(/\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g, (m, disp, inl) => katex.renderToString((disp ?? inl).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"), { displayMode: disp !== undefined, throwOnError: true, output: "html" }));
}
const css = read("src/styles.css"), app = read("src/app.js");
// Height of ../paper-first-page.jpg (560 px wide), read from its JPEG header.
function jpegSize(file) {
  const b = fs.readFileSync(file);
  for (let i = 2; i < b.length;) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error("no JPEG size in " + file);
}
const thumb = jpegSize(path.join(outDir, "paper-first-page.jpg"));
check(thumb.w === 560, "paper thumbnail is 560 px wide");
const vars = {
  css, app, thumbH: thumb.h, hero: heroPlot(), boundsFig, pathsFig, aobbFig, boundsTable,
  "n.vsJ999": N.vsJ999, "n.vsMB999": N.vsMB999, "n.vsMB95": N.vsMB95, "n.vsJ95": N.vsJ95, "n.med999": N.med999,
  "n.aobbMean": N.aobbMean, "n.short95": N.short95,
};
let html = read("src/page.html");
html = html.replace(/\{\{([\w.]+)\}\}/g, (m, k) => { check(k in vars, "unknown placeholder " + k); return String(vars[k]); });
// Math only outside <style> and <script>.
html = html.split(/(<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>)/).map((part, i) => (i % 2 ? part : renderMath(part))).join("");
check(!/—/.test(html.replace(/<style>[\s\S]*?<\/style>/, "")), "no em dashes on the page");
check(!/under review|\boral\b|\bposter\b/i.test(html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "")), "no 'under review', 'oral' or 'poster' wording");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "index.html"), html);
// KaTeX stylesheet and fonts.
const kdir = path.dirname(require.resolve("katex/dist/katex.min.css"));
fs.mkdirSync(path.join(outDir, "katex/fonts"), { recursive: true });
fs.copyFileSync(path.join(kdir, "katex.min.css"), path.join(outDir, "katex/katex.min.css"));
for (const f of fs.readdirSync(path.join(kdir, "fonts")).filter((f) => f.endsWith(".woff2"))) fs.copyFileSync(path.join(kdir, "fonts", f), path.join(outDir, "katex/fonts", f));
fs.copyFileSync(require.resolve("katex/LICENSE"), path.join(outDir, "katex/LICENSE-KaTeX.txt"));
console.log("wrote", path.join(outDir, "index.html"), (html.length / 1024).toFixed(0) + " KB", N);
