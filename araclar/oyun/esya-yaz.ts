// Item Editor veri tarafı, YAZMA (client/vite.esya.ts çağırır). Değişiklikler önce bekleyen dosyasında birikir; "Uygula" hepsini TEK veritabanı işleminde yazar
// (ya hep ya hiç), yedek alır, geçmişe ekler. Yeni eşya = var olan bir eşyanın yeni numarayla kopyası. ek.json'u yenilemek çağıranın işidir; sunucu +reloaddrops ile yükler.
// SQL'e yalnız denetlenmiş sütun adları, tam sayılar ve onaltılık (hex) yazılmış metinler girer.
// Yedekler: ITEM_EDITOR_TAM_YEDEK (değiştirilen satırın İLK hâli), ITEM_EDITOR_YEDEK / ITEM_EDITOR_SATIS_YEDEK (fiyat; Drop Editor ile ortak), ITEM_EDITOR_YENI (editörün açtığı numaralar).
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { sqlSorguAsync } from '../tarama/sql.ts';
import { FIYAT_AZAMI, gecmisSatirlari, satisHesapla } from './ganimet-duzenle.ts';
import { adKoku, ayrinti, bolumle, katalog, katalogSifirla, sutunAdlari, type Ayrinti } from './esya-duzenle.ts';

// Ortam değişkenleri yalnız test için: kullanıcının bekleyenine ve geçmişine yazılmasın.
export const ayar = {
  bekleyen: process.env.KE_ESYA_BEKLEYEN || path.join(DEPO_KOKU, 'esya-duzenlemeleri', 'bekleyen.json'),
  gecmis: process.env.KE_ESYA_GECMIS || path.join(DEPO_KOKU, 'esya-duzenlemeleri', 'gecmis.jsonl'),
};

export type Deger = number | string | null;
export interface Degisim { once: Deger; sonra: Deger }
type Alanlar = Record<string, Degisim>;
export interface Bekleyen {
  /** numara → sütun → değişim */ degisiklik: Record<string, Alanlar>;
  /** yeni numara → kopyalanan eşya ve ondan farkı */ yeni: Record<string, { kaynak: number; alanlar: Alanlar }>;
  /** editörün açtığı eşyalardan silinecekler (kopyayı geri alma) */ silinecek: number[];
}
/** alanlar: 'silme'de satırın tamamı (once = kaynağın değeri). */
export interface Oge { esya: number; ad: string; tur: 'degisiklik' | 'yeni' | 'silme'; kaynak?: number; alanlar: Alanlar }
export interface Kayit { no: string; zaman: string; ogeler: Oge[] }

/** Num anahtardır; diğer üçünü sunucu kodu hiç okumaz. */
export const SALT_OKUNUR = ['Num', 'ItemPlusID', 'ItemAlteration', 'maceac'];
/** Yanlış değer eşyayı bozar (yükseltme/takı kuralları, çantadaki adetler, dayanım, kullanma büyüsü, takılı eşya): açık onay istenir. */
export const RISKLI = ['Kind', 'Slot', 'ItemType', 'byGrade', 'ItemClass', 'Countable', 'Duration', 'Effect1', 'Effect2', 'Race', 'Class'];
/** Bunlar değişince istemcinin örs/oyuncu kural dosyaları da yeniden üretilmeli (araclar/sunucu/oyuncu-disa-aktar.ps1). */
const KURAL_SUTUNLARI = ['Kind', 'Slot', 'ItemType', 'byGrade', 'ItemClass', 'StrB', 'StaB', 'DexB', 'IntelB', 'ChaB', 'MaxHpB', 'MaxMpB']; // son yedisi: bonuslu eşyaya enchant basılmaz
const FIYAT_SUTUNLARI = ['BuyPrice', 'SellPrice', 'SellNpcType', 'SellNpcPrice'];
const ARTI_SONU = /\s*\(\s*\+\s*\d+\s*\)/;

const hata = (kod: number, mesaj: string) => Object.assign(new Error(mesaj), { kod });

