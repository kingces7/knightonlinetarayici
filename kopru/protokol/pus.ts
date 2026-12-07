// Power Up Store (WIZ.OZEL_XSAFE 0xE9): liste, bakiye ve satın alma. Kaynak: GameServer/XGuard.cpp XSafe_SendPUS / XSafe_PUSPurchase.
// Sunucu listeyi oyuna girişte bir kez yollar. Para birimi Knight Cash; fiyatı 0 olan ürünü sunucu satmaz.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** `tl`: fiyat Knight Cash değil TL bakiyesinden düşer ("TL To Knight Cash" ve "Specials"). */
export interface PusUrunu { kimlik: number; no: number; kategori: number; adet: number; fiyat: number; tl: boolean }
export interface PusKategorisi { kimlik: number; ad: string; acik: boolean }
export type PusPaketi = { urunler: PusUrunu[] } | { kategoriler: PusKategorisi[] } | { cash: number; tl: number };

/** XSafe gövdesi Power Up Store iletisiyse çözer, değilse null (aynı kanaldan başka iletiler de gelir). */
export function pusPaketi(govde: Uint8Array): PusPaketi | null {
  const o = new PaketOkuyucu(govde), tur = o.kalan ? o.u8() : 0;
  // 0xA7 karakter bilgisi, 0xA9 satın alma sonrası, 0xB9 GM/dönüştürme sonrası: üçü de Cash ve TL bakiyesiyle başlar.
  if (tur === 0xa7 || tur === 0xa9 || tur === 0xb9) return o.kalan >= 8 ? { cash: o.u32(), tl: o.u32() } : null;
  if (tur !== 0xa8 && tur !== 0xd6) return null;
  const n = o.u32();
  if (tur === 0xa8) {
    const urunler: PusUrunu[] = [];
    for (let i = 0; i < n && o.kalan >= 18; i++) {
      const kimlik = o.u32(), no = o.u32(), fiyat = o.u32(), kategori = o.u8(), adet = o.u32(), tl = o.u8() === 1;
      urunler.push({ kimlik, no, kategori, adet, fiyat, tl });
    }
    return { urunler };
  }
  const kategoriler: PusKategorisi[] = [];
  for (let i = 0; i < n && o.kalan >= 7; i++) kategoriler.push({ kimlik: o.u32(), ad: o.yazi(), acik: o.u8() === 1 });
  return { kategoriler };
}

/** Satın alma isteği. `kimlik` ürünün mağaza sırası (eşya numarası değil); sonuç sohbet iletisi ve bakiye olarak döner. */
export const pusSatinAlIstegi = (kimlik: number, adet = 1): Uint8Array => new PaketYazici().u8(0xa8).u8(1).u32(kimlik).u8(adet).baytlar();
