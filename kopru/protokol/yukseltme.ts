// Örs (eşya yükseltme): WIZ_ITEM_UPGRADE (0x5B), örs efekti (WIZ_OBJECT_EVENT) ve yükseltme duyurusu (WIZ_LOGOSSHOUT).
// Sunucu: GameServer/ItemUpgradeSystem.cpp; denetim: docs/raporlar/2026-12-06-bold-ors-denetimi.md ve -ors-asama2.md.
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Sunucu kodları (UpgradeErrorCodes). */
export const ORS_KODU = { YANDI: 0, BASARILI: 1, MESGUL: 2, PARA_YOK: 3, UYMUYOR: 4, KIRALIK_MUHURLU: 5 } as const;
const aralik = (ilk: number, son: number) => Array.from({ length: (son - ilk) / 1000 + 1 }, (_, i) => ilk + i * 1000);
/** Sunucunun normal pencerede kabul ettiği parşömenler: 4 yükseltme + Blessed Item Upgrade (379152000, Blessed Upgrade 379021000'in takma adı), 4 element (silaha element ekler), 18 dispel, 20 enchant (zırha ve kalkana stat), 4 Reduce (giyme şartını düşürür). */
export const ORS_PARSOMENLERI: readonly number[] = [379221000, 379205000, 379016000, 379021000, 379152000,
  379020000, 379025000, 379214000, 379229000,
  379034000, 379035000, ...aralik(379138000, 379141000), ...aralik(379215000, 379220000), ...aralik(379230000, 379235000),
  379017000, 379022000, ...aralik(379026000, 379033000), 379206000, ...aralik(379208000, 379211000), ...aralik(379222000, 379226000),
  379019000, 379024000, 379213000, 379228000];
/** Reverse (rebirth) parşömeni: kullanıcı kararıyla şimdilik kapalı (sunucu da reddeder). */
export const ORS_REVERSE = 379256000;
/** Trina'lar (700002000 "Trina's Piece" ve orta/düşük sınıf olanlar): başarı oranını artırır; hangisinin hangi parşömenle olduğu ors.json'daki ayardan gelir. */
export const ORS_TRINALARI: readonly number[] = [700002000, 352900000, 353000000];
/** Takı penceresi: Accessory Compound (birleştirme) ve 5 Accessory Enchant (+10 takıya 1. bonus, bonuslu takıya 2. ve 3. bonus); Accessory Trina yalnız +0 birleştirmede. */
export const ORS_TAKI_PARSOMENI = 379159000;
export const ORS_TAKI_PARSOMENLERI: readonly number[] = [ORS_TAKI_PARSOMENI, ...aralik(379160000, 379164000)];
export const ORS_TAKI_TRINASI = 354000000;
/** Örs NPC'si mi (K_NPC 5001–5005 "Magic anvil")? Proto numarası nesne olayında nesne numarası olarak da gider. */
export const orsMu = (protoNo: number): boolean => protoNo >= 5001 && protoNo <= 5005;
const OBJECT_ANVIL = 8;
// Parşömenin sınıfı (sunucu GetScrollType): 1 düşük, 2 orta, 3 yüksek.
const parsomenSinifi = (no: number): number => (no >= 379221000 && no <= 379235000 ? 1 : no >= 379205000 && no <= 379220000 ? 2 : 3);
// Eşyanın ItemClass'ı → kabul ettiği en düşük parşömen sınıfı; listede olmayan sınıfta kısıt yok (4 = rebirth, 8 = takı: bunların hiçbirini almaz).
const EN_DUSUK_SINIF: Record<number, number> = { 2: 2, 3: 3, 4: 4, 8: 4 };

/** İstek: 10 sıra, sırası `orsSiralari` / `takiSiralari`'ndan; kalanlar boş (sunucu başka dizilimi reddeder). `alt` 2 normal, 3 takı. Yuva = çanta dizini 0–27. */
export function yukseltmeIstegi(npcId: number, siralar: readonly { no: number; yuva: number }[], alt: 2 | 3 = 2): Uint8Array {
  const y = new PaketYazici().u8(alt).u8(1).u16(npcId);
  for (let i = 0; i < 10; i++) y.i32(siralar[i]?.no ?? 0).i8(siralar[i]?.yuva ?? -1);
  return y.baytlar();
}

