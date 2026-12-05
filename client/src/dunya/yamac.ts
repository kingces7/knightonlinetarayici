// Orijinal client'ın arazi yamaç kuralı (PlayerMySelf::CheckCollision → CN3Terrain::CheckIncline, MAX_INCLINE_CLIMB = 0,643 ≈ 40°):
// 40°'den dik arazide yokuş yukarı ya da yamaç boyunca adım atılamaz, aşağı iniş serbest. Nesne/köprü zemininde uygulanmaz (çağıran bakar).
// Kare köşegeni orijinaldeki gibi (ix+iz) çift/tek dönüşümlü. Ayrıntı ve ölçüm: docs/formatlar/smd.md "Yamaç".

/** Kuralın açık olduğu haritalar (ölçülüp hiçbir NPC/canavar/kapı kaybettirmediği doğrulananlar). */
export const YAMAC_HARITALARI = new Set(['karus2004', 'elmo2004']);
const SINIR = Math.tan(Math.asin(0.643));

/**
 * (x,z) noktasına (dx,dz) yönünde atılan adım dik yokuşa mı gidiyor?
 * yukseklik: ızgara (sıra x*boyut+z), birim: karo boyu (m).
 */
export function dikYokus(yukseklik: ArrayLike<number>, boyut: number, birim: number, x: number, z: number, dx: number, dz: number): boolean {
  const kenar = (boyut - 1) * birim - 10;
  if (x < 10 || z < 10 || x > kenar || z > kenar) return false; // orijinal GetNormal: kenar şeridi düz sayılır
  const ix = Math.floor(x / birim), iz = Math.floor(z / birim), ax = x / birim - ix, az = z / birim - iz;
  const h = (i: number, j: number) => yukseklik[i * boyut + j];
  const h00 = h(ix, iz), h10 = h(ix + 1, iz), h01 = h(ix, iz + 1), h11 = h(ix + 1, iz + 1);
  let gx: number, gz: number; // üçgenin x ve z yönünde yükselişi (karo başına)
  if ((ix + iz) % 2 === 1) { if (ax + az < 1) { gx = h10 - h00; gz = h01 - h00; } else { gx = h11 - h01; gz = h11 - h10; } }
  else if (az > ax) { gx = h11 - h01; gz = h01 - h00; } else { gx = h10 - h00; gz = h11 - h10; }
  return Math.hypot(gx, gz) / birim > SINIR && gx * dx + gz * dz >= 0;
}
