// "Traveller" NPC'sinde eşya değişimi (KnightEmpire'ın kendi paketi, 0xF1). Sunucu: yamalar/degisim.patch (CUser::KeDegisim); docs/protokol.md.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Traveller'ın NPC prototip numarası (K_NPC sSid). */
export const GEZGIN_SSID = 31900;
const ALT = { LISTE: 1, UYGULA: 2 } as const;

/** `istenen`: oyuncudan alınan; `verilen`: oyuncuya verilen. */
export interface DegisimKaydi { no: number; istenen: number; istenenAdet: number; verilen: number; verilenAdet: number }

export const DEGISIM_SONUCU = {
  /** Olmaz: NPC uzakta/yanlış, ölü, takasta, pazarda, balık/maden. */
  OLMAZ: 0, TAMAM: 1, ESYA_YOK: 2,
  /** Çantada yer ya da ağırlık yok. */
  YER_YOK: 3,
  /** Kayıt o arada değişti ya da silindi: liste yeniden istenmeli. */
  DEGISTI: 4,
} as const;

export const degisimListesiIstegi = (): Uint8Array => Uint8Array.of(ALT.LISTE);
/** Tek istek = tek değişim. Oyuncunun ekranda gördüğü satır da gider; sunucudaki farklıysa reddedilir. */
export const degisimUygulaIstegi = (npcKimligi: number, k: DegisimKaydi): Uint8Array =>
  new PaketYazici().u8(ALT.UYGULA).u16(npcKimligi).u32(k.no).u32(k.istenen).u16(k.istenenAdet).u32(k.verilen).u16(k.verilenAdet).baytlar();

export type DegisimPaketi =
  | { tur: 'liste'; kayitlar: DegisimKaydi[] }
  | { tur: 'sonuc'; sonuc: number; no: number };

export function degisimPaketi(govde: Uint8Array): DegisimPaketi | null {
  const o = new PaketOkuyucu(govde);
  const alt = o.u8();
  if (alt === ALT.LISTE) {
    return { tur: 'liste', kayitlar: Array.from({ length: o.u16() }, () => ({ no: o.u32(), istenen: o.u32(), istenenAdet: o.u16(), verilen: o.u32(), verilenAdet: o.u16() })) };
  }
  return alt === ALT.UYGULA ? { tur: 'sonuc', sonuc: o.u8(), no: o.u32() } : null;
}
