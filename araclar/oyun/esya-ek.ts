// Eşya ipucu için veritabanından (LILITH_MYKO.ITEM) gelen ek bilgiler: unique eşyalar (ItemType = 4) ve her eşyanın hasar/savunma/bonus/direnç alanları.
// Item Editor'de değiştirilen / kopyalanan eşyalar için ayrıca: duzenlenen: { "<Num>": { client tanımında değişen alanlar } }, yeni: { "<Num>": tam client tanımı } (client/src/oyun/veri.ts uygular).
//   npm run esya-ek   -> donusturulmus/web/esya/ek.json  { alanlar: [...], unique: [Num...], yukseltmeTuru: [Num...], yukselt: { "1": [Num...], ... "9": [...] }, ek:{ "<Num>": [alanSırası, değer, alanSırası, değer, ...] }, ad: { "<Num>": "client'ta kendi satırı olmayan eşyanın adı" } }
// Yalnızca sıfırdan farklı alanlar yazılır. Orijinal client bunları eşya numarasından eklenti tablosundan çıkarır; burada sunucunun gerçek değeri kullanılır.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { sqlSorgu } from '../tarama/sql.ts';

export const ALANLAR = [
  'FireDamage', 'IceDamage', 'LightningDamage', 'PoisonDamage', 'HPDrain', 'MPDamage', 'MPDrain',
  'DaggerAc', 'SwordAc', 'ClubAc', 'AxeAc', 'SpearAc', 'BowAc',
  'StrB', 'StaB', 'DexB', 'IntelB', 'ChaB', 'MaxHpB', 'MaxMpB',
  'FireR', 'ColdR', 'LightningR', 'MagicR', 'PoisonR', 'CurseR',
  'JamadarAc', 'Hitrate', 'Evasionrate',
] as const;

const ARTI = /\s*\(\s*\+\s*(\d+)\s*\)/;
/** Client'ta kendi satırı olmayan eşya numarasının gösterilecek adı; client'ın türettiği ad (taban + numaranın son hanesi) zaten doğruysa null.
 *  Unique (ItemType 4) ve Craft (3): sunucu adı tam addır. Diğerlerinde sunucu adı kimi zaman yalnız ek sözcüğü ("Panic") ya da yazım hatalıdır:
 *  gövde client'tan, yalnız +N sunucudan alınır. */
export function istemciAdFarki(no: number, tur: number, sunucuAdi: string, tabanAdi: string): string | null {
  const arti = tur === 4 ? 0 : no % 10;
  const turetilen = arti > 0 && !ARTI.test(tabanAdi) ? `${tabanAdi}(+${arti})` : tabanAdi;
  const govde = (s: string) => s.replace(ARTI, '').replace(/\s/g, '').toLowerCase();
  if ((tur === 3 || tur === 4) && !/\?|supply item/i.test(sunucuAdi) && govde(sunucuAdi) !== govde(turetilen)) return sunucuAdi.replace(/\s*\(\s*\+\s*0\s*\)/, '').trim(); // '?' = veritabanında bozulmuş harf, 'supply item' = yer tutucu
  const n = sunucuAdi.match(ARTI)?.[1];
  if (n === undefined || Number(n) === Number(turetilen.match(ARTI)?.[1] ?? 0)) return null;
  return tabanAdi.replace(ARTI, '') + (Number(n) ? `(+${Number(n)})` : '');
}

/** Client tanımındaki eşya sınıfları (tumEsyalar.ts de bunları kullanır): ITEM.Kind. */
export const SILAH = new Set([11, 21, 22, 31, 32, 41, 42, 51, 52, 61, 62, 70, 71, 110]);
export const ZIRH = new Set([210, 220, 230, 240]);
export const KALKAN = 60; // sol el yuvası (sunucu ItemSlot1HLeftHand); modeli .n3cplug, kolun üstüne takılır
export const turAdi = (kind: number): string => (SILAH.has(kind) ? 'silah' : kind === KALKAN ? 'kalkan' : ZIRH.has(kind) ? 'zirh' : 'sarf');

