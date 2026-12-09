// Screenshots of the page: desktop, phone, dark, plus console errors and overflow checks.
//   node test/shot.mjs [base-url]
import { launch } from "./browser.mjs";
import fs from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:8765/learning-to-bound/";
fs.mkdirSync("shots", { recursive: true });
const browser = await launch();
let fails = 0;
for (const [name, vp, scheme] of [["desktop", { width: 1280, height: 900 }, "light"], ["phone", { width: 390, height: 844 }, "light"], ["dark", { width: 1280, height: 900 }, "dark"], ["phone-dark", { width: 360, height: 780 }, "dark"]]) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("requestfailed", (r) => errs.push("failed: " + r.url()));
  await page.goto(base, { waitUntil: "networkidle" });
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.screenshot({ path: `shots/${name}.png`, fullPage: true });
  // toggles
  await page.click('.seg[data-seg="bounds"] button[data-g="0.95"]');
  const vis = await page.evaluate(() => [...document.querySelectorAll('.plot[data-plot="bounds"] .gv')].filter((v) => !v.hidden).map((v) => v.dataset.g));
  await page.click('.seg[data-seg="aobb"] button[data-g="0.999"]');
  const vis2 = await page.evaluate(() => [...document.querySelectorAll('.plot[data-plot="aobb"] .gv')].filter((v) => !v.hidden).map((v) => v.dataset.g));
  const ok = errs.length === 0 && over <= 0 && vis.join() === "0.95" && vis2.join() === "0.999";
  if (!ok) fails++;
  console.log(name, ok ? "ok" : "FAIL", { over, errs, vis, vis2 });
  await ctx.close();
}
await browser.close();
process.exit(fails ? 1 : 0);
