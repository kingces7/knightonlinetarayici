// Sınıf terfisi ve Noah değişimi. Kaynak: GameServer/QuestHandler.cpp (PromoteUserNovice → WIZ_CLASS_CHANGE 0x34 alt 6), WIZ_GOLD_CHANGE 0x4A.
import { PaketOkuyucu } from './ikili.ts';

export interface SinifDegisti {
  alt: number; /** Alt 6: yeni sınıf numarası (ulus × 100 + sınıf) ve terfi eden oyuncunun kimliği. */ sinif?: number; id?: number;
  /** Alt 4 (skill sıfırlama): 1 başarılı, 2 sıfırlanacak puan yok, 0 olmadı (seviye < 10 ya da Coin yetersiz). Başarıda kalan Coin ve boş skill puanı. */
  sonuc?: number; altin?: number; skillPuani?: number;
}
/** `u8 alt`; alt 6: `u16 yeni sınıf, u16 kimlik`; alt 4 (UserSkillStatPointSystem.cpp AllSkillPointChange): `u8 sonuç`, başarıda `u32 Coin, u8 boş skill puanı`. */
export function sinifDegisti(govde: Uint8Array): SinifDegisti {
  const o = new PaketOkuyucu(govde), alt = o.u8();
  if (alt === 4) { const sonuc = o.u8(); return sonuc === 1 ? { alt, sonuc, altin: o.u32(), skillPuani: o.u8() } : { alt, sonuc }; }
  return alt === 6 ? { alt, sinif: o.u16(), id: o.u16() } : { alt };
}

/** Noah değişimi: `u8 tür (1 kazanç, 2 harcama…), u32 değişim, u32 yeni toplam`. */
export function altinDegisti(govde: Uint8Array): { tur: number; degisim: number; toplam: number } {
  const o = new PaketOkuyucu(govde); return { tur: o.u8(), degisim: o.u32(), toplam: o.u32() };
}

/** WIZ_LOYALTY_CHANGE (0x2A): `u8 alt (1 = National Point), u32 puan, u32 aylık, u32, u32`. Alt 1 dışı (2 = Manner) null. Kaynak: UserLoyaltySystem.cpp SendLoyaltyChange, OpenKO MsgRecv_MyInfo_RealmPoint. */
export function ulusPuaniDegisti(govde: Uint8Array): { puan: number; aylik: number } | null {
  const o = new PaketOkuyucu(govde);
  return o.u8() === 1 ? { puan: o.u32(), aylik: o.u32() } : null;
}
