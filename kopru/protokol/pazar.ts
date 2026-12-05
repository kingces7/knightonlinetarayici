// Satıcı ve alıcı pazarı (WIZ_MERCHANT 0x68, WIZ_MERCHANT_INOUT 0x69). Sunucu: MerchantHandler.cpp; docs/protokol.md.
// DİKKAT: sunucu HOOKACTIVE derlendiği için eşya ekleme WIZ_MERCHANT ile DEĞİL, XSafe (0xE9) paketiyle yapılır (XGuard.cpp XSafe_Merchant).
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

const ALT = { AC: 1, KAPAT: 2, EKLE: 3, CIKAR: 4, MALLAR: 5, AL: 6, KUR: 7, BIRAK: 8, SATILDI: 9, TABELA: 0x31 } as const;
/** Alıcı pazarı (Buying Merchant). 29: tezgah sahibi kapatınca yalnız bakana gelir. */
const ALIS = { AC: 0x21, KUR: 0x22, LISTE: 0x23, SAT: 0x24, SATILDI: 0x25, ALINDI: 0x26, KAPAT: 0x27, BOLGE: 0x28, SAHIBI_KAPATTI: 29 } as const;
const XSAFE_PAZAR = 0xb5;
const PAZAR_YUVASI = 12;

export const pazarAcIstegi = (): Uint8Array => Uint8Array.of(ALT.AC);
export const pazarKapatIstegi = (): Uint8Array => Uint8Array.of(ALT.KAPAT);
/** WIZ.OZEL_XSAFE ile yollanır. `cantaYuvasi` 0–27, `pazarYuvasi` 0–11, `fiyat` tanesi (Coin). Son iki bayt: kip 0, Knight Cash değil. */
export const pazarEkleIstegi = (cantaYuvasi: number, pazarYuvasi: number, no: number, adet: number, fiyat: number): Uint8Array =>
  new PaketYazici().u8(XSAFE_PAZAR).u8(ALT.EKLE).u32(no).u16(adet).u32(fiyat).u8(cantaYuvasi).u8(pazarYuvasi).u8(0).u8(0).baytlar();
export const pazarCikarIstegi = (pazarYuvasi: number): Uint8Array => Uint8Array.of(ALT.CIKAR, pazarYuvasi);
/** Pazarı açar. DİKKAT: pazarda eşya yokken yollanırsa sunucu oyuncuyu ATAR. Mesaj en çok 40 harf (uzunu sessizce yok sayılır). */
export const pazarKurIstegi = (mesaj: string): Uint8Array => new PaketYazici().u8(ALT.KUR).yazi(mesaj).baytlar();

/** Başkasının pazarındaki eşyalar (satıcı 18 m'den uzaksa sunucu cevap vermez). */
export const pazarMalIstegi = (satici: number): Uint8Array => new PaketYazici().u8(ALT.MALLAR).u16(satici).baytlar();
export const pazarAlIstegi = (pazarYuvasi: number, no: number, adet: number, cantaYuvasi: number): Uint8Array =>
  new PaketYazici().u8(ALT.AL).u32(no).u16(adet).u8(pazarYuvasi).u8(cantaYuvasi).baytlar();
export const pazarBirakIstegi = (): Uint8Array => Uint8Array.of(ALT.BIRAK);
/** Bir satıcının tabelasında görünen eşyalar. */
export const pazarTabelaIstegi = (satici: number): Uint8Array => new PaketYazici().u8(ALT.TABELA).u16(satici).baytlar();