// ---- Değer denetimi ----
export interface Sutun { ad: string; tip: string; uzunluk: number }
const metinMi = (s: Sutun) => s.tip === 'varchar';
/** Sunucunun işaretsiz okuduğu smallint sütunlar (ItemTableSet.h): eksi değer taşar. */
const ISARETSIZ = ['Damage', 'minDamage', 'maxDamage', 'Delay', 'Range', 'Weight', 'Duration', 'DaggerAc', 'JamadarAc', 'SwordAc', 'ClubAc', 'AxeAc', 'SpearAc', 'BowAc', 'ItemClass', 'Bound'];
const SINIR: Record<string, [number, number]> = { Countable: [0, 2], SellNpcType: [0, 1], DropNotice: [0, 1], UpgradeNotice: [0, 1], byGrade: [0, 255], BuyPrice: [0, FIYAT_AZAMI], SellNpcPrice: [0, FIYAT_AZAMI], NPbuyPrice: [0, FIYAT_AZAMI] };
const sinir = (s: Sutun): [number, number] => SINIR[s.ad] ?? (s.tip === 'tinyint' ? [0, 255] : s.tip === 'smallint' ? [ISARETSIZ.includes(s.ad) ? 0 : -32768, 32767] : [0, 2_147_483_647]);

// Veritabanı metni Windows-1252'dir (SQL_Latin1_General_CP1): ş ğ ı İ saklanamaz.
const COZUCU = new TextDecoder('windows-1252');
const BAYT = new Map(Array.from({ length: 256 }, (_, b) => [COZUCU.decode(Uint8Array.of(b)), b] as const));
const baytlar = (m: string): number[] => [...m].map((h) => {
  const b = BAYT.get(h);
  if (b === undefined) throw hata(400, `"${h}" harfi veritabanında saklanamaz (ş ğ ı İ gibi harfler yazılamaz)`);
  return b;
});

/** Formdan gelen yazı → sütunun değeri. */
export function degerOku(s: Sutun, yazi: unknown): Deger {
  if (typeof yazi !== 'string' && typeof yazi !== 'number') throw hata(400, `${s.ad}: değer yok`);
  const y = String(yazi);
  if (metinMi(s)) {
    const m = y.trim();
    if (s.ad === 'strName' && !m) throw hata(400, 'Ad boş olamaz');
    if (m.length > s.uzunluk) throw hata(400, `${s.ad}: en çok ${s.uzunluk} harf`);
    if ((s.ad === 'strName' ? /[\u0000-\u001f]/ : /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/).test(m)) throw hata(400, `${s.ad}: denetim karakteri yazılamaz`);
    baytlar(m);
    return m;
  }
  const [enAz, enCok] = sinir(s), n = Number(y);
  if (!/^\s*-?\d+\s*$/.test(y) || n < enAz || n > enCok) throw hata(400, `${s.ad}: ${enAz} ile ${enCok} arası tam sayı olmalı`);
  return n;
}

export function sqlDeger(s: Sutun, v: Deger): string {
  if (v === null) return 'NULL';
  if (metinMi(s)) return v === '' ? "''" : `CAST(0x${Buffer.from(baytlar(String(v))).toString('hex')} AS varchar(${s.uzunluk}))`;
  if (!Number.isInteger(v)) throw hata(400, `${s.ad}: sayı bozuk`); // geri almada değer diskteki dosyadan gelir
  return String(v);
}

function noDenetle(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 2_147_483_647) throw hata(400, 'Eşya numarası geçersiz');
  return n;
}

// ---- Veritabanı okuma ----
let sutunBellegi: Sutun[] | null = null;
export async function sutunlar(): Promise<Sutun[]> {
  return (sutunBellegi ??= (await sqlSorguAsync("SELECT c.name, t.name, c.max_length FROM sys.columns c JOIN sys.types t ON t.user_type_id = c.user_type_id WHERE c.object_id = OBJECT_ID('ITEM') ORDER BY c.column_id"))
    .map(([ad, tip, uzunluk]) => ({ ad, tip, uzunluk: Number(uzunluk) })));
}
const sutunBul = (l: Sutun[], ad: string): Sutun => {
  const s = l.find((x) => x.ad === ad);
  if (!s) throw hata(400, `${ad}: böyle bir sütun yok`);
  return s;
};