/** ITEM sütunu → client eşya tanımındaki (veri.ts EsyaTanimi) alan. */
const TANIM_ALANI: Record<string, string> = {
  Ac: 'savunma', Damage: 'hasar', Duration: 'dayanim', Delay: 'gecikme', Range: 'menzil', Weight: 'agirlik', BuyPrice: 'fiyat', ReqLevel: 'gerekSeviye', ReqStr: 'gerekGuc',
  ReqSta: 'gerekSta', ReqDex: 'gerekCev', ReqIntel: 'gerekZeka', ReqCha: 'gerekBuyu', Race: 'irk', Class: 'sinif', Kind: 'tip', Slot: 'yuva', ItemClass: 'sinifDerece',
};
const EDITOR_SUTUNLARI = ['strName', 'Description', 'ItemIconID1', 'Countable', ...Object.keys(TANIM_ALANI)];
export type EditorSatiri = Record<string, string>;
export const temizAd = (ad: string): string => ad.replace(/\s*\(\s*\+\s*0\s*\)/, '').trim();

/** İki ITEM satırı arasında değişen sütunların client tanımındaki karşılığı. simge: ItemIconID1'in tam yolu ('' = dosya yok). */
export function tanimFarki(simdi: EditorSatiri, once: EditorSatiri, simge: (id: number) => string): Record<string, unknown> {
  const f: Record<string, unknown> = {};
  const degisti = (s: string) => simdi[s] !== once[s];
  for (const [sutun, alan] of Object.entries(TANIM_ALANI)) if (degisti(sutun)) f[alan] = Number(simdi[sutun] || 0);
  if (degisti('Kind')) f.tur = turAdi(Number(simdi.Kind));
  if (degisti('Countable')) f.sayilabilir = Number(simdi.Countable) > 0;
  if (degisti('Description')) f.aciklama = (simdi.Description ?? '').replace(/\|\s*/g, ' ').trim();
  if (degisti('ItemIconID1')) { const y = simge(Number(simdi.ItemIconID1)); if (y) f.simge = y; }
  return f;
}

/** Editörün açtığı kopyanın tam client tanımı: kaynağın client tanımı + veritabanında kaynaktan farklı olanlar. */
export function yeniTanim(no: number, kaynak: Record<string, unknown> | undefined, simdi: EditorSatiri, kaynakSatiri: EditorSatiri, simge: (id: number) => string): Record<string, unknown> {
  const taban = kaynak ?? { aciklama: '', simge: '', tur: 'sarf', tip: 0, yuva: 0, hasar: 0, gecikme: 0, savunma: 0, fiyat: 0 };
  const yol = String(taban.simge ?? '');
  return {
    ...taban, simge: yol && !yol.startsWith('/') ? `/esya/${yol}` : yol,
    ...tanimFarki(simdi, kaynak ? kaynakSatiri : {}, simge),
    no, ad: temizAd(simdi.strName),
    // elde taşınan silah/kalkan modeli numarayla bulunur: kopya kaynağınınkini kullanır
    ...(kaynak ? { modelNo: kaynak.modelNo ?? kaynak.no } : {}),
  };
}

const editorSecimi = (t: string) => EDITOR_SUTUNLARI.map((s) => (s === 'strName' || s === 'Description' ? `REPLACE(REPLACE(ISNULL(${t}.[${s}], ''), CHAR(13), ' '), CHAR(10), ' ')` : `ISNULL(${t}.[${s}], 0)`));
const editorSatiri = (hucreler: string[]): EditorSatiri => Object.fromEntries(EDITOR_SUTUNLARI.map((s, i) => [s, hucreler[i] ?? '']));

