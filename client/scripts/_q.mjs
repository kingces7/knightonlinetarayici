import { sayfa, tarayici, hesap, baglan, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h1, p1] = hesap('kotestg1'), [h2, p2] = hesap('kotestg2');
const A = await sayfa(ctx, 'A'), B = await sayfa(ctx, 'B'); B.on('dialog', (d) => console.log('B dialog:', d.message()));
await baglan(A, h1, p1, { karakter: 'KoGenA' }); await baglan(B, h2, p2, { karakter: 'KoGenB' });
for (const s of [A, B]) await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
await A.evaluate(() => window.ke.sunucuIsinla(264, 304)); await B.evaluate(() => window.ke.sunucuIsinla(266, 304)); await bekle(4000);
for (let i = 0; i < 30; i++) { if (await A.evaluate(() => window.ke.digerOyuncular.some((d) => d.ad === 'KoGenB'))) break; await bekle(1000); }
console.log('A görüyor', await A.evaluate(() => window.ke.digerOyuncular.map((d) => d.ad + '@' + d.konum.x.toFixed(0))));
await A.evaluate(() => { const d = window.ke.digerOyuncular.find((x) => x.ad === 'KoGenB'); window.ke.secilenAyarla(d); window.ke.arayuz().b.partiDavet(); }); await bekle(4000);
console.log('A msj', JSON.stringify(await A.evaluate(() => window.__m))); console.log('B msj', JSON.stringify(await B.evaluate(() => window.__m)));
console.log('parti A', JSON.stringify(await A.evaluate(() => window.ke.partiUyeleri().map((u) => u.ad))), 'B', JSON.stringify(await B.evaluate(() => window.ke.partiUyeleri().map((u) => u.ad))));
await A.close(); await B.close(); await b.close();
