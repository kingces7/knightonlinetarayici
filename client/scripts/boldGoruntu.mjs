// bold — görsel karşılaştırma: aynı kamera konumlarından ekran görüntüsü (başlangıç, su kenarı, animasyonlu nesne).
// Kullanım: node scripts/boldGoruntu.mjs <harita> <çıktı-öneki>   → <önek>-1.png, -2.png, -3.png
import { edgeAc, haritaAc, bekle } from './_bold.mjs';

const [harita = '14th_oldmoradon', onek = 'bold'] = process.argv.slice(2);
const e = await edgeAc({ en: 1280, boy: 720 });
const { s } = await haritaAc(e.ctx, harita, { en: 1280, boy: 720 });
await bekle(4000);
const noktalar = await s.evaluate(() => {
  const ke = window.ke; const THREE_Box = ke.kamera.kamera.position.constructor; // Vector3
  const merkez = (o) => { const kutu = { min: [1e9, 1e9], max: [-1e9, -1e9] }; o.traverse((m) => { if (!m.geometry) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; if (!b) return; const v1 = new THREE_Box(b.min.x, b.min.y, b.min.z).applyMatrix4(m.matrixWorld), v2 = new THREE_Box(b.max.x, b.max.y, b.max.z).applyMatrix4(m.matrixWorld); kutu.min[0] = Math.min(kutu.min[0], v1.x, v2.x); kutu.min[1] = Math.min(kutu.min[1], v1.z, v2.z); kutu.max[0] = Math.max(kutu.max[0], v1.x, v2.x); kutu.max[1] = Math.max(kutu.max[1], v1.z, v2.z); }); return [(kutu.min[0] + kutu.max[0]) / 2, -(kutu.min[1] + kutu.max[1]) / 2]; };
  const n = [[ke.oyuncu.konum.x, ke.oyuncu.konum.y]];
  const su = ke.sahne.getObjectByName('su'); if (su?.children[0]) n.push(merkez(su.children[0]));
  const nes = ke.sahne.getObjectByName('nesneler'); const anim = nes?.children.find((c) => c.renderOrder === 1); if (anim) n.push(merkez(anim));
  return n;
});
for (let i = 0; i < noktalar.length; i++) {
  await s.evaluate(([x, z]) => { const ke = window.ke; ke.oyuncu.isinla(x, z, ke.arazi); ke.kamera.aci = Math.PI * 0.75; ke.kamera.uzaklik = 16; }, noktalar[i]);
  await bekle(2500);
  await s.screenshot({ path: `${onek}-${i + 1}.png` });
  console.log(`${onek}-${i + 1}.png`, noktalar[i].map((v) => v.toFixed(0)).join(','));
}
await e.kapat();
