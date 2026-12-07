// Item Editor veri tarafı, OKUMA (client/vite.esya.ts çağırır): ITEM + "oyunda elde edilebilir" kaynakları. Yazma: esya-yaz.ts.
// Liste: AYNI AD TEK SATIR (oyunda görünen ad, +N'siz; kullanıcı kararı 2026-12-06). Satırın altında numara aileleri (Num/1000: normal, Reverse…) ve her ailenin numaraları.
// Katalog süreç boyunca bellekte (en çok 5 dk). Sorgular bekletmez: geliştirme sunucusu oyuna da hizmet ediyor.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorguAsync } from '../tarama/sql.ts';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { esyaKataloguSifirla, esyaKataloguYukle, satisHesapla, type Esya, type Fiyat } from './ganimet-duzenle.ts';

const hata = (kod: number, mesaj: string) => Object.assign(new Error(mesaj), { kod });

export interface Satir { ad: string; no: number; kind: number; simge: string; aile: number; adet: number; elde: boolean; gorev: boolean }
export interface Numara { no: number; arti: number; ad: string; tur: number; ozet: string; simge: string; elde: boolean }
export interface Aile { kok: number; etiket: string; numaralar: Numara[] }
/** katalogda eksik olan tür (Kind) ve oyunda görünen ad ile. */
export interface Kalem extends Esya { kind: number; gorunen: string }

// ---- Saf işlevler ----
const ARTI = /\s*\(\s*\+\s*\d+\s*\)/g;
export const adKoku = (ad: string): string => ad.replace(ARTI, '').replace(/\s+/g, ' ').trim();

/** + seviyesi. Veritabanında "(+0)" adlı eşya +10'dur (hepsi bir +9'un ardından gelir; oyunda adında + görünmez). */
export const seviye = (dbAdi: string, gorunen: string): number => /\(\s*\+\s*0\s*\)/.test(dbAdi) ? 10 : Number(/\(\s*\+\s*(\d+)\s*\)/.exec(gorunen)?.[1] ?? 0);

/** Oyunda görünen ad (client veri.ts esyaBulSunucu ile aynı sıra): ek.json'daki fark → kendi client satırı → tabanın adı (+son hane) → veritabanı adı. */
export function gorunenAd(no: number, dbAdi: string, tum: Map<number, string>, ekAd: Record<string, string>): string {
  const ek = ekAd[no]; if (ek) return ek;
  const kendi = tum.get(no); if (kendi) return kendi;
  const taban = tum.get(no - (no % 1000)); if (!taban) return dbAdi;
  const arti = /\(\s*\+\s*(\d+)\s*\)/.exec(dbAdi)?.[1];
  return arti && Number(arti) ? `${adKoku(taban)}(+${Number(arti)})` : taban;
}