export type Satir = Record<string, Deger>;
const YOK = '~';
/** Satırlar TAM değerleriyle (metin baytı baytına, NULL ayrı): numara → sütun → değer. Olmayan numara sonuçta yer almaz. */
async function satirOku(nolar: number[], l: Sutun[]): Promise<Map<number, Satir>> {
  const secim = l.map((s) => (metinMi(s) ? `ISNULL(CONVERT(varchar(1100), CONVERT(varbinary(512), [${s.ad}]), 2), '${YOK}')` : `ISNULL(CAST([${s.ad}] AS varchar(20)), '${YOK}')`)).join(', ');
  const sonuc = new Map<number, Satir>(), hepsi = [...new Set(nolar)].map(noDenetle);
  for (let i = 0; i < hepsi.length; i += 500) {
    for (const r of await sqlSorguAsync(`SELECT Num, ${secim} FROM ITEM WHERE Num IN (${hepsi.slice(i, i + 500).join(',')})`)) {
      sonuc.set(Number(r[0]), Object.fromEntries(l.map((s, k) => { const h = r[k + 1] ?? ''; return [s.ad, h === YOK ? null : metinMi(s) ? COZUCU.decode(Buffer.from(h, 'hex')) : Number(h)]; })));
    }
  }
  return sonuc;
}
const aileNolari = async (no: number): Promise<number[]> => (await sqlSorguAsync(`SELECT Num FROM ITEM WHERE Num / 1000 = ${Math.floor(noDenetle(no) / 1000)} ORDER BY Num`)).map((r) => Number(r[0]));
const tabloVar = async (ad: string) => (await sqlSorguAsync(`SELECT 1 WHERE OBJECT_ID('${ad}') IS NOT NULL`)).length > 0;
const editorNumaralari = async (): Promise<Set<number>> => new Set((await tabloVar('ITEM_EDITOR_YENI')) ? (await sqlSorguAsync('SELECT Num FROM ITEM_EDITOR_YENI')).map((r) => Number(r[0])) : []);

// ---- Bekleyen dosyası ----
const BOS = (): Bekleyen => ({ degisiklik: {}, yeni: {}, silinecek: [] });
/** Dosya yoksa boş; bozuksa hata (üstüne yazılmasın). */
export function bekleyenOku(): Bekleyen {
  try { return { ...BOS(), ...JSON.parse(fs.readFileSync(ayar.bekleyen, 'utf8')) as Partial<Bekleyen> }; } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return BOS(); throw e; }
}
function bekleyenYaz(b: Bekleyen): void {
  fs.mkdirSync(path.dirname(ayar.bekleyen), { recursive: true });
  fs.writeFileSync(`${ayar.bekleyen}.tmp`, JSON.stringify(b, null, 1), 'utf8');
  fs.renameSync(`${ayar.bekleyen}.tmp`, ayar.bekleyen);
}
const bekleyenNolar = (b: Bekleyen): number[] => [...new Set([...Object.keys(b.degisiklik), ...Object.keys(b.yeni), ...b.silinecek.map(String)])].map(Number);
const uygulanmis = (taban: Satir, alanlar: Alanlar): Satir => ({ ...taban, ...Object.fromEntries(Object.entries(alanlar).map(([k, d]) => [k, d.sonra])) });

// ---- Coin açığı ----
/** Mağazada (NP dükkânı 249000 hariç) satılan eşyada satış alıştan yüksek olursa al-sat ile sınırsız coin üretilir. */
async function coinDenetle(sonuclar: { no: number; satir: Satir }[]): Promise<void> {
  const kotu = sonuclar.map(({ no, satir }) => {
    const n = (a: string) => Number(satir[a] ?? 0), f = satisHesapla(n('BuyPrice'), n('SellPrice'), n('SellNpcType'), n('SellNpcPrice'));
    return { no, alis: f.alis, satis: f.satis, sayilmaz: n('Countable') === 2 };
  }).filter((x) => !x.sayilmaz && x.satis > x.alis);
  if (!kotu.length) return;
  const satilan = new Set((await sqlSorguAsync(`SELECT ${Array.from({ length: 24 }, (_, i) => `Item${i + 1}`).join(', ')} FROM ITEM_SELLTABLE WHERE ISNULL(iSellingGroup, 0) <> 249000`)).flatMap((r) => r.map(Number)));
  const x = kotu.find((k) => satilan.has(k.no));
  if (x) throw hata(400, `${x.no} mağazada satılıyor: satış fiyatı (${x.satis.toLocaleString('tr-TR')}) alıştan (${x.alis.toLocaleString('tr-TR')}) yüksek olamaz, al-sat ile sınırsız coin üretilir.`);
}

// ---- Değiştirme ----
const ikonVar = (id: Deger) => Number(id) === 0 || fs.existsSync(path.join(CIKTI_DIZINI, 'web', 'esya', 'ikon', `${Number(id)}.png`));

