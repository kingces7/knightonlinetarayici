// bold — efektler (şerit/halka dahil) düzeltmeden sonra hâlâ çiziliyor mu: üçünü birlikte oynatıp efektin ortasında ekran görüntüsü alır.
import { edgeAc, haritaAc, bekle } from './_bold.mjs';
const e = await edgeAc({ en: 1280, boy: 720 });
const { s } = await haritaAc(e.ctx, '14th_oldmoradon', { en: 1280, boy: 720 }); await bekle(3000);
await s.evaluate(() => { const ke = window.ke; ke.kamera.uzaklik = 7; for (const id of [500, 2102, 10029]) void ke.efektler.oynat(id, ke.oyuncu.grup, { sure: 2.5 }); });
await bekle(700); await s.screenshot({ path: process.argv[2] ?? 'bold-efekt.png' });
console.log('aktif efekt:', await s.evaluate(() => window.ke.efektler.aktif.length), 'hata yok');
await e.kapat();
