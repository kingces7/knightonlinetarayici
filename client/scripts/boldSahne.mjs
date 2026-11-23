// bold — sahne sayımı: nesne/kemik/iskeletli mesh sayısı, çizim çağrısı, kategori başına.
import { edgeAc, haritaAc, bekle } from './_bold.mjs';
const e = await edgeAc();
const { s } = await haritaAc(e.ctx, process.argv[2] ?? '14th_oldmoradon');
await bekle(4000);
console.log(JSON.stringify(await s.evaluate(() => {
  const ke = window.ke; const say = (kok) => { const r = { nesne: 0, kemik: 0, mesh: 0, skin: 0, gorunurMesh: 0 }; kok.traverse((o) => { r.nesne++; if (o.isBone) r.kemik++; if (o.isMesh) { r.mesh++; if (o.visible) r.gorunurMesh++; } if (o.isSkinnedMesh) r.skin++; }); return r; };
  const kat = {}; for (const c of ke.sahne.children) { const ad = c.name || c.type; const r = say(c); kat[ad] = kat[ad] ? Object.fromEntries(Object.entries(kat[ad]).map(([k, v]) => [k, v + r[k]])) : { ...r, adet: 0 }; kat[ad].adet = (kat[ad].adet ?? 0) + 1; }
  return { toplam: say(ke.sahne), canavar: ke.canavarlar.length, npc: ke.npcler.length, cagri: ke.cizici.info.render.calls, ucgen: ke.cizici.info.render.triangles, matrixAuto: ke.sahne.matrixWorldAutoUpdate, kategori: Object.entries(kat).sort((a, b) => b[1].nesne - a[1].nesne).slice(0, 15) };
}), null, 0).replace(/\],\[/g, '],\n['));
await e.kapat();
