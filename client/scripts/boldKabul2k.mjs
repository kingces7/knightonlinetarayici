// bold — kabul testi: engelli saldırıda hedef/saldiriyor neden sıfırlanıyor? (boldKabul2j sayfası açık olmalı)
import { baglan, bekle } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const r = await s.evaluate(async () => {
  const ke = window.ke, o = ke.oyuncu; const log = []; const t0 = performance.now();
  const sar = (ad) => { let v = o[ad]; Object.defineProperty(o, ad, { configurable: true, get() { return v; }, set(y) { if (v !== y && (ad === 'saldiriyor' ? y === false : y === null)) log.push({ ad, t: Math.round(performance.now() - t0), iz: new Error().stack.split('\n').slice(2, 4).map((x) => x.trim().replace(/http:\/\/localhost:5173/, '').replace(/\?t=\d+/, '')).join(' <- ') }); v = y; } }); };
  sar('saldiriyor'); sar('hedef');
  const c = ke.canavarlar.filter((c) => !c.olu && c.agModu && c.tur.seviye >= 2 && c.tur.seviye <= 18).sort((a, b) => a.konum.distanceTo(o.konum) - b.konum.distanceTo(o.konum))[0];
  ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); await new Promise((r) => setTimeout(r, 1500));
  const t1 = performance.now() - t0; o.hedef = c; o.saldiriyor = false; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
  const iz = []; await new Promise((res) => { const g = () => { iz.push([Math.round(performance.now() - t0), o.model.aktifAd, o.saldiriyor, !!o.hedef, c.olu, c.can, +o.konum.distanceTo(c.konum).toFixed(1)]); if (performance.now() - t0 < 14000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  const oz = []; let son = ''; for (const x of iz) { const k = `${x[1]}|${x[2]}|${x[3]}|${x[4]}`; if (k !== son) { oz.push(x.join(',')); son = k; } }
  return { ad: c.tur.ad, t1, log, oz: oz.slice(0, 20) };
});
console.log(r.ad, r.t1); for (const l of r.log) console.log(l.ad, l.t, l.iz); console.log(r.oz.join('\n'));
await tarayici.close().catch(() => {});
