/**
 * Bot yol bulma (A*). Çarpışma verisi (carpisma.bin: dünya koordinatında float32 üçgenler, metre; y yukarı)
 * ve arazi yüksekliğinden (arazi.bin, arazi.json: boyut N, birim 4 m, sıra x*N+z) bir ızgara kurar.
 *
 * İki koordinat sistemi:
 *  - Dünya: metre (x, z). `dunyaYolBul`, `dunyaYurunebilir`, `hucreDunya` bunu kullanır.
 *  - Hücre: ızgara indeksi (hx, hz). `yolBul`, `yurunebilirMi` bunu kullanır. Hücre kenarı `hucreM` metre.
 *
 * Yürünemez hücre: merkezine, eğimi 60°'den dik (|normal.y| < 0.5) bir çarpışma üçgeni düşen hücre.
 * Yatay (zemin) üçgenler engel sayılmaz; yoksa hücrelerin hepsi engel olur.
 */

import fs from 'node:fs';

export interface Vec2 {
  x: number;
  z: number;
}

export interface HaritaBilgisi {
  ad: string;
  boyut: number; // ızgara hücre sayısı (boyut × boyut)
  hucreM: number; // bir hücrenin kenarı (metre)
  genislik: number; // harita kenarı (metre) = (N-1) × birim
  calisanAlanlar: Uint8Array; // boyut*boyut: 0 = yürünemez, 1 = yürünebilir (indeks = hz*boyut + hx)
  yukseklik: Float32Array; // boyut*boyut: hücre merkezindeki arazi yüksekliği (m)
}

/** Duvar sayılan eğim: |normal.y| bu değerden küçükse üçgen dik (duvar) sayılır (0.5 ≈ 60°). */
export const DUVAR_NORMAL_ESIK = 0.5;
const KOK2 = Math.SQRT2;

/**
 * Harita bilgisini yükle.
 * @param n arazi yükseklik ızgarasının kenar sayısı (arazi.json `boyut`, ör. 129)
 * @param birim arazi ızgarası aralığı, metre (arazi.json `birim`, ör. 4)
 * @param hucreM yol bulma ızgarasının hücre kenarı, metre (varsayılan 2)
 */
