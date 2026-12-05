// Sınıf terfisi ve Noah değişimi. Kaynak: GameServer/QuestHandler.cpp (PromoteUserNovice → WIZ_CLASS_CHANGE 0x34 alt 6), WIZ_GOLD_CHANGE 0x4A.
import { PaketOkuyucu } from './ikili.ts';

export interface SinifDegisti {
  alt: number; /** Alt 6: yeni sınıf numarası (ulus × 100 + sınıf) ve terfi eden oyuncunun kimliği. */ sinif?: number; id?: number;
  /** Alt 3 (stat) / 4 (skill) sıfırlama sonucu: 1 başarılı, 2 zaten sıfır, 4 üzerinde eşya var (yalnız stat), 0 olmadı (seviye ya da Coin). Başarıda kalan Coin. */
  sonuc?: number; altin?: number; skillPuani?: number;
  /** Alt 3 başarıda: yeni statlar, türev değerler ve boş stat puanı. */
  stat?: { str: number; sta: number; dex: number; int: number; cha: number }; enCokCan?: number; enCokMana?: number; azamiAgirlik?: number; puan?: number;
  /** Alt 5: sorulan sıfırlamanın fiyatı. Alt 3/4 sonuç 0: istenen Coin (0 = sorun Coin değil). */
  fiyat?: number;
}
/**
 * `u8 alt`; alt 1: sıfırlama penceresini aç; alt 3 (UserSkillStatPointSystem.cpp AllPointChange): `u8 sonuç`, başarıda `u32 Coin, 5×u16 stat, u16 azami can, u16 azami mana, u16 vuruş, u32 azami ağırlık, u16 boş puan`;
 * alt 4 (AllSkillPointChange): `u8 sonuç`, başarıda `u32 Coin, u8 boş skill puanı`; alt 5: `u32 fiyat`; alt 6: `u16 yeni sınıf, u16 kimlik`.
 */
export function sinifDegisti(govde: Uint8Array): SinifDegisti {
  const o = new PaketOkuyucu(govde), alt = o.u8();
  if (alt === 3 || alt === 4) {
    const sonuc = o.u8(); if (sonuc !== 1) return sonuc === 0 ? { alt, sonuc, fiyat: o.u32() } : { alt, sonuc };
    const altin = o.u32(); if (alt === 4) return { alt, sonuc, altin, skillPuani: o.u8() };
    const stat = { str: o.u16(), sta: o.u16(), dex: o.u16(), int: o.u16(), cha: o.u16() }, enCokCan = o.u16(), enCokMana = o.u16(); o.u16();
    return { alt, sonuc, altin, stat, enCokCan, enCokMana, azamiAgirlik: o.u32(), puan: o.u16() };
  }
  if (alt === 5) return { alt, fiyat: o.u32() };
  return alt === 6 ? { alt, sinif: o.u16(), id: o.u16() } : { alt };
}
/** Sıfırlama penceresi (client → sunucu, NPCHandler.cpp ClassChange): fiyat sorma `u8 5, u8 tür (1 stat, 2 skill)`; premium ya da iade jetonu varsa sunucu sormadan sıfırlar. */
export const sifirlamaFiyatIstegi = (tur: 1 | 2): Uint8Array => Uint8Array.of(5, tur);
/** Onay: `u8 3` (stat) / `u8 4` (skill). */
export const sifirlamaIstegi = (tur: 1 | 2): Uint8Array => Uint8Array.of(tur === 1 ? 3 : 4);

/** Noah değişimi: `u8 tür (1 kazanç, 2 harcama…), u32 değişim, u32 yeni toplam`. */
export function altinDegisti(govde: Uint8Array): { tur: number; degisim: number; toplam: number } {
  const o = new PaketOkuyucu(govde); return { tur: o.u8(), degisim: o.u32(), toplam: o.u32() };
}

/** WIZ_LOYALTY_CHANGE (0x2A): `u8 alt (1 = National Point), u32 puan, u32 aylık, u32, u32`. Alt 1 dışı (2 = Manner) null. Kaynak: UserLoyaltySystem.cpp SendLoyaltyChange, OpenKO MsgRecv_MyInfo_RealmPoint. */
export function ulusPuaniDegisti(govde: Uint8Array): { puan: number; aylik: number } | null {
  const o = new PaketOkuyucu(govde);
  return o.u8() === 1 ? { puan: o.u32(), aylik: o.u32() } : null;
}