const AILE_TURU: Record<number, string> = { 3: 'Craft', 4: 'Unique', 11: 'Reverse', 12: 'Reverse Unique' };
/** Ailenin etiketi: numaralarının çoğu özel bir türse onun adı. */
export function aileEtiketi(turler: number[]): string {
  const say = new Map<string, number>();
  for (const t of turler) { const a = AILE_TURU[t] ?? ''; say.set(a, (say.get(a) ?? 0) + 1); }
  return [...say].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

export interface Tarif { girdi: number[]; cikti: number }
const PARA = 900000000; // coin: tarifte "her zaman elde var"
/** Doğrudan kaynaklar + tarifler: bütün girdileri elde edilebilen tarifin çıktısı da elde edilebilir (değişiklik kalmayana kadar). */
export function eldeKapanisi(dogrudan: Iterable<number>, tarifler: Tarif[]): Set<number> {
  const elde = new Set<number>(dogrudan); elde.delete(0);
  let kalan = tarifler.map((t) => ({ girdi: t.girdi.filter((g) => g && g !== PARA), cikti: t.cikti })).filter((t) => t.cikti);
  for (let degisti = true; degisti;) {
    degisti = false;
    kalan = kalan.filter((t) => {
      if (elde.has(t.cikti)) return false;
      if (!t.girdi.every((g) => elde.has(g))) return true;
      elde.add(t.cikti); degisti = true; return false;
    });
  }
  return elde;
}

/** Satırın temsilcisi: en küçük ailenin x000'ı, yoksa en küçük numarası. */
const temsilci = (nolar: number[]): number => nolar.reduce((a, b) => {
  const ka = Math.floor(a / 1000), kb = Math.floor(b / 1000);
  if (ka !== kb) return ka < kb ? a : b;
  const sa = a % 1000 === 0, sb = b % 1000 === 0;
  return sa !== sb ? (sa ? a : b) : Math.min(a, b);
});

/** Görünen ad kökü (büyük/küçük harf ayrımsız) → numaralar. */
export function adGruplari(kalemler: Iterable<{ no: number; gorunen: string }>): Map<string, number[]> {
  const g = new Map<string, number[]>();
  for (const k of kalemler) {
    const anahtar = adKoku(k.gorunen).toLowerCase();
    const l = g.get(anahtar); if (l) l.push(k.no); else g.set(anahtar, [k.no]);
  }
  return g;
}

export function satirlariKur(kalemler: Map<number, Kalem>, elde: Set<number>, gorev: Set<number> = new Set()): Satir[] {
  return [...adGruplari(kalemler.values()).values()].map((nolar) => {
    const k = kalemler.get(temsilci(nolar))!;
    return { ad: adKoku(k.gorunen), no: k.no, kind: k.kind, simge: k.simge, aile: new Set(nolar.map((n) => Math.floor(n / 1000))).size, adet: nolar.length, elde: nolar.some((n) => elde.has(n)), gorev: nolar.some((n) => gorev.has(n)) };
  }).sort((a, b) => a.no - b.no);
}

// ---- Veritabanı ----
const sayilar = async (sorgu: string): Promise<number[]> => (await sqlSorguAsync(sorgu)).flatMap((r) => r.map(Number)).filter(Boolean);
const sutunlar = (on: string, adet: number, bicim = (i: number) => String(i)) => Array.from({ length: adet }, (_, i) => on + bicim(i + 1)).join(', ');
const IKI = (i: number) => String(i).padStart(2, '0');
const tabloVar = async (ad: string) => (await sqlSorguAsync(`SELECT 1 WHERE OBJECT_ID('${ad}') IS NOT NULL`)).length > 0;

/** Doğrudan kaynaklar ve tarifler (kaynak listesi: bugger, 2026-12-06). GM Market (999000) yalnız GM'e açıktır, sayılmaz. */
export async function kaynaklar(): Promise<{ dogrudan: number[]; tarifler: Tarif[] }> {
  const dogrudan: number[] = [], tarifler: Tarif[] = [];
  const ekle = (l: Iterable<number>) => { for (const n of l) dogrudan.push(n); };
  // Sahada doğan (ya da bizim eklediğimiz, 32600+) canavarların düşüşleri; küçük numara = grup (önce RANDOM tablosu, yoksa MAKE_ITEM_GROUP).
  const dususler: number[] = [];
  for (const r of await sqlSorguAsync(`SELECT ${Array.from({ length: 12 }, (_, i) => `CASE WHEN i.sPersent${IKI(i + 1)} > 0 THEN i.iItem${IKI(i + 1)} ELSE 0 END`).join(', ')}
    FROM K_MONSTER_ITEM i WHERE EXISTS (SELECT 1 FROM K_MONSTER m WHERE m.sItem = i.sIndex AND (m.sSid >= 32600 OR m.sSid IN (SELECT NpcID FROM K_NPCPOS1098 WHERE ActType < 100 AND NumNPC > 0)))`)) dususler.push(...r.map(Number).filter(Boolean));
  const rastgele = new Map<number, number[]>(), grup = new Map<number, number[]>();
  for (const [g, no] of await sqlSorguAsync('SELECT GroupNo, ItemID FROM MAKE_ITEM_GROUP_RANDOM WHERE ItemID <> 0')) { const l = rastgele.get(Number(g)); if (l) l.push(Number(no)); else rastgele.set(Number(g), [Number(no)]); }
  for (const r of await sqlSorguAsync('SELECT * FROM MAKE_ITEM_GROUP')) grup.set(Number(r[1]), r.slice(2).map(Number).filter(Boolean));
  for (const n of new Set(dususler)) ekle(n >= 100_000_000 ? [n] : rastgele.get(n) ?? grup.get(n) ?? []);
  // Canavar olmayan, kesilince kutu bırakan NPC'ler (K_NPC_ITEM: yalnız MAKE_ITEM_GROUP numaraları).
  for (const g of new Set(await sayilar(`SELECT ${sutunlar('iItem', 12, IKI)} FROM K_NPC_ITEM WHERE sIndex IN (SELECT n.sItem FROM K_NPC n JOIN K_NPCPOS1098 p ON p.NpcID = n.sSid AND p.ActType >= 100 AND p.NumNPC > 0)`))) ekle(grup.get(g) ?? []);
  ekle(await sayilar(`SELECT ${sutunlar('iEsya', 8)} FROM ZAR_DUSUSU WHERE sOran > 0`));
  ekle(await sayilar(`SELECT ${sutunlar('Item', 24)} FROM ITEM_SELLTABLE WHERE iSellingGroup <> 999000 AND iSellingGroup IN (SELECT n.iSellingGroup FROM K_NPC n JOIN K_NPCPOS1098 p ON p.NpcID = n.sSid AND p.ActType >= 100 WHERE n.iSellingGroup > 0)`));
  ekle(await sayilar('SELECT nGiveItemID FROM MINING_FISHING_ITEM'));
  ekle(await sayilar('SELECT nItemID FROM ITEM_SMASH'));
  ekle(await sayilar('SELECT ItemID FROM ZONE_KILL_REWARD WHERE Status = 1'));
  ekle(await sayilar(`SELECT ${sutunlar('itemid', 5)} FROM EVENT_CHAOS_REWARDS`));
  ekle(await sayilar(`SELECT ${sutunlar('itemid', 3)} FROM LEVEL_REWARDS`));
  ekle(await sayilar('SELECT itemid, pre_itemid FROM ZONE_ONLINE_REWARD'));
  // Görev betiklerinin doğrudan verdikleri (çalışan sunucunun klasörü).
  const lua = path.join(DEPO_KOKU, 'oyun-dosyalari', 'derleme', 'calistir', 'Quests');
  if (fs.existsSync(lua)) for (const f of fs.readdirSync(lua)) if (f.toLowerCase().endsWith('.lua')) for (const m of fs.readFileSync(path.join(lua, f), 'latin1').matchAll(/GiveItem\s*\(\s*\w+\s*,\s*(\d{6,})/g)) dogrudan.push(Number(m[1]));
  // Tarifler: girdileri elde edilebiliyorsa çıktı da.
  const tarif = async (sorgu: string, girdiSayisi: number) => {
    for (const r of await sqlSorguAsync(sorgu)) { const n = r.map(Number), girdi = n.slice(0, girdiSayisi); for (const cikti of n.slice(girdiSayisi)) if (cikti) tarifler.push({ girdi, cikti }); }
  };
  await tarif(`SELECT ${sutunlar('nOriginItemNum', 5)}, ${sutunlar('nExchangeItemNum', 5)} FROM ITEM_EXCHANGE`, 5);
  ekle(await sayilar(`SELECT ${sutunlar('nExchangeItemNum', 5)} FROM ITEM_EXCHANGE_EXP`));
  await tarif(`SELECT ${sutunlar('nRobItemID', 25)}, ${sutunlar('nGiveItemID', 25)} FROM ITEM_GIVE_EXCHANGE`, 25);
  await tarif(`SELECT ${sutunlar('nReqItemID', 10)}, nGiveItemID FROM ITEM_SPECIAL_SEWING`, 10);
  await tarif('SELECT nOriginNumber, nReqItem, nNewNumber FROM NEW_UPGRADE', 2);
  if (await tabloVar('DEGISIM_LISTESI')) await tarif('SELECT iIstenen, iVerilen FROM DEGISIM_LISTESI', 1);
  return { dogrudan, tarifler };
}

interface Katalog { kalemler: Map<number, Kalem>; gruplar: Map<string, number[]>; elde: Set<number>; gorev: Set<number> }
let bellek: { zaman: number; soz: Promise<Katalog> } | null = null;
function oku<T>(dosya: string, yoksa: T): T { try { return JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'esya', dosya), 'utf8')) as T; } catch { return yoksa; } }

