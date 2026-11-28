// bold — kabul testi: beceri listesi (boldKabul2j sayfası açık)
import { baglan } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
console.log(JSON.stringify(await s.evaluate(() => { const b = window.ke.arayuz().beceriler ?? []; return b.slice(0, 30).map((x) => ({ no: x.no, ad: x.ad, tur: x.tur, mana: x.mana, bekleme: x.bekleme, hedef: x.hedefTuru ?? x.hedef })); })));
await tarayici.close().catch(() => {});
