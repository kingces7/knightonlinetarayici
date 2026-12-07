// Eşya taşıma/giyme/çıkarma (WIZ_ITEM_MOVE 0x1F). Kaynak: GameServer/ItemHandler.cpp (ItemMove, InventorySystem), User.cpp (SendItemMove).
// Gerçek Myko sunucusuyla doğrulandı (ornekler/myko-envanter.json).
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Taşıma yönü (`ItemMovementType`). Çanta yuvası 0–27, giyili yuva 0–13 (sunucudaki konum − 14 / doğrudan). */
export const ESYA_YONU = { CANTADAN_YUVAYA: 1, YUVADAN_CANTAYA: 2, CANTADAN_CANTAYA: 3, YUVADAN_YUVAYA: 4, CANTADAN_KOSTUME: 7, KOSTUMDEN_CANTAYA: 8 } as const;

/** Kostüm yuvası (sunucu COSP_*): 0 kanat, 1 kask, 2-3 eldiven, 4 omuzluk, 5-6 sihirli çanta, 7 peri, 8 dövme. Değer: giriş paketindeki 75'lik envanterde yeri. */
export const KOSTUM_DIZINI = [42, 43, 44, 45, 46, 49, 50, 47, 48] as const;
/** ITEM.Slot → takılabildiği kostüm yuvaları (ItemHandler IsValidSlotPos). Sihirli çanta (25) henüz yok. */
export const KOSTUM_YUVALARI: Record<number, number[]> = { 100: [2, 3], 105: [4], 107: [1], 110: [0], 111: [7], 112: [8] };

/** İstek (client → sunucu): `u8 1, u8 yön, u32 eşya no (yuvadaki eşyanın TAM numarası), u8 kaynak yuva, u8 hedef yuva`. */
export function esyaTasimaIstegi(yon: number, no: number, kaynak: number, hedef: number): Uint8Array {
  return new PaketYazici().u8(1).u8(yon).u32(no).u8(kaynak).u8(hedef).baytlar();
}

export interface TasimaCevabi {
  basarili: boolean;
  /** Başarıda güncellenen karakter özeti (eşya değişince hesaplanır). */
  hasar?: number; savunma?: number; azamiAgirlik?: number; azamiCan?: number; azamiMana?: number; statEk?: number[]; can?: number; mana?: number;
  direnc?: { ates: number; buz: number; simsek: number; buyu: number; hastalik: number; zehir: number };
  /** sonuç 2: taşıma cevabı değil, yalnız değer yenilemesi (SetUserAbility: buff, seviye, dayanıklılık bitmesi). */
  yenileme?: boolean;
}
/**
 * Cevap (sunucu → client): `u8 1, u8 sonuç (1 başarılı / 0 hata)`; başarıda: `u16 hasar, u16 savunma, u32 azami ağırlık, u8, u8, u16 azami can, u16 azami mana,
 * 5 × u16 stat eki, 6 × u16 direnç, u32 nakit puan, 7 × u16 direnç, u32 yükseltme ücreti, u16 can, u16 mana`.
 */
export function esyaTasimaCevabi(govde: Uint8Array): TasimaCevabi {
  const o = new PaketOkuyucu(govde); o.u8();
  const sonuc = o.u8();
  if (sonuc === 0) return { basarili: false };
  const hasar = o.u16(), savunma = o.u16(), azamiAgirlik = o.u32(); o.u8(); o.u8();
  const azamiCan = o.u16(), azamiMana = o.u16(), statEk = [o.i16(), o.i16(), o.i16(), o.i16(), o.i16()]; // sunucu int16 yollar: lanetli takıda ek eksidir
  const direnc = { ates: o.u16(), buz: o.u16(), simsek: o.u16(), buyu: o.u16(), hastalik: o.u16(), zehir: o.u16() };
  o.u32(); for (let i = 0; i < 7; i++) o.u16(); o.u32();
  return { basarili: true, hasar, savunma, azamiAgirlik, azamiCan, azamiMana, statEk, direnc, yenileme: sonuc === 2, can: o.u16(), mana: o.u16() };
}

/**
 * Eşyayı yok et / çöpe at (WIZ_ITEM_REMOVE 0x3F). Kaynak: GameServer/ItemHandler.cpp (ItemRemove).
 * İstek (client → sunucu): `u8 tür (0 çanta, 1 giyili), u8 yuva (çanta 0–27 / giyili 0–13), u32 eşya (yuvadaki TAM numara)`. Cevap: `u8 1` başarılı, `u8 0` hata.
 * Sunucu silinen (yığınlanamayan) eşyayı bir süre geri alınabilir diye saklayabilir (trashitem ayarı).
 */
export function esyaSilmeIstegi(giyili: boolean, yuva: number, no: number): Uint8Array { return new PaketYazici().u8(giyili ? 1 : 0).u8(yuva).u32(no).baytlar(); }
export function esyaSilmeCevabi(govde: Uint8Array): boolean { return new PaketOkuyucu(govde).u8() === 1; }