async function katalogKur(): Promise<Katalog> {
  const tum = new Map(oku<{ no: number; ad: string }[]>('tum.json', []).map((e) => [e.no, e.ad.trim()]));
  const ekAd = oku<{ ad?: Record<string, string> }>('ek.json', {}).ad ?? {};
  const kind = new Map((await sqlSorguAsync('SELECT Num, ISNULL(Kind, 0) FROM ITEM WHERE Num IS NOT NULL')).map((r) => [Number(r[0]), Number(r[1])]));
  const kalemler = new Map<number, Kalem>();
  for (const [no, e] of await esyaKataloguYukle()) kalemler.set(no, { ...e, kind: kind.get(no) ?? 0, gorunen: gorunenAd(no, e.ad, tum, ekAd) });
  const { dogrudan, tarifler } = await kaynaklar();
  // Açıklaması "Quest Item" ile başlayanlar (Item Editor'deki Quest Item düğmesi)
  const gorev = new Set((await sqlSorguAsync("SELECT Num FROM ITEM WHERE LTRIM(Description) LIKE 'Quest Item%'")).map((r) => Number(r[0])));
  return { kalemler, gruplar: adGruplari(kalemler.values()), elde: eldeKapanisi(dogrudan, tarifler), gorev };
}

export function katalog(): Promise<Katalog> {
  if (bellek && Date.now() - bellek.zaman < 5 * 60_000) return bellek.soz;
  const yeni = { zaman: Date.now(), soz: katalogKur() };
  yeni.soz.catch(() => { if (bellek === yeni) bellek = null; });
  return (bellek = yeni).soz;
}
/** Eşya yazıldıktan sonra: liste ve adlar (Drop/Exchange editörününkiler dahil) yeniden okunsun. */
export const katalogSifirla = (): void => { bellek = null; esyaKataloguSifirla(); };

