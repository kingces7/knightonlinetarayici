// bold — kabul testi: saldiriyor/hedef neden sıfırlanıyor? Özelliklere tuzak koyup yığın izi alır (R'yi test yeniden basmaz).
import { baglan, bekle } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const r = await s.evaluate(async () => {
  const ke = window.ke, o = ke.oyuncu; const log = [];
  const sar = (ad) => { let v = o[ad]; Object.defineProperty(o, ad, { configurable: true, get() { return v; }, set(y) { if (v !== y && (ad === 'saldiriyor' ? y === false : y === null)) log.push({ ad, t: Math.round(performance.now()), iz: new Error().stack.split('\n').slice(2, 5).map((x) => x.trim().replace(/http:\/\/localhost:5173/, '')).join(' <- ') }); v = y; } }); };
  sar('saldiriyor'); sar('hedef');
  const c = ke.canavarlar.filter((c) => !c.olu && c.agModu && c.tur.seviye >= 2).sort((a, b) => b.can - a.can)[0];
  ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); await new Promise((r) => setTimeout(r, 1500));
  o.hedef = c; o.saldiriyor = false; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
  const bas = performance.now(); const olay = [];
  await new Promise((res) => { const g = () => { olay.push([Math.round(performance.now() - bas), o.model.aktifAd, o.saldiriyor, !!o.hedef, c.olu, +o.konum.distanceTo(c.konum).toFixed(1), c.can]); if (performance.now() - bas < 9000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  const durum = { hedefAd: c.tur.ad, canSon: c.can, olu: c.olu };
  o.saldiriyor = false; o.hedef = null;
  // olay özeti: yalnız değişimler
  const oz = []; let son = ''; for (const x of olay) { const k = `${x[1]}|${x[2]}|${x[3]}|${x[4]}`; if (k !== son) { oz.push(x.join(',')); son = k; } }
  return { log, durum, oz: oz.slice(0, 40) };
});
console.log(JSON.stringify(r.durum)); for (const l of r.log.slice(0, 12)) console.log(l.ad, l.t, l.iz); console.log(r.oz.join('\n'));
await tarayici.close().catch(() => {});