export const alisAcIstegi = (): Uint8Array => Uint8Array.of(ALIS.AC);
/** 1–12 istek; `fiyat` tanesi (Coin), toplamları 2.100.000.000'u aşamaz. Reddedilirse sunucu HİÇ cevap vermez. */
export function alisKurIstegi(istekler: { no: number; adet: number; fiyat: number }[]): Uint8Array {
  const y = new PaketYazici().u8(ALIS.KUR).u8(istekler.length);
  for (const i of istekler) y.u32(i.no).u16(i.adet).u32(i.fiyat);
  return y.baytlar();
}
/** Kendi alış tezgahımı kapatır. Başkasının tezgahından ayrılmak için `pazarBirakIstegi`. */
export const alisKapatIstegi = (): Uint8Array => Uint8Array.of(ALIS.KAPAT);
export const alisListeIstegi = (alici: number): Uint8Array => new PaketYazici().u8(ALIS.LISTE).u16(alici).baytlar();
/** Bakılan tezgaha çantadan satış. Reddedilirse sunucu HİÇ cevap vermez. */
export const alisSatIstegi = (cantaYuvasi: number, pazarYuvasi: number, adet: number): Uint8Array =>
  new PaketYazici().u8(ALIS.SAT).u8(cantaYuvasi).u8(pazarYuvasi).u16(adet).baytlar();

export interface AlisIstegi { no: number; adet: number; dayanim: number; fiyat: number }

export interface PazarMali { no: number; adet: number; dayanim: number; fiyat: number; kc: boolean }

export type PazarPaketi =
  /** 1 tamam; 30 seviye yetmez; -2 ölü, -3 takasta, -4 zaten pazarda, -6 mağaza açık. */
  | { tur: 'ac'; kod: number }
  | { tur: 'ekle'; basarili: boolean }
  | { tur: 'cikar'; yuva: number | null }
  /** Bölgeye yayın: `kimlik` benimse pazarım açıldı, değilse o oyuncunun pazarı. `esyalar`: 12 yuvanın eşya numarası (0 boş). */
  | { tur: 'kuruldu'; kimlik: number; mesaj: string; premium: boolean; esyalar: number[] }
  | { tur: 'kapandi'; kimlik: number }
  /** `yuvalar` null: okunamayan satır (pet / mühür yüzüğü gibi ek bilgili eşya). */
  | { tur: 'liste'; kimlik: number; yuvalar: (PazarMali | null)[] | null }
  | { tur: 'dolu'; bakan: string }
  | { tur: 'al'; basarili: boolean; yuva: number; kalan: number }
  | { tur: 'satildi'; no: number; alici: string }
  /** Alış tezgahı açma cevabı; kodlar `ac` ile aynı. */
  | { tur: 'alisAc'; kod: number }
  /** Alış listem kabul edildi, tezgah açık. */
  | { tur: 'alisKuruldu' }
  | { tur: 'alisListe'; kimlik: number; yuvalar: (AlisIstegi | null)[] }
  /** Ben sattım: tezgahın `yuva`sında `kalan` adet daha isteniyor, çantamda `cantaKalan` kaldı. */
  | { tur: 'alisSattim'; yuva: number; kalan: number; cantaYuvasi: number; cantaKalan: number }
  /** Tezgahıma satıldı. Adet gelmez: çanta değişiminden (0x3D) anlaşılır. */
  | { tur: 'alisAldim'; yuva: number; satici: string }
  /** Baktığım alış tezgahını sahibi kapattı. */
  | { tur: 'alisBakilanKapandi' }
  /** `durum` 0 satış, 1 alış pazarı. */
  | { tur: 'tabela'; kimlik: number; durum: number; premium: boolean; esyalar: number[] };

function malListesi(o: PaketOkuyucu): PazarPaketi {
  const kimlik = o.u16();
  const satirlar: (PazarMali | null)[] = [];
  for (let i = 0; i < PAZAR_YUVASI; i++) {
    const no = o.u32(), adet = o.u16(), dayanim = o.u16(), fiyat = o.u32();
    // shortcut: ek bilgili eşya (pet, mühür yüzüğü) çözülmüyor, oyunda henüz yok; gelirlerse biçimleri PetMainHandler/SealHandler'da.
    if (o.u32() !== 0) return { tur: 'liste', kimlik, yuvalar: null };
    satirlar.push(no ? { no, adet, dayanim, fiyat, kc: false } : null);
  }
  return { tur: 'liste', kimlik, yuvalar: satirlar.map((s) => { const kc = !!o.u8(); return s && { ...s, kc }; }) };
}

