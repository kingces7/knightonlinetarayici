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
  /** Yalnız başarıda (kod 1): kuran oyuncunun soket numarası (paket bölgedeki herkese gider), klan, derecesi ve kuranın kalan parası. */
  id?: number; klanNo?: number; ad?: string; derece?: number; altin?: number;
}
/** Sunucu → client. Başka alt komutlarda `null`. Başarı: `u8 1, u8 1, u16 soket, u16 klan, ad, u8 derece, u8 sıra, u32 Coin`; ret: `u8 1, u8 kod`. */
export function klanKurmaPaketi(govde: Uint8Array): KlanKurmaPaketi | null {
  const o = new PaketOkuyucu(govde);
  if (o.u8() !== KUR) return null;
  const kod = o.u8();
  if (kod !== 1) return { kod };
  const id = o.u16(), klanNo = o.u16(), ad = o.yazi(), derece = o.u8(); o.u8();
  return { kod, id, klanNo, ad, derece, altin: o.u32() };
}

// ---------------------------------------------------------------- üyelik (KnightsManager.cpp, KnightsDatabaseHandler.cpp, Knights.cpp)
/** Alt komutlar (`KnightsPacket`). 79 = liderlik devri bildirimi (istek 63). */
export const KLAN = { KATIL: 2, AYRIL: 3, AT: 4, DAGIT: 5, YARDIMCI: 10, LISTE: 13, GOREV: 16, DAVET: 17, GUNCELLE: 36, DEVRET_ISTEK: 63, DEVRET: 79 } as const;
/** Sunucu görev numaraları: 1 lider, 2 yardımcı, 3 üye, 4 subay, 5 çırak. */
export const KLAN_LIDER = 1;

export const klanDavetIstegi = (hedefSoket: number): Uint8Array => new PaketYazici().u8(KLAN.KATIL).u16(hedefSoket).baytlar();
export const klanDavetCevabi = (kabul: boolean, davetci: number, klanNo: number): Uint8Array => new PaketYazici().u8(KLAN.DAVET).u8(kabul ? 1 : 0).u16(davetci).u16(klanNo).baytlar();
export const klanListesiIstegi = (): Uint8Array => Uint8Array.of(KLAN.LISTE);
/** Lider ayrılırsa sunucu klanı dağıtır. */
export const klanAyrilIstegi = (): Uint8Array => Uint8Array.of(KLAN.AYRIL);
const adli = (altKomut: number) => (ad: string): Uint8Array => new PaketYazici().u8(altKomut).yazi(ad).baytlar();
export const klanAtIstegi = adli(KLAN.AT);
export const klanYardimciIstegi = adli(KLAN.YARDIMCI);
export const klanDevretIstegi = adli(KLAN.DEVRET_ISTEK);

export interface KlanUyeKaydi { ad: string; gorev: number; seviye: number; sinif: number; cevrimici: boolean; saat: number }
export type KlanPaketi =
  | { tur: 'liste'; liste: { azami: number; uyeler: KlanUyeKaydi[] } | null }
  | { tur: 'davet'; davetci: number; klanNo: number; klanAdi: string }
  | { tur: 'katildi'; id: number; klanNo: number; gorev: number; ad: string; derece: number; pelerinNo?: number; pelerinRengi?: number } // bölgedeki herkese gider; pelerin alanları klan kurmada yok
  | { tur: 'ayrildi'; id: number }
  | { tur: 'dagitildi' }                                        // yalnız lidere
  | { tur: 'gorev'; id: number; klanNo: number; gorev: number } // klanNo 0: klandan çıkarıldı
  | { tur: 'devredildi'; eski: string; yeni: string }          // klan üyelerine
  | { tur: 'pelerin'; klanNo: number; pelerinNo: number; pelerinRengi: number } // klanın pelerini/boyası değişti
  | { tur: 'hata'; alt: number; kod: number };

/** Pelerin bloğu (6 bayt): `u16 kimlik (0xFFFF yok), R, G, B, 0`. */
function pelerinBlogu(o: PaketOkuyucu): { pelerinNo: number; pelerinRengi: number } {
  const no = o.u16(), pelerinRengi = (o.u8() << 16) | (o.u8() << 8) | o.u8();
  o.u8();
  return { pelerinNo: no === 0xffff ? -1 : no, pelerinRengi };
}

/** `0x70 WIZ_CAPE` (pelerini değiştiren lidere): `u16 1, u16 ittifak, u16 klan, pelerin bloğu`. Ret (u16 ≠ 1) `null`. Kaynak: KnightCape.cpp HandleCapeChange. */
export function pelerinCevabi(govde: Uint8Array): KlanPaketi | null {
  const o = new PaketOkuyucu(govde);
  if (o.u16() !== 1) return null;
  o.u16(); // ittifak
  return { tur: 'pelerin', klanNo: o.u16(), ...pelerinBlogu(o) };
}