/** Bir eşyanın (ya da ailesinin) sütunlarını bekleyenlere yazar; veritabanındaki değere dönen sütun bekleyenden düşer. Dönen sayı: etkilenen eşya. */
export async function degistir(noG: unknown, alanlarG: unknown, aileG: unknown, riskOnayG: unknown): Promise<number> {
  const no = noDenetle(noG), l = await sutunlar(), aile = aileG === true;
  if (!alanlarG || typeof alanlarG !== 'object' || Array.isArray(alanlarG)) throw hata(400, 'Değişecek alan yok');
  const istek = Object.entries(alanlarG as Record<string, unknown>).map(([ad, yazi]) => {
    const s = sutunBul(l, ad);
    if (SALT_OKUNUR.includes(ad)) throw hata(400, `${ad} değiştirilemez`);
    const v = degerOku(s, yazi);
    if (ad === 'ItemIconID1' && !ikonVar(v)) throw hata(400, `${v}: bu numarada simge dosyası yok`);
    return [ad, v] as const;
  });
  if (!istek.length) throw hata(400, 'Değişecek alan yok');
  const riskli = istek.map(([a]) => a).filter((a) => RISKLI.includes(a));
  if (riskli.length && riskOnayG !== true) throw hata(400, `Riskli alan (${riskli.join(', ')}) onay istiyor`);

  const b = bekleyenOku();
  const hedefler = aile ? [...new Set([...(await aileNolari(no)), ...Object.keys(b.yeni).map(Number).filter((n) => Math.floor(n / 1000) === Math.floor(no / 1000))])] : [no];
  const satirlar = await satirOku([...hedefler, ...hedefler.flatMap((n) => (b.yeni[n] ? [b.yeni[n].kaynak] : []))], l);
  const sonuclar: { no: number; satir: Satir }[] = [];
  for (const n of hedefler) {
    if (b.silinecek.includes(n)) throw hata(409, `${n} silinmeyi bekliyor: önce o bekleyeni geri çekin`);
    const yeni = b.yeni[n], taban = satirlar.get(yeni ? yeni.kaynak : n);
    if (!taban) throw hata(404, `${yeni ? yeni.kaynak : n}: eşya tablosunda yok`);
    const alanlar: Alanlar = { ...(yeni ? yeni.alanlar : b.degisiklik[n]) };
    const simdiki = uygulanmis(taban, alanlar);
    for (const [ad, istenen] of istek) {
      // aileye ad verilirken her üye kendi "(+N)" ekini korur
      const v = ad === 'strName' && aile ? degerOku(sutunBul(l, ad), adKoku(String(istenen)) + (ARTI_SONU.exec(String(simdiki.strName))?.[0] ?? '')) : istenen;
      if (v === taban[ad]) delete alanlar[ad]; else alanlar[ad] = { once: taban[ad], sonra: v };
    }
    if (yeni) yeni.alanlar = alanlar;
    else if (Object.keys(alanlar).length) b.degisiklik[n] = alanlar;
    else delete b.degisiklik[n];
    if (!yeni && istek.some(([a]) => FIYAT_SUTUNLARI.includes(a))) sonuclar.push({ no: n, satir: uygulanmis(taban, alanlar) });
  }
  await coinDenetle(sonuclar);
  bekleyenYaz(b);
  return hedefler.length;
}

/** Bekleyeni geri çeker (numara verilmezse hepsini). */
export function vazgec(noG?: unknown): void {
  if (noG === undefined || noG === null) return bekleyenYaz(BOS());
  const no = noDenetle(noG), b = bekleyenOku();
  delete b.degisiklik[no]; delete b.yeni[no]; b.silinecek = b.silinecek.filter((n) => n !== no);
  bekleyenYaz(b);
}

// ---- Yeni eşya (kopya) ----
/** Client tablosundaki numaralar: sunucuda olmasa da oraya yeni eşya açılmaz. */
function istemciNumaralari(): Set<number> {
  try { return new Set((JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'esya', 'tum.json'), 'utf8')) as { no: number }[]).map((e) => e.no)); } catch { throw hata(500, 'tum.json okunamadı: araclar klasöründe "npm run tum-esyalar"'); }
}
/** Yeni numara kuralları (bugger, sunucu kodundan): 9 hane (altı drop'ta grup kodudur) ve kaynağın ilk 3 hanesi (900000001+ takas edilemez aralığı korunur). */
export const numaraGecerli = (yeni: number, kaynak: number): boolean => Number.isInteger(yeni) && yeni >= 100_000_000 && yeni <= 999_999_999 && Math.floor(yeni / 1e6) === Math.floor(kaynak / 1e6);

