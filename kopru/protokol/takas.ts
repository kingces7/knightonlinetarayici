// Oyuncular arası takas (WIZ_EXCHANGE 0x30). Kaynak: sunucu GameServer/TradeHandler.cpp; client OpenKO SubProcPerTrade.cpp, GameProcMain.cpp MsgRecv_PerTrade.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Alt komutlar (shared/packets.h e_ExchangeSubOpcode). */
export const TAKAS_KOMUTU = { ISTEK: 1, CEVAP: 2, EKLE: 3, KARSI_EKLEDI: 4, ONAY: 5, KARSI_ONAY: 6, BITTI: 7, IPTAL: 8 } as const;
/** Coin'in eşya numarası; eklemede yuva 255 yazılır. */
export const TAKAS_COIN = 900000000, TAKAS_COIN_YUVASI = 255;

/** `u8 1, u16 hedef oyuncu`. */
export const takasIstegi = (hedef: number): Uint8Array => new PaketYazici().u8(TAKAS_KOMUTU.ISTEK).u16(hedef).baytlar();
/** Gelen isteğe cevap: `u8 2, u8 kabul`. */
export const takasCevabi = (kabul: boolean): Uint8Array => new PaketYazici().u8(TAKAS_KOMUTU.CEVAP).u8(kabul ? 1 : 0).baytlar();
/** `u8 3, u8 çanta yuvası (0-27; coin 255), u32 eşya no, u32 adet`. Sunucu eklenen eşyayı hemen düşer, iptalde geri verir. */
export const takasEkleIstegi = (yuva: number, no: number, adet: number): Uint8Array => new PaketYazici().u8(TAKAS_KOMUTU.EKLE).u8(yuva).u32(no).u32(adet).baytlar();
export const takasOnayIstegi = (): Uint8Array => new PaketYazici().u8(TAKAS_KOMUTU.ONAY).baytlar();
export const takasIptalIstegi = (): Uint8Array => new PaketYazici().u8(TAKAS_KOMUTU.IPTAL).baytlar();

/** Takas tamamlanınca alınan eşya: `yuva` çanta yuvası (0-27), `adet` bu takasla gelen miktar (yığına eklenir). */
export interface TakasAlinan { yuva: number; no: number; adet: number; dayanim: number }
export type TakasPaketi =
  | { komut: 1; isteyen: number }
  | { komut: 2; kabul: boolean }
  | { komut: 3; basarili: boolean }
  | { komut: 4; no: number; adet: number; dayanim: number }
  | { komut: 6 }
  | { komut: 7; basarili: boolean; coin: number; esyalar: TakasAlinan[] }
  | { komut: 8 }
  | { komut: 0 };

/** Sunucu → client. Evcil hayvan ve Cypher Ring ek bilgi taşır; client bunları takasa koydurmaz (takasEngeli). */
export function takasPaketi(govde: Uint8Array): TakasPaketi {
  const o = new PaketOkuyucu(govde);
  const komut = o.u8();
  if (komut === TAKAS_KOMUTU.ISTEK) return { komut: 1, isteyen: o.u16() };
  if (komut === TAKAS_KOMUTU.CEVAP) return { komut: 2, kabul: o.u16() === 1 };
  if (komut === TAKAS_KOMUTU.EKLE) return { komut: 3, basarili: o.u8() === 1 };
  if (komut === TAKAS_KOMUTU.KARSI_EKLEDI) return { komut: 4, no: o.u32(), adet: o.u32(), dayanim: o.u16() };
  if (komut === TAKAS_KOMUTU.KARSI_ONAY) return { komut: 6 };
  if (komut === TAKAS_KOMUTU.BITTI) {
    if (o.u8() !== 1) return { komut: 7, basarili: false, coin: 0, esyalar: [] };
    const coin = o.u32(), n = o.u16();
    const esyalar = Array.from({ length: n }, () => {
      const e = { yuva: o.u8(), no: o.u32(), adet: o.u16(), dayanim: o.u16() };
      o.u8(); o.u32(); // sabit 0 ve eşya benzersiz kimliği (normal eşyada 0)
      return e;
    });
    return { komut: 7, basarili: true, coin, esyalar };
  }
  if (komut === TAKAS_KOMUTU.IPTAL) return { komut: 8 };
  return { komut: 0 };
}
