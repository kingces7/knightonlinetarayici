// Pelerin kimliği (sunucunun yolladığı klan/kral pelerin numarası; liste Data/Cloak.tbl) = desen*100 + renk.
// Dokular donusturulmus/web/pelerin/doku altında (araclar: npm run pelerin).

/** 97 Karus kralı, 98 El Morad kralı, 99 beyaz kral pelerini (sunucu KingCapeType). */
export const KRAL_PELERINLERI = [97, 98, 99];

/** Pelerin kimliği → [kumaş dokusu, kenar süsü ya da null]. */
export function pelerinDokuAdlari(kimlik: number): [string, string | null] {
  let renk = kimlik % 100;
  // 10–18 ve 40–48 ailelerinde dosyalar bir kaydırılmış (tablo adları dokularla karşılaştırıldı: 10 "black" = c_11 … 18 "light green" = c_10)
  for (const taban of [10, 40]) if (renk >= taban && renk < taban + 9) renk = taban + ((renk - taban + 1) % 9);
  const desen = Math.floor(kimlik / 100), iki = (n: number) => String(n).padStart(2, '0');
  return [`c_${iki(renk)}`, desen ? `m_${iki(desen)}` : null];
}

/** Klan kalkınca (bozuldu, ayrıldı, atıldı) görünen pelerin: kral pelerini klana bağlı değildir, kalır. */
export const klansizPelerin = (kimlik: number): number => (KRAL_PELERINLERI.includes(kimlik) ? kimlik : -1);
