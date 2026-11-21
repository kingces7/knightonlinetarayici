// Merdiven/rampa taraması (fast): ross'un client/scripts/rossRampaTara.mjs mantığının Node sürümü (tarayıcı gerekmez).
// Rampa ayaklarından yukarı yürümeyi dener (client hareket kodunun aynısı: yuruyus-sim.ts); çıkamayanları listeler.
//   node harita/merdiven-tara.ts <harita> [kaynak: bin|opd|smd] [x z yarıçap]  (son üçü: yalnız o çevreyi yazdır)
import { Dunya, Yuruyen } from './yuruyus-sim.ts';

export interface RampaSonucu { x: number; z: number; y0: number; kazanc: number; ilerledi: number }
export function rampalariTara(d: Dunya): RampaSonucu[] {
  const hucre = new Map<string, [number, number]>();
  const g = d.n * 4;
  for (let x = 4; x < g - 4; x++) for (let z = 4; z < g - 4; z++) {
    const tz = d.yukseklikAl(x, z), b = d.c.zeminBilgi(x, z, tz + 12);
    if (!b || b.egim < 0.34 || b.egim > 0.66 || b.y < tz - 0.1 || b.y > tz + 0.9) continue;
    const k = Math.floor(x / 5) + ',' + Math.floor(z / 5);
    if (!hucre.has(k)) hucre.set(k, [x, z]);
  }
  const f = (px: number, pz: number) => { const tz = d.yukseklikAl(px, pz); const b = d.c.zeminBilgi(px, pz, tz + 12); return b ? b.y : tz; };
  const sonuc: RampaSonucu[] = [];
  for (const [x, z] of hucre.values()) {
    let gx = f(x + 0.4, z) - f(x - 0.4, z), gz = f(x, z + 0.4) - f(x, z - 0.4);
    const m = Math.hypot(gx, gz); if (m < 0.2) continue; gx /= m; gz /= m;
    const w = new Yuruyen(d, x - gx * 1.2, z - gz * 1.2);
    for (let i = 0; i < 20; i++) w.yerlestir(0.016);
    const y0 = w.y; let enYuksek = y0;
    for (let i = 0; i < 90; i++) { w.adim(gx * 0.12, gz * 0.12); w.yerlestir(0.016); if (w.y > enYuksek) enYuksek = w.y; }
    sonuc.push({ x, z, y0: +y0.toFixed(1), kazanc: +(enYuksek - y0).toFixed(1), ilerledi: +Math.hypot(w.x - (x - gx * 1.2), w.z - (z - gz * 1.2)).toFixed(1) });
  }
  return sonuc;
}

if (process.argv[1]?.endsWith('merdiven-tara.ts')) {
  const [harita, kaynak = 'bin', x, z, r] = process.argv.slice(2);
  const s = rampalariTara(new Dunya(harita, kaynak as 'bin'));
  const kotu = s.filter((p) => p.kazanc < 1.0);
  console.log(`${kaynak}: ${s.length} rampa, ${kotu.length} çıkılamadı`);
  if (x) for (const p of s.filter((p) => Math.hypot(p.x - +x, p.z - +z) <= +(r ?? 15))) console.log(p.kazanc >= 1 ? ' ok ' : 'KÖTÜ', JSON.stringify(p));
  else console.log(kotu.map((p) => `${p.x},${p.z}`).join(' '));
}