/** [eşyalar…, parşömen, Trina?]: eşyalar aynı numara, bütün yuvalar ayrı, `malzemeler` herhangi sırada ve fazlasız. `no(yuva)`: yuvadaki eşya numarası (boşsa 0). */
function siraKur(no: (yuva: number) => number, esyalar: readonly number[], parsomenler: readonly number[], trinalar: readonly number[], malzemeler: readonly number[]): { no: number; yuva: number }[] | null {
  const p = malzemeler.find((y) => parsomenler.includes(no(y))), t = malzemeler.find((y) => trinalar.includes(no(y)));
  const yuvalar = [...esyalar, p, t].filter((y) => y !== undefined);
  if (p === undefined || yuvalar.length !== esyalar.length + malzemeler.length || new Set(yuvalar).size !== yuvalar.length) return null;
  if (!no(esyalar[0]) || esyalar.some((y) => no(y) !== no(esyalar[0]))) return null;
  return yuvalar.map((yuva) => ({ no: no(yuva), yuva }));
}
/** Normal pencere: [eşya, parşömen, Trina?]; dizilim bozuksa null. */
export const orsSiralari = (no: (yuva: number) => number, esyaYuvasi: number, malzemeler: readonly number[]) =>
  siraKur(no, [esyaYuvasi], ORS_PARSOMENLERI, ORS_TRINALARI, malzemeler);
/** Takı penceresi: [takı, takı, takı (aynı numara), parşömen, Accessory Trina?]; dizilim bozuksa null. */
export const takiSiralari = (no: (yuva: number) => number, takiYuvalari: readonly number[], malzemeler: readonly number[]) =>
  takiYuvalari.length === 3 ? siraKur(no, takiYuvalari, ORS_TAKI_PARSOMENLERI, [ORS_TAKI_TRINASI], malzemeler) : null;

export type OrsPaketi =
  | { tur: 'ac'; npcId: number }
  /** `esyalar` gönderilen sırayla: [0] yükseltilen (başarıda YENİ numara), sonrakiler tüketilenler (takıda diğer iki takı da). */
  | { tur: 'sonuc'; kod: number; esyalar: { no: number; yuva: number }[] };

export function orsPaketi(govde: Uint8Array): OrsPaketi | null {
  const o = new PaketOkuyucu(govde);
  const alt = o.u8();
  if (alt === 1) return { tur: 'ac', npcId: o.u16() };
  if (alt !== 2 && alt !== 3) return null;
  o.u8(); // yükselt / önizleme
  const kod = o.i8();
  if (kod === ORS_KODU.YANDI && alt === 2) o.u8(); // Blessing Logos işareti (takıda yok)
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
  /** [parşömen, ItemType, derece (99 = hepsi), ücret, Trina (0/yok = Trina'sız), keGrup (0/yok = her eşya)] — sunucunun okuma sırasıyla. */
  ayar: [number, number, number, number, number?, number?][];
  /** ["ItemType,derece,AİLE sınıfı,keGrup", "parşömen−379000000:yeni−eşya …", "eşya numaraları (ilki tam, sonrakiler fark)"]. Aile sınıfı = +0 eşyanın ItemClass'ı (sunucu AileSinifi); keGrup sunucu KeGrubu'yla aynı (1 orta/düşük, 3 yüksek, 4 unique silah/kalkan, 2 diğer). */
  grup: [string, string, string][];
}

/** Blessed Item Upgrade (379152000) tarif, oran ve ücret aramasında Blessed Upgrade (379021000) sayılır (sunucu AsilParsomen). */
const asilParsomen = (no: number): number => (no === 379152000 ? 379021000 : no);

/** Yükseltme ücreti [aile sınıfı][kaynak seviye]: bütün yükseltme parşömenlerinde (Trina'lı da) aynı; sunucu KeUcret ile birebir (kullanıcı kararı 2026-12-07).
 *  Yazmayan seviyede ve unique'te ayar tablosundaki ücret geçerli. */