export function haritaBilgisiYukle(
  ad: string,
  carpismaPath: string,
  araziPath: string,
  n: number,
  birim = 4,
  hucreM = 2,
): HaritaBilgisi {
  const araziBuf = fs.readFileSync(araziPath);
  const araziYuk = new Float32Array(Uint8Array.from(araziBuf.subarray(0, n * n * 4)).buffer);
  const genislik = (n - 1) * birim;
  const boyut = Math.floor(genislik / hucreM);

  // Arazi yüksekliği: dünya noktasında çift doğrusal (bilinear) örnekleme; dizilim x*N+z
  const yukseklikAl = (x: number, z: number): number => {
    const fx = Math.min(Math.max(x / birim, 0), n - 1.001);
    const fz = Math.min(Math.max(z / birim, 0), n - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
    const h = (i: number, j: number) => araziYuk[i * n + j];
    const a = h(ix, iz) * (1 - ax) + h(ix + 1, iz) * ax;
    const b = h(ix, iz + 1) * (1 - ax) + h(ix + 1, iz + 1) * ax;
    return a * (1 - az) + b * az;
  };

  const yukseklik = new Float32Array(boyut * boyut);
  const grid = new Uint8Array(boyut * boyut).fill(1);
  for (let hz = 0; hz < boyut; hz++) {
    for (let hx = 0; hx < boyut; hx++) {
      yukseklik[hz * boyut + hx] = yukseklikAl((hx + 0.5) * hucreM, (hz + 0.5) * hucreM);
    }
  }

  // Çarpışma üçgenleri: 9 float = [x0,y0,z0, x1,y1,z1, x2,y2,z2] (dünya metre)
  const carpBuf = fs.readFileSync(carpismaPath);
  const carp = new Float32Array(Uint8Array.from(carpBuf.subarray(0, carpBuf.length - (carpBuf.length % 36))).buffer);
  for (let t = 0; t + 9 <= carp.length; t += 9) {
    const v = carp.subarray(t, t + 9);
    if (!v.every(Number.isFinite)) continue;
    // Normal: (v1-v0) × (v2-v0); y bileşeni / |n|
    const ux = v[3] - v[0], uy = v[4] - v[1], uz = v[5] - v[2];
    const wx = v[6] - v[0], wy = v[7] - v[1], wz = v[8] - v[2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-6 || Math.abs(ny) / len >= DUVAR_NORMAL_ESIK) continue; // zemin: engel değil

    const minX = Math.max(0, Math.floor(Math.min(v[0], v[3], v[6]) / hucreM));
    const maxX = Math.min(boyut - 1, Math.floor(Math.max(v[0], v[3], v[6]) / hucreM));
    const minZ = Math.max(0, Math.floor(Math.min(v[2], v[5], v[8]) / hucreM));
    const maxZ = Math.min(boyut - 1, Math.floor(Math.max(v[2], v[5], v[8]) / hucreM));
    for (let hz = minZ; hz <= maxZ; hz++) {
      for (let hx = minX; hx <= maxX; hx++) {
        if (noktaUcgenIcinde((hx + 0.5) * hucreM, (hz + 0.5) * hucreM, v[0], v[2], v[3], v[5], v[6], v[8])) {
          grid[hz * boyut + hx] = 0;
        }
      }
    }
  }

  return { ad, boyut, hucreM, genislik, calisanAlanlar: grid, yukseklik };
}

/** Nokta üçgenin 2D (x-z) düzleminde içinde mi? (barycentric) */
function noktaUcgenIcinde(
  px: number, pz: number, x0: number, z0: number, x1: number, z1: number, x2: number, z2: number,
): boolean {
  const v0x = x2 - x0, v0z = z2 - z0, v1x = x1 - x0, v1z = z1 - z0, v2x = px - x0, v2z = pz - z0;
  const dot00 = v0x * v0x + v0z * v0z, dot01 = v0x * v1x + v0z * v1z, dot02 = v0x * v2x + v0z * v2z;
  const dot11 = v1x * v1x + v1z * v1z, dot12 = v1x * v2x + v1z * v2z;
  const payda = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(payda) < 1e-12) return false; // dejenere (alanı sıfır) üçgen
  const inv = 1 / payda;
  const u = (dot11 * dot02 - dot01 * dot12) * inv;
  const v = (dot00 * dot12 - dot01 * dot02) * inv;
  return u >= 0 && v >= 0 && u + v <= 1;
}

/** Hücre koordinatı (hx, hz) yürünebilir mi? */
export function yurunebilirMi(harita: HaritaBilgisi, hx: number, hz: number): boolean {
  if (hx < 0 || hx >= harita.boyut || hz < 0 || hz >= harita.boyut) return false;
  return harita.calisanAlanlar[hz * harita.boyut + hx] === 1;
}

/** Dünya noktası (metre) → hücre indeksi. */
export function hucreDunya(harita: HaritaBilgisi, x: number, z: number): Vec2 {
  return { x: Math.floor(x / harita.hucreM), z: Math.floor(z / harita.hucreM) };
}

/** Hücre → hücre merkezinin dünya koordinatı (metre). */
export function merkezDunya(harita: HaritaBilgisi, h: Vec2): Vec2 {
  return { x: (h.x + 0.5) * harita.hucreM, z: (h.z + 0.5) * harita.hucreM };
}

/** Dünya noktası yürünebilir hücrede mi? */
export function dunyaYurunebilir(harita: HaritaBilgisi, x: number, z: number): boolean {
  const h = hucreDunya(harita, x, z);
  return yurunebilirMi(harita, h.x, h.z);
}

/** Dünya noktasındaki arazi yüksekliği (hücre merkezi değeri, m). */
export function yukseklikDunya(harita: HaritaBilgisi, x: number, z: number): number {
  const h = hucreDunya(harita, x, z);
  const hx = Math.min(Math.max(h.x, 0), harita.boyut - 1), hz = Math.min(Math.max(h.z, 0), harita.boyut - 1);
  return harita.yukseklik[hz * harita.boyut + hx];
}