export const liste = async (): Promise<Satir[]> => { const k = await katalog(); return satirlariKur(k.kalemler, k.elde, k.gorev); };

function noDenetle(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 2_147_483_647) throw hata(400, 'Eşya numarası geçersiz');
  return n;
}

/** Numaranın ait olduğu ad satırı: aileler ve numaraları. */
export async function grup(v: unknown): Promise<{ ad: string; aileler: Aile[] }> {
  const no = noDenetle(v), k = await katalog(), e = k.kalemler.get(no);
  if (!e) throw hata(404, `${no}: eşya tablosunda yok`);
  const nolar = (k.gruplar.get(adKoku(e.gorunen).toLowerCase()) ?? [no]).slice().sort((a, b) => a - b);
  const aileler = new Map<number, Numara[]>();
  for (const n of nolar) {
    const x = k.kalemler.get(n)!, kok = Math.floor(n / 1000), l = aileler.get(kok) ?? [];
    l.push({ no: n, arti: seviye(x.ad, x.gorunen), ad: x.gorunen, tur: x.tur, ozet: x.bilgi, simge: x.simge, elde: k.elde.has(n) });
    aileler.set(kok, l);
  }
  return { ad: adKoku(e.gorunen), aileler: [...aileler].map(([kok, numaralar]) => ({ kok, etiket: aileEtiketi(numaralar.map((x) => x.tur)), numaralar })) };
}