/**
 * Yığın adedi değişti (WIZ_ITEM_COUNT_CHANGE 0x3D): ok atınca, iksir içince… Kaynak: GameServer/ItemHandler.cpp `CUser::SendStackChange`.
 * Biçim: `u16 kayıt sayısı`, her kayıt (23 bayt): `u8 bölüm (1 çanta), u8 çanta yuvası (0–27), u32 eşya, u32 yeni adet, u8 yeni eşya (100) ya da 0, u16 dayanıklılık, u32 0, u32 bitiş zamanı, u16 0`.
 * Tür 255 (tüketilen "kâğıt"/premium iksir) eşyalarda sunucu kullanım hakkını ADET yerine DAYANIKLILIKTA tutar (CUser::RobItem); client bunu gösterir.
 * Gerçek Myko sunucusuyla doğrulandı (Archery: 200 → 199 ok; iksir: Potion of soul 9 → 8).
 */
export function esyaAdediDegisti(govde: Uint8Array): { yuva: number; no: number; adet: number; dayanim: number; yeni: boolean }[] {
  const o = new PaketOkuyucu(govde); const n = o.u16(); const sonuc: { yuva: number; no: number; adet: number; dayanim: number; yeni: boolean }[] = [];
  for (let i = 0; i < n && o.kalan >= 23; i++) { o.u8(); const yuva = o.u8(), no = o.u32(), adet = o.u32(), yeni = o.u8() === 100, dayanim = o.u16(); o.u32(); o.u32(); o.u16(); sonuc.push({ yuva, no, adet, dayanim, yeni }); }
  return sonuc;
}

/** `WIZ_DURATION (0x38)`: `u8 yuva` (0–13 giyili, 14 ve sonrası çanta = yuva − 14), `u16 dayanıklılık`. Kaynak: User.cpp SendDurability. */
export function dayanimDegisti(govde: Uint8Array): { yuva: number; dayanim: number } {
  const o = new PaketOkuyucu(govde); return { yuva: o.u8(), dayanim: o.u16() };
}
/** Tamir isteği (`WIZ_ITEM_REPAIR 0x3B`, NPCHandler.cpp ItemRepair): `u8 yer (1 giyili, 2 çanta), u8 yuva, u16 NPC kimliği, u32 eşya no`. */
export function esyaTamirIstegi(yer: 1 | 2, yuva: number, npcKimligi: number, esyaNo: number): Uint8Array {
  return new PaketYazici().u8(yer).u8(yuva).u16(npcKimligi).u32(esyaNo).baytlar();
}
/** Tamir cevabı: `u8 sonuç (1 tamam), u32 kalan Noah`. */
export function esyaTamirCevabi(govde: Uint8Array): { basarili: boolean; altin: number } {
  const o = new PaketOkuyucu(govde); return { basarili: o.u8() === 1, altin: o.u32() };
}
/**
 * Tamir ücreti (sunucu ItemRepair): ((BuyPrice−10)/10000 + BuyPrice^0,75) × eksik / azami dayanıklılık; sunucuyla AYNI 32 bit
 * yuvarlama (float ara değerler, BuyPrice işaretsiz), yoksa ipucu ile ödenen 1 Coin kayabilir. `fiyat` = eşyanın (+N dahil) kendi BuyPrice'ı.
 */
export function tamirUcreti(fiyat: number, azami: number, simdiki: number): number {
  if (azami <= 1 || simdiki >= azami) return 0;
  const f = Math.fround;
  const taban = f(f(f((fiyat - 10) >>> 0) / 10000) + f(Math.pow(f(fiyat), 0.75)));
  return Math.floor(f(taban * (azami - simdiki)) / azami);
}

/**
 * PREMIUM_ITEM.RepairDiscountPercent (LILITH_MYKO): tamirde İNDİRİM yüzdesi (sunucu yaması premium-tamir.patch: ücret × (100 − yüzde) / 100).
 * Tabloda 0 olan türler (1, 2, 6, 8, 9) ücreti değiştirmez. Veritabanı değişirse burası da güncellenmeli.
 */
const PREMIUM_TAMIR_INDIRIMI: Record<number, number> = { 3: 20, 4: 25, 5: 50, 7: 50, 10: 50, 11: 50, 12: 50, 13: 50 };
/** Sunucu ItemRepair ile aynı sıra: önce kişisel premium, sonra klan premium'u (tür 13); her adım aşağı yuvarlanır. */
export function premiumTamirUcreti(ucret: number, premium: number, klan: boolean): number {
  for (const tur of [premium, klan ? 13 : 0]) { const y = PREMIUM_TAMIR_INDIRIMI[tur]; if (y) ucret = Math.floor((ucret * (100 - y)) / 100); }
  return ucret;
}

/** NPC'ye satışta alış fiyatının bölündüğü sayı: PREMIUM_ITEM.ItemSellPercent > 0 olan türlerde 4, diğerlerinde 6 (ItemTrade; yalnız kişisel premium, klan premium'u saymaz). */
export const satisBoleni = (premium: number): number => ([3, 4, 5, 7, 10, 11, 12, 13].includes(premium) ? 4 : 6);

/** `WIZ_PREMIUM (0x71)` (PremiumSystem.cpp): alt 1 = kişisel premium listesi + kullanılan tür; alt 2 = klan premium'u (4 etkin, 0 bitti). Diğer alt kodlar boş. */
export function premiumPaketi(govde: Uint8Array): { tur?: number; klan?: boolean } {
  const o = new PaketOkuyucu(govde); const alt = o.u8();
  if (alt === 1) { const n = o.u8(); for (let i = 0; i < n; i++) { o.u8(); o.u16(); } return { tur: o.u8() }; }
  return alt === 2 ? { klan: o.u8() === 4 } : {};
}
