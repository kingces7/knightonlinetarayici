// Ganimet düzenleyicisinin saf hesapları. Oran: 10000 üzerinden tam sayı (100 = %1).

/** "2,5" ya da "2.5" -> 250. Geçersiz, 0-100 dışı ya da 0,01'den küçük (ama sıfır olmayan) değer: null. */
export function yuzdeOku(yazi: string): number | null {
  const y = yazi.trim().replace(',', '.'), v = Number(y);
  if (!y || !Number.isFinite(v) || v < 0 || v > 100) return null;
  const oran = Math.round(v * 100);
  return v > 0 && !oran ? null : oran;
}

export const yuzdeYaz = (oran: number): string => String(oran / 100).replace('.', ',');

/** esik = her kaç kesimde bir deneme yapıldığı (normal düşüşte 1). */
export function ortalama(oran: number, esik = 1): string {
  if (!oran) return 'hiç düşmez';
  const n = (esik * 10000) / oran;
  return `ortalama ${(n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('tr-TR')} kesimde bir`;
}
