// bold — test karakterlerini oluşturur (KoBoldA: varuna hesabı, KoBoldB: tangaroa hesabı) ve çıkar. Gold SQL'i sonra araclar/performans/test-karakter-gold-bold.sql ile verilir.
// Kullanım: KO_HESAP=varuna KO_SIFRE=... [KO_HESAP2=tangaroa KO_SIFRE2=...] node scripts/boldHazirla.mjs [KoBoldA KoBoldC ...]
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const e = await edgeAc();
const adlar = process.argv.slice(2).length ? process.argv.slice(2) : ['KoBoldA']; // varuna hesabında oluşturulacak KoBold* karakterleri
const liste = adlar.map((ad) => ['', ad, 1, 101]); if (process.env.KO_HESAP2) liste.push(['2', 'KoBoldB', 1, 101]); // KoBoldB: tangaroa hesabı
for (const [ek, ad, irk, sinif] of liste) {
  const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
  const r = await sunucuyaBaglan(s, { karakter: ad, ek, irk, sinif }); console.log(ad, JSON.stringify({ seviye: r.seviye, x: Math.round(r.x), z: Math.round(r.z) }));
  await s.evaluate(() => window.ke.sunucudanAyril?.()); await bekle(1500); await s.close();
}
await e.kapat();
