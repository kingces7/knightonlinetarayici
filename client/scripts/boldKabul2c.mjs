// bold — kabul testi madde 2: trade penceresi, Short Sword / kalkan arama
import { baglan, bekle, GORSEL, metinTikla } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
await metinTikla(s, 'I want to trade.'); await bekle(1500);
await s.screenshot({ path: `${GORSEL}/12-gargameth-magaza.png` });
console.log(await s.evaluate(() => { const m = window.ke.arayuz().magazaYeni; return JSON.stringify({ acik: m?.acik, sayfalar: m?.sayfalar?.length, adlar: (m?.sayfalar ?? []).map((sf) => sf.map((e) => e?.ad)) }); }));
await tarayici.close().catch(() => {});
