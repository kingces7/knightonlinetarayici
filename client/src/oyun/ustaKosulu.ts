// Usta olma (Mastermind) şartları: /oyun/ustalik.json ve sunucu betiğinin (29991_Mastermind.lua) denetimlerinin aynısı.
// Sunucu eksik şartta sessiz kalır; oyuncuya nedeni burada söylenir. İçe aktarmasız: araclar/ testi Node'da alır.

export interface UstaKosulu { seviye: number; para: number; npc: string; esyalar: { no: number; adet: number }[] }

let veri: Promise<Record<string, UstaKosulu>> | null = null;
/** Anahtar ulus × 100 + meslek. Dosya yoksa ya da bozuksa null; sonraki çağrıda yeniden denenir. */
export async function kosulAl(anahtar: number): Promise<UstaKosulu | null> {
  veri ??= fetch('/oyun/ustalik.json').then((y) => y.json() as Promise<Record<string, UstaKosulu>>);
  try { return (await veri)[String(anahtar)] ?? null; } catch (e) { veri = null; console.warn('ustalik.json okunamadı', e); return null; }
}

/** Sınıf kodunun son iki hanesi 6/8/10/12: usta. */
export const ustaMi = (sinif: number): boolean => [6, 8, 10, 12].includes(sinif % 100);

/** Sınıf engeli (koşul dosyası gerekmez); engel yoksa null. */
export function ustaSinifEngeli(sinif: number): string | null {
  if (ustaMi(sinif)) return 'Zaten ustasın.';
  return [5, 7, 9, 11].includes(sinif % 100) ? null : 'Önce skill açtırman (ilk terfi) gerekiyor.';
}

/** İlk terfili sınıfın koşul anahtarı (ör. 105 -> 101, 212 -> 204). */
export const ustaAnahtari = (sinif: number): number => sinif - (sinif % 100) + ((sinif % 100) - 3) / 2;

interface Aday { seviye: number; sinif: number; altin: number; envanter: readonly ({ no: number; sunucuNo?: number; adet?: number } | null | undefined)[] }

/** Wake Up'a engel olan ilk neden; hepsi tamamsa null. */
export function ustaEksigi(o: Aday, k: UstaKosulu): string | null {
  const sinifEngeli = ustaSinifEngeli(o.sinif);
  if (sinifEngeli) return sinifEngeli;
  if (o.seviye < k.seviye) return 'I think you need more training';
  if (o.altin < k.para) return `You need ${k.para.toLocaleString('en-US')} Coins`;
  const eksik = k.esyalar.some(({ no, adet }) => {
    const e = o.envanter.find((x) => x && (x.sunucuNo ?? x.no) === no); // sunucu gibi: o eşyanın ilk yığını sayılır
    return !e || (e.adet ?? 1) < adet;
  });
  return eksik ? 'Gerekli eşyalar eksik (aynı eşya tek yığında olmalı).' : null;
}
