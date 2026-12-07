// Karakter gelişimi (bot): boş stat ve skill puanı sınıfa göre harcanır; ilk terfi (skill puanının şartı) için Kunabarl'a uğranır.
import type { Meslek } from './ortak.ts';

/** [Captain] Kunabarl: Moradon'da ilk terfi ("skill açtırma"), 3.000 Coin (araclar/sunucu/lua/18004_Kaisan.lua). */
export const KUNABARL = { sid: 18004, bolge: 21, x: 465, z: 287, ucret: 3000 } as const;

/** Sırayla harcanacak stat numaraları (1 str, 2 sta, 3 dex, 4 int, 5 cha).
 *  shortcut: botlar yalnız düz vuruş yaptığından Mage/Priest de vuruşu artıran str'ye puan verir; skill kullanımı eklenirse stat sıfırlanıp değiştirilmeli. */
export const STAT_SIRASI: Record<Meslek, readonly number[]> = { 1: [1, 1, 2], 2: [3, 3, 2], 3: [1, 4, 2], 4: [1, 1, 2] };

/** Sıradaki skill ağacı (5-7): bir ağaçtaki puan bot seviyesini geçemez (sunucu kuralı). Hepsi doluysa 0. */
export function skillAgaci(puanlar: readonly number[], seviye: number): number {
  return [5, 6, 7].find((a) => (puanlar[a] ?? 0) < seviye) ?? 0;
}

/** Moradon'daki ulus ışınlanma kapıları (harita sunucu.json, nesne türü 5) → kendi kalesi (warp no, varış noktası = güvenli yer).
 *  Sunucu şartı: seviye 20, 5.000 Coin. */
export const KALE = {
  1: { kapi: 4014, x: 282, z: 374, warp: 2111, bolge: 1, varis: { x: 441, z: 1625 } },
  2: { kapi: 4013, x: 338, z: 318, warp: 2121, bolge: 2, varis: { x: 1595, z: 412 } },
} as const;
export const KALE_SEVIYESI = 20, KALE_UCRETI = 5000;

export const terfiliMi = (sinif: number): boolean => sinif % 100 > 4;
export const terfiGerekli = (sinif: number, seviye: number, altin: number): boolean => seviye >= 10 && !terfiliMi(sinif) && altin >= KUNABARL.ucret;