/**
 * A* (8 yön). Girdi ve çıktı HÜCRE koordinatında. Başlangıç ya da hedef yürünemezse [] döner.
 * Açık küme ikili yığın (binary heap) ile; ortogonal olmayan köşe kesilmez (iki yan hücre de yürünebilir olmalı).
 * @return hücre dizisi (başlangıçtan hedefe, ikisi dahil); ulaşılamazsa []
 */
export function yolBul(harita: HaritaBilgisi, baslangic: Vec2, hedef: Vec2): Vec2[] {
  const N = harita.boyut;
  const sx = Math.round(baslangic.x), sz = Math.round(baslangic.z);
  const hx = Math.round(hedef.x), hz = Math.round(hedef.z);
  if (!yurunebilirMi(harita, sx, sz) || !yurunebilirMi(harita, hx, hz)) return [];

  const g = new Float64Array(N * N).fill(Infinity);
  const kapali = new Uint8Array(N * N);
  const ata = new Int32Array(N * N).fill(-1);
  const hedefInd = hz * N + hx;
  const sezgisel = (x: number, z: number) => {
    const dx = Math.abs(x - hx), dz = Math.abs(z - hz); // octile mesafe (kabul edilebilir sezgisel)
    return Math.max(dx, dz) + (KOK2 - 1) * Math.min(dx, dz);
  };

  // Yığın: [f, indeks] çiftleri; tembel silme (eski kayıtlar atlanır)
  const yigin: Array<[number, number]> = [];
  const it = (a: [number, number], b: [number, number]) => a[0] < b[0];
  const ekle = (e: [number, number]) => {
    yigin.push(e);
    let i = yigin.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!it(yigin[i], yigin[p])) break;
      [yigin[i], yigin[p]] = [yigin[p], yigin[i]];
      i = p;
    }
  };
  const cikar = (): [number, number] => {
    const en = yigin[0], son = yigin.pop()!;
    if (yigin.length > 0) {
      yigin[0] = son;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < yigin.length && it(yigin[l], yigin[m])) m = l;
        if (r < yigin.length && it(yigin[r], yigin[m])) m = r;
        if (m === i) break;
        [yigin[i], yigin[m]] = [yigin[m], yigin[i]];
        i = m;
      }
    }
    return en;
  };

  const basInd = sz * N + sx;
  g[basInd] = 0;
  ekle([sezgisel(sx, sz), basInd]);

  while (yigin.length > 0) {
    const [, ind] = cikar();
    if (kapali[ind]) continue;
    if (ind === hedefInd) {
      const yol: Vec2[] = [];
      for (let c = ind; c !== -1; c = ata[c]) yol.push({ x: c % N, z: Math.floor(c / N) });
      return yol.reverse();
    }
    kapali[ind] = 1;
    const cx = ind % N, cz = Math.floor(ind / N), cg = g[ind];

    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const nx = cx + dx, nz = cz + dz;
        if (!yurunebilirMi(harita, nx, nz)) continue;
        const nind = nz * N + nx;
        if (kapali[nind]) continue;
        // Çapraz hareket: iki ortogonal komşu da yürünebilir olmalı (duvar köşesinden geçme)
        if (dx !== 0 && dz !== 0 && (!yurunebilirMi(harita, cx + dx, cz) || !yurunebilirMi(harita, cx, cz + dz))) continue;
        const ng = cg + (dx !== 0 && dz !== 0 ? KOK2 : 1);
        if (ng < g[nind]) {
          g[nind] = ng;
          ata[nind] = ind;
          ekle([ng + sezgisel(nx, nz), nind]);
        }
      }
    }
  }
  return []; // hedef ulaşılamaz
}

/** Dünya koordinatları arasında yol (metre). Her eleman bir hücrenin merkezi; ulaşılamazsa []. */
export function dunyaYolBul(harita: HaritaBilgisi, baslangic: Vec2, hedef: Vec2): Vec2[] {
  return yolBul(harita, hucreDunya(harita, baslangic.x, baslangic.z), hucreDunya(harita, hedef.x, hedef.z))
    .map((h) => merkezDunya(harita, h));
}
