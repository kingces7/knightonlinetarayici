// Geliştirme aracı: haritadaki satıcıların (GM Market hariç) simgeleri açılışta arka planda iniyor mu; mağaza simgeleri önceden yüklü mü.
// Kullanım: node scripts/magazaOnYuklemeTesti.mjs [harita]. Sonuç: önbellekli ölçüm ~10 ms; önbelleksiz ~90+ ms.
import { chromium } from 'playwright-core';
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const harita = process.argv[2] ?? '14th_oldmoradon'; let n = 0; s.on('request', (r) => { if (r.url().includes('/esya/ikon/')) n++; });
await s.goto('http://localhost:5173/?giris=0&harita=' + harita); await s.waitForFunction(() => window.ke?.oyuncu?.model, null, { timeout: 120000 }).catch(() => {}); await s.waitForTimeout(9000);
const r = await s.evaluate(async (harita) => {
  const m = await (await fetch('/magaza/magaza.json')).json(); const g = await (await fetch('/magaza/gruplar.json')).json();
  const npc = (await (await fetch(`/harita/${harita}/npc.json`)).json()).npc.find((x) => x.satis > 0 && x.satis !== 999000);
  const urls = g[String(npc.satis)].flat().filter(Boolean).map((no) => '/esya/' + m.esyalar[String(no)]?.simge);
  const t0 = performance.now(); await Promise.all(urls.map((u) => new Promise((c) => { const i = new Image(); i.onload = i.onerror = () => c(); i.src = u; })));
  return { satici: npc.ad, simge: urls.length, yuklemeMs: Math.round(performance.now() - t0) };
}, harita);
console.log(JSON.stringify({ ...r, acilistaIstenenSimge: n })); await s.close(); await t.close();