async function doluNumaralar(kaynak: number, b: Bekleyen): Promise<Set<number>> {
  const blok = Math.floor(kaynak / 1e6);
  return new Set([
    ...(await sqlSorguAsync(`SELECT Num FROM ITEM WHERE Num / 1000000 = ${blok}`)).map((r) => Number(r[0])),
    ...[...istemciNumaralari(), ...Object.keys(b.yeni).map(Number)].filter((n) => Math.floor(n / 1e6) === blok),
  ]);
}
/** Kaynaktan sonraki ilk BOŞ aile (Num/1000), blok sonunda başa sarar. */
export function bosAile(kaynak: number, dolu: Set<number>): number {
  const aileler = new Set([...dolu].map((n) => Math.floor(n / 1000))), bas = Math.floor(kaynak / 1e6) * 1000;
  for (let i = 1; i < 1000; i++) {
    const f = bas + ((Math.floor(kaynak / 1000) - bas + i) % 1000);
    if (!aileler.has(f)) return f;
  }
  throw hata(409, 'Bu numara bloğunda boş yer yok');
}

/** Kopyalanabilir mi? Kullanma etkisi MAGIC tablosunda numarayla bağlı olan eşyanın (iksir, parşömen, ok…) kopyası çalışmaz. */
async function kopyaDenetle(kaynak: number): Promise<void> {
  if (!numaraGecerli(kaynak, kaynak) || kaynak === 900_000_000) throw hata(400, `${kaynak} kopyalanamaz (özel kayıt)`);
  if ((await sqlSorguAsync(`SELECT TOP 1 1 FROM MAGIC WHERE UseItem = ${kaynak}`)).length) throw hata(400, `${kaynak} kopyalanamaz: kullanma etkisi numarasına bağlı (iksir, parşömen gibi), kopyası çalışmaz`);
}

export async function numaraOner(kaynakG: unknown): Promise<number> {
  const kaynak = noDenetle(kaynakG);
  await kopyaDenetle(kaynak);
  return bosAile(kaynak, await doluNumaralar(kaynak, bekleyenOku())) * 1000 + (kaynak % 1000);
}

/** Kopyayı bekleyenlere ekler. aile: kaynağın bütün ailesi yeni bir aileye (son 3 hane aynı). ad verilirse her kopyada kendi "(+N)" eki korunur. */
export async function yeniEsya(kaynakG: unknown, noG: unknown, adG: unknown, aileG: unknown): Promise<number[]> {
  const kaynak = noDenetle(kaynakG), l = await sutunlar(), ailece = aileG === true;
  await kopyaDenetle(kaynak);
  const b = bekleyenOku(), dolu = await doluNumaralar(kaynak, b);
  const kaynaklar = ailece ? await aileNolari(kaynak) : [kaynak];
  const satirlar = await satirOku(kaynaklar, l);
  if (!satirlar.size || (!ailece && !satirlar.has(kaynak))) throw hata(404, `${kaynak}: eşya tablosunda yok`);
  const elle = noG === undefined || noG === null || noG === '' ? 0 : noDenetle(noG);
  if (elle && ailece) throw hata(400, 'Aile kopyasında numara otomatik verilir');
  const aile = elle ? 0 : bosAile(kaynak, dolu);
  const ad = typeof adG === 'string' && adG.trim() ? adG.trim() : '';
  const acilan: number[] = [];
  for (const k of kaynaklar) {
    const satir = satirlar.get(k);
    if (!satir) continue;
    const n = elle || aile * 1000 + (k % 1000);
    if (!numaraGecerli(n, k)) throw hata(400, `${n}: numara 9 haneli olmalı ve ${Math.floor(k / 1e6)} ile başlamalı`);
    if (dolu.has(n)) throw hata(409, `${n} numarası dolu`);
    const alanlar: Alanlar = {};
    if (ad) {
      const v = degerOku(sutunBul(l, 'strName'), ailece ? adKoku(ad) + (ARTI_SONU.exec(String(satir.strName))?.[0] ?? '') : ad);
      if (v !== satir.strName) alanlar.strName = { once: satir.strName, sonra: v };
    }
    b.yeni[n] = { kaynak: k, alanlar };
    acilan.push(n);
  }
  bekleyenYaz(b);
  return acilan;
}

