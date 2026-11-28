// bold — kabul testi madde 4: haritadaki bütün kapıların ışınlanma listeleri (Ardream görünmemeli). Önce boldKabulGiris.mjs ile girilmiş olmalı.
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const satirlar = () => s.evaluate(() => [...document.querySelectorAll('[data-id^=str_warp]')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none' && e.textContent.trim()).map((e) => e.textContent.trim()));
const kapilar = await s.evaluate(() => window.ke.kapilar.map((k, i) => ({ i, ad: k.ad ?? k.tanim?.ad ?? null, x: +k.konum.x.toFixed(0), y: +k.konum.y.toFixed(0) })));
console.log('harita kapıları:', JSON.stringify(kapilar));
const hepsi = [];
for (const k of kapilar) {
  await s.evaluate(([x, y]) => window.ke.sunucuIsinla(x + 1.5, y), [k.x, k.y]); await bekle(1500);
  await s.evaluate((i) => window.ke.kapiyaGit(window.ke.kapilar[i]), k.i); await bekle(2500);
  const l = await satirlar(); hepsi.push({ ...k, liste: l });
  console.log(`kapı ${k.i} (${k.x},${k.y}):`, JSON.stringify(l));
  if (k.i === 0) await s.screenshot({ path: `${GORSEL}/40-kapi-listesi-${k.i}.png` });
  await s.keyboard.press('Escape'); await bekle(500);
}
const ard = hepsi.flatMap((k) => k.liste).filter((x) => /ardream/i.test(x));
console.log('ARDREAM içeren satır:', JSON.stringify(ard));
await tarayici.close().catch(() => {});
