// Geliştirme aracı (fast): her haritada donusturulmus carpisma.bin (sunucu .smd'sinden) ile client'ın kendi .opd çarpışma yüzlerini karşılaştırır.
// Fark = görünen nesne ile çarpışma uyuşmuyor: "yalnız .opd duvar" = nesnenin içinden geçilir, "yalnız .smd duvar" = görünmez duvar.
// Zemin: arazinin ≥0,8 m üstündeki yürünebilir nesne zeminleri (köprü, merdiven, kat) için aynı karşılaştırma.
//   node harita/carpisma-uyum.ts [harita ...]      → donusturulmus/tablolar/carpisma-uyum.json
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdYuzleri } from '../model/n3.ts';
import { saglamYuzler } from './smd.ts';

const WEB = path.join(CIKTI_DIZINI, 'web', 'harita');
const HUCRE = 2, BLOK = 32;
const ZEMIN_NORMAL = 0.3;

interface Hucreler { duvar: Set<number>; zemin: Set<number> }

function hucrele(f: Float32Array, N: number, arazi: (x: number, z: number) => number): Hucreler {
  const duvar = new Set<number>(), zemin = new Set<number>();
  const K = Math.ceil(N / HUCRE) + 2;
  for (let t = 0; t < f.length / 9; t++) {
    const o = t * 9;
    const ux = f[o + 3] - f[o], uy = f[o + 4] - f[o + 1], uz = f[o + 5] - f[o + 2], wx = f[o + 6] - f[o], wy = f[o + 7] - f[o + 1], wz = f[o + 8] - f[o + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const u = Math.hypot(nx, ny, nz); if (u < 1e-9) continue;
    const yn = ny / u;
    const x0 = Math.min(f[o], f[o + 3], f[o + 6]), x1 = Math.max(f[o], f[o + 3], f[o + 6]), z0 = Math.min(f[o + 2], f[o + 5], f[o + 8]), z1 = Math.max(f[o + 2], f[o + 5], f[o + 8]);
    const ymin = Math.min(f[o + 1], f[o + 4], f[o + 7]), ymax = Math.max(f[o + 1], f[o + 4], f[o + 7]);
    if (!(x1 >= 0 && z1 >= 0 && x0 < N && z0 < N) || !Number.isFinite(x0 + z0 + ymin)) continue;
    const a0 = Math.max(0, Math.floor(x0 / HUCRE)), a1 = Math.min(K - 1, Math.floor(x1 / HUCRE)), b0 = Math.max(0, Math.floor(z0 / HUCRE)), b1 = Math.min(K - 1, Math.floor(z1 / HUCRE));
    if ((a1 - a0 + 1) * (b1 - b0 + 1) > 400) continue; // dev üçgen (bozuk/zemin plakası): karşılaştırmayı bozmasın
    if (Math.abs(yn) <= ZEMIN_NORMAL) { // duvar: yatay izdüşüm bbox, ama yeterince yüksek (≥1 m) ve arazinin üstünde kalan kısmı varsa
      if (ymax - ymin < 0.8 && ymax - arazi((x0 + x1) / 2, (z0 + z1) / 2) < 1) continue;
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) duvar.add(a * K + b);
    } else if (yn > ZEMIN_NORMAL) { // zemin: hücre merkezi üçgenin içinde ve arazinin ≥0,8 m üstünde
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
        const x = (a + 0.5) * HUCRE, z = (b + 0.5) * HUCRE;
        const d1 = (x - f[o + 6]) * (f[o + 5] - f[o + 8]) - (f[o + 3] - f[o + 6]) * (z - f[o + 8]);
        const d2 = (x - f[o]) * (f[o + 8] - f[o + 2]) - (f[o + 6] - f[o]) * (z - f[o + 2]);
        const d3 = (x - f[o + 3]) * (f[o + 2] - f[o + 5]) - (f[o] - f[o + 3]) * (z - f[o + 5]);
        if ((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) continue;
        const y = f[o + 1] - (nx / u * (x - f[o]) + nz / u * (z - f[o + 2])) / yn;
        if (y - arazi(x, z) >= 0.8) zemin.add(a * K + b);
      }
    }
  }
  return { duvar, zemin };
}

