// Geliştirme aracı: tahttaki karakterin kafa/gövde bölgesini 3 kat büyüterek (piksel hataları için) çeker: node scripts/tahtYakin.mjs <klasör> <irk,irk> [giysi]
import { chromium } from 'playwright-core';
const klasor = process.argv[2]; const irkler = (process.argv[3] ?? '1').split(',').map(Number); const giysi = process.argv[4] ?? 'tam';
const G = { ciplak: '0.0.0.0.0', tam: '20500300.20200100.20200200.20200400.20200500', admin: '0.0.20600200.0.0' };
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = await t.newContext({ deviceScaleFactor: 3, viewport: { width: 1280, height: 720 } }); const s = await ctx.newPage();
for (const irk of irkler) { const ulus = irk < 10 ? 'ka' : 'el';
  await s.goto(`http://localhost:5173/taht-test.html?ulus=${ulus}&t=${irk}:${G[giysi]},-,-&sec=0&olcek=3`); await s.waitForFunction(() => window.hazir); await s.waitForFunction(() => window.gs.durum().klipler[0]); await s.waitForTimeout(3000);
  await s.screenshot({ path: `${klasor}/y_${giysi}_irk${irk}.png`, clip: { x: 540, y: 250, width: 200, height: 220 } }); }
await s.close(); await ctx.close(); await t.close();
