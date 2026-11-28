// bold — kabul testi madde 2: mağazada 4. sayfa → Small Shield çift tıkla al
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const m = await s.evaluate(() => { const w = window.ke.arayuz().magazaYeni; const el = w.p.el; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, sayfa: w.sayfa }; });
console.log('pencere', JSON.stringify(m));
await s.mouse.move(m.x, m.y); for (let i = 0; i < 3; i++) { await s.mouse.wheel(0, 120); await bekle(300); }
console.log('sayfa', await s.evaluate(() => window.ke.arayuz().magazaYeni.sayfa));
const yuva = await s.evaluate(() => { const w = window.ke.arayuz().magazaYeni; const i = w.sayfalar[w.sayfa].findIndex((e) => e?.ad === 'Small Shield'); const el = w.magaza[i]; const r = el.getBoundingClientRect(); return { i, x: r.left + r.width / 2, y: r.top + r.height / 2, altin: window.ke.oyuncu.altin }; });
console.log('yuva', JSON.stringify(yuva));
await s.screenshot({ path: `${GORSEL}/13-magaza-sayfa4.png` });
await s.mouse.dblclick(yuva.x, yuva.y); await bekle(1500);
console.log('envanter:', await s.evaluate(() => window.ke.oyuncu.envanter.map((e, i) => e ? `${i}:${e.ad}` : null).filter(Boolean).join(', ')), 'altin', await s.evaluate(() => window.ke.oyuncu.altin));
await s.screenshot({ path: `${GORSEL}/14-magaza-aldiktan-sonra.png` });
await tarayici.close().catch(() => {});