const secili = process.argv.slice(2);
const od = new OyunDosyalari();
const sonuc: Record<string, unknown> = {};
const haritalar = fs.readdirSync(WEB, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).filter((a) => !secili.length || secili.includes(a));
console.log('harita'.padEnd(26), 'smd/opd duvar hücresi  ortak%  yalnız-opd  yalnız-smd | zemin: smd/opd ortak%');
for (const ad of haritalar) {
  const d = path.join(WEB, ad);
  if (!fs.existsSync(path.join(d, 'carpisma.bin')) || !fs.existsSync(path.join(d, 'arazi.bin'))) continue;
  let opd: Float32Array; try { opd = saglamYuzler(opdYuzleri(od.oku(`Zones/${ad}.opd`))).yuzler; } catch { continue; }
  const a = JSON.parse(fs.readFileSync(path.join(d, 'arazi.json'), 'utf8').replace(/^﻿/, '')) as { boyut: number; birim: number };
  const b = fs.readFileSync(path.join(d, 'arazi.bin'));
  const yuk = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + a.boyut * a.boyut * 4));
  const arazi = (x: number, z: number): number => { const i = Math.min(Math.max(Math.round(x / a.birim), 0), a.boyut - 1), j = Math.min(Math.max(Math.round(z / a.birim), 0), a.boyut - 1); return yuk[i * a.boyut + j]; };
  const N = (a.boyut - 1) * a.birim;
  const c = fs.readFileSync(path.join(d, 'carpisma.bin'));
  const bin = new Float32Array(c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength));
  const A = hucrele(bin, N, arazi), B = hucrele(opd, N, arazi);
  const K = Math.ceil(N / HUCRE) + 2, blokHucre = BLOK / HUCRE;
  const say = (x: Set<number>, y: Set<number>) => { let ort = 0; for (const k of x) if (y.has(k)) ort++; return { ortak: ort, birlesim: x.size + y.size - ort }; };
  const dv = say(A.duvar, B.duvar), zm = say(A.zemin, B.zemin);
  // sıcak bloklar: duvar farkı en yoğun 32 m blokları
  const blok = new Map<number, { sadeceOpd: number; sadeceSmd: number; zOpd: number; zSmd: number }>();
  const ekle = (k: number, alan: 'sadeceOpd' | 'sadeceSmd' | 'zOpd' | 'zSmd') => { const bk = Math.floor(Math.floor(k / K) / blokHucre) * 100000 + Math.floor((k % K) / blokHucre); let e = blok.get(bk); if (!e) blok.set(bk, e = { sadeceOpd: 0, sadeceSmd: 0, zOpd: 0, zSmd: 0 }); e[alan]++; };
  for (const k of B.duvar) if (!A.duvar.has(k)) ekle(k, 'sadeceOpd');
  for (const k of A.duvar) if (!B.duvar.has(k)) ekle(k, 'sadeceSmd');
  for (const k of B.zemin) if (!A.zemin.has(k)) ekle(k, 'zOpd');
  for (const k of A.zemin) if (!B.zemin.has(k)) ekle(k, 'zSmd');
  const sicak = [...blok.entries()].map(([k, v]) => ({ x: Math.floor(k / 100000) * BLOK + BLOK / 2, z: (k % 100000) * BLOK + BLOK / 2, ...v, toplam: v.sadeceOpd + v.sadeceSmd + v.zOpd + v.zSmd })).sort((p, q) => q.toplam - p.toplam).slice(0, 8);
  sonuc[ad] = { ucgenSmd: bin.length / 9, ucgenOpd: opd.length / 9, duvarSmd: A.duvar.size, duvarOpd: B.duvar.size, duvarOrtakYuzde: dv.birlesim ? Math.round(dv.ortak / dv.birlesim * 100) : 100, yalnizOpdDuvar: B.duvar.size - dv.ortak, yalnizSmdDuvar: A.duvar.size - dv.ortak, zeminSmd: A.zemin.size, zeminOpd: B.zemin.size, zeminOrtakYuzde: zm.birlesim ? Math.round(zm.ortak / zm.birlesim * 100) : 100, sicak };
  const s = sonuc[ad] as { duvarSmd: number; duvarOpd: number; duvarOrtakYuzde: number; yalnizOpdDuvar: number; yalnizSmdDuvar: number; zeminSmd: number; zeminOpd: number; zeminOrtakYuzde: number };
  console.log(ad.padEnd(26), `${s.duvarSmd}/${s.duvarOpd}`.padEnd(22), `${s.duvarOrtakYuzde}%`.padEnd(8), String(s.yalnizOpdDuvar).padEnd(11), String(s.yalnizSmdDuvar).padEnd(10), `| ${s.zeminSmd}/${s.zeminOpd} ${s.zeminOrtakYuzde}%`);
}
od.kapat();
fs.writeFileSync(path.join(CIKTI_DIZINI, 'tablolar', 'carpisma-uyum.json'), JSON.stringify(sonuc, null, 1));
