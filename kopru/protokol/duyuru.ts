// Sunucu duyuruları, bölge kuralları/durumlar ve etkinlik bildirimi (docs/protokol.md): 0x2E WIZ_NOTICE, 0x5E WIZ_ZONEABILITY, 0x5F WIZ_EVENT.
import { PaketOkuyucu } from './ikili.ts';

export type DuyuruPaketi =
  | { tur: 'satirlar'; satirlar: string[] }          // tür 1 (giriş duyurusu) ve 2 (başlık + metin çiftleri)
  | { tur: 'baslik'; baslik: string; metin: string } // tür 4 alt 1: klan duyurusu, süreli etkinlik başlığı
  | { tur: 'baslikSil'; baslik: string };            // tür 4 alt 2

/** `null`: gösterilmez (tür 5 = GM adları listesi). */
export function duyuruPaketi(govde: Uint8Array): DuyuruPaketi | null {
  const o = new PaketOkuyucu(govde);
  const tur = o.u8();
  if (tur === 4) {
    const alt = o.u8(), baslik = o.yazi();
    return alt === 1 ? { tur: 'baslik', baslik, metin: o.yazi().split('|').filter(Boolean).join(', ') } : { tur: 'baslikSil', baslik };
  }
  if (tur !== 1 && tur !== 2) return null;
  o.u8(); // satır sayısı: tür 1'de sunucu ek etkinlik satırlarını eksik sayar, bu yüzden paket sonuna kadar okunur
  const satirlar: string[] = [];
  while (o.kalan > 0) satirlar.push(...o.yazi(tur === 2).split('|')); // tür 1 yazı uzunluğu 1 bayt, tür 2 iki bayt; "|" satır ayracı
  return { tur: 'satirlar', satirlar: satirlar.filter((s) => s.trim()) };
}

/** Sunucu Define.h UserStatus. */
export const DURUM = { SUREKLI_HASAR: 1, ZEHIR: 2, HASTALIK: 3, KORLUK: 4, GRI_CAN: 5 } as const;

/**
 * Durum başlayınca / bitince oyuncuya yazılan ileti (gri can çubuğunun ne olduğu belirsiz: ileti yok).
 * ZEHIR ve HASTALIK'a ileti yazılmaz, yalnız can çubuğu rengi değişir (kullanıcı kararı): sunucu hız dışındaki
 * her düşman debuff'ında "zehir", yavaşlatmada 3 (sunucuda USER_STATUS_SPEED) yolladığı için yazı yanıltıyordu.
 */
export const DURUM_METNI: Record<number, readonly [string, string]> = {
  [DURUM.SUREKLI_HASAR]: ['Sürekli hasar alıyorsun.', 'Sürekli hasar sona erdi.'],
  [DURUM.KORLUK]: ['Kör edildin!', 'Körlüğün geçti.'],
};

export type BolgePaketi =
  | { alt: 1; ticaret: boolean; bolgeTuru: number; konusma: boolean; vergi: number } // bölgeye girerken (ticaret/konuşma = diğer ulusla)
  | { alt: 2; durum: number; basladi: boolean };                                     // zehir, hastalık vb. başladı/bitti

export function bolgePaketi(govde: Uint8Array): BolgePaketi | null {
  const o = new PaketOkuyucu(govde);
  const alt = o.u8();
  if (alt === 1) return { alt, ticaret: o.u8() === 1, bolgeTuru: o.u8(), konusma: o.u8() === 1, vergi: o.u16() };
  if (alt === 2) return { alt, durum: o.u8(), basladi: o.u8() === 1 };
  return null;
}

/** Bölge türü (globals.h ZoneAbilityType: 1 PvP, 3-5 kuşatma) için giriş uyarısı; güvenli bölgelerde `null`. */
export function bolgeUyarisi(bolgeTuru: number): string | null {
  if (bolgeTuru === 1) return 'PK bölgesi: diğer ulustan oyuncular sana saldırabilir.';
  return bolgeTuru >= 3 && bolgeTuru <= 5 ? 'Kuşatma bölgesine girdin.' : null;
}

const ETKINLIK_ADLARI: Record<number, string> = { 4: 'Border Defence War', 14: 'Monster Stone', 24: 'Chaos Dungeon', 100: 'Juraid Mountain', 104: 'Knight Royale' };

/** 0x5F alt 7 (TEMPLE_EVENT): açık etkinlik ve kayıt için kalan süre. `null`: etkinlik yok (-1) ya da başka alt tür. */
export function etkinlikPaketi(govde: Uint8Array): { ad: string; kalanSn: number } | null {
  const o = new PaketOkuyucu(govde);
  if (o.u8() !== 7) return null;
  const no = o.i16(), kalanSn = o.u16();
  return no < 0 ? null : { ad: ETKINLIK_ADLARI[no] ?? `Event ${no}`, kalanSn };
}
