// bold — verilen haritada her kapının Zone List satırlarını yazar (hangi kapı nereye gider).
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldKapiTara.mjs <harita>
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const harita = process.argv[2] ?? 'karus2004';
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, harita, { ek: '&bolgeYonlendir=1' });
const r = await sunucuyaBaglan(s); await bekle(2500);
console.log('harita:', await s.evaluate(() => new URL(location.href).searchParams.get('harita')), 'konum', Math.round(r.x), Math.round(r.z));
const yaprak = () => s.evaluate(() => [...document.querySelectorAll('div,span')].filter((x) => x.children.length === 0 && x.getBoundingClientRect().width > 0 && x.textContent.trim().length > 2).map((x) => x.textContent.trim()));
const n = await s.evaluate(() => window.ke.kapilar.length);
for (let i = 0; i < Math.min(n, Number(process.argv[3] ?? n)); i++) {
  const once = new Set(await yaprak());
  await s.evaluate((i) => { const k = window.ke.kapilar[i]; window.ke.sunucuIsinla(k.konum.x + 1.5, k.konum.y); }, i); await bekle(1200);
  await s.evaluate((i) => window.ke.kapiyaGit(window.ke.kapilar[i]), i); await bekle(2500);
  const yeni = (await yaprak()).filter((t) => !once.has(t)).slice(0, 14);
  console.log(`kapı ${i}`, JSON.stringify(await s.evaluate((i) => [Math.round(window.ke.kapilar[i].konum.x), Math.round(window.ke.kapilar[i].konum.y)], i)), JSON.stringify(yeni.map((t) => t.slice(0, 60))));
  await s.keyboard.press('Escape'); await bekle(400);
}
await s.evaluate(() => window.ke.sunucudanAyril?.()).catch(() => {}); await e.kapat();
