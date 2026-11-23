// Geliştirme aracı (ross): parti penceresi btn_out / btn_chief görsel tıklama testi (sahte parti; sunucuya paket gitmez). Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const hata = []; s.on('pageerror', (e) => hata.push(e.message));
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(3000);
await s.evaluate(async () => {
  const a = window.ke.arayuz(); window.__c = [];
  a.b.parti = () => ({ benimId: 1, uyeler: [{ id: 1, ad: 'kingces', seviye: 30, can: 80, enCokCan: 100, mana: 50, enCokMana: 60 }, { id: 2, ad: 'KoTestK', seviye: 12, can: 40, enCokCan: 60, mana: 10, enCokMana: 30 }] });
  a.b.partiLider = (id) => window.__c.push('lider:' + id); a.b.partiAyril = (id) => window.__c.push('ayril:' + id); a.b.partiDagit = () => window.__c.push('dagit'); a.b.partiSec = () => {};
  await a.genel.ac('re_el_party');
});
await s.waitForTimeout(1200);
const orta = (id) => s.evaluate((id) => { const e = [...document.querySelectorAll(`[data-id="${id}"]`)].find((x) => x.offsetWidth > 0); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, id);
const r = {};
r.pencere = await s.evaluate(() => { const p = window.ke.arayuz().genel.pencere('re_el_party'); const b = p?.el.getBoundingClientRect(); return b ? [b.x | 0, b.y | 0, b.width | 0, b.height | 0, p.el.className] : null; });
await s.screenshot({ path: `${k}/c_parti_0.png`, clip: { x: 640, y: 280, width: 300, height: 140 } });
let c = await orta('base_choice1'); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(500);
r.menuGorunur = { chief: !!(await orta('btn_chief')), out: !!(await orta('btn_out')) };
await s.screenshot({ path: `${k}/c_parti_1.png`, fullPage: false });
c = await orta('btn_chief'); if (c) { await s.mouse.move(c[0], c[1]); await s.waitForTimeout(150); await s.screenshot({ path: `${k}/c_parti_hover.png`, fullPage: false }); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400); }
r.chiefTik = await s.evaluate(() => window.__c.splice(0));
c = await orta('base_choice1'); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400);
c = await orta('btn_out'); if (c) { await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400); } r.outUyeTik = await s.evaluate(() => window.__c.splice(0));
c = await orta('base_choice0'); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400);
r.liderKendiMenu = { chief: !!(await orta('btn_chief')), out: !!(await orta('btn_out')) };
c = await orta('btn_out'); if (c) { await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400); } r.outKendiTik = await s.evaluate(() => window.__c.splice(0));
r.hata = hata; console.log(JSON.stringify(r)); await s.close(); await t.close();
