// bold — işlemci profili: haritada koşarken hangi fonksiyonlar süre yiyor.
// Kullanım: node scripts/boldProfil.mjs <harita> [sure_sn=10] [--bos] [--cpuprofile dosya]
import { edgeAc, haritaAc, kosEnjekte, bekle } from './_bold.mjs';
import fs from 'node:fs';

const arg = process.argv.slice(2);
const bosta = arg.includes('--bos'); const ci = arg.indexOf('--cpuprofile'); const dosya = ci >= 0 ? arg.splice(ci, 2)[1] : null;
const [harita = '14th_oldmoradon', sureS = '10'] = arg.filter((a) => !a.startsWith('--'));
const sure = Number(sureS);
const e = await edgeAc();
const { s, yuklemeSn } = await haritaAc(e.ctx, harita);
console.log(`yükleme ${yuklemeSn.toFixed(1)} sn`);
await bekle(4000);
const cdp = await e.ctx.newCDPSession(s);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Profiler.start');
if (bosta) await bekle(sure * 1000); else await s.evaluate(kosEnjekte, sure);
const { profile } = await cdp.send('Profiler.stop');
if (dosya) fs.writeFileSync(dosya, JSON.stringify(profile));
// Öz süre (self) ve toplam süre fonksiyon başına
const dugum = new Map(profile.nodes.map((n) => [n.id, n]));
const ebeveyn = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) ebeveyn.set(c, n.id);
const ozSayi = new Map(); for (const id of profile.samples) ozSayi.set(id, (ozSayi.get(id) ?? 0) + 1);
const ad = (n) => { const f = n.callFrame; const u = f.url.replace(/^.*\/(src|node_modules)\//, '$1/').replace(/\?.*$/, ''); return `${f.functionName || '(anonim)'} ${u}:${f.lineNumber + 1}`; };
const dt = (profile.endTime - profile.startTime) / 1000 / profile.samples.length; // ms/örnek
const oz = new Map(), top = new Map();
for (const [id, say] of ozSayi) {
  const n = dugum.get(id); const a = ad(n); oz.set(a, (oz.get(a) ?? 0) + say);
  const gorulen = new Set(); let c = id; while (c != null) { const aa = ad(dugum.get(c)); if (!gorulen.has(aa)) { gorulen.add(aa); top.set(aa, (top.get(aa) ?? 0) + say); } c = ebeveyn.get(c); }
}
const toplamMs = profile.samples.length * dt;
const yaz = (m, baslik) => { console.log(`\n== ${baslik} (toplam ${toplamMs.toFixed(0)} ms)`); for (const [a, v] of [...m].sort((x, y) => y[1] - x[1]).slice(0, 35)) console.log(`${(v * dt).toFixed(0).padStart(7)} ms ${(100 * v / profile.samples.length).toFixed(1).padStart(5)}%  ${a}`); };
yaz(oz, 'ÖZ SÜRE'); yaz(top, 'TOPLAM SÜRE (alt çağrılar dahil)');
await e.kapat();
