// Dost listesi (0x49 WIZ_FRIEND_PROCESS): liste karakter başına sunucuda tutulur (FRIEND_LIST, en çok 24). Kaynak: GameServer/FriendHandler.cpp, DatabaseThread.cpp; docs/protokol.md.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Alt komutlar. LISTE'nin cevabı DURUM biçiminde gelir. */
export const DOST = { LISTE: 1, DURUM: 2, EKLE: 3, SIL: 4 } as const;
export const DOST_SINIRI = 24;

export const dostListesiIstegi = (): Uint8Array => Uint8Array.of(DOST.LISTE);
export const dostEkleIstegi = (ad: string): Uint8Array => new PaketYazici().u8(DOST.EKLE).yazi(ad).baytlar();
export const dostSilIstegi = (ad: string): Uint8Array => new PaketYazici().u8(DOST.SIL).yazi(ad).baytlar();

/** `durum`: 0 oyunda değil, 1 oyunda, 3 oyunda ve partide. */
export interface Dost { ad: string; durum: number }
export type DostPaketi =
  | { alt: 2; dostlar: Dost[] }
  | { alt: 3 | 4; sonuc: number; dost: Dost }; // sonuc 0 = oldu; ekleme: 2 liste dolu; silme: 2 listede yok

export function dostPaketi(govde: Uint8Array): DostPaketi | null {
  const o = new PaketOkuyucu(govde);
  const alt = o.u8();
  const oku = (): Dost => { const ad = o.yazi(); o.i16(); return { ad, durum: o.u8() }; }; // aradaki i16 = oyuncunun soket numarası (-1 yok)
  if (alt === DOST.DURUM) return { alt, dostlar: Array.from({ length: o.u16() }, oku) };
  if (alt === DOST.EKLE || alt === DOST.SIL) return { alt, sonuc: o.u8(), dost: oku() };
  return null;
}
