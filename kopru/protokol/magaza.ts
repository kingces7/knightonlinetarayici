// NPC mağazası alım/satım (WIZ_ITEM_TRADE 0x21). Kaynak: GameServer/NPCHandler.cpp (ItemTrade). Gerçek Myko sunucusuyla doğrulandı (ornekler/myko-magaza.json).
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Sunucu NPC'ye en çok bu kadar yakınken (m) alım/satım kabul eder (MAX_NPC_RANGE; orijinal 11 m, kullanıcı kararıyla ×1,7 — yama npc-menzil-17.patch). */
export const MAGAZA_MENZILI = 18.7;
export const MAGAZA_HATALARI: Record<number, string> = { 1: 'İşlem başarısız oldu.', 2: 'Geçersiz işlem.', 3: "You don't have enough Coins.", 4: 'You\'ve exceeded your possible carrying weight.' };

/**
 * Satın alma (client → sunucu): `u8 1, i32 satış grubu, u16 NPC kimliği, u8 adet, her eşya için: i32 eşya no, u8 çanta yuvası (0–27), u16 adet, u8 sayfa, u8 sayfadaki sıra (0–23)`.
 * Çanta yuvası boş olmalı (ya da aynı yığınlanabilir eşya içermeli).
 */
export function satinAlmaIstegi(grup: number, npcId: number, esya: { no: number; yuva: number; adet: number; sayfa: number; sira: number }[]): Uint8Array {
  const y = new PaketYazici().u8(1).i32(grup).u16(npcId).u8(esya.length);
  for (const e of esya) y.i32(e.no).u8(e.yuva).u16(e.adet).u8(e.sayfa).u8(e.sira);
  return y.baytlar();
}
/** Satış (client → sunucu): `u8 2, i32 grup, u16 NPC, u8 adet, her eşya için: i32 eşya no, u8 çanta yuvası, u16 adet`. Fiyat: alış fiyatı / 6 (sunucu hesaplar). */
export function satisIstegi(grup: number, npcId: number, esya: { no: number; yuva: number; adet: number }[]): Uint8Array {
  const y = new PaketYazici().u8(2).i32(grup).u16(npcId).u8(esya.length);
  for (const e of esya) y.i32(e.no).u8(e.yuva).u16(e.adet);
  return y.baytlar();
}

/** Sunucunun vergi almadığı eşyalar (NPCHandler.cpp ItemTrade). */
const VERGISIZ = new Set([379068000, 379107000, 379109000, 379110000, 379067000]);
/**
 * NPC'den alışta sunucunun aldığı para (satışta vergi yok). `tutar` = alış fiyatı × adet: sunucu istek satırı başına, tamsayı bölmeyle hesaplar.
 * `vergi`: 0x5E'deki bölge tarifesi, 10 = vergisiz (0 → %10 indirim, 20 → %10 zam); `no`: eşya numarası.
 */
export function vergiliTutar(tutar: number, vergi: number, no: number): number {
  const yuzde = vergi <= 20 && !VERGISIZ.has(no) ? vergi - 10 : 0;
  return tutar + Math.sign(yuzde) * Math.floor(tutar * Math.abs(yuzde) / 100);
}
/** `adet` eşyanın toplamı: yığınlanan eşya tek satırda, diğerleri tek tek alınır (yuvarlama buna göre). */
export const alisToplami = (fiyat: number, adet: number, yiginli: boolean, vergi: number, no: number): number =>
  yiginli ? vergiliTutar(fiyat * adet, vergi, no) : adet * vergiliTutar(fiyat, vergi, no);
/** Paranın yettiği en çok adet. Sunucu her istekte hem vergisiz fiyatı hem ödenecek tutarı karşılayan para ister (indirimde de). */
export function alinabilirAdet(altin: number, fiyat: number, yiginli: boolean, vergi: number, no: number): number {
  const birim = Math.max(1, fiyat);
  if (!yiginli) {
    const odenen = Math.max(1, vergiliTutar(birim, vergi, no)), ilk = Math.max(birim, odenen);
    return altin < ilk ? 0 : 1 + Math.floor((altin - ilk) / odenen);
  }
  let adet = Math.min(9999, Math.floor(altin / birim));
  while (adet > 0 && vergiliTutar(birim * adet, vergi, no) > altin) adet--;
  return adet;
}

export interface MagazaCevabi { basarili: boolean; hata?: number; altin?: number; fiyat?: number }
/** Cevap (sunucu → client): başarıda `u8 1, u32 toplam Noah, u32 işlem tutarı, u8 satış grubu`; hatada `u8 0, u8 kod`. */
export function magazaCevabi(govde: Uint8Array): MagazaCevabi {
  const o = new PaketOkuyucu(govde);
  if (o.u8() === 0) return { basarili: false, hata: o.u8() };
  return { basarili: true, altin: o.u32(), fiyat: o.u32() };
}
