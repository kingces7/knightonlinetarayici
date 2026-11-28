// bold — kabul testi madde 5 (GM): Moradon kapısı 1 → Luferson Castle; Luferson'da şehir kapılarını tara, 'Moradon' var mı, seçilince Moradon'a geçiyor mu.
import { baglan, bekle, GORSEL, metinTikla } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 160)));
const hazir = () => s.evaluate(() => !document.body.dataset.girisAcik && !!window.ke?.oyuncu && !!window.ke?.benimBilgi && !document.getElementById('yukleniyor')).catch(() => false);
const bekleHazir = async (sn = 120) => { for (let i = 0; i < sn * 10; i++) { if (await hazir()) return true; await bekle(100); } return false; };
const satirlar = () => s.evaluate(() => [...document.querySelectorAll('[data-id^=str_warp]')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none' && e.textContent.trim()).map((e) => e.textContent.trim()));
const durum = () => s.evaluate(() => ({ harita: new URL(location.href).searchParams.get('harita'), ad: window.ke.oyuncu.ad, x: +window.ke.oyuncu.konum.x.toFixed(0), z: +window.ke.oyuncu.konum.y.toFixed(0), kapilar: window.ke.kapilar.map((k) => [Math.round(k.konum.x), Math.round(k.konum.y)]) }));
console.log('başlangıç', JSON.stringify(await durum()));
// Moradon kapı 1 → Luferson Castle
await s.evaluate(() => { const k = window.ke.kapilar[1]; window.ke.sunucuIsinla(k.konum.x + 1.5, k.konum.y); }); await bekle(1500);
await s.evaluate(() => window.ke.kapiyaGit(window.ke.kapilar[1])); await bekle(2000);
await metinTikla(s, 'Luferson Castle'); await bekle(500);
const t0 = Date.now(); await metinTikla(s, 'Confirm');
await bekle(3000); const ok = await bekleHazir(); console.log('Luferson hazır', ok, ((Date.now() - t0) / 1000).toFixed(1), 'sn');
const d = await durum(); console.log('Luferson', JSON.stringify(d));
await s.screenshot({ path: `${GORSEL}/50-luferson-giris.png` });
for (let i = 0; i < d.kapilar.length; i++) {
  await s.evaluate(([x, y]) => window.ke.sunucuIsinla(x + 1.5, y), d.kapilar[i]); await bekle(1500);
  await s.evaluate((i) => window.ke.kapiyaGit(window.ke.kapilar[i]), i); await bekle(2500);
  const l = await satirlar(); console.log(`Luferson kapı ${i} (${d.kapilar[i]}):`, JSON.stringify(l));
  if (/moradon/i.test(l.join('|'))) await s.screenshot({ path: `${GORSEL}/51-luferson-kapi-moradon.png` });
  await s.keyboard.press('Escape'); await bekle(500);
}
console.log('hatalar', JSON.stringify(hatalar.slice(0, 5)));
await tarayici.close().catch(() => {});
