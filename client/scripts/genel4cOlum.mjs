// Genel test 4c: ölme/canlanma — güçlü canavara saldırarak (kışkırtarak) ölünür; ölüm paneli, yeniden doğuş, deneyim kaybı.
import { sonuc, hesap, tarayici, sayfa, baglan, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1'); const KLASOR = process.env.KO_KLASOR;
const s = await sayfa(ctx, 'olum'); await baglan(s, h, p, { karakter: 'KoGenA' });
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
const oyuncu = () => s.evaluate(() => { const o = window.ke.oyuncu; return { seviye: o.seviye, can: Math.round(o.can), enCok: o.enCok, deneyim: o.deneyim, olu: !!o.olu, x: +o.konum.x.toFixed(1), z: +o.konum.y.toFixed(1) }; });
await s.evaluate(() => window.ke.oyuncu.isinla(430, 217, window.ke.arazi)); for (let i = 0; i < 40; i++) { await s.waitForTimeout(500); if (await s.evaluate(() => window.ke.canavarlar.some((c) => c.agModu && !c.olu))) break; }
const hedef = await s.evaluate(() => { const o = window.ke.oyuncu; const l = window.ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, c) => c.tur.seviye - a.tur.seviye); const c = l[0]; o.hedef = c; o.isinla(c.konum.x + 1.5, c.konum.y, window.ke.arazi); return { ad: c.ad, seviye: c.tur.seviye, can: c.can }; });
const once = await oyuncu(); await s.waitForTimeout(1500); await s.keyboard.press('KeyR'); const t0 = Date.now(); let oldu = false; const canlar = [];
for (let i = 0; i < 200 && !oldu; i++) { await s.waitForTimeout(500); const d = await oyuncu(); canlar.push(d.can); oldu = d.olu; }
await s.waitForTimeout(1000); await s.screenshot({ path: KLASOR + '/o4_olum2.png' }); const olu = await oyuncu();
const panel = await s.evaluate(() => { const e = document.querySelector('.olum'); return e ? { gorunur: getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, yazi: e.innerText.slice(0, 80) } : null; });
sonuc('4e ölme (güçlü canavara saldırarak)', oldu ? 'GEÇTİ' : 'KALDI', `${hedef.ad} (sv ${hedef.seviye}) ile ${Math.round((Date.now() - t0) / 1000)} sn sonra öldü=${oldu}; can örnekleri ${canlar.filter((_, i) => i % 8 === 0).join(',')}; ölüm paneli=${JSON.stringify(panel)}; deneyim ${once.deneyim} → ${olu.deneyim}; seviye ${once.seviye} → ${olu.seviye}`);
if (oldu) { await s.evaluate(() => { window.__m.length = 0; window.ke.hud.yenidenDog(); }); await s.waitForTimeout(4000); const c = await oyuncu(); const m = await s.evaluate(() => window.__m.slice()); await s.screenshot({ path: KLASOR + '/o4_canlan2.png' });
  sonuc('4e canlanma', !c.olu && c.can > 0 ? 'GEÇTİ' : 'KALDI', `canlandı=${!c.olu}, can ${c.can}/${c.enCok}, konum (${c.x},${c.z}) (ölüm yeri (${olu.x},${olu.z})); mesaj ${m.join(' | ')}`); }
await s.close(); await b.close();
