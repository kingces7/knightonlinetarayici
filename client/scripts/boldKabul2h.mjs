// bold — kabul testi madde 2/3: sürekli temel saldırıda her kare animasyon kaydı (gerçek sunucu, gerçek canavar). Kullanım: node boldKabul2h.mjs <etiket> [sure_sn]
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const etiket = process.argv[2] ?? 'deneme', sure = Number(process.argv[3] ?? 40);
const { tarayici, s } = await baglan();
await s.evaluate(() => { window.ke.arayuz().ac('envanter', false); window.ke.arayuz().magazaYeni?.kapat?.(); });
await s.evaluate(() => {
  window.__kayit = null;
  window.__sec = () => { const o = window.ke.oyuncu; const l = window.ke.canavarlar.filter((c) => !c.olu && c.agModu && c.tur.seviye >= 2 && c.tur.seviye <= 18).sort((a, b) => b.can - a.can || a.konum.distanceTo(o.konum) - b.konum.distanceTo(o.konum)); return l[0] ?? null; };
});
const sonuc = await s.evaluate(async (sure) => {
  const ke = window.ke, o = ke.oyuncu, m = o.model;
  const R = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
  window.__rSay = 0; window.__rT = []; const kare = []; const t0 = performance.now(); let oncekiZaman = 0; let vurus = 0, olum = 0, kosuGecis = 0; let sonKos = null;
  const kayit = []; let sonAd = '', sonKlip = '';
  return await new Promise((res) => {
    const g = () => {
      const t = performance.now() - t0;
      let h = o.hedef;
      if (!h || h.olu) { const c = window.__sec(); if (c) { if (h?.olu) olum++; const d = c.konum.distanceTo(o.konum); if (d > 3) ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); o.hedef = c; o.saldiriyor = false; h = c; } }
      if (h && !h.olu && !o.saldiriyor) { window.__rSay = (window.__rSay ?? 0) + 1; window.__rT = (window.__rT ?? []); window.__rT.push(Math.round(t)); R(); }
      const a = m.aktif, klip = a?.getClip()?.name ?? '-', oran = a ? Math.round((a.time / a.getClip().duration) * 100) : null;
      const aktifSavas = !!(h && !h.olu && o.saldiriyor);
      kare.push({ t, ad: m.aktifAd, klip, oran, aktifSavas, surer: m.saldiriKlibiSuruyor(), d: h ? +o.konum.distanceTo(h.konum).toFixed(2) : null });
      if (t < sure * 1000) requestAnimationFrame(g); else { o.saldiriyor = false; o.hedef = null; res({ kare, olum, rSay: window.__rSay, rT: window.__rT, hedefCan: h ? [h.can, h.enCokCan, h.tur.ad] : null }); }
    };
    requestAnimationFrame(g);
  });
}, sure);
const { kare, olum, rSay, rT, hedefCan } = sonuc; console.log('R çağrısı', rSay, JSON.stringify(rT.slice(0, 20)), 'hedef', JSON.stringify(hedefCan));
// çözümleme
let vurusSayisi = 0, kesilen = [], beklesiAra = 0, kosGecis = 0, savasKare = 0, kareMs = [];
for (let i = 1; i < kare.length; i++) {
  const p = kare[i - 1], c = kare[i]; kareMs.push(c.t - p.t);
  if (c.aktifSavas) savasKare++;
  const yeniKlip = c.ad !== p.ad || c.klip !== p.klip || (c.oran < p.oran - 30);
  if (yeniKlip && c.ad.startsWith('saldir')) vurusSayisi++;
  if (yeniKlip && p.ad.startsWith('saldir') && p.aktifSavas && c.aktifSavas) { if ((p.oran ?? 100) < 90) kesilen.push({ ms: Math.round(c.t), once: `${p.ad}%${p.oran}`, sonra: c.ad }); if (c.ad === 'bekle') beklesiAra++; }
  if (c.aktifSavas && p.aktifSavas && ((c.ad === 'kos') !== (p.ad === 'kos'))) kosGecis++;
}
const ort = kareMs.reduce((a, b) => a + b, 0) / kareMs.length;
const rle = []; for (const k of kare) { const e = rle[rle.length - 1]; const ad = `${k.ad}${k.aktifSavas ? '' : '(sv-yok)'}`; if (e && e.ad === ad) { e.n++; e.son = k.oran; } else rle.push({ ad, bas: Math.round(k.t), n: 1, son: k.oran }); }
console.log(`== ${etiket}: ${sure} sn, ${kare.length} kare (ort ${ort.toFixed(1)} ms), savaş karesi ${savasKare}, ölen canavar ${olum}`);
console.log(`vuruş klibi başlangıcı ${vurusSayisi} | KESİLEN (aktif savaşta yarıda) ${kesilen.length} ${JSON.stringify(kesilen.slice(0, 6))} | saldırıdan 'bekle'ye geçiş (savaşta) ${beklesiAra} | koş↔diğer geçiş (savaşta) ${kosGecis}`);
console.log('ilk 40 segment:', rle.slice(0, 40).map((e) => `${e.bas}:${e.ad}x${e.n}(→%${e.son})`).join(' '));
import fs from 'node:fs'; fs.writeFileSync(`${GORSEL}/kayit-${etiket}.json`, JSON.stringify({ etiket, kare: kare.length, vurusSayisi, kesilen, beklesiAra, kosGecis, rle: rle.slice(0, 200) }));
await s.screenshot({ path: `${GORSEL}/20-savas-${etiket}.png` });
await tarayici.close().catch(() => {});
