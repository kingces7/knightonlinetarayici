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

/**
 * Boyalı pelerin (kullanıcı kararı 2026-12-06): kumaşın kendi rengi atılır, yalnız açık-koyu ayrıntısı kalır. Kumaşın baskın tonu
 * (ortanca parlaklık) tam olarak boya rengi olur; koyu yerler o rengin koyusu, açık yerler beyaza doğru açığı. RGBA yerinde değişir, saydamlık kalır.
 */
export function boyala(rgba: Uint8ClampedArray, renk: number): void {
  const isik = (i: number) => 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
  const hepsi: number[] = [];
  for (let i = 0; i < rgba.length; i += 4) if (rgba[i + 3] > 127) hepsi.push(isik(i));
  const taban = hepsi.sort((a, b) => a - b)[hepsi.length >> 1] || 1;
  const hedef = [(renk >> 16) & 255, (renk >> 8) & 255, renk & 255];
  for (let i = 0; i < rgba.length; i += 4) {
    const l = isik(i), acik = Math.min(1, (l - taban) / (255 - taban || 1));
    for (let k = 0; k < 3; k++) rgba[i + k] = l <= taban ? (hedef[k] * l) / taban : hedef[k] + (255 - hedef[k]) * acik;
  }
}

/** Klan kalkınca (bozuldu, ayrıldı, atıldı) görünen pelerin: kral pelerini klana bağlı değildir, kalır. */
export const klansizPelerin = (kimlik: number): number => (KRAL_PELERINLERI.includes(kimlik) ? kimlik : -1);
