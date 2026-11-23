// bold — A/B ölçümü aynı sayfada: forceSinglePass kapalı (eski, iki geçiş) ↔ açık (yeni). Koşu senaryosu, dönüşümlü 3+3 tekrar.
// Kullanım: node scripts/boldAB.mjs [harita] [sure_sn=10] [--mod gecis|ekran]
//   gecis: forceSinglePass kapalı/açık; ekran: ekran dışı animasyon seyreltmesi kapalı/açık
import { edgeAc, haritaAc, bekle } from './_bold.mjs';
const arg = process.argv.slice(2); const mi = arg.indexOf('--mod'); const MOD = mi >= 0 ? arg.splice(mi, 2)[1] : 'gecis';
const [harita = '14th_oldmoradon', sureS = '10'] = arg;
const e = await edgeAc();
const { s, yuklemeSn } = await haritaAc(e.ctx, harita);
console.log(`[${MOD}] ${harita} yükleme ${yuklemeSn.toFixed(1)} sn`);
await bekle(4000);
const olc = (tek) => s.evaluate(async ([tek, sure, mod]) => {
  const ke = window.ke;
  if (mod === 'gecis') ke.sahne.traverse((o) => { for (const m of [o.material ?? []].flat()) if (m.transparent && m.side === 2) m.forceSinglePass = tek; });
  else for (const c of [...ke.canavarlar, ...ke.npcler]) { if (!c.model) continue; if (tek) { delete c.model.ekranDisi; c.model.ekranDisi = false; delete c.grup.matrixWorldAutoUpdate; c.grup.matrixWorldAutoUpdate = true; } else { c.model.yakala(); Object.defineProperty(c.model, 'ekranDisi', { get: () => false, set: () => {}, configurable: true }); Object.defineProperty(c.grup, 'matrixWorldAutoUpdate', { get: () => true, set: () => {}, configurable: true }); } }
  const o = ke.oyuncu; const bas = { x: o.konum.x, y: o.konum.y }; let aci = 0, son = 0;
  const k = []; const uzun = []; const po = new PerformanceObserver((l) => l.getEntries().forEach((x) => uzun.push(x.duration))); po.observe({ type: 'longtask' });
  await new Promise((res) => { let onc = performance.now(); const t0 = onc; const g = () => { const t = performance.now(); k.push(t - onc); onc = t; if (t - son > 1500) { son = t; aci += 1.3; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 25, bas.y + Math.sin(aci) * 25); } if (t - t0 < sure * 1000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  po.disconnect(); o.yuruHedef = null; o.isinla(bas.x, bas.y, ke.arazi);
  k.shift(); k.sort((a, b) => a - b); const n = k.length, top = k.reduce((a, b) => a + b, 0); const kotu = k.slice(Math.floor(n * 0.99));
  return { fps: +(1000 * n / top).toFixed(1), fps1: +(1000 * kotu.length / kotu.reduce((a, b) => a + b, 0)).toFixed(1), medyan: +k[n >> 1].toFixed(1), p99: +k[Math.floor(n * 0.99)].toFixed(1), enUzun: +k[n - 1].toFixed(1), uzun: uzun.length, uzunMs: Math.round(uzun.reduce((a, b) => a + b, 0)) };
}, [tek, Number(sureS), MOD]);
const sonuc = { eski: [], yeni: [] };
for (let i = 0; i < 3; i++) for (const tek of [false, true]) { await bekle(1500); const r = await olc(tek); sonuc[tek ? 'yeni' : 'eski'].push(r); console.log(tek ? 'YENİ' : 'ESKİ', JSON.stringify(r)); }
const ort = (l, a) => +(l.reduce((t, x) => t + x[a], 0) / l.length).toFixed(1);
for (const a of ['fps', 'fps1', 'medyan', 'p99', 'enUzun', 'uzun', 'uzunMs']) console.log(`${a.padEnd(7)} eski ${ort(sonuc.eski, a)}  yeni ${ort(sonuc.yeni, a)}`);
await e.kapat();
