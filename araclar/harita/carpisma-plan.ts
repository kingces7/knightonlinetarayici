// Geliştirme aracı (fast): bir bölgenin yukarıdan çarpışma planı (PNG). Zemin = arazi yüksekliği (gri); üçgen kenarları:
// smd = kırmızı, opd = yeşil, bin (client'ın kullandığı) = sarı. Duvar üçgenleri kalın.
//   node harita/carpisma-plan.ts <harita> <x0> <z0> <genislik> <yukseklik> <cikti.png> [px/m=8] [kaynaklar: smd,opd,bin]
import fs from 'node:fs';
import { pngKodla } from '../ortak/png.ts';
import { Dunya } from './yuruyus-sim.ts';
import { yuzleriAl } from './carpisma-analiz.ts';

export function plan(harita: string, x0: number, z0: number, w: number, h: number, px: number, kaynaklar: ('smd' | 'opd' | 'bin')[]): { genislik: number; yukseklik: number; rgba: Uint8Array } {
  const d = new Dunya(harita, 'bin');
  const W = Math.round(w * px), H = Math.round(h * px);
  const rgba = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const y = d.yukseklikAl(x0 + i / px, z0 + (H - 1 - j) / px); // yukarı = +z
    const g = Math.max(0, Math.min(255, 90 + y * 6));
    rgba.set([g, g, g, 255], (j * W + i) * 4);
  }
  const nokta = (x: number, z: number, r: number, gg: number, b: number) => {
    const i = Math.round((x - x0) * px), j = H - 1 - Math.round((z - z0) * px);
    if (i < 0 || j < 0 || i >= W || j >= H) return; rgba.set([r, gg, b, 255], (j * W + i) * 4);
  };
  const cizgi = (ax: number, az: number, bx: number, bz: number, rr: number, gg: number, bb: number) => {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) * px));
    for (let k = 0; k <= n; k++) nokta(ax + (bx - ax) * k / n, az + (bz - az) * k / n, rr, gg, bb);
  };
  const renk: Record<string, [number, number, number]> = { smd: [255, 40, 40], opd: [40, 255, 90], bin: [255, 230, 0] };
  for (const k of kaynaklar) {
    const f = yuzleriAl(harita, k);
    for (let t = 0; t < f.length / 9; t++) {
      const o = t * 9;
      const mx = Math.max(f[o], f[o + 3], f[o + 6]), nx = Math.min(f[o], f[o + 3], f[o + 6]), mz = Math.max(f[o + 2], f[o + 5], f[o + 8]), nz = Math.min(f[o + 2], f[o + 5], f[o + 8]);
      if (mx < x0 || nx > x0 + w || mz < z0 || nz > z0 + h) continue;
      for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) cizgi(f[o + a], f[o + a + 2], f[o + b], f[o + b + 2], ...renk[k]);
    }
  }
  // koordinat ızgarası: her 10 m'de bir işaret + 50 m çizgisi
  for (let x = Math.ceil(x0 / 10) * 10; x < x0 + w; x += 10) for (let j = 0; j < H; j++) if (x % 50 === 0 || j % 8 < 2) { const i = Math.round((x - x0) * px); if (i >= 0 && i < W) rgba.set([80, 160, 255, 255], (j * W + i) * 4); }
  for (let z = Math.ceil(z0 / 10) * 10; z < z0 + h; z += 10) for (let i = 0; i < W; i++) if (z % 50 === 0 || i % 8 < 2) { const j = H - 1 - Math.round((z - z0) * px); if (j >= 0 && j < H) rgba.set([80, 160, 255, 255], (j * W + i) * 4); }
  return { genislik: W, yukseklik: H, rgba };
}

if (process.argv[1]?.endsWith('carpisma-plan.ts')) {
  const [harita, x0, z0, w, h, cikti, px = '8', kay = 'smd,opd'] = process.argv.slice(2);
  const r = plan(harita, +x0, +z0, +w, +h, +px, kay.split(',') as ('smd')[]);
  fs.writeFileSync(cikti, pngKodla(r.genislik, r.yukseklik, r.rgba));
  console.log('yazıldı', cikti, r.genislik, 'x', r.yukseklik);
}
