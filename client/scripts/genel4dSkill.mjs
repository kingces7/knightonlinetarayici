// Genel test 4d: skill kullanımı (elinde silah varken). KoGenA (kotestg1) mevcut karakteriyle (temizlik YOK).
import { sonuc, hesap, tarayici, sayfa, baglan, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1');
const KLASOR = process.env.KO_KLASOR;
const s = await sayfa(ctx, 'oyun2');
await baglan(s, h, p, { karakter: 'KoGenA' });
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
const mesajlar = () => s.evaluate(() => window.__m.slice());
const oyuncu = () => s.evaluate(() => { const o = window.ke.oyuncu; return { seviye: o.seviye, can: Math.round(o.can), enCok: o.enCok, mana: Math.round(o.mana), deneyim: o.deneyim, olu: !!o.olu, x: +o.konum.x.toFixed(1), z: +o.konum.y.toFixed(1) }; });
const avBolgesi = async () => { if (await s.evaluate(() => window.ke.oyuncu.olu)) { await s.evaluate(() => window.ke.hud.yenidenDog()); await s.waitForTimeout(3000); } await s.evaluate(() => window.ke.oyuncu.isinla(430, 217, window.ke.arazi)); for (let i = 0; i < 40; i++) { await s.waitForTimeout(500); if (await s.evaluate(() => window.ke.canavarlar.some((c) => c.agModu && !c.olu))) break; } };
const hedefSec = (yakin = 1.6, enZayif = true) => s.evaluate(([yakin, enZayif]) => { const o = window.ke.oyuncu; const l = window.ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, c) => (enZayif ? a.tur.seviye - c.tur.seviye : c.tur.seviye - a.tur.seviye) || a.konum.distanceTo(o.konum) - c.konum.distanceTo(o.konum)); if (!l.length) return null; const c = l[0]; o.hedef = c; o.isinla(c.konum.x + yakin, c.konum.y, window.ke.arazi); return { ad: c.ad, seviye: c.tur.seviye, can: c.can }; }, [yakin, enZayif]);
// ---- skill
await avBolgesi(); const hedef = await hedefSec(); await s.waitForTimeout(1200); await s.evaluate(() => { window.ke.oyuncu.mana = window.ke.oyuncu.enCokMana; });
const o0 = await oyuncu(); const c0 = await s.evaluate(() => window.ke.oyuncu.hedef?.can); await s.evaluate(() => { window.__m.length = 0; window.ke.beceriKullan(205001); }); await s.waitForTimeout(2500);
const o1 = await oyuncu(); const c1 = await s.evaluate(() => window.ke.oyuncu.hedef?.can); const m1 = await mesajlar();
sonuc('6f skill kullanımı (Stroke 205001)', o1.mana < o0.mana && c1 < c0 ? 'GEÇTİ' : 'KALDI', `mana ${o0.mana} → ${o1.mana}; canavar canı ${c0} → ${c1}; mesaj: ${m1.join(' | ')}`);
await s.evaluate(() => { window.__m.length = 0; window.ke.beceriKullan(205001); }); await s.waitForTimeout(300); const m2 = await mesajlar();
sonuc('6f skill bekleme süresi (art arda)', m2.some((m) => /not ready/i.test(m)) ? 'GEÇTİ' : 'KALDI', `ikinci hemen kullanım mesajı: ${m2.join(' | ') || '(yok)'}`);
await s.evaluate(() => { window.ke.oyuncu.mana = 0; window.__m.length = 0; window.ke.beceriKullan(205001); }); await s.waitForTimeout(300); const m3 = await mesajlar();
sonuc('6f skill MP yetersiz', m3.some((m) => /Not enough MP|not ready/i.test(m)) ? 'GEÇTİ' : 'KALDI', `mana=0 iken: ${m3.join(' | ') || '(yok)'}`);
await s.screenshot({ path: `${KLASOR}/o6_skill.png` });
await s.close(); await b.close();
