// Genel test turu 8: canavar gezinmesi (ışınlanma yok, organik), slotlar; 9: GM olmayan karakterde GM komutu reddi.
import { sonuc, hesap, tarayici, sayfa, baglan, sohbet, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1'); const KLASOR = process.env.KO_KLASOR;
const s = await sayfa(ctx, 'canavar'); await baglan(s, h, p, { karakter: 'KoGenA' });
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
await s.evaluate(() => window.ke.oyuncu.isinla(430, 217, window.ke.arazi)); await bekle(5000);
// 8: 60 sn boyunca görünür ağ canavarlarının konumu 250 ms arayla: kare başına en büyük sıçrama
const izler = await s.evaluate(async () => {
  const ornek = new Map(); const t0 = performance.now();
  while (performance.now() - t0 < 60000) {
    for (const c of window.ke.canavarlar) { if (!c.agModu || c.olu) continue; const id = c.agId ?? c.id ?? c; const l = ornek.get(id) ?? []; l.push([performance.now() - t0, c.konum.x, c.konum.y]); ornek.set(id, l); }
    await new Promise((r) => setTimeout(r, 250));
  }
  const sonuc = [];
  for (const [id, l] of ornek) { if (l.length < 20) continue; let maxAdim = 0, yol = 0, durus = 0; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2]); yol += d; if (d > maxAdim) maxAdim = d; if (d < 0.01) durus++; } const net = Math.hypot(l.at(-1)[1] - l[0][1], l.at(-1)[2] - l[0][2]); sonuc.push({ id: String(id).slice(0, 8), ornek: l.length, maxAdim: +maxAdim.toFixed(2), yol: +yol.toFixed(1), net: +net.toFixed(1), durusOrani: +(durus / l.length).toFixed(2) }); }
  return sonuc;
});
const hareketli = izler.filter((x) => x.yol > 1); const sicrayan = izler.filter((x) => x.maxAdim > 3);
sonuc('8a canavar gezinmesi: ışınlanma (250 ms\'de >3 m sıçrama) yok', sicrayan.length === 0 ? 'GEÇTİ' : 'KALDI', `${izler.length} canavar 60 sn izlendi; hareket eden ${hareketli.length}; sıçrayan ${sicrayan.length}: ${JSON.stringify(sicrayan.slice(0, 4))}; en büyük adım ${Math.max(0, ...izler.map((x) => x.maxAdim))} m`);
sonuc('8b canavar gezinmesi organik (durup yürüme)', hareketli.length > 0 && hareketli.some((x) => x.durusOrani > 0.2 && x.durusOrani < 0.95) ? 'GEÇTİ' : 'BİLGİ', `hareket edenlerden örnekler: ${JSON.stringify(hareketli.slice(0, 5))} (durusOrani = hareketsiz örnek oranı; organiklik için çıplak göz kontrolü gerekir)`);
await s.screenshot({ path: `${KLASOR}/o8_canavar.png` });
// 9: GM olmayan karakterde GM komutları
await s.evaluate(() => { window.__m.length = 0; }); const sat0 = (await s.evaluate(() => window.ke.oyuncu.envanter.filter(Boolean).length));
await sohbet(s, '/item 389010000 5'); await bekle(2500); const sat1 = await s.evaluate(() => window.ke.oyuncu.envanter.filter(Boolean).length);
sonuc('9a GM olmayan karakter /item kullanamaz', sat1 === sat0 ? 'GEÇTİ' : 'KALDI', `çanta ${sat0} → ${sat1}; mesajlar: ${(await s.evaluate(() => window.__m.slice())).join(' | ') || '(yok)'}`);
await s.close(); await b.close();