// ---- Okuma: bekleyenlerle ----
export interface BekleyenSatiri { no: number; ad: string; tur: Oge['tur']; kaynak?: number; alanlar: [string, Deger, Deger][] }
export async function bekleyenOzet(): Promise<{ ogeler: BekleyenSatiri[]; kuralDosyasi: boolean }> {
  const b = bekleyenOku(), k = bekleyenNolar(b).length ? (await katalog()).kalemler : null;
  const ad = (no: number, alanlar: Alanlar) => (typeof alanlar.strName?.sonra === 'string' ? alanlar.strName.sonra : (k?.get(no)?.gorunen ?? String(no)));
  const liste = (a: Alanlar): [string, Deger, Deger][] => Object.entries(a).map(([s, d]) => [s, d.once, d.sonra]);
  const ogeler: BekleyenSatiri[] = [
    ...Object.entries(b.degisiklik).map(([n, a]) => ({ no: Number(n), ad: ad(Number(n), a), tur: 'degisiklik' as const, alanlar: liste(a) })),
    ...Object.entries(b.yeni).map(([n, y]) => ({ no: Number(n), ad: ad(y.kaynak, y.alanlar), tur: 'yeni' as const, kaynak: y.kaynak, alanlar: liste(y.alanlar) })),
    ...b.silinecek.map((n) => ({ no: n, ad: ad(n, {}), tur: 'silme' as const, alanlar: [] })),
  ];
  return { ogeler, kuralDosyasi: ogeler.some((o) => o.alanlar.some(([s]) => KURAL_SUTUNLARI.includes(s))) };
}

export interface EsyaSayfasi extends Ayrinti { durum: '' | 'yeni' | 'silme'; kaynak?: number; bekleyen: Record<string, Deger>; saltOkunur: string[]; riskli: string[] }
/** Eşya penceresi: veritabanındaki alanlar + bekleyen yeni değerler. Henüz uygulanmamış kopyada kaynağın alanları gösterilir. */
export async function esyaSayfasi(noG: unknown): Promise<EsyaSayfasi> {
  const no = noDenetle(noG), b = bekleyenOku(), yeni = b.yeni[no];
  const alanlar = yeni ? yeni.alanlar : (b.degisiklik[no] ?? {});
  const ortak = { bekleyen: Object.fromEntries(Object.entries(alanlar).map(([s, d]) => [s, d.sonra])), saltOkunur: SALT_OKUNUR, riskli: RISKLI };
  if (!yeni) return { ...(await ayrinti(no)), durum: b.silinecek.includes(no) ? 'silme' : '', ...ortak };
  const kaynak = await ayrinti(yeni.kaynak);
  const satir = (await sutunAdlari()).map((ad): [string, string] => [ad, ad === 'Num' ? String(no) : (kaynak.bolumler.flatMap((x) => x.alanlar).find(([a]) => a === ad)?.[1] ?? '')]);
  return { no, ...bolumle(satir), elde: false, durum: 'yeni', kaynak: yeni.kaynak, ...ortak };
}

// ---- Uygula ----
const kayitNo = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
const YEDEK_TABLOLARI = `IF OBJECT_ID('ITEM_EDITOR_TAM_YEDEK') IS NULL SELECT * INTO ITEM_EDITOR_TAM_YEDEK FROM ITEM WHERE 1 = 0;
IF OBJECT_ID('ITEM_EDITOR_YEDEK') IS NULL CREATE TABLE ITEM_EDITOR_YEDEK (Num int NOT NULL PRIMARY KEY, BuyPrice int NULL);
IF OBJECT_ID('ITEM_EDITOR_SATIS_YEDEK') IS NULL CREATE TABLE ITEM_EDITOR_SATIS_YEDEK (Num int NOT NULL PRIMARY KEY, SellNpcType tinyint NULL, SellNpcPrice int NULL);
IF OBJECT_ID('ITEM_EDITOR_YENI') IS NULL CREATE TABLE ITEM_EDITOR_YENI (Num int NOT NULL PRIMARY KEY, Kaynak int NOT NULL, Zaman datetime NOT NULL DEFAULT GETDATE());`;
const TEK_SATIR = "IF @@ROWCOUNT <> 1 THROW 50001, 'beklenen satir degismedi', 1;";

