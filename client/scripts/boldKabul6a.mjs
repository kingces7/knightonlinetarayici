// bold — kabul testi: açık sayfadaki NPC listesi
import { baglan } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
console.log(await s.evaluate(() => JSON.stringify({ harita: new URL(location.href).searchParams.get('harita'), ben: [window.ke.oyuncu.ad, Math.round(window.ke.oyuncu.konum.x), Math.round(window.ke.oyuncu.konum.y)], npcler: window.ke.npcler.map((n) => `${n.ad}@${Math.round(n.konum.x)},${Math.round(n.konum.y)}:${n.tanim.satis}`) })));
await tarayici.close().catch(() => {});