const KE_UCRET: Record<number, Record<number, number>> = {
  1: { 6: 20_000, 7: 50_000 },
  2: { 3: 50_000, 4: 75_000, 5: 100_000, 6: 150_000, 7: 200_000 },
  3: { 1: 200_000, 2: 250_000, 3: 300_000, 4: 350_000, 5: 400_000, 6: 500_000, 7: 1_000_000 },
};
const YUKSELTME_PARSOMENLERI: readonly number[] = [379221000, 379205000, 379016000, 379021000];

/** Sunucunun eşleştirme kuralı: bu eşya bu parşömenle (ve varsa Trina'yla) neye dönüşür, kaça? null = "uymuyor". Trina hedefi değiştirmez, yalnız ayar satırını. */
export function orsKurali(veri: OrsVerisi): (esyaNo: number, parsomenNo: number, trinaNo?: number) => { yeni: number; ucret: number } | null {
  const dizin = new Map<number, { tur: number; derece: number; sinif: number; grup: number; farklar: Map<number, number> }>();
  for (const [ozellik, hedefler, esyalar] of veri.grup) {
    const [tur, derece, sinif, grup = 0] = ozellik.split(',').map(Number);
    const farklar = new Map(hedefler.split(' ').map((h) => { const [p, f] = h.split(':').map(Number); return [379000000 + p, f] as const; }));
    let no = 0;
    for (const f of esyalar.split(',')) { no += Number(f); dizin.set(no, { tur, derece, sinif, grup, farklar }); }
  }
  return (esyaNo, parsomenNo, trinaNo = 0) => {
    const asil = asilParsomen(parsomenNo);
    const e = dizin.get(esyaNo), fark = e?.farklar.get(asil);
    if (!e || fark === undefined || e.tur === 11 || e.tur === 12) return null; // 11/12 = rebirth eşyası: yükseltilemez (kullanıcı kararı)
    // takı (sunucuyla aynı, ItemClass 1-4 değil): birleştirme +0 ya da stat takısı (ItemType 5) +6..+9; bonus +10 stat takısı (1.) ve bonuslu takı (derece 1-2: 2. ve 3.). Diğerleri: eşyanın sınıfı yetmeli.
    if (ORS_TAKI_PARSOMENLERI.includes(parsomenNo)) {
      const uyar = parsomenNo === ORS_TAKI_PARSOMENI ? e.derece === 0 || (e.tur === 5 && e.derece >= 6 && e.derece <= 9) : e.tur === 5 && [10, 1, 2].includes(e.derece);
      if (!uyar || (e.sinif >= 1 && e.sinif <= 4)) return null;
    } else if (parsomenSinifi(parsomenNo) < (EN_DUSUK_SINIF[e.sinif] ?? 1)) return null;
    let ucret: number | undefined; // eşleşen SON ayar satırı geçer; keGrup 0 her eşyaya, yoksa yalnız eşyanın grubuna
    for (const [p, tur, derece, c, trina = 0, kg = 0] of veri.ayar) if (p === asil && trina === trinaNo && tur === e.tur && (derece === e.derece || derece === 99) && (kg === 0 || kg === e.grup)) ucret = c;
    if (ucret === undefined) return null;
    if (e.tur === 5 && YUKSELTME_PARSOMENLERI.includes(asil)) ucret = KE_UCRET[e.sinif]?.[e.derece] ?? ucret;
    return { yeni: esyaNo + fark, ucret };
  };
}

/** Sunucu cevabını çantaya uygular (sunucu tüketilen malzemeyi ayrıca bildirmez): [0] yeni eşya olur ya da yanar, kalan her sıradan 1 düşer. */
export function orsUygula<T extends { adet?: number }>(canta: (T | null)[], kod: number, esyalar: { no: number; yuva: number }[], yeniEsya: (no: number) => T): void {
  const [asil, ...malzemeler] = esyalar.filter((e) => e.yuva >= 0 && e.yuva < canta.length);
  if (!asil || (kod !== ORS_KODU.BASARILI && kod !== ORS_KODU.YANDI)) return;
  canta[asil.yuva] = kod === ORS_KODU.BASARILI ? yeniEsya(asil.no) : null;
  for (const m of malzemeler) { const e = canta[m.yuva]; if (e) canta[m.yuva] = (e.adet ?? 1) > 1 ? { ...e, adet: e.adet! - 1 } : null; }
}
