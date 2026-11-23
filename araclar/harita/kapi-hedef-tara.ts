// Geliştirme aracı (fast): sunucunun çalışan Map klasöründeki her .smd'nin ışınlanma kayıtlarında (kapılar) hedef noktası hedef haritanın içinde mi?
//   node harita/kapi-hedef-tara.ts [Map klasörü]      (varsayılan: oyun-dosyalari/derleme/calistir/Map)
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { smdOku } from './smd.ts';
const dizin = process.argv[2] ?? path.join(DEPO_KOKU, 'oyun-dosyalari', 'derleme', 'calistir', 'Map');
const bolgeler = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', 'bolgeler.json'), 'utf8').replace(/^﻿/, '')) as Record<string, { ad: string }>;
const boyutlar = new Map<string, number>();
const genislik = (ad: string): number => { let g = boyutlar.get(ad); if (g === undefined) { const a = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', ad, 'arazi.json'), 'utf8').replace(/^﻿/, '')); g = (a.boyut - 1) * a.birim; boyutlar.set(ad, g); } return g; };
const kullanilan = new Set((JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'tablolar', 'bolge-sunucu.json'), 'utf8').replace(/^﻿/, '')) as { bolgeler: { smd: string }[] }).bolgeler.map((b) => b.smd.toLowerCase()));
for (const f of fs.readdirSync(dizin).filter((x) => x.toLowerCase().endsWith('.smd')).sort()) {
  if (!kullanilan.has(f.toLowerCase())) continue;
  let s; try { s = smdOku(fs.readFileSync(path.join(dizin, f))); } catch { continue; }
  for (const k of s.kapilar) {
    const hedef = bolgeler[String(k.bolge)]?.ad; if (!hedef) continue;
    const g = genislik(hedef);
    if (k.x === 0 && k.z === 0) continue;
    if (k.x < 0 || k.z < 0 || k.x >= g || k.z >= g) console.log(`${f}: kapı ${k.id} "${k.ad}" millet ${k.millet} → bölge ${k.bolge} (${hedef}, ${g} m) hedef (${k.x},${k.z}) HARİTA DIŞI`);
  }
}
