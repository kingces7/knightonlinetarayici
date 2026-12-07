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

// ---- "Tek seferde birini ver": işaretli eşyalar tek grup yuvasında birleşir; sunucu gruptan bir girdiyi eşit olasılıkla seçer (tekrar = ağırlık) ----
/** Bu işle açılan grupların ad başlangıcı (sayfa onları tanıyıp yine eşya eşya gösterir). */
export const BIRINI_AD = 'Birini ver: ';
/** Ok tek satırdan 20'li, gruptan 1'li düşer (Npc.cpp ARROW_MIN/MAX): birleştirilemez. */
export const okMu = (no: number): boolean => no >= 391010000 && no < 392010000;
/**
 * oran: yuva oranı = toplam (en çok %100). adetler: her eşyanın girdi sayısı (en az 1, toplamı en çok azami), oranıyla orantılı.
 * paylar: birleşince her eşyanın gerçekleşen oranı (küçük ya da bölünmeyen oranlarda yazılandan farklı olabilir).
 */
export function birlestirme(oranlar: number[], azami = 200): { oran: number; adetler: number[]; paylar: number[] } {
  const toplam = oranlar.reduce((a, b) => a + b, 0), oran = Math.min(toplam, 10000);
  let en: number[] = [], enHata = Infinity;
  for (let n = oranlar.length; n <= azami && enHata >= 0.5; n++) {
    const adetler = oranlar.map((r) => Math.max(1, Math.floor((n * r) / toplam)));
    const eksik = n - adetler.reduce((a, b) => a + b, 0);
    if (eksik < 0) continue;
    const sira = oranlar.map((r, i) => ({ i, kalan: (n * r) / toplam - adetler[i] })).sort((a, b) => b.kalan - a.kalan);
    for (let k = 0; k < eksik; k++) adetler[sira[k % sira.length].i]++;
    const hata = Math.max(...adetler.map((c, i) => Math.abs((oran * c) / n - (oran * oranlar[i]) / toplam)));
    if (hata < enHata) { en = adetler; enHata = hata; }
  }
  const n = en.reduce((a, b) => a + b, 0);
  return { oran, adetler: en, paylar: en.map((c) => Math.round((oran * c) / n)) };
}

// ---- Grupta eşya ayırma: kalanlar o canavara özel bir kopya grupta toplanır ----
/** Kopyanın adı "Ayrık <asıl grup>: <ad>": ayrılan eşya geri konabilsin diye asıl grup addan bulunur. */
export const AYRIK = /^Ayrık (\d+): */;
export const ayrikAdi = (asil: number, ad: string): string => `Ayrık ${asil}: ${ad || `grup ${asil}`}`.slice(0, 60).trim();
/** oran'ı adetlerle orantılı tam sayılara böler (toplam korunur, her biri en az 1); bölünemeyecek kadar küçükse null. */
export function paylastir(oran: number, adetler: number[]): number[] | null {
  if (oran < adetler.length) return null;
  const toplam = adetler.reduce((a, b) => a + b, 0), pay = adetler.map((a) => Math.max(1, Math.floor((oran * a) / toplam)));
  const sira = adetler.map((a, i) => ({ i, kalan: (oran * a) / toplam - pay[i] })).sort((x, y) => y.kalan - x.kalan);
  let eksik = oran - pay.reduce((a, b) => a + b, 0);
  for (let k = 0; eksik > 0; k++, eksik--) pay[sira[k % sira.length].i]++;
  for (let k = sira.length - 1; eksik < 0; k = (k || sira.length) - 1) if (pay[sira[k].i] > 1) { pay[sira[k].i]--; eksik++; }
  return pay;
}

/** esik = her kaç kesimde bir deneme yapıldığı (normal düşüşte 1). */
export function ortalama(oran: number, esik = 1): string {
  if (!oran) return 'hiç düşmez';
  const n = (esik * 10000) / oran;
  return `ortalama ${(n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('tr-TR')} kesimde bir`;
}
