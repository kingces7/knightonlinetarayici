// bold — A/B: dokuları harita yüklenince GPU'ya önceden yüklemek (renderer.initTexture) ilk-görülme takılmasını azaltıyor mu?
// Her tekrar YENİ sayfa (soğuk GPU yükleme). A: ek işlem yok. B: sahnedeki tüm dokular initTexture ile önceden yüklenir (süre ölçülür).
// Kullanım: node scripts/boldDokuOn.mjs [harita] [tekrar=3] [sure_sn=15]
import { edgeAc, haritaAc, kosEnjekte, bekle } from './_bold.mjs';
const [harita = '14th_oldmoradon', tekrar = '3', sure = '15'] = process.argv.slice(2);
const e = await edgeAc();
const OLC = async ([sure, on]) => {
  const ke = window.ke; let onMs = 0, sayi = 0;
  if (on) { const t0 = performance.now(); const seen = new Set(); ke.sahne.traverse((o) => { for (const m of [o.material ?? []].flat()) for (const k of Object.keys(m)) { const t = m[k]; if (t && t.isTexture && !seen.has(t)) { seen.add(t); ke.cizici.initTexture(t); sayi++; } } }); onMs = performance.now() - t0; }
  const o = ke.oyuncu; const bas = { x: o.konum.x, y: o.konum.y }; let aci = 0, son = -9999; const k = [];
  const d0 = ke.cizici.info.memory.textures;
  await new Promise((res) => { let onc = performance.now(); const t0 = onc; const g = () => { const t = performance.now(); k.push(t - onc); onc = t; if (t - son > 1500) { son = t; aci += 1.3; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 25, bas.y + Math.sin(aci) * 25); } if (t - t0 < sure * 1000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  o.yuruHedef = null; k.shift(); const kk = [...k].sort((a, b) => a - b), n = kk.length, top = kk.reduce((a, b) => a + b, 0);
  return { onYuklemeMs: Math.round(onMs), onYuklenenDoku: sayi, fps: +(1000 * n / top).toFixed(1), p99: +kk[Math.floor(n * 0.99)].toFixed(1), enUzun: +kk[n - 1].toFixed(1), kare12: kk.filter((x) => x > 12).length, kare20: kk.filter((x) => x > 20).length, yeniDoku: ke.cizici.info.memory.textures - d0 };
};
const sonuc = { A: [], B: [] };
for (let i = 0; i < Number(tekrar); i++) for (const on of [false, true]) {
  const { s, yuklemeSn } = await haritaAc(e.ctx, harita); await bekle(3500);
  const r = await s.evaluate(OLC, [Number(sure), on]); sonuc[on ? 'B' : 'A'].push(r); console.log(on ? 'B(önyükleme)' : 'A(mevcut)    ', `yükleme ${yuklemeSn.toFixed(1)}s`, JSON.stringify(r)); await s.close();
}
const ort = (l, a) => +(l.reduce((t, x) => t + x[a], 0) / l.length).toFixed(1);
for (const a of ['fps', 'p99', 'enUzun', 'kare12', 'kare20', 'yeniDoku']) console.log(a.padEnd(9), 'A', ort(sonuc.A, a), ' B', ort(sonuc.B, a));
await e.kapat();