/** Item Editor'ün yedek / yeni tablolarından client katmanı. tanim: client'ın bildiği eşya. */
export function editorKatmani(web: string, tanim: (n: number) => Record<string, unknown> | undefined) {
  const simge = (id: number) => (id && fs.existsSync(path.join(web, 'ikon', `${id}.png`)) ? `/esya/ikon/${id}.png` : '');
  const duzenlenen: Record<string, Record<string, unknown>> = {}, yeni = new Map<number, Record<string, unknown>>(), adlar: Record<string, string> = {};
  const n = EDITOR_SUTUNLARI.length;
  for (const r of sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_TAM_YEDEK') IS NOT NULL SELECT i.Num, ${[...editorSecimi('i'), ...editorSecimi('y')].join(', ')} FROM ITEM i JOIN ITEM_EDITOR_TAM_YEDEK y ON y.Num = i.Num`)) {
    const simdi = editorSatiri(r.slice(1, 1 + n)), once = editorSatiri(r.slice(1 + n));
    const f = tanimFarki(simdi, once, simge);
    if (Object.keys(f).length) duzenlenen[r[0]] = f;
    if (simdi.strName !== once.strName) adlar[r[0]] = temizAd(simdi.strName);
  }
  // kaynağın karşılaştırma satırı: editörde değiştirildiyse İLK hâli (client tablosu onu bilir), değilse şimdiki. Zaman sırası: kopyanın kopyasında kaynak önce kurulur.
  const kaynakSecimi = editorSecimi('k').map((k, i) => `CASE WHEN t.Num IS NULL THEN ${k} ELSE ${editorSecimi('t')[i]} END`);
  for (const r of sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_YENI') IS NOT NULL SELECT i.Num, e.Kaynak, ${[...editorSecimi('i'), ...kaynakSecimi].join(', ')} FROM ITEM_EDITOR_YENI e JOIN ITEM i ON i.Num = e.Num LEFT JOIN ITEM k ON k.Num = e.Kaynak LEFT JOIN ITEM_EDITOR_TAM_YEDEK t ON t.Num = e.Kaynak ORDER BY e.Zaman, i.Num`)) {
    const no = Number(r[0]), k = Number(r[1]), simdi = editorSatiri(r.slice(2, 2 + n));
    yeni.set(no, yeniTanim(no, yeni.get(k) ?? tanim(k) ?? tanim(k - (k % 1000)), simdi, editorSatiri(r.slice(2 + n)), simge));
    adlar[no] = temizAd(simdi.strName);
  }
  return { duzenlenen, yeni, adlar };
}

