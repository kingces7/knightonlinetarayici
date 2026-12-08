// Bot eşyası: hangi eşyayı giyer, neyi satar, hangi iksiri ve silahı alır. Eşya ve dükkân verisi yönetmen açılışında veritabanından okunur.
// Giyme kuralları sunucudan: ItemHandler.cpp ItemEquipAvailable / ItemClassAvailable / IsValidSlotPos.
import fs from 'node:fs';
import path from 'node:path';
import { BOT_KLASORU, dosyaYazAtomik, sqlCalistir, type Meslek } from './ortak.ts';
import { ORS_PARSOMENLERI, ORS_TAKI_PARSOMENLERI, ORS_TAKI_TRINASI, ORS_TRINALARI } from '../kopru/protokol/yukseltme.ts';
import { AV_BOLGELERI } from './av.ts';

export interface EsyaBilgisi {
  no: number; tur: number; yuva: number; sinif: number; vurus: number; savunma: number;
  seviye: number; seviyeMax: number; str: number; sta: number; dex: number; int: number; cha: number;
  fiyat: number;
  bonus?: readonly number[]; // eşyanın verdiği [str, sta, dex, int, cha, can, mana]
  degerli?: boolean; // unique, high class ya da rebirth: satılmaz
  gecikme: number; menzil: number; dayanim: number; // saldırı paketi bunları ister (sunucu AttackHandler.cpp); dayanım azami
}
export interface Urun { no: number; sayfa: number; sira: number }
export interface Satici { bolge: number; sid: number; x: number; z: number; grup: number; urunler: Urun[] }
export type Banka = Pick<Satici, 'bolge' | 'sid' | 'x' | 'z'>;
export interface PazarVerisi { esyalar: Map<number, EsyaBilgisi>; saticilar: Satici[]; bankalar?: Banka[] }
export interface Giyen { sinif: number; meslek: Meslek; yol?: 'int' | 'str'; seviye: number; str: number; sta: number; dex: number; int: number; cha: number }
export type Yigin = { no: number; adet: number } | null;

/** Giyili yuva numaraları (sunucu konumu). */
export const YUVA = { SAG_KUPE: 0, KASK: 1, SOL_KUPE: 2, KOLYE: 3, GOGUS: 4, SAG_EL: 6, KEMER: 7, SOL_EL: 8, SAG_YUZUK: 9, BACAK: 10, SOL_YUZUK: 11, ELDIVEN: 12, AYAK: 13 } as const;
const KALKAN = 60, YAY = [70, 71];
const ikiElli = (e: EsyaBilgisi) => e.yuva === 3 || e.yuva === 4;
/** Rogue'un vuruş skill'leri hançer ister (Kind 1x). */
const sinifSilahi = (e: EsyaBilgisi, meslek: Meslek) => meslek !== 2 || e.yuva > 4 || Math.floor(e.tur / 10) === 1;

/** Bot can iksirleri (dükkân grubu 253000): iyileştirdiği can ve kullanım skill'i. */
export const CAN_IKSIRLERI = [{ no: 389010000, can: 45, beceri: 490010 }, { no: 389011000, can: 90, beceri: 490011 }, { no: 389013000, can: 360, beceri: 490013 }] as const;
/** Alınacak iksir: azami canın en az %40'ını dolduran en küçüğü. */
export const iksirSec = (canMax: number) => CAN_IKSIRLERI.find((i) => i.can >= canMax * 0.4) ?? CAN_IKSIRLERI[CAN_IKSIRLERI.length - 1];
/** Mana iksiri (Potion of Sagacity): satıcıda küçüklerinden ucuz, o yüzden tek çeşit. */
export const MANA_IKSIRI = { no: 389018000, beceri: 490018 } as const;
const IKSIR_NOLARI = new Set<number>([...CAN_IKSIRLERI.map((i) => i.no), MANA_IKSIRI.no]);
export const IKSIR_HEDEFI = 30;

