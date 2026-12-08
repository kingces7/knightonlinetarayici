// Karakter gelişimi (bot): boş stat ve skill puanı sınıfa göre harcanır; ilk terfi (skill puanının şartı) için Kunabarl'a uğranır.
import type { Meslek } from './ortak.ts';

/** [Captain] Kunabarl: Moradon'da ilk terfi ("skill açtırma"), 3.000 Coin (araclar/sunucu/lua/18004_Kaisan.lua). */
export const KUNABARL = { sid: 18004, bolge: 21, x: 465, z: 287, ucret: 3000 } as const;

/** Sırayla harcanacak stat numaraları (1 str, 2 sta, 3 dex, 4 int, 5 cha).
 *  shortcut: Mage/Priest hâlâ düz vuruşu artıran str'ye puan verir; büyü gücü (int/cha) istenirse stat sıfırlanıp değiştirilmeli. */
export const STAT_SIRASI: Record<Meslek, readonly number[]> = { 1: [1, 1, 2], 2: [3, 3, 2], 3: [1, 4, 2], 4: [1, 1, 2] };

/** Büyü yolundaki Priest: int, int, sta. */
const INT_PRIEST_SIRASI: readonly number[] = [4, 4, 2];

/** En ucuz dükkân silahının (+6, kullanıcı kuralı 7 Ara) şartı sıradan önce doldurulur [stat no, hedef]:
 *  Mage Wood Staff cha 68, Priest Maul int 76. Warrior (str 82) ve Rogue (dex 86) kendi sırasıyla zaten ulaşır. */
const SILAH_SARTI: Partial<Record<Meslek, readonly [number, number]>> = { 3: [5, 68], 4: [4, 76] };

/** Harcanacak sıradaki stat numarası; `degerler` stat numarası sırasıyla (str, sta, dex, int, cha). */
export function siradakiStat(meslek: Meslek, degerler: readonly number[], sayac: number, yol?: 'int' | 'str'): number {
  const sart = SILAH_SARTI[meslek], sira = yol === 'int' ? INT_PRIEST_SIRASI : STAT_SIRASI[meslek];
  return sart && degerler[sart[0] - 1] < sart[1] ? sart[0] : sira[sayac % sira.length];
}

/** Sıradaki skill ağacı (5-7): bir ağaçtaki puan bot seviyesini geçemez (sunucu kuralı). Hepsi doluysa 0.
 *  Rogue önce 6 (hançer): botlar yay kullanmadığından okçuluk ağacı (5) işe yaramaz. */
export function skillAgaci(puanlar: readonly number[], seviye: number, meslek?: Meslek): number {
  return (meslek === 2 ? [6, 5, 7] : [5, 6, 7]).find((a) => (puanlar[a] ?? 0) < seviye) ?? 0;
}

/** Moradon'daki ulus ışınlanma kapıları (harita sunucu.json, nesne türü 5) → kendi kalesi (warp no, varış noktası = güvenli yer).
 *  Sunucu şartı: seviye 20, 5.000 Coin. */
export const KALE = {
  1: { kapi: 4014, x: 282, z: 374, warp: 2111, bolge: 1, varis: { x: 441, z: 1625 } },
  2: { kapi: 4013, x: 338, z: 318, warp: 2121, bolge: 2, varis: { x: 1595, z: 412 } },
} as const;
// botlar 25'te geçer (sunucu 20 ister): seviye 23'te kalede uygun canavar çok az (fast raporu 2026-12-07)
export const KALE_SEVIYESI = 25, KALE_UCRETI = 5000;

export const terfiliMi = (sinif: number): boolean => sinif % 100 > 4;
export const terfiGerekli = (sinif: number, seviye: number, altin: number): boolean => seviye >= 10 && !terfiliMi(sinif) && altin >= KUNABARL.ucret;
