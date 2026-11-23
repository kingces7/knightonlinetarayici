// Genel test turu 4/6: oyuna giriş, town komutu, harita kapısı, savaş (R tuşu, hasar, canavar ölümü, deneyim, ganimet kutusu, altın/eşya alma, skill), ölme/canlanma.
// Hesap: kotestg1 (El Morad savaşçı KoGenA, seviye 1, GM değil). Yalnız test hesabı.
import { sonuc, hesap, tarayici, sayfa, baglan, bekle, temizle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1');
try { temizle(); } catch { /* devam */ }
const KLASOR = process.env.KO_KLASOR;
const s = await sayfa(ctx, 'oyun');
await baglan(s, h, p, { olustur: [{ ad: 'KoGenA', irk: 12, sinif: 201 }], karakter: 'KoGenA' });
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
const mesajlar = () => s.evaluate(() => window.__m.slice());
const oyuncu = () => s.evaluate(() => { const o = window.ke.oyuncu; return { ad: o.ad, seviye: o.seviye, can: Math.round(o.can), enCok: o.enCok, mana: Math.round(o.mana), deneyim: o.deneyim, altin: o.altin, olu: !!o.olu, x: +o.konum.x.toFixed(1), z: +o.konum.y.toFixed(1), envanter: o.envanter.filter(Boolean).length }; });
// 4a giriş
let o = await oyuncu(); await s.screenshot({ path: `${KLASOR}/o4_giris.png` });
sonuc('4a oyuna giriş', o.ad === 'KoGenA' && o.enCok > 0 ? 'GEÇTİ' : 'KALDI', `karakter=${o.ad} seviye=${o.seviye} can=${o.can}/${o.enCok} mana=${o.mana} konum=(${o.x},${o.z}) altın=${o.altin} envanter=${o.envanter}`);
// 4d town komutu
const town = async () => { await s.evaluate(() => window.ke.arayuz().b.sehreDon()); await s.waitForTimeout(300); };
await s.evaluate(() => window.ke.sunucuIsinla(300, 330)); await s.waitForTimeout(1500); const konumOnce = await oyuncu();
await s.evaluate(() => { window.__m.length = 0; }); await town(); const t1 = await oyuncu(); const m1 = await mesajlar();
sonuc('4d town komutu çalışır', Math.hypot(t1.x - konumOnce.x, t1.z - konumOnce.z) > 5 && m1.some((m) => /returned to town/.test(m)) ? 'GEÇTİ' : 'KALDI', `önce (${konumOnce.x},${konumOnce.z}) → sonra (${t1.x},${t1.z}); mesaj: ${m1.join(' | ')}`);
await s.waitForTimeout(1500); await s.evaluate(() => window.ke.sunucuIsinla(300, 330)); await s.waitForTimeout(800); await s.evaluate(() => { window.__m.length = 0; }); await town(); await town(); const m2 = await mesajlar();
sonuc('4d town 1.2 sn bekleme', m2.filter((m) => /returned to town/.test(m)).length === 1 ? 'GEÇTİ' : 'KALDI', `art arda iki town → "You returned to town" ${m2.filter((m) => /returned to town/.test(m)).length} kez`);
await s.waitForTimeout(1500);
await s.evaluate(() => { window.ke.oyuncu.can = Math.floor(window.ke.oyuncu.enCok * 0.3); window.__m.length = 0; window.ke.sunucuIsinla(300, 330); }); await s.waitForTimeout(800); await town(); const m3 = await mesajlar(); const t3 = await oyuncu();
sonuc('4d town HP<50% reddi', m3.some((m) => /HP is less than 50%/.test(m)) && Math.abs(t3.x - 300) < 3 ? 'GEÇTİ' : 'KALDI', `mesaj: ${m3.join(' | ')}; konum (${t3.x},${t3.z}); ışınlanmadı=${Math.abs(t3.x - 300) < 3}`);
// 4b kapılar
const kapilar = await s.evaluate(() => window.ke.kapilar.map((k) => [k.indeks, k.sahip, Math.round(k.konum.x), Math.round(k.konum.y)]));
sonuc('4b harita kapıları listelendi', kapilar.length > 0 ? 'GEÇTİ' : 'KALDI', `${kapilar.length} kapı: ${JSON.stringify(kapilar.slice(0, 8))}`);
// 6 savaş: avlanma bölgesi
await s.evaluate(() => { window.ke.oyuncu.can = window.ke.oyuncu.enCok; });
await s.evaluate(() => window.ke.oyuncu.isinla(430, 217, window.ke.arazi));
let n = 0; for (let i = 0; i < 40 && !n; i++) { await s.waitForTimeout(500); n = await s.evaluate(() => window.ke.canavarlar.filter((c) => c.agModu && !c.olu).length); }
const hedefBilgi = await s.evaluate(() => { const o = window.ke.oyuncu; const l = window.ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, c) => a.tur.seviye - c.tur.seviye || a.konum.distanceTo(o.konum) - c.konum.distanceTo(o.konum)); if (!l.length) return null; const c = l[0]; o.hedef = c; o.isinla(c.konum.x + 1.6, c.konum.y, window.ke.arazi); return { ad: c.ad, seviye: c.tur.seviye, can: c.can, enCok: c.enCok ?? c.tur.can }; });
sonuc('6 savaş ortamı: canavar bulundu', hedefBilgi ? 'GEÇTİ' : 'KALDI', `ağ canavarı sayısı=${n}; hedef=${JSON.stringify(hedefBilgi)}`);
if (hedefBilgi) {
  const once = await oyuncu(); await s.waitForTimeout(1200);
  // R tuşu: saldırı aç/kapa
  const r0 = await s.evaluate(() => !!window.ke.oyuncu.saldiriyor); await s.keyboard.press('KeyR'); await s.waitForTimeout(500); const r1 = await s.evaluate(() => !!window.ke.oyuncu.saldiriyor); await s.keyboard.press('KeyR'); await s.waitForTimeout(500); const r2 = await s.evaluate(() => !!window.ke.oyuncu.saldiriyor);
  sonuc('6b R tuşu saldırıyı açar/kapatır', !r0 && r1 && !r2 ? 'GEÇTİ' : 'KALDI', `başta=${r0}, R sonrası=${r1}, ikinci R sonrası=${r2}`);
  if (!r2) await s.keyboard.press('KeyR');
  const hasarlar = []; let kutu = null; let oldu = false; let oyuncuOldu = false; const t0 = Date.now();
  for (let i = 0; i < 160 && !kutu; i++) {
    await s.waitForTimeout(500);
    const d = await s.evaluate(() => { const o = window.ke.oyuncu, c = o.hedef; const k = window.ke.kutular.find((k) => k.agTorba && k.icerikGeldi); return { hedefCan: c ? Math.round(c.can) : null, hedefOlu: c ? !!c.olu : null, oyuncuCan: Math.round(o.can), olu: !!o.olu, kutu: k ? { torba: k.agTorba, altin: k.altin, esyalar: k.esyalar.map((e) => e.ad + ' x' + (e.adet ?? 1)), anahtarlar: Object.keys(k).slice(0, 30) } : null }; });
    if (d.hedefCan !== null) hasarlar.push(d.hedefCan); if (d.olu) { oyuncuOldu = true; break; } if (d.hedefOlu) oldu = true; if (d.kutu) { kutu = d.kutu; break; }
    if (hasarlar.length > 2 && hasarlar.length % 20 === 0 && !await s.evaluate(() => !!window.ke.oyuncu.saldiriyor)) await s.keyboard.press('KeyR');
  }
  const sonra = await oyuncu(); await s.screenshot({ path: `${KLASOR}/o6_savas.png` });
  sonuc('6a temel saldırı: canavar canı azalır', hasarlar.length > 2 && Math.min(...hasarlar) < hasarlar[0] ? 'GEÇTİ' : 'KALDI', `hedef can örnekleri: ${hasarlar.filter((_, i) => i % 6 === 0).join(',')}; süre ${Math.round((Date.now() - t0) / 1000)} sn`);
  sonuc('6c canavar ölümü + deneyim', oldu && sonra.deneyim > once.deneyim ? 'GEÇTİ' : (oldu ? 'KALDI' : 'KALDI'), `canavar öldü=${oldu}; deneyim ${once.deneyim} → ${sonra.deneyim}; oyuncu öldü=${oyuncuOldu}; seviye ${sonra.seviye}`);
  sonuc('6d ganimet kutusu belirdi', kutu ? 'GEÇTİ' : 'KALDI', `kutu=${JSON.stringify(kutu)}`);
  if (kutu) {
    await s.evaluate(() => { const k = window.ke.kutular.find((k) => k.agTorba); window.ke.hud.ganimetAc(k); }); await s.waitForTimeout(800); await s.screenshot({ path: `${KLASOR}/o6_kutu.png` });
    const k1 = await oyuncu(); await s.evaluate(() => { const k = window.ke.kutular.find((k) => k.agTorba); window.ke.hud.ganimetAl(k, 'hepsi'); }); await s.waitForTimeout(2000); const k2 = await oyuncu();
    sonuc('6e altın/eşya alma (Hepsi)', k2.altin > k1.altin || k2.envanter > k1.envanter ? 'GEÇTİ' : 'KALDI', `altın ${k1.altin} → ${k2.altin}; envanter dolu yuva ${k1.envanter} → ${k2.envanter}; kutuda ${JSON.stringify({ altin: kutu.altin, esyalar: kutu.esyalar })}`);
    const m = await mesajlar(); sonuc('6e alma mesajları', 'BİLGİ', m.slice(-6).join(' | '));
  }
  if (oyuncuOldu) { await s.waitForTimeout(500); }
}
await s.screenshot({ path: `${KLASOR}/o4_son.png` });
await s.close(); await b.close();
