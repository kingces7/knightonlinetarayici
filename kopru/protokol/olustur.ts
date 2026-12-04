// Karakter oluşturma (WIZ_NEW_CHAR 0x02) ve ulus seçimi (WIZ_SEL_NATION 0x05). Kaynak: GameServer/CharacterSelectionHandler.cpp (NewCharToAgent, NewCharValid), shared/globals.h (NEWCHAR_*),
// Veritabanı CREATE_NEW_CHAR. Gerçek Myko sunucusuyla doğrulandı (savaşçı oluşturma; ırk/sınıf kuralları sunucu kaynağından).
import { PaketYazici } from './ikili.ts';

/** Irk → ulus: 1–4 (ve 6) Karus, 11–14 El Morad. */
export const irkUlusu = (irk: number): 1 | 2 => (irk > 10 ? 2 : 1);
/** Sınıf kodu = ulus × 100 + meslek (1 Warrior, 2 Rogue, 3 Mage, 4 Priest). */
export const sinifKodu = (irk: number, meslek: 1 | 2 | 3 | 4): number => irkUlusu(irk) * 100 + meslek;
/** Sunucunun izin verdiği ırk/meslek eşleşmeleri (`NewCharValid`): Kurian/Portu bu sürümde yok. */
export const IRK_MESLEKLERI: Record<number, number[]> = { 1: [1], 2: [2, 4], 3: [3], 4: [3, 4], 11: [1], 12: [1, 2, 3, 4], 13: [1, 2, 3, 4] };
export const IRK_ADI: Record<number, string> = { 1: 'Arch Tuarek', 2: 'Tuarek', 3: 'Wrinkle Tuarek', 4: 'Puri Tuarek', 11: 'Barbarian', 12: 'Human (Male)', 13: 'Human (Female)' };
export const MESLEK_ADI: Record<number, string> = { 1: 'Warrior', 2: 'Rogue', 3: 'Mage', 4: 'Priest' };
export const STAT_TOPLAMI = 300, STAT_EN_AZ = 50;

export interface YeniKarakter { yuva: number; ad: string; irk: number; sinif: number; yuz: number; sac: number; str: number; sta: number; dex: number; int: number; cha: number }
/** İstek (client → sunucu): `u8 yuva (0–3), u16+ad, u8 ırk, u16 sınıf, u8 yüz, u32 saç, 5 × u8 (STR STA DEX INT CHA)`. Toplam tam 300, her stat ≥ 50 olmalı. */
export function yeniKarakterIstegi(k: YeniKarakter): Uint8Array {
  return new PaketYazici().u8(k.yuva).yazi(k.ad).u8(k.irk).u16(k.sinif).u8(k.yuz).u32(k.sac).u8(k.str).u8(k.sta).u8(k.dex).u8(k.int).u8(k.cha).baytlar();
}
/** Cevap: tek bayt hata kodu (0 = başarılı). */
export const YENI_KARAKTER_MESAJLARI: Record<number, string> = {
  1: 'You cannot create anymore characters.', 2: 'The selected nation and the race does not match.', 3: 'This ID is already used on another character.', 4: 'Failed creating Database', 5: 'You cannot use this character ID.',
  6: 'Please enter your character ID.', 7: 'Please select a race.', 8: 'This race is not available yet.', 9: 'Please select a specialty.', 10: 'There are stat points still remaining.', 11: 'Unknown error.',
};
/**
 * Yasaklı sözcükler (küçük harf; "_" yok sayılır, rakamla yazım 0→o 1→i 3→e 4→a 5→s 7→t sayılır). Sunucu aynısını uygular:
 * araclar/sunucu/ad-kurallari.sql (birim testi iki listeyi karşılaştırır). "GM" ön eki yasağı yalnız sunucuda: client hesabın GM olup olmadığını bilmez.
 */
export const YASAKLI_SOZCUKLER = ['fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'penis', 'vagina', 'pussy', 'porn',
  'orospu', 'orosbu', 'siktir', 'sikis', 'sikerim', 'sikeyim', 'yarrak', 'yarak', 'amcik', 'aminako', 'amk', 'pezevenk', 'kahpe', 'gotveren', 'ibne', 'gavat', 'kaltak'];
export function adYasakli(ad: string): boolean {
  const n = ad.toLowerCase().replace(/_/g, '').replace(/[013457]/g, (c) => 'oieast'['013457'.indexOf(c)]);
  return YASAKLI_SOZCUKLER.some((k) => n.includes(k));
}
/** İstemci tarafı ön denetim (sunucu yine de doğrular): hata iletisi ya da null. */
export function karakterDenetle(k: YeniKarakter): string | null {
  if (!k.ad) return 'Please enter your character ID.';
  if (k.ad.length < 4 || k.ad.length > 20 || !/^[A-Za-z0-9_]+$/.test(k.ad) || adYasakli(k.ad)) return 'You cannot use this character ID.';
  if (!(IRK_MESLEKLERI[k.irk] ?? []).includes(k.sinif % 100) || Math.floor(k.sinif / 100) !== irkUlusu(k.irk)) return 'Please select a specialty.';
  const t = k.str + k.sta + k.dex + k.int + k.cha;
  if (t > STAT_TOPLAMI) return 'Çok fazla puan dağıtıldı.';
  if (t < STAT_TOPLAMI) return 'There are stat points still remaining.';
  if ([k.str, k.sta, k.dex, k.int, k.cha].some((v) => v < STAT_EN_AZ)) return "Hiçbir özellik 50'den az olamaz.";
  return null;
}
/** Ulus seçimi (client → sunucu, yeni hesapta ilk karakterden önce): `u8 ulus` (1 Karus, 2 El Morad). */
export function ulusSecIstegi(ulus: 1 | 2): Uint8Array { return new PaketYazici().u8(ulus).baytlar(); }
