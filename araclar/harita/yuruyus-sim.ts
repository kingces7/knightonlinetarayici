// Yürüme benzetimi (fast): client'ın hareket kodunu (varliklar.ts hareketEt/zeminBul + carpisma.ts) Node'da aynen tekrarlar.
// Çarpışma kaynağını (smd / opd / bin) seçip bir noktadan diğerine düz yürümeyi dener. Tarayıcı gerekmez.
//   node harita/yuruyus-sim.ts <harita> <kaynak:bin|opd|smd> x0 z0 x1 z1
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { Carpisma } from '../../client/src/dunya/carpisma.ts';
import { YAMAC_HARITALARI, dikYokus } from '../../client/src/dunya/yamac.ts';
import { yuzleriAl } from './carpisma-analiz.ts';

const BASAMAK = 0.7, YARICAP = 0.4;

export class Dunya {
  readonly n: number; readonly h: Float32Array; readonly c: Carpisma; readonly harita: string;
  constructor(harita: string, kaynak: 'bin' | 'opd' | 'smd' | Float32Array) {
    const a = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'arazi.json'), 'utf8'));
    this.harita = harita; this.n = a.boyut;
    const b = fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', harita, 'arazi.bin'));
    this.h = new Float32Array(b.buffer, b.byteOffset, this.n * this.n);
    this.c = new Carpisma(typeof kaynak === 'string' ? yuzleriAl(harita, kaynak) : kaynak, (this.n - 1) * 4);
  }
  yukseklikAl(x: number, z: number): number {
    const n = this.n, bi = 4;
    const fx = Math.min(Math.max(x / bi, 0), n - 1.001), fz = Math.min(Math.max(z / bi, 0), n - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
    const h = (i: number, j: number) => this.h[i * n + j];
    if (ax + az <= 1) return h(ix, iz) + (h(ix + 1, iz) - h(ix, iz)) * ax + (h(ix, iz + 1) - h(ix, iz)) * az;
    return h(ix + 1, iz + 1) + (h(ix, iz + 1) - h(ix + 1, iz + 1)) * (1 - ax) + (h(ix + 1, iz) - h(ix + 1, iz + 1)) * (1 - az);
  }
}

export class Yuruyen {
  x: number; z: number; y: number; d: Dunya;
  constructor(d: Dunya, x: number, z: number) { this.d = d; this.x = x; this.z = z; this.y = d.yukseklikAl(x, z); }
  private zeminBul(x: number, z: number): { y: number; kat: boolean } {
    const t = this.d.yukseklikAl(x, z), ay = this.y;
    let f = this.d.c.zemin(x, z, ay + BASAMAK);
    if (f === null) { const g = this.d.c.zeminBilgi(x, z, ay + 1.6); if (g && g.egim < 0.97 && g.y > t + 0.05) f = g.y; }
    return f !== null && f > t + 0.05 ? { y: f, kat: true } : { y: t, kat: false };
  }
  /** client hareketEt ile aynı */
  adim(dx: number, dz: number): void {
    const y = this.y;
    const dene = (ax: number, az: number): boolean => {
      let nx = this.x + ax, nz = this.z + az;
      [nx, nz] = this.d.c.duvarlardanIt(nx, nz, y, YARICAP);
      const zz = this.zeminBul(nx, nz);
      const mesafe = Math.hypot(nx - this.x, nz - this.z);
      if (!zz.kat && zz.y - y > 0.25 && (zz.y - y) / Math.max(mesafe, 0.05) > 1.4) return false;
      if (!zz.kat && YAMAC_HARITALARI.has(this.d.harita) && dikYokus(this.d.h, this.d.n, 4, nx, nz, nx - this.x, nz - this.z)) return false;
      this.x = nx; this.z = nz; return true;
    };
    if (!dene(dx, dz) && !dene(dx, 0)) dene(0, dz);
  }
  yerlestir(dt = 1 / 60): void { const hedef = this.zeminBul(this.x, this.z).y; this.y += (hedef - this.y) * Math.min(1, dt * 16); }
}

export interface YuruSonuc { vardi: boolean; x: number; z: number; y: number; enAlcakY: number; enYuksekY: number; mesafe: number; iz: [number, number, number][] }
/** (x0,z0)'dan her biri sırayla (noktalar) yürür; her noktaya en çok 4 m/sn hızla. */
export function yuru(d: Dunya, x0: number, z0: number, noktalar: [number, number][], hiz = 4.5, baslangicY?: number): YuruSonuc {
  const w = new Yuruyen(d, x0, z0);
  if (baslangicY !== undefined) w.y = baslangicY;
  for (let i = 0; i < 20; i++) w.yerlestir();
  const adim = hiz / 60; let enAlcak = w.y, enYuksek = w.y; const iz: [number, number, number][] = [];
  let toplam = 0;
  for (const [tx, tz] of noktalar) {
    for (let k = 0; k < 4000; k++) {
      const fx = tx - w.x, fz = tz - w.z, dm = Math.hypot(fx, fz);
      if (dm < 0.1) break;
      const a = Math.min(adim, dm);
      const ox = w.x, oz = w.z;
      w.adim(fx / dm * a, fz / dm * a); w.yerlestir();
      toplam += Math.hypot(w.x - ox, w.z - oz);
      enAlcak = Math.min(enAlcak, w.y); enYuksek = Math.max(enYuksek, w.y);
      if (k % 20 === 0) iz.push([+w.x.toFixed(1), +w.z.toFixed(1), +w.y.toFixed(1)]);
      if (Math.hypot(w.x - ox, w.z - oz) < a * 0.25 && k > 30) { /* takıldı */ if (k % 60 === 59) break; }
    }
  }
  const son = noktalar[noktalar.length - 1];
  return { vardi: Math.hypot(son[0] - w.x, son[1] - w.z) < 0.6, x: +w.x.toFixed(1), z: +w.z.toFixed(1), y: +w.y.toFixed(1), enAlcakY: +enAlcak.toFixed(1), enYuksekY: +enYuksek.toFixed(1), mesafe: +toplam.toFixed(1), iz };
}

if (process.argv[1]?.endsWith('yuruyus-sim.ts')) {
  const [harita, kaynak, ...s] = process.argv.slice(2); const [x0, z0, x1, z1] = s.map(Number);
  const r = yuru(new Dunya(harita, kaynak as 'bin'), x0, z0, [[x1, z1]]);
  console.log(JSON.stringify({ ...r, iz: r.iz.length }), r.iz.slice(0, 60).map((p) => p.join(',')).join(' '));
}