/** Sunucu → client 0x3C (kurma dışındakiler). Tanınmayanlar (çevrimiçi bildirimi, pelerin…) `null`. */
export function klanPaketi(govde: Uint8Array): KlanPaketi | null {
  const o = new PaketOkuyucu(govde);
  const alt = o.u8();
  if (alt === KLAN.LISTE) {
    if (o.u8() !== 1) return { tur: 'liste', liste: null };
    o.u16(); o.u16(); const azami = o.u16(); o.yazi(); // boy, 2, üye sınırı, klan duyurusu
    const uyeler = Array.from({ length: o.u16() }, (): KlanUyeKaydi => {
      const ad = o.yazi(), gorev = o.u8(); o.u8();
      const seviye = o.u8(), sinif = o.u16(), cevrimici = o.u8() === 1; o.yazi(); // not
      return { ad, gorev, seviye, sinif, cevrimici, saat: o.i32() }; // son girişten bu yana saat
    });
    return { tur: 'liste', liste: { azami, uyeler } };
  }
  // Klan üyelerine (CKnights::SendUpdate): klan, tür, pelerin bloğu. İttifakta rolü olmayan klana gövdesiz gelebilir.
  if (alt === KLAN.GUNCELLE) { if (o.kalan < 9) return null; const klanNo = o.u16(); o.u8(); return { tur: 'pelerin', klanNo, ...pelerinBlogu(o) }; }
  if (alt === KLAN.DEVRET && o.kalan > 1) return { tur: 'devredildi', eski: o.yazi(), yeni: o.yazi() };
  if (alt !== KLAN.KATIL && alt !== KLAN.AYRIL && alt !== KLAN.AT && alt !== KLAN.DAGIT && alt !== KLAN.YARDIMCI && alt !== KLAN.GOREV && alt !== KLAN.DAVET && alt !== KLAN.DEVRET && alt !== KLAN.DEVRET_ISTEK) return null;
  const kod = o.u8();
  if (alt === KLAN.DAVET) return kod === 1 ? { tur: 'davet', davetci: o.u16(), klanNo: o.u16(), klanAdi: o.yazi() } : null;
  if (alt === KLAN.GOREV) return kod === 1 ? { tur: 'gorev', id: o.u16(), klanNo: o.u16(), gorev: o.u8() } : null;
  if (kod !== 1 || alt === KLAN.DEVRET || alt === KLAN.DEVRET_ISTEK) return { tur: 'hata', alt, kod };
  if (alt === KLAN.DAGIT) return { tur: 'dagitildi' };
  if (alt === KLAN.AYRIL) return { tur: 'ayrildi', id: o.u16() };
  if (alt !== KLAN.KATIL) return null;
  // katılma: soket, klan, görev, bayrak, ittifak, 6 bayt pelerin, işaret sürümü, ad, derece, sıra
  const id = o.u16(), klanNo = o.u16(), gorev = o.u8(); o.u8(); o.u16();
  const pelerin = pelerinBlogu(o); o.i16();
  return { tur: 'katildi', id, klanNo, gorev, ad: o.yazi(), derece: o.u8(), ...pelerin };
}

/** `WIZ_AUTHORITY_CHANGE (0x58)`: `u8 1, u16 soket, u8 görev` (liderlik devrinde iki tarafa). */
export function yetkiDegisti(govde: Uint8Array): KlanPaketi | null {
  const o = new PaketOkuyucu(govde);
  return o.u8() === 1 ? { tur: 'gorev', id: o.u16(), klanNo: -1, gorev: o.u8() } : null; // klanNo -1: klan değişmedi
}

/** Ret kodu → ileti (Texts_us 6509-6523, 2721-2731; karşılığı olmayanlar Türkçe). */
export function klanHataIletisi(alt: number, kod: number): string {
  if (alt === KLAN.DEVRET_ISTEK && kod === 3) return 'Liderlik yalnız oyundaki bir yardımcı lidere devredilebilir.';
  const genel: Record<number, string> = {
    3: 'This user is dead. ', 4: 'This user is from a different nation. ', 6: 'You do not have the authority. ', 7: 'This clan is not valid. ',
    8: 'Failed because the clan has reached the maximum number of people allowed.', 9: 'You cannot choose yourself. ', 11: 'The user has declined. ',
    12: 'It is not allowed in this zone. ', 23: 'Bu üye zaten yardımcı lider.', 24: 'Yardımcı lider yeri dolu.',
  };
  if (alt === KLAN.AYRIL || alt === KLAN.DAGIT) return genel[kod] ?? 'Failed quitting the clan. ';
  if (kod === 2) return 'This user does not exist. ';
  if (kod === 5) return alt === KLAN.KATIL ? 'This user is already in a clan. ' : 'This user is not in the clan. ';
  return genel[kod] ?? (alt === KLAN.KATIL ? 'Failed to join the Knights' : alt === KLAN.AT ? 'Failed to ban a member of the Knights' : "Hm.. You can't create a can right now.  Please come back later. ");
}
