// Geliştirme aracı (fast): bir haritada başlangıçtan client hareket koduyla (yuruyus-sim.ts) yürünebilen alan: harita kenarına ulaşılıyor mu, kaç uçurum adımı var.
//   node harita/genel-erisim.ts <harita> <x0> <z0> [adım=1.5]       (çarpışma = donusturulmus carpisma.bin; nesne zemini/duvarı + arazi)
import { Dunya } from './yuruyus-sim.ts';
import { ulasim } from './ulasim.ts';
const [harita, x0, z0, adim = '1.5'] = process.argv.slice(2);
const d = new Dunya(harita, 'bin');
const N = (d.n - 1) * 4, t0 = Date.now();
const u = ulasim(d, +x0, +z0, [2, 2, N - 2, N - 2], +adim);
let kenar = 0, enUst = -1e9, enAlt = 1e9; const kenarNokta: string[] = [];
for (const [x, z, y] of u.ulasilan.values()) {
  if (x < 5 || z < 5 || x > N - 5 || z > N - 5) { kenar++; if (kenarNokta.length < 6) kenarNokta.push(`${x.toFixed(0)},${z.toFixed(0)}`); }
  enUst = Math.max(enUst, y); enAlt = Math.min(enAlt, y);
}
// uçurum adımlarını 32 m bloklara topla
const blok = new Map<string, number>(); let ic = 0; for (const [x, z, y0, y1] of u.ucurum) { if (y0 - y1 < 4 || x < 12 || z < 12 || x > N - 12 || z > N - 12) continue; ic++; const k = `${Math.floor(x / 32) * 32},${Math.floor(z / 32) * 32}`; blok.set(k, (blok.get(k) ?? 0) + 1); }
const ilk = [...blok.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}:${n}`).join(' ');
console.log(`${harita}: ulaşılan ${u.hucre} hücre (adım ${adim} m${u.hucre >= 1_500_000 ? ', SINIRA TAKILDI' : ''}), kenara (5 m) ulaşan ${kenar} ${kenarNokta.join(' ')}, y aralığı ${enAlt.toFixed(0)}…${enUst.toFixed(0)}, uçurum adımı toplam ${u.ucurum.length}, kenar şeridi dışı ve ≥4 m düşüş ${ic} [${ilk}] (${((Date.now() - t0) / 1000).toFixed(0)} sn)`);
