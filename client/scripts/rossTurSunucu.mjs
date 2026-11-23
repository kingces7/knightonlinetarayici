// Geliştirme aracı (ross): genel test turu — sunucu modu: mağaza/banka/depo/tamir modu/sohbet/tarayıcı kilidi. Yalnız kotest: KO_HESAP=.. KO_SIFRE=.. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const konsol = []; s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) konsol.push(m.text().slice(0, 160)); }); s.on('pageerror', (e) => konsol.push('pageerror ' + e.message.slice(0, 160)));
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(2500);
await s.evaluate(([h, p]) => window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (y) => y.find((x) => x.ad === 'KoTestK').ad), [process.env.KO_HESAP, process.env.KO_SIFRE]);
await s.waitForTimeout(4000);
const r = {}; const sh = (ad) => s.screenshot({ path: `${k}/${ad}.png` });
r.oyuncu = await s.evaluate(() => ({ ad: window.ke.oyuncu.ad, sv: window.ke.oyuncu.seviye, altin: window.ke.oyuncu.altin, env: window.ke.oyuncu.envanter.filter(Boolean).length }));
await sh('t5_oyun');
r.npcAdlari = await s.evaluate(() => [...new Set(window.ke.npcler.map((n) => n.tanim.ad))].slice(0, 40));
const ac = async (re) => s.evaluate(async (src) => { const rx = new RegExp(src, 'i'); const n = window.ke.npcler.find((x) => rx.test(x.tanim.ad)); if (!n) return null; window.ke.sunucuIsinla(n.konum.x + 2, n.konum.y); await new Promise((r) => setTimeout(r, 3500)); window.ke.npcTikla(n); return n.tanim.ad; }, re.source);
for (const [ad, re] of [['mag_silah', /weapon/], ['mag_zirh', /armor|armour/], ['mag_takı', /accessory/], ['mag_scroll', /scroll/], ['depo', /warehouse|banker|storage/], ['tamirci', /repair|smith/], ['inn', /inn/]]) {
  r[ad] = { npc: await ac(re) }; await s.waitForTimeout(1500); await sh(`t5_${ad}`);
  r[ad].acik = await s.evaluate(() => { const a = window.ke.arayuz(); return { npcPencere: a.npcPencereAcik(), diyalog: !!document.querySelector('.diyalog') }; });
  await s.evaluate(() => window.ke.arayuz().npcPencereleriniKapat?.());
}
// tamir modu
await s.evaluate(() => window.ke.arayuz().tamirBaslat()); await s.waitForTimeout(600);
r.tamir = { sinif: await s.evaluate(() => document.body.classList.contains('tamir-modu')), imlec: await s.evaluate(() => getComputedStyle(document.body).cursor.slice(0, 60)), envanter: await s.evaluate(() => window.ke.arayuz().acik.has('envanter')) }; await sh('t5_tamir');
await s.keyboard.press('Escape'); await s.waitForTimeout(500); r.tamirEsc = { sinif: await s.evaluate(() => document.body.classList.contains('tamir-modu')), envanter: await s.evaluate(() => window.ke.arayuz().acik.has('envanter')) };
await s.evaluate(() => window.ke.arayuz().tamirBaslat()); await s.waitForTimeout(500);
await ac(/armor|weapon|inn/); await s.waitForTimeout(1200); r.tamirNpcSonrasi = { sinif: await s.evaluate(() => document.body.classList.contains('tamir-modu')), envanter: await s.evaluate(() => window.ke.arayuz().acik.has('envanter')) }; await sh('t5_tamir_npc');
await s.evaluate(() => window.ke.arayuz().npcPencereleriniKapat?.());
// sohbet + tarayıcı kilidi (giriş kutusunda Ctrl+U / sağ tık)
await s.keyboard.press('Enter'); await s.waitForTimeout(300); r.sohbetOdak = await s.evaluate(() => document.activeElement?.tagName);
r.kilit = await s.evaluate(() => { const g = document.activeElement; const tus = (init) => { const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }); (g ?? document).dispatchEvent(e); return e.defaultPrevented; }; const sag = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); g?.dispatchEvent(sag); return { ctrlU: tus({ key: 'u', ctrlKey: true }), f12: tus({ key: 'F12' }), sagTik: sag.defaultPrevented }; });
await s.keyboard.type('hello test'); await sh('t3_sohbet'); await s.keyboard.press('Enter'); await s.waitForTimeout(800); await sh('t3_sohbet2');
r.konsol = konsol.slice(0, 10);
console.log(JSON.stringify(r, null, 1)); await s.close(); await t.close();
