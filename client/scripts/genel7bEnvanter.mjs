// Genel test 7b: (+N) eşya değerleri (Dagger / Dagger(+5)) ve tamir (dayanımı 100'e düşürülmüş Short Sword).
import { sonuc, hesap, tarayici, sayfa, baglan, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1'); const s = await sayfa(ctx, 'env2'); await baglan(s, h, p, { karakter: 'KoGenA' });
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
const hancer = await s.evaluate(() => window.ke.oyuncu.envanter.filter((e) => e && /Dagger/.test(e.ad)).map((e) => ({ ad: e.ad, no: e.sunucuNo ?? e.no, hasar: e.hasar, dayanim: e.dayanim })));
const arti = hancer.find((x) => x.no % 1000 === 5), duz = hancer.find((x) => x.no % 1000 === 0);
sonuc('7c (+N) eşya değerleri (Dagger / Dagger(+5))', arti && duz && /\+5/.test(arti.ad) && arti.hasar > duz.hasar ? 'GEÇTİ' : 'KALDI', `çanta: ${JSON.stringify(hancer)} (DB: Dagger hasar ?, Dagger(+5) hasar 22)`);
const kilic = await s.evaluate(() => { const e = window.ke.oyuncu.ekipman[6]; return e ? { ad: e.ad, suru: e.suru, dayanim: e.dayanim } : null; });
const n = await s.evaluate(() => window.ke.npcler.map((n, i) => ({ i, ad: n.ad, x: n.konum.x, z: n.konum.y })).find((n) => /Armor Merchant|Weapon Merchant/.test(n.ad)));
await s.evaluate((n) => window.ke.sunucuIsinla(n.x + 1.2, n.z), n); await bekle(1500); await s.evaluate((i) => window.ke.npcTikla(window.ke.npcler[i]), n.i); await bekle(1200);
const k = await s.evaluate(() => { const e = [...document.querySelectorAll('span,div')].filter((x) => x.children.length === 0 && x.textContent.trim() === 'I want to repair.' && x.getBoundingClientRect().width > 0).at(-1)?.getBoundingClientRect(); return e ? { x: e.x + e.width / 2, y: e.y + e.height / 2 } : null; }); if (k) await s.mouse.click(k.x, k.y); await bekle(1200);
const a0 = await s.evaluate(() => window.ke.oyuncu.altin); await s.evaluate(() => { window.__m.length = 0; window.ke.arayuz().b.tamirEt({ tur: 'e', i: 6 }); }); await bekle(2500);
const a1 = await s.evaluate(() => window.ke.oyuncu.altin); const kilic2 = await s.evaluate(() => { const e = window.ke.oyuncu.ekipman[6]; return e ? { suru: e.suru, dayanim: e.dayanim } : null; }); const m = await s.evaluate(() => window.__m.slice());
sonuc('7h tamir ücreti', a1 < a0 ? 'GEÇTİ' : 'KALDI', `kılıç önce ${JSON.stringify(kilic)} → sonra ${JSON.stringify(kilic2)}; altın ${a0} → ${a1}; mesaj ${m.join(' | ')}`);
await s.close(); await b.close();
