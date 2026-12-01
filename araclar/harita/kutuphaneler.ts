// Harita başına nesne kütüphaneleri (düzenleyici için)
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { nesneKutuphanesiniCikart } from './nesneler.ts';

const od = new OyunDosyalari();
const haritalar = fs.readdirSync(path.join(od.kok, 'Zones'))
  .filter((f) => f.endsWith('.opd'))
  .map((f) => f.replace(/\.opd$/, ''));

const kutuphaneler: Record<string, Array<{ ad: string; kimlik: string | number }>> = {};

for (const harita of haritalar) {
  try {
    kutuphaneler[harita] = nesneKutuphanesiniCikart(od, harita);
    console.log(`${harita}: ${kutuphaneler[harita].length} nesne`);
  } catch (e) {
    console.warn(`${harita}: ${(e as Error).message}`);
  }
}

const klasor = path.join(CIKTI_DIZINI, 'duzenleyici');
oyunDisindaOlmali(klasor);
fs.mkdirSync(klasor, { recursive: true });
fs.writeFileSync(path.join(klasor, 'kutuphaneler.json'), JSON.stringify(kutuphaneler, null, 2) + '\n');
console.log(`Yazıldı: ${path.relative('.', path.join(klasor, 'kutuphaneler.json'))}`);
