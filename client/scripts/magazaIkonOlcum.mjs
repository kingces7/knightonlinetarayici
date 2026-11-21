// Geliştirme aracı: mağaza simgelerinin (ilk 3 mağaza grubu) tarayıcıya inme süresini ölçer (önbelleksiz): node scripts/magazaIkonOlcum.mjs
import { chromium } from 'playwright-core';
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0]; const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.goto('http://localhost:5173/?giris=0'); await s.waitForFunction(() => window.ke, null, { timeout: 120000 }); await s.waitForTimeout(3000);
const r = await s.evaluate(async () => {
  const m = await (await fetch('/magaza/magaza.json')).json(); const g = await (await fetch('/magaza/gruplar.json')).json();
  const gr = Object.values(g.gruplar ?? g).slice(0, 3); const out = [];
  for (const grup of gr) {
    const urls = [...new Set(grup.flat().filter(Boolean).map((no) => m.esyalar[String(no)]?.simge).filter(Boolean))].map((u) => `/esya/${u}?o=${Math.random()}`);
    const t0 = performance.now(); await Promise.all(urls.map((u) => new Promise((c) => { const i = new Image(); i.onload = i.onerror = () => c(); i.src = u; })));
    out.push({ adet: urls.length, ms: Math.round(performance.now() - t0) });
  }
  return out;
});
console.log(JSON.stringify(r)); await s.close(); await t.close();