/** Formdaki bölümler (ITEM sütunları). Burada adı geçmeyen sütun "Gelişmiş"e düşer. */
export const BOLUMLER: [string, string[]][] = [
  ['Genel', ['Num', 'strName', 'Description', 'Kind', 'Slot', 'Race', 'Class', 'Extension', 'ItemType', 'ItemClass', 'byGrade', 'Weight', 'Duration', 'Countable', 'ItemIconID1', 'ItemIconID2', 'Bound']],
  ['Fiyat', ['BuyPrice', 'SellPrice', 'SellNpcType', 'SellNpcPrice', 'SellingGroup', 'NPbuyPrice']],
  ['Saldırı', ['Damage', 'minDamage', 'maxDamage', 'Delay', 'Range', 'Hitrate', 'FireDamage', 'IceDamage', 'LightningDamage', 'PoisonDamage', 'HPDrain', 'MPDamage', 'MPDrain', 'MirrorDamage']],
  ['Savunma', ['Ac', 'Evasionrate', 'DaggerAc', 'JamadarAc', 'SwordAc', 'ClubAc', 'AxeAc', 'SpearAc', 'BowAc', 'maceac']],
  ['Bonus', ['StrB', 'StaB', 'DexB', 'IntelB', 'ChaB', 'MaxHpB', 'MaxMpB', 'Droprate']],
  ['Direnç', ['FireR', 'ColdR', 'LightningR', 'MagicR', 'PoisonR', 'CurseR']],
  ['Gereksinim', ['ReqLevel', 'ReqLevelMax', 'ReqRank', 'ReqTitle', 'ReqStr', 'ReqSta', 'ReqDex', 'ReqIntel', 'ReqCha']],
];

export interface Ayrinti { no: number; bolumler: { ad: string; alanlar: [string, string][] }[]; fiyat: Fiyat | null; elde: boolean }
export const sutunAdlari = async (): Promise<string[]> => (await sqlSorguAsync("SELECT name FROM sys.columns WHERE object_id = OBJECT_ID('ITEM') ORDER BY column_id")).map((r) => r[0]);
/** Sütun → değer yazısı listesinden bölümler ve satış fiyatı. */
export function bolumle(satir: [string, string][]): Pick<Ayrinti, 'bolumler' | 'fiyat'> {
  const deger = new Map(satir.map(([a, v]) => [a.toLowerCase(), [a, v] as [string, string]]));
  const say = (a: string) => Number(deger.get(a.toLowerCase())?.[1] || 0);
  // Coin/EXP gibi özel kayıtların (Countable 2) satış fiyatı yoktur
  const fiyat = say('Countable') === 2 ? null : satisHesapla(say('BuyPrice'), say('SellPrice'), say('SellNpcType'), say('SellNpcPrice'));
  const bolumler = BOLUMLER.map(([ad, sira]) => ({ ad, alanlar: sira.flatMap((s) => { const d = deger.get(s.toLowerCase()); deger.delete(s.toLowerCase()); return d ? [d] : []; }) }));
  bolumler.push({ ad: 'Gelişmiş', alanlar: [...deger.values()] });
  return { bolumler, fiyat };
}
/** Bir numaranın bütün ITEM sütunları, bölümlere ayrılmış (değerler veritabanındaki gibi yazı; NULL boş). */
export async function ayrinti(v: unknown): Promise<Ayrinti> {
  const no = noDenetle(v), adlar = await sutunAdlari();
  // yazı sütunlarındaki satır sonu sqlcmd çıktısını bölerdi
  const secim = adlar.map((a) => (a === 'strName' || a === 'Description' ? `REPLACE(REPLACE(${a}, CHAR(13), ' '), CHAR(10), ' ')` : `[${a}]`)).join(', ');
  const r = (await sqlSorguAsync(`SELECT ${secim} FROM ITEM WHERE Num = ${no}`))[0];
  if (!r) throw hata(404, `${no}: eşya tablosunda yok`);
  return { no, ...bolumle(adlar.map((a, i) => [a, r[i] ?? ''])), elde: (await katalog()).elde.has(no) };
}
