// Geliştirme aracı (fast): bir noktanın çevresindeki çarpışma üçgenlerini listeler/karşılaştırır.
//   node harita/carpisma-analiz.ts <harita> <x> <z> [yarıçap=6] [--opd]    (--opd: client .opd yüzleri; yoksa donusturulmus carpisma.bin)
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdYuzleri } from '../model/n3.ts';
import { smdOku } from './smd.ts';
import { SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';
import { SUNUCU_HARITASI } from './eslesme.ts';

export function yuzleriAl(harita: string, kaynak: 'bin' | 'opd' | 'smd'): Float32Array {
  if (kaynak === 'opd') { const od = new OyunDosyalari(); const f = opdYuzleri(od.oku(`Zones/${harita}.opd`)); od.kapat(); return f; }
  if (kaynak === 'smd') return smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, SUNUCU_HARITASI[harita] ?? `${harita}.smd`))).yuzler;
  const b = fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'carpisma.bin'));
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
}

export function yakin(f: Float32Array, x: number, z: number, r: number): number[] {
  const l: number[] = [];
  for (let t = 0; t < f.length / 9; t++) {
    const o = t * 9;
    const x0 = Math.min(f[o], f[o + 3], f[o + 6]), x1 = Math.max(f[o], f[o + 3], f[o + 6]), z0 = Math.min(f[o + 2], f[o + 5], f[o + 8]), z1 = Math.max(f[o + 2], f[o + 5], f[o + 8]);
    if (x1 >= x - r && x0 <= x + r && z1 >= z - r && z0 <= z + r) l.push(t);
  }
  return l;
}

if (process.argv[1]?.endsWith('carpisma-analiz.ts')) {
  const [harita, xs, zs, rs, ...bayrak] = process.argv.slice(2);
  const kaynak = process.argv.includes('--opd') ? 'opd' : process.argv.includes('--smd') ? 'smd' : 'bin';
  const f = yuzleriAl(harita, kaynak), x = +xs, z = +zs, r = +(rs && !rs.startsWith('--') ? rs : 6);
  const l = yakin(f, x, z, r);
  console.log(`${kaynak}: toplam ${f.length / 9} üçgen, (${x},${z}) r=${r} çevresinde ${l.length}`);
  for (const t of l.slice(0, 120)) {
    const o = t * 9; const v = Array.from(f.subarray(o, o + 9));
    const ux = v[3] - v[0], uy = v[4] - v[1], uz = v[5] - v[2], wx = v[6] - v[0], wy = v[7] - v[1], wz = v[8] - v[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const u = Math.hypot(nx, ny, nz) || 1; ny /= u;
    console.log(String(t).padStart(6), `ny=${ny.toFixed(2)}`, [0, 3, 6].map((i) => `(${v[i].toFixed(1)},${v[i + 1].toFixed(1)},${v[i + 2].toFixed(1)})`).join(' '));
  }
}
