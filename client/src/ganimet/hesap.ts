// Ganimet düzenleyicisinin saf hesapları. Oran: 10000 üzerinden tam sayı (100 = %1).

export const adAnahtari = (ad: string): string => ad.trim().toLowerCase();

/** Arama biçimi (aranan ve ad): küçük harf, boşluksuz, İ/ı = i. Veritabanında "lizardman", yazılan "Lizard man"; Türkçe klavyede "İmp". */
export const aramaBicimi = (s: string): string => s.replace(/[İı]/g, 'i').toLowerCase().replace(/\s+/g, '');

/** Aynı adlılar alt alta: gruplar listede ilk görüldükleri sırada, grup içi sıra korunur. */
export function adaGoreTopla<T extends { ad: string }>(liste: T[]): T[] {
  const g = new Map<string, T[]>();
  for (const x of liste) { const k = adAnahtari(x.ad), l = g.get(k); if (l) l.push(x); else g.set(k, [x]); }
  return [...g.values()].flat();
}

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
