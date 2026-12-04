// Klan kurma (0x3C WIZ_KNIGHTS_PROCESS alt 1). Kaynak: GameServer/KnightsManager.cpp CreateKnights, KnightsDatabaseHandler.cpp ReqCreateKnights; docs/protokol.md.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

const KUR = 1;
export const klanKurIstegi = (ad: string): Uint8Array => new PaketYazici().u8(KUR).yazi(ad).baytlar();

/** Sonuç kodu → orijinal ileti (Texts_us 6500-6529; kodlar CREATE_KNIGHTS yordamındakiler). 1 başarı. */
export const KLAN_KURMA_ILETI: Record<number, string> = {
  1: 'You are now a leader of a clan.  Congratulations!!!',
  2: 'Sorry.  A weakling like you are not fit to become a leader!!',
  3: "Oh~ I'm sorry, but somebody else is already using that name. Try a different name. ", // ad geçersiz ya da kullanılıyor
  4: 'Sorry.  You need 500000 Coins in order to create a clan. ',
  5: "You can't create a clan because you're already in another clan. ",
  6: "Hm.. You can't create a can right now.  Please come back later. ",
  7: 'You cannot create a clan today. ',
  8: 'Creating a clan is only allowed in the 1st server group. ',
  9: 'Creating a clan is only allowed in the Breth Village/Piana Village. ',
};

export interface KlanKurmaPaketi {
  kod: number;
  /** Yalnız başarıda (kod 1): kuran oyuncunun soket numarası (paket bölgedeki herkese gider), klan ve kuranın kalan parası. */
  id?: number; klanNo?: number; ad?: string; altin?: number;
}
/** Sunucu → client. Başka alt komutlarda `null`. Başarı: `u8 1, u8 1, u16 soket, u16 klan, ad, u8 derece, u8 sıra, u32 Coin`; ret: `u8 1, u8 kod`. */
export function klanKurmaPaketi(govde: Uint8Array): KlanKurmaPaketi | null {
  const o = new PaketOkuyucu(govde);
  if (o.u8() !== KUR) return null;
  const kod = o.u8();
  if (kod !== 1) return { kod };
  const id = o.u16(), klanNo = o.u16(), ad = o.yazi(); o.u8(); o.u8();
  return { kod, id, klanNo, ad, altin: o.u32() };
}