/** Bekleyen her şeyi tek işlemde yazar. Veritabanı o arada başka yerden değişmişse hiçbir şey yazmaz (409). */
export async function uygula(): Promise<{ kayit: Kayit; kuralDosyasi: boolean }> {
  const b = bekleyenOku();
  if (!bekleyenNolar(b).length) throw hata(409, 'Uygulanacak bekleyen değişiklik yok.');
  const l = await sutunlar(), editorun = await editorNumaralari();
  const satirlar = await satirOku([...bekleyenNolar(b), ...Object.values(b.yeni).map((y) => y.kaynak)], l);
  const adi = (s: Satir | undefined, n: number) => String(s?.strName ?? n);
  const ogeler: Oge[] = [], sql: string[] = [], fiyatlar: { no: number; satir: Satir }[] = [];
  const ata = (n: number, alanlar: Alanlar) => `UPDATE ITEM SET ${Object.entries(alanlar).map(([ad, d]) => `[${sutunBul(l, ad).ad}] = ${sqlDeger(sutunBul(l, ad), d.sonra)}`).join(', ')} WHERE Num = ${n};\n${TEK_SATIR}`;
  const yedekle = (tablo: string, secim: string, n: number) => `IF NOT EXISTS (SELECT 1 FROM ${tablo} WHERE Num = ${n}) AND NOT EXISTS (SELECT 1 FROM ITEM_EDITOR_YENI WHERE Num = ${n}) INSERT INTO ${tablo} SELECT ${secim} FROM ITEM WHERE Num = ${n};`;

  // Önce kopyalar: kaynağı da aynı anda değişiyorsa kopya, ekranda görülen (eski) değerlerle açılır.
  const adlar = l.map((s) => `[${s.ad}]`).join(', ');
  for (const [no, y] of Object.entries(b.yeni)) {
    const n = noDenetle(no), k = satirlar.get(noDenetle(y.kaynak));
    if (!k) throw hata(409, `${y.kaynak}: kopyalanacak eşya artık yok`);
    if (satirlar.has(n)) throw hata(409, `${n} numarası o arada dolmuş; bu bekleyeni geri çekin`);
    sql.push(`IF EXISTS (SELECT 1 FROM ITEM WHERE Num = ${n}) THROW 50002, 'numara dolu', 1;`,
      `INSERT INTO ITEM (${adlar}) SELECT ${l.map((s) => (s.ad === 'Num' ? String(n) : `[${s.ad}]`)).join(', ')} FROM ITEM WHERE Num = ${y.kaynak};\n${TEK_SATIR}`,
      `INSERT INTO ITEM_EDITOR_YENI (Num, Kaynak) VALUES (${n}, ${y.kaynak});`);
    if (Object.keys(y.alanlar).length) sql.push(ata(n, y.alanlar));
    ogeler.push({ esya: n, ad: adi(uygulanmis(k, y.alanlar), n), tur: 'yeni', kaynak: y.kaynak, alanlar: y.alanlar });
  }
  for (const [no, alanlar] of Object.entries(b.degisiklik)) {
    const n = noDenetle(no), s = satirlar.get(n);
    if (!s) throw hata(409, `${n}: eşya tablosunda artık yok; bekleyeni geri çekin`);
    for (const [ad, d] of Object.entries(alanlar)) if (s[ad] !== d.once) throw hata(409, `${n} ${ad}: veritabanındaki değer siz düzenledikten sonra değişmiş (${s[ad]}); bu eşyanın bekleyenini geri çekip yeniden yapın`);
    sql.push(yedekle('ITEM_EDITOR_TAM_YEDEK', '*', n));
    if ('BuyPrice' in alanlar) sql.push(yedekle('ITEM_EDITOR_YEDEK', 'Num, BuyPrice', n));
    if ('SellNpcType' in alanlar || 'SellNpcPrice' in alanlar) sql.push(yedekle('ITEM_EDITOR_SATIS_YEDEK', 'Num, SellNpcType, SellNpcPrice', n));
    sql.push(ata(n, alanlar));
    if (FIYAT_SUTUNLARI.some((a) => a in alanlar)) fiyatlar.push({ no: n, satir: uygulanmis(s, alanlar) });
    ogeler.push({ esya: n, ad: adi(uygulanmis(s, alanlar), n), tur: 'degisiklik', alanlar });
  }
  if (b.silinecek.length) {
    const kaynaklari = new Map((await tabloVar('ITEM_EDITOR_YENI') ? await sqlSorguAsync('SELECT Num, Kaynak FROM ITEM_EDITOR_YENI') : []).map((r) => [Number(r[0]), Number(r[1])]));
    const kaynakSatirlari = await satirOku(b.silinecek.flatMap((n) => (kaynaklari.has(n) ? [kaynaklari.get(n)!] : [])), l);
    for (const no of b.silinecek) {
      const n = noDenetle(no), s = satirlar.get(n), kaynak = kaynaklari.get(n);
      if (!editorun.has(n) || !s || !kaynak) throw hata(409, `${n}: yalnız editörün açtığı eşyalar silinir`);
      // geri alınınca birebir dönebilsin diye satırın TAMAMI saklanır (kaynak sonradan değişebilir)
      const k = kaynakSatirlari.get(kaynak) ?? {};
      const alanlar: Alanlar = Object.fromEntries(l.filter((c) => c.ad !== 'Num').map((c) => [c.ad, { once: k[c.ad] ?? null, sonra: s[c.ad] }]));
      sql.push(`DELETE FROM ITEM WHERE Num = ${n} AND EXISTS (SELECT 1 FROM ITEM_EDITOR_YENI WHERE Num = ${n});\n${TEK_SATIR}`, `DELETE FROM ITEM_EDITOR_YENI WHERE Num = ${n};`);
      ogeler.push({ esya: n, ad: adi(s, n), tur: 'silme', kaynak, alanlar });
    }
  }
  await coinDenetle(fiyatlar);

  const kayit: Kayit = { no: kayitNo(), zaman: new Date().toISOString(), ogeler };
  // Önce geçmişe (eski değerler kaybolmasın), sonra veritabanına; veritabanı hata verirse geçmiş satırı geri alınır.
  fs.mkdirSync(path.dirname(ayar.gecmis), { recursive: true });
  const boy = fs.existsSync(ayar.gecmis) ? fs.statSync(ayar.gecmis).size : 0;
  fs.appendFileSync(ayar.gecmis, JSON.stringify(kayit) + '\n', 'utf8');
  try {
    await sqlSorguAsync(`${YEDEK_TABLOLARI}\nGO\nSET NOCOUNT ON; SET XACT_ABORT ON;\nBEGIN TRAN;\n${sql.join('\n')}\nCOMMIT;`);
  } catch (e) { fs.truncateSync(ayar.gecmis, boy); throw e; }
  bekleyenYaz(BOS());
  katalogSifirla();
  return { kayit, kuralDosyasi: ogeler.some((o) => o.tur !== 'silme' && Object.keys(o.alanlar).some((s) => KURAL_SUTUNLARI.includes(s))) };
}

