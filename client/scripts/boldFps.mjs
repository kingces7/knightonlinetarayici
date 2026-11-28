// bold — FPS taban/önce-sonra ölçümü: bir haritada boşta + koşu kare süresi/çizim yükü/bellek ve CPU profili özeti.
// Kullanım: [KO_HESAP=varuna KO_SIFRE=...] node scripts/boldFps.mjs <yerel|sunucu> <harita> [--tekrar N] [--sure sn] [--x X --z Z] [--profil] [--ab] [--json dosya] [--port 9475]
//   yerel: çevrimdışı (hesap gerekmez). sunucu: varuna ile bağlanır (50 bot varken görünen oyuncu sayısı da yazılır); `--x --z` ile bir noktaya ışınlanır.
import fs from 'node:fs';
import { edgeAc, haritaAc, sunucuyaBaglan, olcEnjekte, bekle } from './_bold.mjs';

const arg = process.argv.slice(2);
const al = (ad, v) => { const i = arg.indexOf(ad); if (i < 0) return v; const x = arg[i + 1]; arg.splice(i, 2); return x; };
const bayrak = (ad) => { const i = arg.indexOf(ad); if (i < 0) return false; arg.splice(i, 1); return true; };
const AB = (() => { const i = arg.indexOf('--ab'); if (i < 0) return false; arg.splice(i, 1); return true; })();
const TEKRAR = Number(al('--tekrar', 2)), SURE = Number(al('--sure', 12)), PORT = Number(al('--port', 9475));
const X = al('--x', null), Z = al('--z', null), JSON_DOSYA = al('--json', null), PROFIL = bayrak('--profil');
const [mod = 'yerel', harita = '14th_oldmoradon'] = arg;

