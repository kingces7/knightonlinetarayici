// bold — kabul testi madde 2: yakın canavarlar
import { baglan, bekle } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
await s.evaluate(() => window.ke.sunucuIsinla(264, 302)); await bekle(3000);
console.log(await s.evaluate(() => { const o = window.ke.oyuncu; return JSON.stringify(window.ke.canavarlar.filter((c) => !c.olu).map((c) => ({ ad: c.tur.ad, sv: c.tur.seviye, can: c.can, enCok: c.enCokCan, d: +c.konum.distanceTo(o.konum).toFixed(0), agModu: c.agModu })).sort((a, b) => a.d - b.d).slice(0, 14)) + ' | oyuncu ' + JSON.stringify({ x: o.konum.x, y: o.konum.y, olu: o.olu }); }));
await tarayici.close().catch(() => {});
