// Çarpışma yüzlerini değiştirir (değiştir / sil / ekle) ve .smd hücre ızgarasını günceller. Dokunulmayan yüzlerin baytı ve hücre kayıtları aynen kalır.
import { bozukYuzMu, type Smd } from './smd.ts';

export interface YuzIslemi {
  /** eski yüz sırası -> yeni 9 sayı */
  degisen: Map<number, ArrayLike<number>>;
  silinen: Set<number>;
  eklenen: ArrayLike<number>[];
}

export const bosIslem = (): YuzIslemi => ({ degisen: new Map(), silinen: new Set(), eklenen: [] });

/** Silinenler atılır (sıra korunur), değişenler yerinde yazılır, eklenenler sona gelir. `eslem[eski] = yeni sıra` (silinen -1). */
export function yuzDizisiDegistir(yuzler: Float32Array, i: YuzIslemi): { yuzler: Float32Array; eslem: Int32Array } {
  const n = yuzler.length / 9;
  const eslem = new Int32Array(n);
  let kalan = 0;
  for (let t = 0; t < n; t++) eslem[t] = i.silinen.has(t) ? -1 : kalan++;
  const sonuc = new Float32Array((kalan + i.eklenen.length) * 9);
  for (let t = 0; t < n; t++) if (eslem[t] >= 0) sonuc.set(i.degisen.get(t) ?? yuzler.subarray(t * 9, t * 9 + 9), eslem[t] * 9);
  i.eklenen.forEach((y, j) => sonuc.set(y, (kalan + j) * 9));
  return { yuzler: sonuc, eslem };
}

/** XZ düzleminde üçgen ile kapalı dikdörtgen kesişiyor mu (köşe içeride, dikdörtgen köşesi üçgende ya da kenarlar çaprazlanıyor). */
export function kesisir(p: number[][], x0: number, z0: number, x1: number, z1: number): boolean {
  if (p.some(([x, z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) return true;
  const r = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const yon = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (r.some((q) => { const d = [yon(p[0], p[1], q), yon(p[1], p[2], q), yon(p[2], p[0], q)]; return !(d.some((v) => v < 0) && d.some((v) => v > 0)); })) return true;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const a = p[i], b = p[(i + 1) % 3], c = r[j], d = r[(j + 1) % 4];
    if (yon(a, b, c) * yon(a, b, d) < 0 && yon(c, d, a) * yon(c, d, b) < 0) return true;
  }
  return false;
}

/**
 * Bir yüzün yazılacağı alt hücreler (16 m hücre, 4×4 alt hücre). Kural sunucu dosyalarından ölçüldü: old_moradon'da 9421 yüzün 9320'si birebir, 13'ünde kural 19 fazla hücre verir.
 * Her dosyada tam üst küme DEĞİL: 61 .smd'nin 10'unda 1598 yüzün bazı orijinal kayıtları kuralın dışında (ör. In_dungeon04 1104/3522, elmo2004 121). Yalnız değişen/eklenen yüzler bu kuralla yazılır.
 */
export function altHucreler(f: ArrayLike<number>, genislik: number, uzunluk: number): { hucre: number; alt: number }[] {
  const p = [[f[0], f[2]], [f[3], f[5]], [f[6], f[8]]];
  if (!p.flat().every(Number.isFinite)) return [];
  const hx = Math.ceil(genislik / 16), nx = hx * 4, nz = Math.ceil(uzunluk / 16) * 4;
  const aralik = (e: number, n: number) => [Math.max(0, Math.floor(Math.min(p[0][e], p[1][e], p[2][e]) / 4)), Math.min(n - 1, Math.floor(Math.max(p[0][e], p[1][e], p[2][e]) / 4))];
  const [ax0, ax1] = aralik(0, nx), [az0, az1] = aralik(1, nz);
  const sonuc: { hucre: number; alt: number }[] = [];
  for (let z = az0; z <= az1; z++) for (let x = ax0; x <= ax1; x++) {
    if (kesisir(p, x * 4, z * 4, x * 4 + 4, z * 4 + 4)) sonuc.push({ hucre: (x >> 2) + (z >> 2) * hx, alt: (x & 3) * 4 + (z & 3) });
  }
  return sonuc;
}

/** `.smd`'ye yüz işlemini uygular; yeni nesne döner (girdi değişmez). `haritaDisi`: hiçbir hücreye girmeyen değişen/eklenen yüz sayısı. */
export function smdDegistir(s: Smd, islem: YuzIslemi): { smd: Smd; eslem: Int32Array; haritaDisi: number } {
  const { yuzler, eslem } = yuzDizisiDegistir(s.yuzler, islem);
  const yeniler = new Map<number, number[][]>(); // hücre -> 16 alt hücre -> yeni yüz sıraları
  let haritaDisi = 0;
  const yerlestir = (id: number, f: ArrayLike<number>) => {
    const yerler = altHucreler(f, s.genislik, s.uzunluk);
    if (!yerler.length) haritaDisi++;
    for (const { hucre, alt } of yerler) {
      let h = yeniler.get(hucre);
      if (!h) { h = Array.from({ length: 16 }, () => [] as number[]); yeniler.set(hucre, h); }
      h[alt].push(id);
    }
  };
  for (const [t, f] of islem.degisen) if (eslem[t] >= 0) yerlestir(eslem[t], f);
  const ilkEk = yuzler.length / 9 - islem.eklenen.length;
  islem.eklenen.forEach((f, j) => yerlestir(ilkEk + j, f));

  const hucreler = new Map<number, Uint32Array[]>();
  const hucreHam = new Map(s.hucreHam);
  for (const anahtar of new Set([...s.hucreler.keys(), ...yeniler.keys()])) {
    const eski = s.hucreler.get(anahtar), ek = yeniler.get(anahtar);
    // Yeni hücre: var = bExist (sunucu N3ShapeMgr::LoadCollisionData: sıfır değilse hücre okunur), şekil listesi boş (nShapeCount 0)
    if (!eski) hucreHam.set(anahtar, { var: 1, sekil: new Uint16Array(0) });
    hucreler.set(anahtar, Array.from({ length: 16 }, (_, a) => {
      const liste: number[] = [];
      const e = eski?.[a] ?? new Uint32Array(0);
      for (let k = 0; k < e.length; k += 3) {
        const t = e[k] / 3;
        if (!islem.degisen.has(t) && eslem[t] >= 0) liste.push(eslem[t]);
      }
      if (ek) liste.push(...ek[a]);
      liste.sort((x, y) => x - y);
      return Uint32Array.from(liste.flatMap((id) => [id * 3, id * 3 + 1, id * 3 + 2]));
    }));
  }
  let bozukYuz = 0;
  for (let t = 0; t < yuzler.length / 9; t++) if (bozukYuzMu(yuzler, t)) bozukYuz++;
  return { smd: { ...s, yuzler, bozukYuz, hucreler, hucreHam }, eslem, haritaDisi };
}
