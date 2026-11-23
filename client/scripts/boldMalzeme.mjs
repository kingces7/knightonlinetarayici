// bold — teşhis: her karede gölgelendirici yeniden hesaplatan malzemeler ve her karede yüklenen dokular.
// Kullanım: node scripts/boldMalzeme.mjs [harita]
import { edgeAc, haritaAc, bekle } from './_bold.mjs';

const harita = process.argv[2] ?? '14th_oldmoradon';
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, harita);
await bekle(4000);
const r = await s.evaluate(async () => {
  const ke = window.ke; const sahne = ke.sahne;
  const yol = (o) => { const p = []; for (let x = o; x && x !== sahne; x = x.parent) p.push(x.name || x.type); return p.reverse().slice(0, 4).join('/'); };
  const malz = new Map(); // malzeme → { kullananlar }
  const dokular = new Map();
  sahne.traverse((o) => {
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!malz.has(m)) malz.set(m, { surum: m.version, nesneler: [] });
      malz.get(m).nesneler.push(o);
      for (const k of Object.keys(m)) { const t = m[k]; if (t && t.isTexture && !dokular.has(t)) dokular.set(t, { surum: t.version, ad: `${m.type}.${k} ${yol(o)}` }); }
      if (m.uniforms) for (const [k, u] of Object.entries(m.uniforms)) { const t = u.value; if (t && t.isTexture && !dokular.has(t)) dokular.set(t, { surum: t.version, ad: `uniform ${k} ${yol(o)}` }); }
    }
  });
  // Karışık kullanım: aynı malzeme hem iskeletli (skinned) hem düz mesh'te, ya da farklı köşe rengi/morph
  const karisik = [];
  for (const [m, v] of malz) {
    const tip = new Set(v.nesneler.map((o) => `${o.isSkinnedMesh ? 'skin' : 'duz'}${o.isInstancedMesh ? '+inst' : ''}${o.geometry?.attributes?.color?.itemSize === 4 ? '+rgba' : ''}${o.geometry?.morphAttributes?.position ? '+morph' : ''}${o.geometry?.attributes?.tangent ? '+tan' : ''}`));
    if (tip.size > 1) karisik.push({ malzeme: `${m.type}#${m.id} ${m.name}`, tipler: [...tip], ornek: v.nesneler.slice(0, 3).map(yol), sayi: v.nesneler.length });
  }
  // 60 kare bekle, sürüm farklarını say
  await new Promise((res) => { let n = 0; const g = () => (++n < 60 ? requestAnimationFrame(g) : res()); requestAnimationFrame(g); });
  const degisenMalz = []; for (const [m, v] of malz) if (m.version !== v.surum) { const o = v.nesneler[0]; degisenMalz.push({ m: `${m.type}#${m.id} ${m.name}`, artis: m.version - v.surum, nesne: yol(o), sayi: v.nesneler.length }); }
  const degisenDoku = []; for (const [t, v] of dokular) if (t.version !== v.surum) degisenDoku.push({ ad: v.ad, artis: t.version - v.surum, boyut: t.image ? `${t.image.width}x${t.image.height}` : '?' });
  const isiklar = []; sahne.traverse((o) => { if (o.isLight) isiklar.push(`${o.type} ${o.name} gölge=${o.castShadow}`); });
  return { malzemeSayisi: malz.size, dokuSayisi: dokular.size, karisik: karisik.slice(0, 30), karisikSayi: karisik.length, degisenMalz: degisenMalz.slice(0, 30), degisenMalzSayi: degisenMalz.length, degisenDoku: degisenDoku.slice(0, 30), degisenDokuSayi: degisenDoku.length, isiklar, program: ke.cizici.info.programs.length, golge: ke.cizici.shadowMap.enabled };
});
console.log(JSON.stringify(r, null, 1));
await e.kapat();
