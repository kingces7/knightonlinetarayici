// Arazi yüzeyi, orijinal client gibi (N3Terrain::GetHeight): karo köşegeni dama düzeninde döner.
// (ix+iz) çiftse köşegen (ix,iz)–(ix+1,iz+1), tekse (ix+1,iz)–(ix,iz+1). Veri sırası x*n+z.
// İçe aktarmasız: araclar/ da Node'da bunu kullanır.

/** Knight Online (x, z) noktasındaki arazi yüksekliği. */
export function araziYuksekligi(h: ArrayLike<number>, n: number, birim: number, x: number, z: number): number {
  const fx = Math.min(Math.max(x / birim, 0), n - 1.001), fz = Math.min(Math.max(z / birim, 0), n - 1.001);
  const ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz, i = ix * n + iz;
  const h00 = h[i], h10 = h[i + n], h01 = h[i + 1], h11 = h[i + n + 1];
  if ((ix + iz) % 2 === 0) return az > ax ? h00 + (h11 - h01) * ax + (h01 - h00) * az : h00 + (h10 - h00) * ax + (h11 - h10) * az;
  return ax + az <= 1 ? h00 + (h10 - h00) * ax + (h01 - h00) * az : h11 + (h01 - h11) * (1 - ax) + (h10 - h11) * (1 - az);
}

/** Karonun iki üçgeninin köşe dizinleri (sahnede z ters; sıra normal yukarı bakacak şekilde). */
export function karoUcgenleri(n: number, ix: number, iz: number): number[] {
  const a = ix * n + iz, b = a + n, c = a + 1, d = b + 1;
  return (ix + iz) % 2 === 0 ? [a, b, d, a, d, c] : [a, b, c, c, b, d];
}
