// Geliştirme aracı (fast): yalnız nesneler.glb (+ animasyon kareleri) yeniden üretir; arazi/doku/çarpışma dosyalarına dokunmaz. npm run harita'nın --nesnesiz olmayan kısmıyla aynı.
//   node harita/nesne-yenile.ts <harita>
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { nesneleriDisaAktar } from './nesneler.ts';
const harita = process.argv[2]; if (!harita) { console.log('Kullanım: node harita/nesne-yenile.ts <harita>'); process.exit(1); }
const hedef = path.join(CIKTI_DIZINI, 'web', 'harita', harita);
const od = new OyunDosyalari();
const { glb, rapor, kareler } = nesneleriDisaAktar(od, harita);
fs.writeFileSync(path.join(hedef, 'nesneler.glb'), glb);
fs.rmSync(path.join(hedef, 'anim'), { recursive: true, force: true });
if (kareler.size) fs.mkdirSync(path.join(hedef, 'anim'), { recursive: true });
for (const [ad, png] of kareler) fs.writeFileSync(path.join(hedef, 'anim', `${ad}.png`), png);
od.kapat();
console.log(`${rapor.nesne} nesne, ${rapor.model} model, ${(rapor.boyut / 1048576).toFixed(1)} MB`);