export function sinifUygun(esyaSinifi: number, sinif: number): boolean {
  const k = sinif % 100, meslek = k <= 4 ? k : Math.ceil((k - 4) / 2);
  if (esyaSinifi === 0) return true;
  if (esyaSinifi <= 4) return esyaSinifi === meslek;
  if (esyaSinifi > 12 || Math.ceil((esyaSinifi - 4) / 2) !== meslek) return false;
  return esyaSinifi % 2 === 0 ? k > 4 && k % 2 === 0 : k > 4; // çift: yalnız usta
}

export function giyebilir(e: EsyaBilgisi, g: Giyen): boolean {
  return sinifUygun(e.sinif, g.sinif) && g.seviye >= e.seviye && g.seviye <= e.seviyeMax
    && g.str >= e.str && g.sta >= e.sta && g.dex >= e.dex && g.int >= e.int && g.cha >= e.cha;
}

/** Botun bu eşyayı takacağı yuvalar. Yay yok (ok taşımaz), çift silah yok; Rogue yalnız hançer; kalkanı yalnız Warrior ve Priest takar. */
export function hedefYuvalar(e: EsyaBilgisi, meslek: Meslek): number[] {
  if (e.tur === KALKAN) return meslek === 1 || meslek === 4 ? [YUVA.SOL_EL] : [];
  if (e.yuva <= 4) return YAY.includes(e.tur) || e.yuva === 2 || e.yuva === 4 || !e.vurus || !sinifSilahi(e, meslek) ? [] : [YUVA.SAG_EL];
  const harita: Record<number, number[]> = {
    5: [YUVA.GOGUS], 6: [YUVA.BACAK], 7: [YUVA.KASK], 8: [YUVA.ELDIVEN], 9: [YUVA.AYAK],
    10: [YUVA.SAG_KUPE, YUVA.SOL_KUPE], 11: [YUVA.KOLYE], 12: [YUVA.SAG_YUZUK, YUVA.SOL_YUZUK], 14: [YUVA.KEMER],
  };
  return harita[e.yuva] ?? [];
}

/** Sınıfın baskın statı ağır basar: [str, sta, dex, int, cha, can, mana] (Mage'in büyü gücü cha). */
const AGIRLIK: Record<Meslek, readonly number[]> = { 1: [4, 2, 1, 0, 0, 0.2, 0], 2: [1, 2, 4, 0, 0, 0.2, 0], 3: [0, 2, 0, 2, 4, 0.2, 0.1], 4: [4, 2, 1, 1, 0, 0.2, 0.05] };
const INT_PRIEST: readonly number[] = [1, 2, 0, 4, 0, 0.2, 0.2];
export const puan = (e: EsyaBilgisi, meslek: Meslek, yol?: Giyen['yol']): number =>
  (e.yuva <= 4 && e.tur !== KALKAN ? e.vurus * 10 : e.savunma) + (yol === 'int' ? INT_PRIEST : AGIRLIK[meslek]).reduce((t, a, i) => t + a * (e.bonus?.[i] ?? 0), 0);

/** `e` bu yuvaya takılırsa kazanç (≤ 0: takma). İki elli silah sol el doluyken, kalkan iki elli silahla takılmaz. */
function kazanc(e: EsyaBilgisi, yuva: number, ustunde: readonly Yigin[], esyalar: Map<number, EsyaBilgisi>, { meslek, yol }: Giyen): number {
  if (yuva === YUVA.SAG_EL && ikiElli(e) && ustunde[YUVA.SOL_EL]) return 0;
  if (yuva === YUVA.SOL_EL) { const sag = esyalar.get(ustunde[YUVA.SAG_EL]?.no ?? 0); if (sag && ikiElli(sag)) return 0; }
  const eski = ustunde[yuva];
  if (!eski) return puan(e, meslek, yol) + 1;
  const b = esyalar.get(eski.no);
  if (b && yuva === YUVA.SAG_EL && !sinifSilahi(b, meslek)) return puan(e, meslek, yol) + 1; // sınıfına uymayan silah boş el sayılır
  return b ? puan(e, meslek, yol) - puan(b, meslek, yol) : 0; // tanımadığı eşyayı çıkarmaz
}

