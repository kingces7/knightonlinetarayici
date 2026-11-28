// bold — kabul testi madde 3: R tuşu (gerçek klavye) süren vuruşu / skill animasyonunu kesiyor mu? (boldKabul2j'nin açtığı, saldırı paketi engelli sayfa gerekir)
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const durum = () => s.evaluate(() => { const o = window.ke.oyuncu, m = o.model, a = m.aktif; return { ad: m.aktifAd, klip: a?.getClip()?.name ?? '-', oran: a ? Math.round((a.time / a.getClip().duration) * 100) : null, kilit: +o.animKilidi.toFixed(2), saldiriyor: o.saldiriyor, hedef: !!o.hedef, mana: o.mana }; });
// hedef seç ve saldırıyı başlat
await s.evaluate(async () => {
  const ke = window.ke, o = ke.oyuncu; window.__engel = true;
  const c = ke.canavarlar.filter((c) => !c.olu && c.agModu && c.tur.seviye >= 2 && c.tur.seviye <= 40).sort((a, b) => b.can - a.can)[0];
  ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); await new Promise((r) => setTimeout(r, 1500)); o.hedef = c; o.saldiriyor = false;
});
await s.keyboard.press('r'); await bekle(300);
// A) vuruşun ortasında R
let bulundu = false; for (let i = 0; i < 400 && !bulundu; i++) { const d = await durum(); if (d.ad.startsWith('saldir') && d.oran >= 30 && d.oran <= 60) bulundu = true; else await bekle(15); }
const once = await durum(); await s.keyboard.press('r'); const hemen = await durum(); await bekle(40); const sonra40 = await durum();
let yeniVurus = false; const t1 = Date.now(); while (Date.now() - t1 < 1800) { if ((await durum()).ad.startsWith('saldir')) yeniVurus = true; await bekle(30); }
console.log('A) önce', JSON.stringify(once), '\n   R hemen sonra', JSON.stringify(hemen), '\n   40 ms sonra', JSON.stringify(sonra40), '\n   1,8 sn içinde yeni vuruş', yeniVurus);
await s.screenshot({ path: `${GORSEL}/30-R-vurus.png` });
// B) skill (Defense, kendine) sürerken R
await s.keyboard.press('r'); await bekle(1500); const aciktaMi = await durum(); console.log('B) R ile saldırı yeniden açıldı:', JSON.stringify(aciktaMi));
await s.evaluate(() => { window.ke.oyuncu.mana = window.ke.oyuncu.enCokMana ?? 19; window.ke.beceriKullan(101007); });
let skillSurer = null; for (let i = 0; i < 100; i++) { const d = await durum(); if (d.kilit > 0 || !d.ad.startsWith('saldir') && d.ad !== 'bekle') { skillSurer = d; break; } await bekle(15); }
console.log('   skill başladı:', JSON.stringify(skillSurer));
await s.screenshot({ path: `${GORSEL}/31-skill-surerken.png` });
await s.keyboard.press('r'); const skillR = await durum(); await bekle(60); const skillR60 = await durum();
console.log('   skill sürerken R hemen:', JSON.stringify(skillR), '| 60 ms sonra', JSON.stringify(skillR60));
await s.keyboard.press('r'); await bekle(300); let yeni2 = null; const t2 = Date.now(); while (Date.now() - t2 < 2500) { const d = await durum(); if (d.ad.startsWith('saldir')) { yeni2 = Date.now() - t2; break; } await bekle(30); }
console.log('   ikinci R sonrası temel saldırı başladı mı (ms):', yeni2, JSON.stringify(await durum()));
await s.evaluate(() => { const o = window.ke.oyuncu; o.saldiriyor = false; o.hedef = null; });
await tarayici.close().catch(() => {});
