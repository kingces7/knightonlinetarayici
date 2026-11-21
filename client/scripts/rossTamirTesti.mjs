// Geliştirme aracı (ross): tamir modu arayüz akışı (çevrimdışı): NPC diyaloğu → "I want to repair" → envanter + çekiç imleci → sağ tık → Esc. Edge CDP 9333.
import { chromium } from 'playwright-core';
const klasor = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const h = []; s.on('pageerror', (e) => h.push(e.message));
await s.setViewportSize({ width: 1280, height: 720 });
await s.goto('http://localhost:5173/?giris=0'); await s.waitForFunction(() => window.ke, null, { timeout: 120000 }); await s.waitForTimeout(3000);
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
const npc = await s.evaluate(() => { const n = window.ke.npcler.find((n) => n.tanim.satis > 0 && n.tanim.tur === 22) ?? window.ke.npcler.find((n) => n.tanim.satis > 0); if (!n) return null; window.ke.oyuncu.isinla(n.konum.x + 2, n.konum.y, window.ke.arazi); return { ad: n.ad, tur: n.tanim.tur }; });
console.log('NPC', JSON.stringify(npc)); if (!npc) process.exit(1);
await s.waitForTimeout(1500);
const r = {};
await s.evaluate(() => { const n = window.ke.npcler.find((n) => n.tanim.satis > 0 && n.tanim.tur === 22) ?? window.ke.npcler.find((n) => n.tanim.satis > 0); window.ke.npcTikla(n); }); await s.waitForTimeout(1500);
await s.screenshot({ path: `${klasor}/t1_diyalog.png` });
await s.evaluate(() => { const b = [...document.querySelectorAll('.ui-yazi span')].find((e) => e.textContent === 'I want to repair.'); b.closest('.ui-t1').click(); }); await s.waitForTimeout(1000);
r.mod = await s.evaluate(() => ({ govde: document.body.classList.contains('tamir-modu'), envanterAcik: window.ke.arayuz().acik.has('envanter'), imlec: getComputedStyle(document.body).cursor.slice(0, 70) }));
r.sag = await s.evaluate(() => {
  const a = window.ke.arayuz(), p = a.pencereler.envanter, o = window.ke.oyuncu;
  const i = o.envanter.findIndex((e) => e); if (i >= 0) { o.envanter[i].dayanim = 100; o.envanter[i].suru = 40; }
  a.sonEnvanterImza = ''; return i;
});
await s.waitForTimeout(800); await s.screenshot({ path: `${klasor}/t2_envanter.png` });
r.tik = await s.evaluate(() => { const p = window.ke.arayuz().pencereler.envanter; const y = p.tumAlanlar().find((e) => e.style.backgroundImage && e.oncontextmenu && e.getBoundingClientRect().width > 0); if (!y) return false; y.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return true; });
await s.waitForTimeout(800); r.mesaj = await s.evaluate(() => window.__m.splice(0).slice(-3));
await s.keyboard.press('Escape'); await s.waitForTimeout(500);
r.esc = await s.evaluate(() => ({ govde: document.body.classList.contains('tamir-modu'), envanterAcik: window.ke.arayuz().acik.has('envanter') }));
console.log(JSON.stringify({ h, r })); await s.close(); await t.close();