/** Çantadaki en kazançlı giyme: çanta yuvası → giyili yuva; daha iyisi yoksa null. */
export function kusanmaPlani(canta: readonly Yigin[], ustunde: readonly Yigin[], g: Giyen, esyalar: Map<number, EsyaBilgisi>): { canta: number; yuva: number; no: number } | null {
  let en: { canta: number; yuva: number; no: number } | null = null, enK = 0;
  canta.forEach((y, i) => {
    const e = y && esyalar.get(y.no);
    if (!e || !giyebilir(e, g)) return;
    for (const yuva of hedefYuvalar(e, g.meslek)) { const k = kazanc(e, yuva, ustunde, esyalar, g); if (k > enK) { enK = k; en = { canta: i, yuva, no: e.no }; } }
  });
  return en;
}

/** Örs malzemeleri: botlar biriktirir. */
const ORS_MALZEMELERI = new Set<number>([...ORS_PARSOMENLERI, ...ORS_TAKI_PARSOMENLERI, ...ORS_TRINALARI, ORS_TAKI_TRINASI]);
/** shortcut: banka gelene dek saklananlar çantada durur; bu yuvadan fazlası satılır ki ganimete yer kalsın. */
export const SAKLAMA_SINIRI = 14;

/** Satılacak ilk çanta eşyası: iksir ve saklananlar (önce örs malzemesi, sonra pahalıdan ucuza değerli eşya) dışındaki her şey; daha iyisi önce giyilmiş olmalı. */
export function satilacak(canta: readonly Yigin[], atla: ReadonlySet<number>, esyalar: Map<number, EsyaBilgisi>): { yuva: number; no: number; adet: number } | null {
  const onem = (no: number) => (ORS_MALZEMELERI.has(no) ? Infinity : esyalar.get(no)?.degerli ? esyalar.get(no)!.fiyat : -1);
  const sakli = new Set(canta.flatMap((y, i) => (y && onem(y.no) >= 0 ? [{ i, o: onem(y.no) }] : [])).sort((a, b) => b.o - a.o).slice(0, SAKLAMA_SINIRI).map((x) => x.i));
  const i = canta.findIndex((y, i) => !!y && !IKSIR_NOLARI.has(y.no) && !sakli.has(i) && !atla.has(i));
  return i < 0 ? null : { yuva: i, no: canta[i]!.no, adet: canta[i]!.adet };
}

/** Bankaya konacak çanta yuvaları: değerli eşyadan şu an giyilince kazandırmayanlar. */
export function bankalik(canta: readonly Yigin[], ustunde: readonly Yigin[], g: Giyen, esyalar: Map<number, EsyaBilgisi>, atla: ReadonlySet<number>): number[] {
  return canta.flatMap((y, i) => (y && !atla.has(y.no) && esyalar.get(y.no)?.degerli && !kusanmaPlani([y], ustunde, g, esyalar) ? [i] : []));
}

/** Bankada sıradaki iş: önce şimdi giyilince kazandıranı çeker, sonra değerli eşyayı boş yuvaya yatırır. `banka` ve `canta` dizin numarasıdır. */
export function bankaPlani(banka: readonly Yigin[], canta: readonly Yigin[], ustunde: readonly Yigin[], g: Giyen, esyalar: Map<number, EsyaBilgisi>, atla: ReadonlySet<number>):
{ tur: 'cek' | 'yatir'; banka: number; canta: number; no: number; adet: number } | null {
  const al = kusanmaPlani(banka.map((y) => (y && !atla.has(y.no) ? y : null)), ustunde, g, esyalar), bos = canta.findIndex((y) => !y);
  if (al && bos >= 0 && !canta.some((y) => y?.no === al.no)) return { tur: 'cek', banka: al.canta, canta: bos, no: al.no, adet: banka[al.canta]!.adet };
  const i = bankalik(canta, ustunde, g, esyalar, atla)[0], j = banka.findIndex((y) => !y);
  return i !== undefined && j >= 0 ? { tur: 'yatir', banka: j, canta: i, no: canta[i]!.no, adet: canta[i]!.adet } : null;
}

