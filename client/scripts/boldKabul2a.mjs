// bold — kabul testi madde 2 hazırlık: NPC listesi + mağaza açma keşfi
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
s.on('response', (x) => { if (x.status() >= 400) console.log('HTTP', x.status(), x.url().slice(0, 120)); });
console.log(JSON.stringify(await s.evaluate(() => window.ke.npcler.map((n) => ({ ad: n.ad, x: +n.konum.x.toFixed(0), y: +n.konum.y.toFixed(0), satis: n.tanim.satis })))));
await tarayici.close().catch(() => {});
