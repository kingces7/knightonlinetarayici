// bold — kabul testi madde 2: GM Market'ten Short Sword al
import { baglan, bekle, GORSEL, metinTikla } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
await s.evaluate(() => { window.ke.arayuz().magazaYeni?.kapat(); window.ke.sunucuIsinla(266.5, 308); }); await bekle(2500);
const nokta = (ad) => s.evaluate((ad) => { const n = window.ke.npcler.find((n) => n.ad.includes(ad)); const v = n.grup.position.clone(); v.y += 1.2; v.project(window.ke.kamera.kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }, ad);
const p = await nokta('GM Market'); await s.mouse.click(p.x, p.y, { button: 'right' }); await bekle(1500);
await s.screenshot({ path: `${GORSEL}/15-gmmarket-diyalog.png` });
console.log('diyalog:', await s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].map((x) => x.textContent.trim()).filter(Boolean).slice(-12).join(' | ')));
await metinTikla(s, 'I want to trade.').catch((e) => console.log(e.message)); await bekle(1500);
console.log(await s.evaluate(() => { const m = window.ke.arayuz().magazaYeni; const sf = m?.sayfalar ?? []; let bul = null; sf.forEach((a, i) => a.forEach((e, j) => { if (e?.no === 120010000) bul = [i, j]; })); return JSON.stringify({ acik: m?.acik, sayfaSayisi: sf.length, ilkSayfa: sf[0]?.slice(0, 8).map((e) => e?.ad), shortSword: bul }); }));
await s.screenshot({ path: `${GORSEL}/16-gmmarket.png` });
await tarayici.close().catch(() => {});