const say = (canta: readonly Yigin[], nolar: readonly number[]): number => canta.reduce((n, y) => n + (y && nolar.includes(y.no) ? y.adet : 0), 0);
export const iksirSayisi = (canta: readonly Yigin[]): number => say(canta, CAN_IKSIRLERI.map((i) => i.no));
export const manaIksiriSayisi = (canta: readonly Yigin[]): number => say(canta, [MANA_IKSIRI.no]);

/** Bu satıcıdan sıradaki alım: önce iksir, sonra boş ya da belirgin zayıf yuvaya parası yeten en iyi eşya. Coin'in 2.000'i iksire ayrılır. `yalnizIksir`: kullanıcının karakteri (otopilot). */
export function alinacak(
  s: Satici, canta: readonly Yigin[], ustunde: readonly Yigin[], g: Giyen & { altin: number; canMax: number; manaIster?: boolean }, esyalar: Map<number, EsyaBilgisi>, yalnizIksir = false,
): { urun: Urun; adet: number; yuva: number } | null {
  const bos = canta.findIndex((y) => !y);
  const silahsiz = !yalnizIksir && !ustunde[YUVA.SAG_EL]; // yumrukla kesim çok yavaş: önce silah; iksir ve 2.000 payı sonra
  const iksirler = [{ no: iksirSec(g.canMax).no, var_: iksirSayisi(canta) }, ...(g.manaIster ? [{ no: MANA_IKSIRI.no, var_: manaIksiriSayisi(canta) }] : [])];
  for (const { no, var_ } of silahsiz ? [] : iksirler) {
    const urun = s.urunler.find((u) => u.no === no);
    if (!urun) continue;
    const yuva = canta.findIndex((y) => y?.no === no);
    const adet = Math.min(IKSIR_HEDEFI - var_, Math.floor((g.altin * 0.5) / Math.max(1, esyalar.get(no)?.fiyat ?? 100)));
    if (adet > 0 && (yuva >= 0 || bos >= 0)) return { urun, adet, yuva: yuva >= 0 ? yuva : bos };
  }
  if (yalnizIksir || bos < 0) return null;
  let en: Urun | null = null, enK = 0;
  for (const u of s.urunler) {
    const e = esyalar.get(u.no);
    if (!e || !giyebilir(e, g) || canta.some((y) => y?.no === u.no)) continue;
    for (const yuva of hedefYuvalar(e, g.meslek)) {
      if (e.fiyat > g.altin - (silahsiz && yuva === YUVA.SAG_EL ? 0 : 2000)) continue;
      const takili = ustunde[yuva] && esyalar.get(ustunde[yuva]!.no);
      const eski = takili && (yuva !== YUVA.SAG_EL || sinifSilahi(takili, g.meslek)) ? takili : null;
      const k = kazanc(e, yuva, ustunde, esyalar, g);
      // dolu yuva yalnız %20'den iyi eşya için değiştirilir (her seviye küçük farka para gitmesin)
      if (k > enK && (!eski || puan(e, g.meslek, g.yol) > puan(eski, g.meslek, g.yol) * 1.2)) { enK = k; en = u; }
    }
  }
  return en ? { urun: en, adet: 1, yuva: bos } : null;
}

const VERI_DOSYASI = path.join(BOT_KLASORU, 'pazar.json');
const sayilar = (satirlar: string[]) => satirlar.map((s) => s.split('|').map(Number)).filter((a) => a.every(Number.isFinite));

