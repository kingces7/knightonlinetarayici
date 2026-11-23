// Geliştirme aracı (fast): mevcut su.json dosyalarındaki "asılı" su üçgenlerini (arazinin 20 m'den fazla üstünde, bkz. nehir.ts SU_DERIN_ESIK) atar; haritayı yeniden üretmeden.
// (npm run harita da aynı filtreyi uygular.) Idempotent.   node harita/su-ayikla.ts [harita ...]
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { asiliSuUcgenleriniAyikla } from './nehir.ts';
const kok = path.join(CIKTI_DIZINI, 'web', 'harita'); const secili = process.argv.slice(2);
for (const ad of fs.readdirSync(kok)) {
  const d = path.join(kok, ad); if ((secili.length && !secili.includes(ad)) || !fs.existsSync(path.join(d, 'su.json'))) continue;
  const a = JSON.parse(fs.readFileSync(path.join(d, 'arazi.json'), 'utf8')); const b = fs.readFileSync(path.join(d, 'arazi.bin'));
  const h = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + a.boyut * a.boyut * 4));
  const arazi = (x: number, z: number) => h[Math.min(Math.max(Math.round(x / a.birim), 0), a.boyut - 1) * a.boyut + Math.min(Math.max(Math.round(z / a.birim), 0), a.boyut - 1)];
  const yol = path.join(d, 'su.json'); const su = JSON.parse(fs.readFileSync(yol, 'utf8').replace(/^﻿/, '')) as { nehirler: { ind: number[]; k: number[][] }[] };
  let atlanan = 0, toplam = 0;
  for (const n of su.nehirler) { toplam += n.ind.length / 3; const s = asiliSuUcgenleriniAyikla(n.ind, n.k, arazi); n.ind = s.ind; atlanan += s.atlanan; }
  if (atlanan) { fs.writeFileSync(yol, JSON.stringify(su)); console.log(`${ad}: ${atlanan}/${toplam} üçgen atıldı`); }
}
