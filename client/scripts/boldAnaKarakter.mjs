// bold — hesabın KALICI ana karakterini (hesap adıyla aynı ad) bir kez oluşturur ve çıkar. Karaktere ASLA oyun oynatılmaz/silinmez.
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldAnaKarakter.mjs
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const ad = process.env.KO_HESAP;
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
const r = await sunucuyaBaglan(s, { karakter: ad, irk: 1, sinif: 101 });
console.log('ana karakter hazır:', JSON.stringify({ ad: r.ad, seviye: r.seviye, sinif: r.sinif }));
await s.evaluate(() => window.ke.sunucudanAyril?.()); await bekle(1500);
await e.kapat();
