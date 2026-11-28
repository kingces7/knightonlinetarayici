// bold — kabul testi: varuna hesabında geçici Karus test karakteri (KoBoldK) oluşturur (yoksa) ve çıkar. KO_HESAP/KO_SIFRE.
import { baglan, bekle } from './boldKabulOrtak.mjs';
import { sunucuyaBaglan } from './_bold.mjs';
const { tarayici, ctx } = await baglan();
const s = ctx.pages().find((x) => x.url().includes('localhost:5173')) ?? await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {}); await bekle(3000);
await s.goto('http://localhost:5173/?harita=14th_oldmoradon&giris=0&sessiz');
await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 120000, polling: 100 });
console.log(JSON.stringify(await sunucuyaBaglan(s, { karakter: 'KoBoldK', irk: 1, sinif: 101 })));
await s.evaluate(() => window.ke.sunucudanAyril?.()); await bekle(2000);
await tarayici.close().catch(() => {});