const KOS = (sure) => `(() => { const o = ke.oyuncu; const bas = { x: o.konum.x, y: o.konum.y }; let aci = 0, son = -9999; return (t) => { if (t - son > 1800) { son = t; aci += 1.1; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 18, bas.y + Math.sin(aci) * 18); } }; })()`;
const e = await edgeAc({ port: PORT });
const sonuclar = [];
for (let t = 0; t < TEKRAR; t++) {
  const { s, yuklemeSn } = await haritaAc(e.ctx, harita); await s.bringToFront(); for (const p of e.ctx.pages()) if (p !== s) await p.close().catch(() => {}); // arka plan sekmesi kısılmasın
  let bilgi = {};
  if (mod === 'sunucu') { await sunucuyaBaglan(s, { karakter: 'varuna' }); await bekle(2500); if (X !== null) await s.evaluate(([x, z]) => window.ke.sunucuIsinla(x, z), [Number(X), Number(Z)]); await bekle(6000); }
  else await bekle(4000);
  bilgi = await s.evaluate(() => ({ digerOyuncu: window.ke.digerOyuncular.length, canavar: window.ke.canavarlar.length, npc: window.ke.npcler.length, konum: [Math.round(window.ke.oyuncu.konum.x), Math.round(window.ke.oyuncu.konum.y)] }));
  if (AB) await s.evaluate(() => { const ke = window.ke; const asil = ke.cizici.render.bind(ke.cizici); ke.cizici.render = (a, b) => { if (window.__eski) for (const c of [...ke.canavarlar, ...ke.npcler, ...ke.digerOyuncular]) if (c.model) c.model.kok.visible = true; return asil(a, b); }; });
  await s.evaluate(olcEnjekte, [3, null]); // ısınma (atılır)
  const cdpM = await e.ctx.newCDPSession(s); await cdpM.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {}); await cdpM.send('Performance.enable');
  const mAl = async () => Object.fromEntries((await cdpM.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const m0 = await mAl(); const bos = await s.evaluate(olcEnjekte, [SURE, null]); const m1 = await mAl();
  const aOlc = async (eski) => { if (AB) await s.evaluate((e) => { window.__eski = e; }, eski); const m0 = await mAl(); const bos = await s.evaluate(olcEnjekte, [SURE, null]); const m1 = await mAl(); bos.cpuMsKare = +(1000 * (m1.TaskDuration - m0.TaskDuration) / Math.max(1, bos.fps * SURE)).toFixed(2); await s.evaluate(() => { window.ke.oyuncu.yuruHedef = null; }); const kos = await s.evaluate(olcEnjekte, [SURE, KOS(SURE)]); return { bos, kos }; };
  const kareSayisi = Math.max(1, bos.fps * SURE);
  bos.cpuMsKare = +(1000 * (m1.TaskDuration - m0.TaskDuration) / kareSayisi).toFixed(2); bos.jsMsKare = +(1000 * (m1.ScriptDuration - m0.ScriptDuration) / kareSayisi).toFixed(2); bos.duzenMsKare = +(1000 * ((m1.LayoutDuration - m0.LayoutDuration) + (m1.RecalcStyleDuration - m0.RecalcStyleDuration)) / kareSayisi).toFixed(2);
  let profil = null;
  if (PROFIL && t === TEKRAR - 1) {
    const cdp = await e.ctx.newCDPSession(s); await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {}); await s.bringToFront(); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
    await s.evaluate(olcEnjekte, [SURE, null]); const { profile } = await cdp.send('Profiler.stop');
    const dugum = new Map(profile.nodes.map((n) => [n.id, n])); const oz = new Map(), ebeveyn = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) ebeveyn.set(c, n.id);
    const ad = (n) => { const f = n.callFrame; return `${f.functionName || '(anonim)'} ${f.url.replace(/^.*\/(src|node_modules)\//, '$1/').replace(/\?.*$/, '')}:${f.lineNumber + 1}`; };
    const top = new Map(); for (const id of profile.samples) { const a = ad(dugum.get(id)); oz.set(a, (oz.get(a) ?? 0) + 1); const g = new Set(); let c = id; while (c != null) { const aa = ad(dugum.get(c)); if (!g.has(aa)) { g.add(aa); top.set(aa, (top.get(aa) ?? 0) + 1); } c = ebeveyn.get(c); } }
    const n = profile.samples.length; const liste = (m, f) => [...m].filter(([a]) => f(a)).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([a, v]) => `${(100 * v / n).toFixed(1)}% ${a}`);
    profil = { oz: liste(oz, () => true), projeToplam: liste(top, (a) => /\bsrc\//.test(a)) };
  }
  await s.evaluate(() => { window.ke.oyuncu.yuruHedef = null; });
  const kos = await s.evaluate(olcEnjekte, [SURE, KOS(SURE)]);
  let eskiSonuc = null; if (AB) { eskiSonuc = await aOlc(true); await aOlc(false); console.log(`  A/B ${harita} #${t + 1}: ESKİ (hepsi çizilir) boşta ${eskiSonuc.bos.fps} fps (%1 ${eskiSonuc.bos.fps1}) CPU/kare ${eskiSonuc.bos.cpuMsKare} ms çağrı ${eskiSonuc.bos.cagri} üçgen ${eskiSonuc.bos.ucgen} | koşu ${eskiSonuc.kos.fps} fps (%1 ${eskiSonuc.kos.fps1})`); }
  sonuclar.push({ eski: eskiSonuc, tur: t + 1, yuklemeSn: +yuklemeSn.toFixed(1), bilgi, bos, kos, profil });
  console.log(`${mod}/${harita} #${t + 1} | oyuncu ${bilgi.digerOyuncu} canavar ${bilgi.canavar} npc ${bilgi.npc} @${bilgi.konum} | boşta ${bos.fps} fps (%1 ${bos.fps1}, p99 ${bos.p99} ms, uzun ${bos.enUzun}) çağrı ${bos.cagri} üçgen ${bos.ucgen} doku ${bos.doku} yığın ${bos.yiginMB} MB | CPU/kare ${bos.cpuMsKare} ms (JS ${bos.jsMsKare}, düzen+stil ${bos.duzenMsKare}) | koşu ${kos.fps} fps (%1 ${kos.fps1}, p99 ${kos.p99}, uzun ${kos.enUzun})`);
  if (profil) { console.log('  PROFIL öz süre:'); profil.oz.forEach((x) => console.log('   ', x)); console.log('  PROFIL proje (toplam):'); profil.projeToplam.forEach((x) => console.log('   ', x)); }
  if (mod === 'sunucu') await s.evaluate(() => window.ke.sunucudanAyril?.()).catch(() => {});
  await s.close(); await bekle(mod === 'sunucu' ? 4000 : 500);
}
const ort = (a) => +(sonuclar.reduce((t, x) => t + a(x), 0) / sonuclar.length).toFixed(1);
console.log(`ORTALAMA ${mod}/${harita}: boşta ${ort((x) => x.bos.fps)} fps (%1 ${ort((x) => x.bos.fps1)}, p99 ${ort((x) => x.bos.p99)} ms) | koşu ${ort((x) => x.kos.fps)} fps (%1 ${ort((x) => x.kos.fps1)}, p99 ${ort((x) => x.kos.p99)} ms) | CPU/kare ${ort((x) => x.bos.cpuMsKare)} ms | çağrı ${ort((x) => x.bos.cagri)} üçgen ${ort((x) => x.bos.ucgen)} | yığın ${ort((x) => x.bos.yiginMB)} MB`);
if (JSON_DOSYA) fs.writeFileSync(JSON_DOSYA, JSON.stringify({ tarih: new Date().toISOString(), mod, harita, bayraklar: e.bayraklar, sonuclar }, null, 1));
await e.kapat();
