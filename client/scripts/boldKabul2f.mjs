// bold — kabul testi madde 2: GM Market sayfa 1'den Short Sword al, sonra envanterden sağ tıkla giy
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const w = await s.evaluate(() => { const r = window.ke.arayuz().magazaYeni.p.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await s.mouse.move(w.x, w.y); await s.mouse.wheel(0, 120); await bekle(500);
const y = await s.evaluate(() => { const m = window.ke.arayuz().magazaYeni; const i = m.sayfalar[m.sayfa].findIndex((e) => e?.no === 120010000); const r = m.magaza[i].getBoundingClientRect(); return { sayfa: m.sayfa, i, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
console.log(JSON.stringify(y)); await s.mouse.dblclick(y.x, y.y); await bekle(1500);
console.log('envanter:', await s.evaluate(() => window.ke.oyuncu.envanter.map((e, i) => e ? `${i}:${e.ad}(${e.no})` : null).filter(Boolean).join(', ')), 'altin', await s.evaluate(() => window.ke.oyuncu.altin));
await s.evaluate(() => window.ke.arayuz().magazaYeni.kapat()); await bekle(500);
await s.evaluate(() => window.ke.arayuz().ac('envanter', true)); await bekle(800);
await s.screenshot({ path: `${GORSEL}/17-envanter-alinan.png` });
// çanta yuvalarına gerçek sağ tık = giy
const yuva = (ad) => s.evaluate((ad) => { const o = window.ke.oyuncu; const i = o.envanter.findIndex((e) => e?.ad === ad); if (i < 0) return null; const r = window.ke.arayuz().canta()[i].getBoundingClientRect(); return { i, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, ad);
for (const ad of ['Short Sword', 'Small Shield']) { const k = await yuva(ad); if (!k) { console.log('çantada yok', ad); continue; } await s.mouse.click(k.x, k.y, { button: 'right' }); await bekle(1200); }
console.log('ekipman:', await s.evaluate(() => window.ke.oyuncu.ekipman.map((e, i) => e ? `${i}:${e.ad}` : null).filter(Boolean).join(', ')), '| silahTipi', await s.evaluate(() => window.ke.oyuncu.model.silahTipi));
await s.screenshot({ path: `${GORSEL}/18-giyildi.png` });
await s.evaluate(() => window.ke.arayuz().ac('envanter', false));
await tarayici.close().catch(() => {});
