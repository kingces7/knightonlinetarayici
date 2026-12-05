// Pazar tezgâhının orijinal modelleri (Misc/obj_counter, buyer, obj_counter_g .n3shape) → donusturulmus/web/esya/tezgah-{satis,alis,premium}.glb
//   npm run tezgah
// KnightOnline.exe (0x5952D0): premium pazar obj_counter_g, değilse alış tezgâhı buyer, değilse obj_counter.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { shapeOku, pmeshOku } from '../model/n3.ts';
import { GlbYazici } from '../model/gltf.ts';
import { dokuPng } from '../model/dokuYardim.ts';

const od = new OyunDosyalari();
const hedef = path.join(CIKTI_DIZINI, 'web', 'esya');
fs.mkdirSync(hedef, { recursive: true });

for (const [ad, dosya] of [['satis', 'obj_counter'], ['alis', 'buyer'], ['premium', 'obj_counter_g']] as const) {
  const g = new GlbYazici();
  const cocuklar = shapeOku(od.oku(`Misc/${dosya}.n3shape`)).parcalar.map((p) => {
    const m = pmeshOku(od.oku(p.mesh));
    const doku = p.dokular[0] ? dokuPng(od, p.dokular[0]) : null;
    if (!doku) throw new Error(`${dosya}: doku okunamadı (${p.dokular[0]})`);
    const mz = g.malzeme(p.dokular[0]!, doku.png, doku.alfa, doku.alfa !== 'OPAQUE');
    return g.dugum({ mesh: g.mesh(p.mesh, [{ konum: m.konum, normal: m.normal, uv: m.uv, indeks: m.indeks, malzeme: mz }]), konum: p.pivot });
  });
  // shape'in kendi konumu yazılmaz: orijinal istemci tezgâhın konum ve dönüşünü karaktere göre yeniden ayarlar
  g.dugum({ ad: `tezgah-${ad}`, konum: [0, 0, 0], cocuklar }, true);
  fs.writeFileSync(path.join(hedef, `tezgah-${ad}.glb`), g.glb());
  console.log(`tezgah-${ad}.glb <- Misc/${dosya}.n3shape`);
}
