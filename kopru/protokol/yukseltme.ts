// Örs (eşya yükseltme): WIZ_ITEM_UPGRADE (0x5B), örs efekti (WIZ_OBJECT_EVENT) ve yükseltme duyurusu (WIZ_LOGOSSHOUT).
// Sunucu: GameServer/ItemUpgradeSystem.cpp; denetim: docs/raporlar/2026-12-06-bold-ors-denetimi.md. Dört normal parşömen + Trina.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Sunucu kodları (UpgradeErrorCodes). */
export const ORS_KODU = { YANDI: 0, BASARILI: 1, MESGUL: 2, PARA_YOK: 3, UYMUYOR: 4, KIRALIK_MUHURLU: 5 } as const;
/** Dört normal parşömen: sunucu başkasını kabul etmiyor. */
export const ORS_PARSOMENLERI: readonly number[] = [379221000, 379205000, 379016000, 379021000];
/** Trina'lar (700002000 "Trina's Piece" ve orta/düşük sınıf olanlar): başarı oranını artırır; hangisinin hangi parşömenle olduğu ors.json'daki ayardan gelir. */
export const ORS_TRINALARI: readonly number[] = [700002000, 352900000, 353000000];
/** Örs NPC'si mi (K_NPC 5001–5005 "Magic anvil")? Proto numarası nesne olayında nesne numarası olarak da gider. */
export const orsMu = (protoNo: number): boolean => protoNo >= 5001 && protoNo <= 5005;
const OBJECT_ANVIL = 8;
// Eşyanın ItemClass'ı → kabul ettiği parşömenler; listede olmayan sınıfta kısıt yok (4 = rebirth, 8 = takı: normal parşömen almaz).
const SINIF_IZNI: Record<number, readonly number[]> = { 2: [379205000, 379016000, 379021000], 3: [379016000, 379021000], 4: [], 8: [] };

/** Yükseltme isteği: 10 sıra; 0 = eşya, 1 = parşömen, 2 = varsa Trina, kalanlar boş (sunucu başka dizilimi reddeder). Yuva = çanta dizini 0–27. */
export function yukseltmeIstegi(npcId: number, siralar: readonly { no: number; yuva: number }[]): Uint8Array {
  const y = new PaketYazici().u8(2).u8(1).u16(npcId);
  for (let i = 0; i < 10; i++) y.i32(siralar[i]?.no ?? 0).i8(siralar[i]?.yuva ?? -1);
  return y.baytlar();
}

/** Sunucunun istediği sıra: [eşya, parşömen, Trina?]; `malzemeler` herhangi sırada. `no(yuva)`: yuvadaki eşya numarası (boşsa 0). Dizilim bozuksa null. */
export function orsSiralari(no: (yuva: number) => number, esyaYuvasi: number, malzemeler: readonly number[]): { no: number; yuva: number }[] | null {
  const p = malzemeler.find((y) => ORS_PARSOMENLERI.includes(no(y))), t = malzemeler.find((y) => ORS_TRINALARI.includes(no(y)));
  const yuvalar = [esyaYuvasi, p, t].filter((y) => y !== undefined);
  if (p === undefined || yuvalar.length !== malzemeler.length + 1 || new Set(yuvalar).size !== yuvalar.length || !no(esyaYuvasi)) return null;
  return yuvalar.map((yuva) => ({ no: no(yuva), yuva }));
}

export type OrsPaketi =
  | { tur: 'ac'; npcId: number }
  /** `esyalar` gönderilen sırayla: [0] yükseltilen (başarıda YENİ numara), sonrakiler tüketilen malzemeler. */
  | { tur: 'sonuc'; kod: number; esyalar: { no: number; yuva: number }[] };

export function orsPaketi(govde: Uint8Array): OrsPaketi | null {
  const o = new PaketOkuyucu(govde);
  const alt = o.u8();
  if (alt === 1) return { tur: 'ac', npcId: o.u16() };
  if (alt !== 2) return null;
  o.u8(); // yükselt / önizleme
  const kod = o.i8();
  if (kod === ORS_KODU.YANDI) o.u8(); // Blessing Logos işareti
  const esyalar: { no: number; yuva: number }[] = [];
  while (o.kalan >= 5) esyalar.push({ no: o.i32(), yuva: o.i8() });
  return { tur: 'sonuc', kod, esyalar };
}

