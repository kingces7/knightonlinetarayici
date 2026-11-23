// Geliştirme aracı (ross): canavar adı rengi seviye farkına göre (üst etiket + hedef çubuğu). Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const hata = []; s.on('pageerror', (e) => hata.push(e.message));
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(3500);
const r = {};
for (const sv of [1, 5, 9, 12, 20]) {
  await s.evaluate((sv) => { window.ke.oyuncu.seviye = sv; }, sv); await s.waitForTimeout(500);
  r[sv] = await s.evaluate(() => { const map = {}; for (const c of window.ke.canavarlar.slice(0, 200)) { const el = [...document.querySelectorAll('.etiket')].find((e) => e.textContent === c.tur.ad); if (el && el.style.display !== 'none') map[c.tur.seviye] = getComputedStyle(el.querySelector('span')).color; } return map; });
}
await s.evaluate(() => { window.ke.oyuncu.seviye = 1; const c = window.ke.canavarlar.find((x) => x.tur.seviye >= 3 && x.konum.distanceTo(window.ke.oyuncu.konum) < 30) ?? window.ke.canavarlar[0]; window.ke.oyuncu.hedef = c; window.__h = c.tur; });
await s.waitForTimeout(800); r.hedef = await s.evaluate(() => ({ ad: window.__h.ad, sv: window.__h.seviye, renk: getComputedStyle(document.querySelector('[data-id="name"] span') ?? document.querySelector('[data-id="name"]')).color }));
await s.screenshot({ path: `${k}/e_renk.png` });
r.hata = hata; console.log(JSON.stringify(r)); await s.close(); await t.close();
