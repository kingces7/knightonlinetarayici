// Erişilebilirlik analizi (fast): bir başlangıçtan client hareket koduyla (yuruyus-sim.ts) yürünebilen bütün noktalar (genişlik-öncelikli arama).
//   node harita/ulasim.ts <harita> <kaynak> <x0> <z0> <bx0> <bz0> <bx1> <bz1> [hedef x,z,y ...]   (b* = taranacak dikdörtgen)
// Kayıt (y katmanı 0,5 m) ve hedeflere ulaşılıp ulaşılmadığı yazılır. Uçurum: tek adımda 1,5 m'den fazla düşüş.
import { Dunya, Yuruyen } from './yuruyus-sim.ts';

export interface UlasimSonuc { hucre: number; ulasilan: Map<string, [number, number, number]>; ucurum: [number, number, number, number][] }
export function ulasim(d: Dunya, x0: number, z0: number, kutu: [number, number, number, number], ADIM = 0.5): UlasimSonuc {
  const [bx0, bz0, bx1, bz1] = kutu;
  const anahtar = (x: number, z: number, y: number) => `${Math.round(x / ADIM)},${Math.round(z / ADIM)},${Math.round(y * 2)}`;
  const w0 = new Yuruyen(d, x0, z0); for (let i = 0; i < 20; i++) w0.yerlestir(0.05);
  const ulasilan = new Map<string, [number, number, number]>(); const ucurum: [number, number, number, number][] = [];
  const sira: [number, number, number][] = [[w0.x, w0.z, w0.y]];
  ulasilan.set(anahtar(w0.x, w0.z, w0.y), [w0.x, w0.z, w0.y]);
  const yon = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7071, .7071], [-.7071, .7071], [.7071, -.7071], [-.7071, -.7071]];
  const w = new Yuruyen(d, 0, 0);
  for (let q = 0; q < sira.length && ulasilan.size < 1_500_000; q++) {
    const [x, z, y] = sira[q];
    for (const [dx, dz] of yon) {
      w.x = x; w.z = z; w.y = y;
      for (let s = 0; s < 4; s++) { w.adim(dx * ADIM / 4, dz * ADIM / 4); w.yerlestir(0.25); } // yerlestir: bir karede %?? — burada hızlı yakınsama için büyük dt
      if (Math.hypot(w.x - x, w.z - z) < ADIM * 0.6) continue;
      if (w.x < bx0 || w.x > bx1 || w.z < bz0 || w.z > bz1) continue;
      if (y - w.y > 1.5) ucurum.push([x, z, y, w.y]);
      const k = anahtar(w.x, w.z, w.y);
      if (ulasilan.has(k)) continue;
      ulasilan.set(k, [w.x, w.z, w.y]); sira.push([w.x, w.z, w.y]);
    }
  }
  return { hucre: ulasilan.size, ulasilan, ucurum };
}

export function hedefeUlasildi(u: UlasimSonuc, x: number, z: number, y: number, tol = 1.2): boolean {
  for (const [px, pz, py] of u.ulasilan.values()) if (Math.hypot(px - x, pz - z) < tol && Math.abs(py - y) < 1.0) return true;
  return false;
}

if (process.argv[1]?.endsWith('ulasim.ts')) {
  const [harita, kaynak, x0, z0, a, b, c, e, ...hedefler] = process.argv.slice(2);
  const t0 = Date.now();
  const u = ulasim(new Dunya(harita, kaynak as 'bin'), +x0, +z0, [+a, +b, +c, +e]);
  console.log(`${kaynak}: ${u.hucre} hücre ulaşıldı (${((Date.now() - t0) / 1000).toFixed(0)} sn), ${u.ucurum.length} uçurum geçişi`);
  for (const h of hedefler) { const [x, z, y] = h.split(',').map(Number); console.log(`  hedef (${x},${z},y${y}):`, hedefeUlasildi(u, x, z, y) ? 'ULAŞILDI' : 'ulaşılamadı'); }
}
