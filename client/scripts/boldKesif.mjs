import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
await sunucuyaBaglan(s); await bekle(2000);
console.log(JSON.stringify(await s.evaluate(() => { const ke = window.ke; const a = ke.arayuz(); return { npc: ke.npcler.map((n) => [n.ad, +n.konum.x.toFixed(0), +n.konum.y.toFixed(0)]), pencereler: Object.keys(a.pencereler ?? {}), kapilar: ke.kapilar.map((k) => [k.ad ?? k.id, +k.konum.x.toFixed(0), +k.konum.y.toFixed(0)]), beceriler: typeof ke.beceriKullan }; })));
await e.kapat();