export function pazarPaketi(govde: Uint8Array): PazarPaketi | null {
  const o = new PaketOkuyucu(govde);
  switch (o.u8()) {
    case ALT.AC: return { tur: 'ac', kod: o.i16() };
    case ALT.KAPAT: return { tur: 'kapandi', kimlik: o.u16() };
    case ALT.EKLE: return { tur: 'ekle', basarili: o.u16() === 1 };
    case ALT.CIKAR: return { tur: 'cikar', yuva: o.i16() === 1 ? o.u8() : null };
    case ALT.MALLAR: {
      const kod = o.i16();
      if (kod === -7) return { tur: 'dolu', bakan: o.yazi(false) };
      return kod === 1 ? malListesi(o) : null;
    }
    case ALT.AL: {
      if (o.u16() !== 1) return { tur: 'al', basarili: false, yuva: 0, kalan: 0 };
      o.u32(); // eşya numarası
      const kalan = o.u16();
      return { tur: 'al', basarili: true, kalan, yuva: o.u8() };
    }
    case ALT.KUR: {
      o.u16(); // hep 1
      const mesaj = o.yazi();
      return { tur: 'kuruldu', mesaj, kimlik: o.u16(), premium: !!o.u8(), esyalar: Array.from({ length: PAZAR_YUVASI }, () => o.u32()) };
    }
    case ALT.SATILDI: return { tur: 'satildi', no: o.u32(), alici: o.yazi() };
    case ALT.TABELA: {
      if (o.u8() !== 1) return null; // 4: satıcı yok
      const kimlik = o.u16(), durum = o.u8(), premium = !!o.u8();
      return { tur: 'tabela', kimlik, durum, premium, esyalar: Array.from({ length: o.kalan >> 2 }, () => o.u32()) };
    }
    case ALIS.AC: return { tur: 'alisAc', kod: o.i16() };
    case ALIS.KUR: return o.u8() === 1 ? { tur: 'alisKuruldu' } : null;
    case ALIS.LISTE: {
      if (o.u8() !== 1) return null;
      const kimlik = o.u16();
      return { tur: 'alisListe', kimlik, yuvalar: Array.from({ length: PAZAR_YUVASI }, () => {
        const no = o.u32(), adet = o.u16(), dayanim = o.u16(), fiyat = o.u32();
        return no ? { no, adet, dayanim, fiyat } : null;
      }) };
    }
    case ALIS.SATILDI: {
      if (o.u8() !== 1) return null;
      const yuva = o.u8(), kalan = o.u16(), cantaYuvasi = o.u8();
      return { tur: 'alisSattim', yuva, kalan, cantaYuvasi, cantaKalan: o.u16() };
    }
    case ALIS.ALINDI: {
      const yuva = o.u8();
      o.u16(); // hep 0
      return { tur: 'alisAldim', yuva, satici: o.yazi() };
    }
    case ALIS.KAPAT: return { tur: 'kapandi', kimlik: o.u16() };
    case ALIS.BOLGE: {
      const kimlik = o.u16();
      return { tur: 'tabela', kimlik, durum: 1, premium: false, esyalar: Array.from({ length: o.kalan >> 2 }, () => o.u32()) };
    }
    case ALIS.SAHIBI_KAPATTI: return { tur: 'alisBakilanKapandi' };
    default: return null; // 0x24: satış onayı, bilgisi 0x25'te
  }
}

/** WIZ_MERCHANT_INOUT: tabelası (yeniden) istenecek satıcılar. 1 = bölgedeki satıcılar, 2 = birinde bir yuva tükendi. */
export function pazarYenilenecekler(govde: Uint8Array): number[] {
  const o = new PaketOkuyucu(govde);
  const alt = o.u8();
  if (alt === 1) return Array.from({ length: o.u16() }, () => { const id = o.u16(); o.u16(); return id; }); // u8 durum, u8 premium
  return alt === 2 ? [o.u16()] : [];
}
