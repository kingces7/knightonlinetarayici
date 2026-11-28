// bold — kabul testi: oyundan çık (varuna oturumunu kapat)
import { baglan, bekle } from './boldKabulOrtak.mjs';
const { tarayici, ctx } = await baglan();
for (const p of ctx.pages()) await p.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {});
await bekle(3000); await tarayici.close().catch(() => {});