function main(): number {
  const sutunlar = ALANLAR.map((a) => `ISNULL(${a}, 0)`).join(', ');
  const kosul = ALANLAR.map((a) => `ISNULL(${a}, 0) <> 0`).join(' OR ');
  const satirlar = sqlSorgu(`SELECT Num, ${sutunlar} FROM ITEM WHERE Num IS NOT NULL AND (${kosul}) ORDER BY Num`);
  const ek: Record<string, number[]> = {};
  for (const s of satirlar) {
    const dizi: number[] = [];
    for (let i = 0; i < ALANLAR.length; i++) { const v = Number(s[i + 1]); if (v) dizi.push(i, v); }
    if (dizi.length) ek[s[0]] = dizi;
  }
  const unique = sqlSorgu('SELECT DISTINCT Num FROM ITEM WHERE ItemType = 4 AND Num IS NOT NULL ORDER BY Num').map((r) => Number(r[0]));
  // Orijinal eşya sınıfı renkleri: ItemType 1 = Magic (mavi), 2 = Rare (sarı) — yükseltilemez; giyilebilir eşya ve takılar (mor: yükseltme eşyaları)
  const GIYILEBILIR = '11,21,22,31,32,41,42,51,52,60,70,71,91,92,93,94,110,181,210,220,230,240';
  const buyulu = sqlSorgu(`SELECT Num FROM ITEM WHERE ItemType = 1 AND Kind IN (${GIYILEBILIR}) AND Num IS NOT NULL ORDER BY Num`).map((r) => Number(r[0]));
  const nadir = sqlSorgu(`SELECT Num FROM ITEM WHERE ItemType = 2 AND Kind IN (${GIYILEBILIR}) AND Num IS NOT NULL ORDER BY Num`).map((r) => Number(r[0]));
  const uretim = sqlSorgu(`SELECT Num FROM ITEM WHERE ItemType = 3 AND Kind IN (${GIYILEBILIR}) AND Num IS NOT NULL ORDER BY Num`).map((r) => Number(r[0])); // Craft: yeşil ad
  // Yükseltme türü (ItemType 5) olup adında/numarasında +N görünmeyenler (ör. +10 stat takısı) de mor ve "(Upgrade Item)" (kullanıcı kararı 2026-12-06). +N görünenleri client adından tanır.
  const yukseltmeTuru = sqlSorgu(`SELECT Num FROM ITEM WHERE ItemType = 5 AND Kind IN (${GIYILEBILIR}) AND (Num % 10 = 0 OR strName NOT LIKE '%(+[1-9]%') AND Num IS NOT NULL ORDER BY Num`).map((r) => Number(r[0]));
  // GM Market (GM dükkanı) sekmeleri: +1…+9 yükseltilmiş eşyalar (ItemType 5/11/12, numara sonu 001-009), her seviye ayrı liste
  const yukselt: Record<string, number[]> = {};
  for (let n = 1; n <= 9; n++) yukselt[n] = sqlSorgu(`SELECT Num FROM ITEM WHERE Num % 1000 = ${n} AND ItemType IN (5, 11, 12) AND LEN(ISNULL(strName, '')) > 0 ORDER BY Num`).map((r) => Number(r[0]));
  // Yükseltilmiş (+N) giyilebilir eşyaların gerçek değerleri: [savunma, saldırı, dayanıklılık, güç, sağlık, çeviklik, zekâ, karizma şartı, seviye şartı, alış fiyatı].
  // Client ipucu taban eşyanın (client tablosu) değerini gösteriyordu; sunucu ise her +N için daha yüksek savunma/saldırı/dayanıklılık ve şart ister.
  // Yalnız tabanından (x000 kaydı) farklı olanlar yazılır.
  const deger: Record<string, number[]> = {};
  const kolonlar = ['Ac', 'Damage', 'Duration', 'ReqStr', 'ReqSta', 'ReqDex', 'ReqIntel', 'ReqCha', 'ReqLevel', 'BuyPrice'];
  const secim = kolonlar.map((k) => `CAST(i.${k} AS int)`).join(', ');
  const fark = kolonlar.map((k) => `i.${k} <> b.${k}`).join(' OR ');
  for (const s of sqlSorgu(`SELECT i.Num, ${secim} FROM ITEM i LEFT JOIN ITEM b ON b.Num = (i.Num / 1000) * 1000 WHERE i.Kind IN (11,21,22,31,32,41,42,51,52,60,70,71,91,92,93,94,110,181,210,220,230,240) AND i.Num % 1000 <> 0 AND LEN(ISNULL(i.strName, '')) > 0 AND (b.Num IS NULL OR ${fark}) ORDER BY i.Num`)) deger[s[0]] = s.slice(1).map(Number);
  // Mağazaya satış kuralı (sunucu NPCHandler.cpp ItemTrade, type 2): SellNpcType = 1 ve SellNpcPrice > 0 ise o fiyat; yoksa SellPrice = 1 (tam fiyat bayrağı: coin/külçe vb.) ise alış fiyatının tamamı; aksi hâlde alış fiyatı / 6.
  const tamFiyat = sqlSorgu('SELECT Num FROM ITEM WHERE SellPrice = 1 AND Num IS NOT NULL ORDER BY Num').map((r) => Number(r[0]));
  const satisNpc: Record<string, number> = {};
  for (const r of sqlSorgu('SELECT Num, SellNpcPrice FROM ITEM WHERE SellNpcType = 1 AND SellNpcPrice > 0 AND Num IS NOT NULL ORDER BY Num')) satisNpc[r[0]] = Number(r[1]);
  const hedef = path.join(CIKTI_DIZINI, 'web', 'esya');
  fs.mkdirSync(hedef, { recursive: true });
  // Tamir ve satış fiyatı (sunucu ItemRepair, ItemTrade): client'ın bileceği değer (veri.ts esyaBulSunucu: esyalar.json, tum.json, taban; üstüne `deger`) sunucudakinden farklıysa
  // gerçek [alış fiyatı, azami dayanıklılık] yazılır. Bu yüzden önce `npm run tum-esyalar` çalışmış olmalı.
  type Kayit = { no: number; ad: string; fiyat: number; dayanim?: number };
  const liste = (ad: string): Map<number, Kayit> => new Map((fs.existsSync(path.join(hedef, ad)) ? JSON.parse(fs.readFileSync(path.join(hedef, ad), 'utf8')) as Kayit[] : []).map((e) => [e.no, e]));
  const kucuk = liste('esyalar.json'), tum = liste('tum.json');
  if (!tum.size) throw new Error('tum.json yok: önce npm run tum-esyalar');
  const editor = editorKatmani(hedef, (n) => (kucuk.get(n) ?? tum.get(n)) as unknown as Record<string, unknown> | undefined);
  const bul = (n: number): Kayit | undefined => kucuk.get(n) ?? tum.get(n) ?? (editor.yeni.get(n) as unknown as Kayit | undefined);
  // Client'ın yalnız tabanını bildiği numaralarda (+N, unique, craft varyantları) gösterilecek ad
  const ad: Record<string, string> = {};
  for (const [no, tur, sunucuAdi] of sqlSorgu(`SELECT Num, CAST(ISNULL(ItemType, 0) AS int), strName FROM ITEM WHERE Kind IN (${GIYILEBILIR}) AND Num IS NOT NULL AND LEN(ISNULL(strName, '')) > 0 ORDER BY Num`)) {
    const n = Number(no), taban = bul(n) ? undefined : bul(n - (n % 1000));
    const fark = taban && istemciAdFarki(n, Number(tur), sunucuAdi, taban.ad);
    if (fark) ad[no] = fark;
  }
  Object.assign(ad, editor.adlar); // editörde verilen ad client'ın türettiğinden önce gelir
  // Alıcı pazarında istenebilecek eşyalar (sunucu BuyingMerchantInsert kuralları); tum.json numaralarının bir bölümü sunucu tablosunda yoktur
  const alis = sqlSorgu('SELECT Num FROM ITEM WHERE ISNULL(Countable, 0) <> 2 AND ISNULL(Race, 0) <> 20 AND Num NOT BETWEEN 900000001 AND 999999999 ORDER BY Num').map((r) => Number(r[0])).filter((n) => tum.has(n));
  const tamir: Record<string, [number, number]> = {};
  for (const [n, alis, dayanim] of sqlSorgu('SELECT Num, CAST(BuyPrice AS bigint), CAST(Duration AS int) FROM ITEM WHERE Num IS NOT NULL ORDER BY Num').map((r) => r.map(Number))) {
    const r = bul(n) ?? bul(n - (n % 1000)); if (!r) continue;
    const d = deger[n], fiyat = d ? d[9] : r.fiyat, azami = d ? d[2] : r.dayanim ?? 0;
    if (fiyat !== alis || ((dayanim > 1 || azami > 1) && azami !== dayanim)) tamir[n] = [alis, dayanim]; // alış fiyatı satış fiyatını da belirler: her fark yazılır
  }
  // Drop Editor'de alış fiyatı değiştirilen eşyalar (ITEM_EDITOR_YEDEK): client tabloları eski fiyatı bilir, gerçek fiyat buradan okunur.
  const fiyat: Record<string, number> = {};
  for (const r of sqlSorgu("IF OBJECT_ID('ITEM_EDITOR_YEDEK') IS NOT NULL SELECT i.Num, CAST(i.BuyPrice AS bigint) FROM ITEM i JOIN ITEM_EDITOR_YEDEK y ON y.Num = i.Num")) fiyat[r[0]] = Number(r[1]);
  fs.writeFileSync(path.join(hedef, 'ek.json'), JSON.stringify({ alanlar: ALANLAR, unique, buyulu, nadir, uretim, yukseltmeTuru, yukselt,ek, deger, tamFiyat, satisNpc, tamir, fiyat, alis, ad, duzenlenen: editor.duzenlenen, yeni: Object.fromEntries(editor.yeni) }));
  console.log(`${Object.keys(ek).length} eşyada ek bilgi, ${unique.length} unique eşya, ${Object.keys(deger).length} +N eşyada gerçek değer, ${Object.keys(tamir).length} eşyada tamir değeri, ${Object.keys(ad).length} eşyada sunucu adı, ${Object.keys(editor.duzenlenen).length} düzenlenen, ${editor.yeni.size} yeni -> ${path.join(hedef, 'ek.json')}`);
  return 0;
}

if (process.argv[1]?.endsWith('esya-ek.ts')) { try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); } }
