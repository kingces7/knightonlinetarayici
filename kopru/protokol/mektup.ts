// Mektup (0x6A WIZ_SHOPPING_MALL, alt 6 STORE_LETTER). Kaynak: GameServer/LetterHandler.cpp, DBAgent.cpp GetLetterList, MAIL_BOX_* yordamları; docs/protokol.md.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

const MEKTUP = 6;
const ALT = { OKUNMAMIS: 1, LISTE: 2, ESKI: 3, ESYA_AL: 4, OKU: 5, GONDER: 6, SIL: 7 } as const;
const istek = (alt: number): PaketYazici => new PaketYazici().u8(MEKTUP).u8(alt);

export const mektupSayisiIstegi = (): Uint8Array => istek(ALT.OKUNMAMIS).baytlar();
export const mektupListesiIstegi = (eski: boolean): Uint8Array => istek(eski ? ALT.ESKI : ALT.LISTE).baytlar();
export const mektupOkuIstegi = (no: number): Uint8Array => istek(ALT.OKU).u32(no).baytlar();
export const mektupEsyaIstegi = (no: number): Uint8Array => istek(ALT.ESYA_AL).u32(no).baytlar();
/** Sunucu 5'ten fazlasını reddeder. */
export const mektupSilIstegi = (nolar: number[]): Uint8Array => {
  const secili = nolar.slice(0, 5), y = istek(ALT.SIL).u8(secili.length);
  for (const n of secili) y.u32(n);
  return y.baytlar();
};
/** Yalnız yazılı mektup (tür 1, 1000 Coin): sunucu ekli göndermeyi (tür 2) reddediyor. Yazılar 1 bayt uzunluklu. */
export const mektupGonderIstegi = (alici: string, konu: string, metin: string): Uint8Array =>
  istek(ALT.GONDER).yazi(alici, false).yazi(konu, false).u8(1).yazi(metin, false).baytlar();

export interface MektupKaydi { no: number; konu: string; gonderen: string; tarih: number; kalanGun: number; esya: { no: number; adet: number; altin: number } | null }
export type MektupPaketi =
  | { tur: 'sayi'; adet: number }                          // sayı isteğinin cevabı ya da "yeni mektup geldi" bildirimi (adet 1)
  | { tur: 'liste'; eski: boolean; liste: MektupKaydi[] | null }
  | { tur: 'metin'; no: number | null; metin: string | null }
  | { tur: 'gonderildi'; sonuc: number }
  | { tur: 'esya'; sonuc: number }
  | { tur: 'silindi'; nolar: number[] | null };

/** Sunucu → client. Mektup olmayan alışveriş paketlerinde `null`. */
export function mektupPaketi(govde: Uint8Array): MektupPaketi | null {
  const o = new PaketOkuyucu(govde);
  if (o.u8() !== MEKTUP) return null;
  const alt = o.u8();
  if (alt === ALT.OKUNMAMIS) return { tur: 'sayi', adet: o.u8() };
  if (alt === ALT.LISTE || alt === ALT.ESKI) {
    const eski = alt === ALT.ESKI;
    if (o.u8() !== 1) return { tur: 'liste', eski, liste: null };
    o.u8(); // sayı: paketin sonuna kadar okunur (sunucu bunu sonuç kümesinden sonra dolduruyor)
    const liste: MektupKaydi[] = [];
    while (o.kalan > 0) {
      const no = o.u32(); o.u8(); // durum
      const konu = o.yazi(false), gonderen = o.yazi(false);
      const esya = o.u8() === 2 ? { no: o.u32(), adet: o.u16(), altin: o.u32() } : null;
      liste.push({ no, konu, gonderen, esya, tarih: o.u32(), kalanGun: o.i16() });
    }
    return { tur: 'liste', eski, liste };
  }
  if (alt === ALT.OKU) return o.u8() === 1 ? { tur: 'metin', no: o.u32(), metin: o.yazi(false) } : { tur: 'metin', no: null, metin: null };
  if (alt === ALT.GONDER) return { tur: 'gonderildi', sonuc: o.i8() };
  if (alt === ALT.ESYA_AL) return { tur: 'esya', sonuc: o.i8() };
  if (alt === ALT.SIL) {
    const adet = o.i8();
    return { tur: 'silindi', nolar: adet < 0 ? null : Array.from({ length: adet }, () => o.u32()) };
  }
  return null;
}
