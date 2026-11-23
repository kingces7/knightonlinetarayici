// Genel test turu 4b/6b: skill kullanımı, ganimet kutusu ömrü/soluma, ölme/canlanma. KoGenA (kotestg1) mevcut karakteriyle (temizlik YOK).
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
const o0 = await oyuncu(); const c0 = await s.evaluate(() => window.ke.oyuncu.hedef?.can); await s.evaluate(() => { window.__m.length = 0; window.ke.beceriKullan(205500); }); await s.waitForTimeout(2500);
const o1 = await oyuncu(); const c1 = await s.evaluate(() => window.ke.oyuncu.hedef?.can); const m1 = await mesajlar();
sonuc('6f skill kullanımı (Hash 205500)', o1.mana < o0.mana && c1 < c0 ? 'GEÇTİ' : 'KALDI', `mana ${o0.mana} → ${o1.mana}; canavar canı ${c0} → ${c1}; mesaj: ${m1.join(' | ')}`);
await s.evaluate(() => { window.__m.length = 0; window.ke.beceriKullan(205500); }); await s.waitForTimeout(300); const m2 = await mesajlar();
sonuc('6f skill bekleme süresi (art arda)', m2.some((m) => /not ready/i.test(m)) ? 'GEÇTİ' : 'KALDI', `ikinci hemen kullanım mesajı: ${m2.join(' | ') || '(yok)'}`);
await s.evaluate(() => { window.ke.oyuncu.mana = 0; window.__m.length = 0; window.ke.beceriKullan(205500); }); await s.waitForTimeout(300); const m3 = await mesajlar();
sonuc('6f skill MP yetersiz', m3.some((m) => /Not enough MP|not ready/i.test(m)) ? 'GEÇTİ' : 'KALDI', `mana=0 iken: ${m3.join(' | ') || '(yok)'}`);
// ---- canavarı öldür, kutuyu bırak: ömür ve soluma
await s.evaluate(() => { window.ke.oyuncu.mana = window.ke.oyuncu.enCokMana; }); await s.keyboard.press('KeyR');
let kutuOrnekleri = []; let k0 = null;
for (let i = 0; i < 200 && !k0; i++) { await s.waitForTimeout(500); k0 = await s.evaluate(() => { const k = window.ke.kutular.find((k) => k.agTorba && k.icerikGeldi); return k ? { omur: k.omur, zaman: k.zaman } : null; }); if (await s.evaluate(() => window.ke.oyuncu.olu)) break; }
if (k0) {
  await s.keyboard.press('KeyR').catch(() => undefined); await s.evaluate(() => { window.ke.oyuncu.saldiriyor = false; });
  const t0 = Date.now();
  for (let i = 0; i < 24; i++) { // ~100 sn boyunca 4 sn arayla
    const d = await s.evaluate(() => { const k = window.ke.kutular.find((k) => k.agTorba); if (!k) return null; let op = null, olcek = null; k.grup.traverse((n) => { if (op === null && n.material) { const m = Array.isArray(n.material) ? n.material[0] : n.material; op = m.opacity; olcek = n.scale?.x; } }); return { omur: +(+k.omur).toFixed(1), op: op === null ? null : +op.toFixed(2), olcek: olcek === null ? null : +olcek.toFixed(2), y: +k.grup.position.y.toFixed(2) }; });
    kutuOrnekleri.push([Math.round((Date.now() - t0) / 1000), d]); if (!d) break; await s.waitForTimeout(4000);
  }
  const son = kutuOrnekleri.at(-1); const kayboldu = son[1] === null; const kaybolmaSn = son[0];
  sonuc('6g ganimet kutusu ömrü (~90 sn, sonra kalkar)', kayboldu && kaybolmaSn >= 70 && kaybolmaSn <= 110 ? 'GEÇTİ' : 'KALDI', `kutu başlangıç omur=${k0.omur}; ${kayboldu ? 'kutu ' + kaybolmaSn + '. sn civarında kalktı' : '100 sn sonra hâlâ var'}; örnekler [sn,{omur,opaklık,ölçek,y}]: ${JSON.stringify(kutuOrnekleri.filter((_, i) => i % 3 === 0 || i > kutuOrnekleri.length - 5))}`);
  const solma = kutuOrnekleri.map((x) => x[1]?.op).filter((v) => v !== null && v !== undefined); const yMin = Math.min(...kutuOrnekleri.map((x) => x[1]?.y ?? 99)), yMax = Math.max(...kutuOrnekleri.map((x) => x[1]?.y ?? -99));
  sonuc('6g kutu soluma/nefes animasyonu', solma.length && (Math.min(...solma) < 0.99 || yMax - yMin > 0.02) ? 'GEÇTİ' : 'BİLGİ', `opaklık aralığı ${solma.length ? Math.min(...solma) + '–' + Math.max(...solma) : 'yok'}; yükseklik aralığı ${yMin.toFixed(2)}–${yMax.toFixed(2)} (soluma/nefes için çıplak göz kontrolü gerekir)`);
} else sonuc('6g ganimet kutusu ömrü', 'KALDI', 'kutu oluşmadı (canavar ölmedi / oyuncu öldü)');
// ---- ölme / canlanma: canı azalt, güçlü canavarların yanına git
const oOnce = await oyuncu(); await avBolgesi();
const guclu = await hedefSec(1.2, false); await s.evaluate(() => { window.ke.oyuncu.hedef = null; window.ke.oyuncu.can = Math.min(window.ke.oyuncu.can, 6); });
const tDead = Date.now(); let oldu = false; for (let i = 0; i < 240 && !oldu; i++) { await s.waitForTimeout(500); oldu = await s.evaluate(() => !!window.ke.oyuncu.olu); }
await s.waitForTimeout(800); const oOlu = await oyuncu(); await s.screenshot({ path: `${KLASOR}/o4_olum.png` });
const panel = await s.evaluate(() => { const e = document.querySelector('.olum'); return e ? getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0 : null; });
sonuc('4e ölme (canavar öldürür)', oldu ? 'GEÇTİ' : 'KALDI', `öldü=${oldu} (${Math.round((Date.now() - tDead) / 1000)} sn sonra; yanındaki canavar: ${JSON.stringify(guclu)}); ölüm paneli görünür=${panel}; deneyim ${oOnce.deneyim} → ${oOlu.deneyim}, seviye ${oOnce.seviye} → ${oOlu.seviye}`);
if (oldu) {
  await s.evaluate(() => { window.__m.length = 0; window.ke.hud.yenidenDog(); }); await s.waitForTimeout(4000); const oCan = await oyuncu(); const mm = await mesajlar(); await s.screenshot({ path: `${KLASOR}/o4_canlan.png` });
  sonuc('4e canlanma (Resurrect/yenidenDog)', !oCan.olu && oCan.can > 0 ? 'GEÇTİ' : 'KALDI', `canlandı=${!oCan.olu}, can ${oCan.can}/${oCan.enCok}, konum (${oCan.x},${oCan.z}) (ölüm yeri (${oOlu.x},${oOlu.z})); mesaj: ${mm.join(' | ')}`);
}
await s.close(); await b.close();