// ---- Geçmiş ----
/** En yeni üstte; okunamayan satır sayısı ayrıca. */
export function gecmisOku(adet = 200): { kayitlar: Kayit[]; bozuk: number } {
  const { kayitlar, bozuk } = gecmisSatirlari<Kayit>(ayar.gecmis);
  return { kayitlar: kayitlar.reverse().slice(0, adet), bozuk };
}

/** Bir "Uygula" kaydının tersini BEKLEYENLERE ekler; yazılması için yine Uygula gerekir. */
export async function geriAl(noG: unknown): Promise<number> {
  const kayit = gecmisSatirlari<Kayit>(ayar.gecmis).kayitlar.find((k) => k.no === noG);
  if (!kayit) throw hata(404, 'Geçmiş kaydı bulunamadı');
  const l = await sutunlar(), b = bekleyenOku();
  const satirlar = await satirOku(kayit.ogeler.flatMap((o) => (o.tur === 'silme' ? [o.esya, noDenetle(o.kaynak)] : [o.esya])), l);
  const bekleyende = new Set(bekleyenNolar(b));
  for (const o of kayit.ogeler) {
    const n = noDenetle(o.esya), s = satirlar.get(n);
    if (bekleyende.has(n)) throw hata(409, `${n}: bu eşyada bekleyen değişiklik var; önce uygulayın ya da geri çekin`);
    if (o.tur === 'silme') {
      if (s) throw hata(409, `${n} numarası yeniden kullanılmış`);
      const kaynak = noDenetle(o.kaynak), k = satirlar.get(kaynak);
      if (!k) throw hata(409, `${kaynak}: kopyalanacak eşya artık yok`);
      b.yeni[n] = { kaynak, alanlar: Object.fromEntries(Object.entries(o.alanlar).filter(([ad, d]) => d.sonra !== k[sutunBul(l, ad).ad]).map(([ad, d]) => [ad, { once: k[ad], sonra: d.sonra }])) };
      continue;
    }
    if (!s || Object.entries(o.alanlar).some(([ad, d]) => s[ad] !== d.sonra)) throw hata(409, `${n}: bu kayıttan sonra yeniden değişmiş; önce daha yeni değişikliği geri alın`);
    if (o.tur === 'yeni') b.silinecek.push(n);
    else b.degisiklik[n] = Object.fromEntries(Object.entries(o.alanlar).map(([ad, d]) => [sutunBul(l, ad).ad, { once: d.sonra, sonra: d.once }]));
  }
  bekleyenYaz(b);
  return kayit.ogeler.length;
}
