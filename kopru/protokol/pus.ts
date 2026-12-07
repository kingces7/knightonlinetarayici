// Power Up Store listesi (WIZ.OZEL_XSAFE 0xE9). Kaynak: GameServer/XGuard.cpp XSafe_SendPUS; sunucu oyuna girişte bir kez yollar.
// Satın alma istemcide YOK (kullanıcı kararı 2026-12-07: para birimi ileride "Manner Point" olacak).
import { PaketOkuyucu } from './ikili.ts';

export interface PusUrunu { kimlik: number; no: number; kategori: number; adet: number }
export interface PusKategorisi { kimlik: number; ad: string; acik: boolean }

/** XSafe gövdesi Power Up Store listesiyse çözer, değilse null (aynı kanaldan başka iletiler de gelir). */
export function pusPaketi(govde: Uint8Array): { urunler: PusUrunu[] } | { kategoriler: PusKategorisi[] } | null {
  const o = new PaketOkuyucu(govde), tur = o.kalan ? o.u8() : 0;
  if (tur !== 0xa8 && tur !== 0xd6) return null;
  const n = o.u32();
  if (tur === 0xa8) {
    const urunler: PusUrunu[] = [];
    for (let i = 0; i < n && o.kalan >= 18; i++) {
      const kimlik = o.u32(), no = o.u32(); o.u32(); // fiyat: Manner Point gelince
      const kategori = o.u8(), adet = o.u32(); o.u8(); // eski para birimi (Knight Cash / TL)
      urunler.push({ kimlik, no, kategori, adet });
    }
    return { urunler };
  }
  const kategoriler: PusKategorisi[] = [];
  for (let i = 0; i < n && o.kalan >= 7; i++) kategoriler.push({ kimlik: o.u32(), ad: o.yazi(), acik: o.u8() === 1 });
  return { kategoriler };
}