/** Eşya ve dükkân verisi: veritabanından okunur ve dosyaya saklanır; okunamazsa saklanan dosya, o da yoksa boş (botlar eşya işine girmez). */
export function pazarVerisiOku(): PazarVerisi {
  try {
    const esyalar = sayilar(sqlCalistir(`SET NOCOUNT ON; SELECT Num, Kind, Slot, Class, Damage, Ac, ReqLevel, ReqLevelMax, ReqStr, ReqSta, ReqDex, ReqIntel, ReqCha, BuyPrice, Delay, Range, Duration, CASE WHEN ItemType IN (4, 11, 12) OR ItemClass IN (3, 4) THEN 1 ELSE 0 END, StrB, StaB, DexB, IntelB, ChaB, MaxHpB, MaxMpB
      FROM ITEM WHERE (Slot <= 14 AND Countable = 0) OR Num IN (${[...IKSIR_NOLARI].join(',')});`))
      .map(([no, tur, yuva, sinif, vurus, savunma, seviye, seviyeMax, str, sta, dex, int, cha, fiyat, gecikme, menzil, dayanim, degerli, ...bonus]) => ({ no, tur, yuva, sinif, vurus, savunma, seviye, seviyeMax, str, sta, dex, int, cha, fiyat, gecikme, menzil, dayanim, degerli: !!degerli, bonus }));
    const bolgeler = AV_BOLGELERI.join(',');
    // ActType >= 100: NPC satırı (canavar numaraları K_NPC ile çakışabiliyor); 999000 GM dükkânı
    const saticilar: Satici[] = sayilar(sqlCalistir(`SET NOCOUNT ON; SELECT p.ZoneID, p.NpcID, p.LeftX, p.TopZ, n.iSellingGroup FROM K_NPCPOS1098 p JOIN K_NPC n ON n.sSid = p.NpcID
      WHERE p.ZoneID IN (${bolgeler}) AND p.ActType >= 100 AND n.byType IN (21, 22) AND n.iSellingGroup IN (201001, 202001, 253000);`))
      .map(([bolge, sid, x, z, grup]) => ({ bolge, sid, x, z, grup, urunler: [] }));
    const sayfalar = sayilar(sqlCalistir(`SET NOCOUNT ON; SELECT * FROM ITEM_SELLTABLE WHERE iSellingGroup IN (201001, 202001, 253000) ORDER BY iSellingGroup, nIndex;`));
    const urunler = new Map<number, Urun[]>(), sayfaNo = new Map<number, number>();
    for (const [grup, ...a] of sayfalar) {
      const sayfa = sayfaNo.get(grup) ?? 0; sayfaNo.set(grup, sayfa + 1);
      for (let sira = 0; sira < 24; sira++) if (a[sira] && sayfa < 12) (urunler.get(grup) ?? urunler.set(grup, []).get(grup)!).push({ no: a[sira], sayfa, sira });
    }
    for (const s of saticilar) s.urunler = urunler.get(s.grup) ?? [];
    // Inn Hostess (byType 31); 19999 klan bankası
    const bankalar: Banka[] = sayilar(sqlCalistir(`SET NOCOUNT ON; SELECT p.ZoneID, p.NpcID, p.LeftX, p.TopZ FROM K_NPCPOS1098 p JOIN K_NPC n ON n.sSid = p.NpcID
      WHERE p.ZoneID IN (${bolgeler}) AND p.ActType >= 100 AND n.byType = 31 AND n.sSid <> 19999;`))
      .map(([bolge, sid, x, z]) => ({ bolge, sid, x, z }));
    if (esyalar.length && saticilar.length) {
      dosyaYazAtomik(VERI_DOSYASI, JSON.stringify({ esyalar, saticilar, bankalar }));
      return { esyalar: new Map(esyalar.map((e) => [e.no, e])), saticilar, bankalar };
    }
  } catch (e) { console.error(`[esya] eşya/dükkân verisi veritabanından okunamadı: ${(e as Error).message.slice(0, 200)}`); }
  try {
    const j = JSON.parse(fs.readFileSync(VERI_DOSYASI, 'utf8')) as { esyalar: EsyaBilgisi[]; saticilar: Satici[]; bankalar?: Banka[] };
    return { esyalar: new Map(j.esyalar.map((e) => [e.no, e])), saticilar: j.saticilar, bankalar: j.bankalar };
  } catch { return { esyalar: new Map(), saticilar: [] }; }
}
