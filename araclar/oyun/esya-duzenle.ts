// Item Editor veri tarafı, OKUMA (client/vite.esya.ts çağırır): ITEM + "oyunda elde edilebilir" kaynakları. Yazma: esya-yaz.ts.
// Liste: AYNI AD TEK SATIR (oyunda görünen ad, +N'siz; kullanıcı kararı 2026-12-06). Satırın altında numara aileleri (Num/1000: normal, Reverse…) ve her ailenin numaraları.
// Katalog süreç boyunca bellekte (en çok 5 dk). Sorgular bekletmez: geliştirme sunucusu oyuna da hizmet ediyor.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorguAsync } from '../tarama/sql.ts';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { esyaKataloguSifirla, esyaKataloguYukle, satisHesapla, type Esya, type Fiyat } from './ganimet-duzenle.ts';

const hata = (kod: number, mesaj: string) => Object.assign(new Error(mesaj), { kod });

export interface Satir { ad: string; no: number; kind: number; simge: string; aile: number; adet: number; elde: boolean; gorev: boolean; pus: boolean }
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
const PARA = new Set([0, 900000000, 900001000, 900002000, 900003000, 900007000]); // boş, coin, EXP, sayaç, ladder, skill puanı: tarifte "her zaman elde var"
/** Doğrudan kaynaklar + tarifler: bütün girdileri elde edilebilen tarifin çıktısı da elde edilebilir (değişiklik kalmayana kadar). */
export function eldeKapanisi(dogrudan: Iterable<number>, tarifler: Tarif[]): Set<number> {
  const elde = new Set<number>(dogrudan); elde.delete(0);
  let kalan = tarifler.map((t) => ({ girdi: t.girdi.filter((g) => !PARA.has(g)), cikti: t.cikti })).filter((t) => t.cikti);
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

/**
 * Bir NPC betiğinde `giris` olaylarından menü düğmeleriyle ulaşılan, görev istemeyen blokların yaptıkları:
 * verdiği eşyalar (aldığıyla birlikte) ve çalıştırdığı takas satırları (ITEM_EXCHANGE / ITEM_GIVE_EXCHANGE numaraları).
 */
export function betikVerisleri(lua: string, giris: number[]): { verilen: Tarif[]; takaslar: number[]; hediyeler: number[] } {
  const bloklar = new Map<number, string>();
  for (const b of lua.replace(/--\[\[[\s\S]*?\]\]|--.*/g, '').split(/(?=^[ \t]*(?:else)?if\b.*\bEVENT\s*==)/m)) {
    for (const m of b.split('\n', 1)[0].matchAll(/\bEVENT\s*==\s*(\d+)/g)) bloklar.set(Number(m[1]), (bloklar.get(Number(m[1])) ?? '') + b);
  }
  const verilen: Tarif[] = [], takaslar: number[] = [], hediyeler: number[] = [];
  const sira = [...giris], gorulen = new Set<number>();
  while (sira.length) {
    const olay = sira.pop()!, b = gorulen.has(olay) ? undefined : bloklar.get(olay);
    gorulen.add(olay);
    if (!b) continue;
    // SelectMsg(UID, tür, görev, metin, NPC, yazı1, olay1, yazı2, olay2, ...)
    for (const m of b.matchAll(/\bSelectMsg\s*\(([^)]*)\)/g)) m[1].split(',').slice(5).forEach((a, i) => { if (i % 2 && Number(a) > 0) sira.push(Number(a)); });
    for (const m of b.matchAll(/\bEVENT\s*=\s*(\d+)/g)) sira.push(Number(m[1]));
    if (/\b(GetQuestStatus|CheckExistEvent|SearchQuest|SaveEvent|CheckMonsterCount)\b/.test(b)) continue; // görev şartlı: oyunda görev yok
    const sayi = (r: RegExp) => [...b.matchAll(r)].map((m) => Number(m[1]));
    const girdi = sayi(/\bRobItem\s*\(\s*\w+\s*,\s*(\d{6,})/g);
    for (const cikti of sayi(/\bGiveItem\s*\(\s*\w+\s*,\s*(\d{6,})/g)) verilen.push({ girdi, cikti });
    takaslar.push(...sayi(/\bRun(?:Quest|Random|Count)?Exchange\s*\(\s*\w+\s*,\s*(\d+)/g));
    hediyeler.push(...sayi(/\bRunGiveItemExchange\s*\(\s*\w+\s*,\s*(\d+)/g));
    // Zarla seçilen satır: Roll = RollDice(UID, n); found = Roll + taban → taban..taban+n (RollDice 0..n verir)
    if (/\bRun\w*Exchange\s*\(\s*\w+\s*,\s*[A-Za-z_]/.test(b)) for (const m of b.matchAll(/\bRollDice\s*\(\s*\w+\s*,\s*(\d+)\s*\)\s*;?\s*\w+\s*=\s*\w+\s*\+\s*(\d+)/g)) for (let i = 0; i <= Number(m[1]); i++) takaslar.push(Number(m[2]) + i);
  }
  return { verilen, takaslar, hediyeler };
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

/** "Yalnız 1098 eşyaları": liste (KE_1098) doluysa yalnız o ve ayrıca izinli numaralar gösterilir; boşsa hiçbir şey gizlenmez. */
export function suz1098(kalemler: Map<number, Kalem>, liste1098: number[], izinli: number[]): Map<number, Kalem> {
  if (!liste1098.length) return kalemler;
  const g = new Set([...liste1098, ...izinli]);
  return new Map([...kalemler].filter(([no]) => g.has(no)));
}

export function satirlariKur(kalemler: Map<number, Kalem>, elde: Set<number>, gorev: Set<number> = new Set(), pus: Set<number> = new Set()): Satir[] {
  return [...adGruplari(kalemler.values()).values()].map((nolar) => {
    const k = kalemler.get(temsilci(nolar))!;
    return { ad: adKoku(k.gorunen), no: k.no, kind: k.kind, simge: k.simge, aile: new Set(nolar.map((n) => Math.floor(n / 1000))).size, adet: nolar.length, elde: nolar.some((n) => elde.has(n)), gorev: nolar.some((n) => gorev.has(n)), pus: nolar.some((n) => pus.has(n)) };
  }).sort((a, b) => a.no - b.no);
}

// ---- Veritabanı ----
const sayilar = async (sorgu: string): Promise<number[]> => (await sqlSorguAsync(sorgu)).flatMap((r) => r.map(Number)).filter(Boolean);
const sutunlar = (on: string, adet: number, bicim = (i: number) => String(i)) => Array.from({ length: adet }, (_, i) => on + bicim(i + 1)).join(', ');
const IKI = (i: number) => String(i).padStart(2, '0');
const tabloVar = async (ad: string) => (await sqlSorguAsync(`SELECT 1 WHERE OBJECT_ID('${ad}') IS NOT NULL`)).length > 0;
const BETIKLER = path.join(DEPO_KOKU, 'oyun-dosyalari', 'derleme', 'calistir', 'Quests'); // çalışan sunucunun klasörü
// Tıklayınca sunucunun betik çalıştırmadığı NPC türleri (NPCHandler.cpp NpcEvent); mağazalı NPC'de de istemci kendi menüsünü açar.
const BETIKSIZ_NPC = '21, 22, 25, 27, 31, 35, 44, 53, 78, 79, 80, 137, 162, 170';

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
  // Power Up Store ekipmanı yalnız mağazadan alınır (kullanıcı kararı 2026-12-07; Knight Cash ile, fiyatı girilen satılır)
  if (await tabloVar('KE_PUS_EKIPMAN')) ekle(await sayilar('SELECT nNum FROM KE_PUS_EKIPMAN'));
  // Tarifler: girdileri elde edilebiliyorsa çıktı da.
  const tarif = async (sorgu: string, girdiSayisi: number) => {
    for (const r of await sqlSorguAsync(sorgu)) { const n = r.map(Number), girdi = n.slice(0, girdiSayisi); for (const cikti of n.slice(girdiSayisi)) if (cikti) tarifler.push({ girdi, cikti }); }
  };
  // Betiklerin verdikleri ve takas tabloları yalnız oyunda gerçekten çalışabiliyorsa (kullanıcı kararı 2026-12-07: görev yok):
  // sahadaki, tıklayınca betiği açılan NPC'nin görev istemeyen olayları. shortcut: kutu kırma (Chaotic Generator) istemcide yok, sayılmaz.
  const giris = new Map<string, number[]>();
  for (const [dosya, olay] of await sqlSorguAsync(`SELECT DISTINCT h.strLuaFilename, h.nEventTriggerIndex FROM QUEST_HELPER h JOIN K_NPC n ON n.sSid = h.sNpcId
    JOIN K_NPCPOS1098 p ON p.NpcID = n.sSid AND p.ActType >= 100 AND p.NumNPC > 0
    WHERE h.sEventDataIndex = 0 AND h.bEventStatus = 0 AND ISNULL(n.iSellingGroup, 0) = 0 AND n.byType NOT IN (${BETIKSIZ_NPC})`)) giris.set(dosya.trim(), [...(giris.get(dosya.trim()) ?? []), Number(olay)]);
  const takas = new Set<number>([0]), hediye = new Set<number>([0]);
  for (const [dosya, olaylar] of giris) {
    const yol = path.join(BETIKLER, dosya);
    if (!fs.existsSync(yol)) continue;
    const r = betikVerisleri(fs.readFileSync(yol, 'latin1'), olaylar);
    tarifler.push(...r.verilen);
    for (const n of r.takaslar) takas.add(n);
    for (const n of r.hediyeler) hediye.add(n);
  }
  await tarif(`SELECT ${sutunlar('nOriginItemNum', 5)}, ${sutunlar('nExchangeItemNum', 5)} FROM ITEM_EXCHANGE WHERE nIndex IN (${[...takas]})`, 5);
  await tarif(`SELECT ${sutunlar('e.nOriginItemNum', 5)}, ${sutunlar('x.nExchangeItemNum', 5)} FROM ITEM_EXCHANGE_EXP x JOIN ITEM_EXCHANGE e ON e.nIndex = x.nIndex WHERE x.nIndex IN (${[...takas]})`, 5);
  await tarif(`SELECT ${sutunlar('nRobItemID', 25)}, ${sutunlar('nGiveItemID', 25)} FROM ITEM_GIVE_EXCHANGE WHERE nExchangeIndex IN (${[...hediye]})`, 25);
  await tarif(`SELECT ${sutunlar('nReqItemID', 10)}, nGiveItemID FROM ITEM_SPECIAL_SEWING`, 10);
  await tarif('SELECT nOriginNumber, nReqItem, nNewNumber FROM NEW_UPGRADE', 2);
  if (await tabloVar('DEGISIM_LISTESI')) await tarif('SELECT iIstenen, iVerilen FROM DEGISIM_LISTESI', 1);
  return { dogrudan, tarifler };
}

/** kalemler: bütün eşyalar; gorunur: listede gösterilenler (gruplar bundan). */
interface Katalog { kalemler: Map<number, Kalem>; gorunur: Map<number, Kalem>; gruplar: Map<string, number[]>; elde: Set<number>; gorev: Set<number>; pus: Set<number> }
const tablodaki = async (tablo: string, sutun = 'nNum'): Promise<number[]> => ((await tabloVar(tablo)) ? sayilar(`SELECT ${sutun} FROM ${tablo}`) : []);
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
  // 1098 listeleri ve Power Up Store ekipmanı (araclar/sunucu/ke-1098-listeler-2026-12-07.sql); editörün açtığı numaralar hep görünür
  const pus = await tablodaki('KE_PUS_EKIPMAN');
  const gorunur = suz1098(kalemler, await tablodaki('KE_1098'), [...await tablodaki('KE_IZINLI'), ...pus, ...await tablodaki('ITEM_EDITOR_YENI', 'Num')]);
  return { kalemler, gorunur, gruplar: adGruplari(gorunur.values()), elde: eldeKapanisi(dogrudan, tarifler), gorev, pus: new Set(pus) };
}

export function katalog(): Promise<Katalog> {
  if (bellek && Date.now() - bellek.zaman < 5 * 60_000) return bellek.soz;
  const yeni = { zaman: Date.now(), soz: katalogKur() };
  yeni.soz.catch(() => { if (bellek === yeni) bellek = null; });
  return (bellek = yeni).soz;
}
/** Eşya yazıldıktan sonra: liste ve adlar (Drop/Exchange editörününkiler dahil) yeniden okunsun. */
export const katalogSifirla = (): void => { bellek = null; esyaKataloguSifirla(); };

export const liste = async (): Promise<Satir[]> => { const k = await katalog(); return satirlariKur(k.gorunur, k.elde, k.gorev, k.pus); };

function noDenetle(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 2_147_483_647) throw hata(400, 'Eşya numarası geçersiz');
  return n;
}

/** Numaranın ait olduğu ad satırı: aileler ve numaraları. */
export async function grup(v: unknown): Promise<{ ad: string; aileler: Aile[] }> {
  const no = noDenetle(v), k = await katalog(), e = k.kalemler.get(no);
  if (!e) throw hata(404, `${no}: eşya tablosunda yok`);
  if (!k.gorunur.has(no)) throw hata(404, `${no}: 1298 listesinde olmadığı için gizli`);
  const nolar =(k.gruplar.get(adKoku(e.gorunen).toLowerCase()) ?? [no]).slice().sort((a, b) => a - b);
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