/** Bölgedekilere giden örs efekti (WIZ_OBJECT_EVENT, tür 8); başka nesne olayıysa null. */
export function orsEfekti(govde: Uint8Array): { basarili: boolean; npcId: number } | null {
  if (govde.length < 4 || govde[0] !== OBJECT_ANVIL) return null;
  return { basarili: govde[1] === ORS_KODU.BASARILI, npcId: govde[2] | (govde[3] << 8) };
}

/** WIZ_LOGOSSHOUT'un yükseltme duyurusu (alt 2, 5); başka türse null. */
export function orsDuyurusu(govde: Uint8Array): { basarili: boolean; ad: string; no: number } | null {
  if (govde[0] !== 2 || govde[1] !== 5) return null;
  const o = new PaketOkuyucu(govde.subarray(2));
  return { basarili: o.u8() === ORS_KODU.BASARILI, ad: o.yazi(false), no: o.u32() };
}

/** donusturulmus/web/oyun/ors.json (araclar/sunucu/oyuncu-disa-aktar.ps1). */
export interface OrsVerisi {
  /** [parşömen, ItemType, derece (99 = hepsi), ücret, Trina (0/yok = Trina'sız)] — sunucunun okuma sırasıyla. */
  ayar: [number, number, number, number, number?][];
  /** ["ItemType,derece,ItemClass", "parşömen−379000000:yeni−eşya …", "eşya numaraları (ilki tam, sonrakiler fark)"] */
  grup: [string, string, string][];
}

/** Sunucunun eşleştirme kuralı: bu eşya bu parşömenle (ve varsa Trina'yla) neye dönüşür, kaça? null = "uymuyor". Trina hedefi değiştirmez, yalnız ayar satırını. */
export function orsKurali(veri: OrsVerisi): (esyaNo: number, parsomenNo: number, trinaNo?: number) => { yeni: number; ucret: number } | null {
  const dizin = new Map<number, { tur: number; derece: number; sinif: number; farklar: Map<number, number> }>();
  for (const [ozellik, hedefler, esyalar] of veri.grup) {
    const [tur, derece, sinif] = ozellik.split(',').map(Number);
    const farklar = new Map(hedefler.split(' ').map((h) => { const [p, f] = h.split(':').map(Number); return [379000000 + p, f] as const; }));
    let no = 0;
    for (const f of esyalar.split(',')) { no += Number(f); dizin.set(no, { tur, derece, sinif, farklar }); }
  }
  return (esyaNo, parsomenNo, trinaNo = 0) => {
    const e = dizin.get(esyaNo), fark = e?.farklar.get(parsomenNo);
    if (!e || fark === undefined || SINIF_IZNI[e.sinif]?.includes(parsomenNo) === false) return null;
    let ucret: number | undefined; // eşleşen SON ayar satırı geçer
    for (const [p, tur, derece, c, trina = 0] of veri.ayar) if (p === parsomenNo && trina === trinaNo && tur === e.tur && (derece === e.derece || derece === 99)) ucret = c;
    return ucret === undefined ? null : { yeni: esyaNo + fark, ucret };
  };
}

/** Sunucu cevabını çantaya uygular (sunucu tüketilen malzemeyi ayrıca bildirmez): [0] yeni eşya olur ya da yanar, kalan her sıradan 1 düşer. */
export function orsUygula<T extends { adet?: number }>(canta: (T | null)[], kod: number, esyalar: { no: number; yuva: number }[], yeniEsya: (no: number) => T): void {
  const [asil, ...malzemeler] = esyalar.filter((e) => e.yuva >= 0 && e.yuva < canta.length);
  if (!asil || (kod !== ORS_KODU.BASARILI && kod !== ORS_KODU.YANDI)) return;
  canta[asil.yuva] = kod === ORS_KODU.BASARILI ? yeniEsya(asil.no) : null;
  for (const m of malzemeler) { const e = canta[m.yuva]; if (e) canta[m.yuva] = (e.adet ?? 1) > 1 ? { ...e, adet: e.adet! - 1 } : null; }
}
