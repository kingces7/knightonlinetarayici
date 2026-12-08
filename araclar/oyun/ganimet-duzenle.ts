// Ganimet düzenleyicisinin veri tarafı (client/vite.ganimet.ts çağırır): K_MONSTER_ITEM, ZAR_DUSUSU, MAKE_ITEM_GROUP ve eşya alış fiyatı (ITEM.BuyPrice) ile sabit satış fiyatı (ITEM.SellNpcType/SellNpcPrice) okuma/yazma, geçmiş, geri alma, CSV.
// Yalnız bunlara yazar. SQL'e yalnız denetlenmiş TAM SAYILAR girer; arama metni bellekte eşleştirilir, grup adları JSON dosyasında tutulur ([Desc] sütunu varchar: Türkçe harfleri bozar).
// Geri alma kaynağı geçmiş dosyasıdır (her değişikliğin önceki/sonraki hâli). *_EDITOR_YEDEK tabloları yalnız İLK yazmadan önceki hâli tutar ve yenilenmez.
// shortcut: sqlcmd eşzamanlı çalışır (ilk eşya yüklemesi ~1 sn geliştirme sunucusunu bekletir); sorun olursa asenkron yapılır.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorgu, sqlSorguAsync } from '../tarama/sql.ts';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { ALANLAR } from './esya-ek.ts';

export const YUVA = 12, ZAR_ODUL = 8, ZAR_AZAMI = 8, GRUP_SINIRI = 100_000_000, GRUP_ESYA = 200, YENI_GRUP_BAS = 20000;
/** Bizim eklediğimiz canavarların numarası buradan başlar (araclar/sunucu/*-boss.sql); özgün veride en büyük numara 32564. */
const OZEL_CANAVAR_BAS = 32600;
/** Eşya grubu: ad (JSON'da) ve içerik (yinelenen numara = o eşyanın payı artar). */
export interface Grup { ad: string; icerik: number[] }
export interface Yuva { no: number; oran: number }
/** Bir canavarın zar düşüşlerinden biri; sira = ZAR_DUSUSU.sSira (sunucu sayacı canavar + sira başına). */
export interface Zar { sira: number; esik: number; oran: number; esyalar: number[] }
export interface Esya { no: number; ad: string; simge: string; tur: number; arti: number; bilgi: string; uyari: string[] }
/** tur 'zar': once/sonra canavarın bütün zar listesi. Tek zarlı dönemden kalan kayıtlarda tek nesne ya da null'dur (zarNormal). */
export interface Kayit { no: string; zaman: string; sid: number; sIndex: number; ad: string; tur: 'dusus' | 'zar' | 'grup' | 'fiyat' | 'satis' | 'coin'; once: Yuva[] | Zar[] | Zar | Grup | number | SatisAlani | null; sonra: Yuva[] | Zar[] | Zar | Grup | number | SatisAlani | null; esya?: number; geriAlinan?: string; onceSatirlar?: Yuva[][] }
// tur 'grup': sid = grup numarası, sIndex = 0, ad = grup adı; once = null grubun yeni açıldığını gösterir.
// tur 'fiyat': esya = eşya numarası, once/sonra = alış fiyatı; sid/ad = fiyatın değiştirildiği canavar sayfası, sIndex = 0.
// tur 'satis': 'fiyat' gibi; once/sonra = ITEM'ın [SellNpcType, SellNpcPrice] sütunlarının ham hâli (geri alma birebir olsun).
export type SatisAlani = [number | null, number | null];
export interface Fiyat { alis: number; satis: number; kural: '' | 'tam' | 'npc' }
export const FIYAT_AZAMI = 2_100_000_000; // oyuncunun taşıyabildiği en çok coin (COIN_MAX)

export function zarNormal(d: unknown): Zar[] {
  const liste = d == null ? [] : Array.isArray(d) ? d : [d];
  return (liste as Partial<Zar>[]).map((z) => ({ sira: z.sira ?? 1, esik: z.esik!, oran: z.oran!, esyalar: z.esyalar! }));
}

// Ortam değişkenleri yalnız tarayıcı testi için: test sunucusu kullanıcının geçmişine ve grup adlarına yazmasın.
export const ayar = {
  gecmis: process.env.KE_GANIMET_GECMIS || path.join(DEPO_KOKU, 'ganimet-duzenlemeleri', 'gecmis.jsonl'),
  grupAdlari: process.env.KE_GANIMET_GRUPLAR || path.join(DEPO_KOKU, 'ganimet-duzenlemeleri', 'grup-adlari.json'),
  ini: process.env.KE_SUNUCU_INI || path.join(DEPO_KOKU, 'oyun-dosyalari', 'derleme', 'calistir', 'GameServer.ini'),
};

const hata = (kod: number, mesaj: string) => Object.assign(new Error(mesaj), { kod });
/** Geçmiş dosyasını okur (en eski üstte); okunamayan satır (ör. birleştirme çakışması işareti) atlanır ve sayılır, düzenleyici kilitlenmez. */
export function gecmisSatirlari<T extends { no: string }>(dosya: string): { kayitlar: T[]; bozuk: number } {
  const kayitlar: T[] = [];
  let bozuk = 0;
  for (const satir of fs.existsSync(dosya) ? fs.readFileSync(dosya, 'utf8').split('\n') : []) {
    if (!satir.trim()) continue;
    try { const k = JSON.parse(satir) as T; if (typeof k?.no !== 'string') throw new Error(); kayitlar.push(k); } catch { bozuk++; }
  }
  if (bozuk) console.warn(`${dosya}: ${bozuk} satır okunamadı, atlandı`);
  return { kayitlar, bozuk };
}
const ayni = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function tam(v: unknown, enAz: number, enCok: number, ad: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < enAz || v > enCok) throw hata(400, `${ad}: ${enAz}–${enCok} arası tam sayı olmalı`);
  return v;
}

// ---- Eşyalar ----
const GIYILEBILIR = new Set([11, 21, 22, 31, 32, 41, 42, 51, 52, 60, 70, 71, 91, 92, 93, 94, 110, 181, 210, 220, 230, 240]);
const TUR_ADI: Record<number, string> = { 1: 'Büyülü', 2: 'Nadir', 4: 'Unique', 5: 'Yükseltme', 11: 'Yükseltme', 12: 'Yükseltme' };

export function esyaUyarilari(no: number, ad: string, kind: number, tur: number): string[] {
  const u: string[] = [];
  const arti = Number(/\(\+(\d+)\)/.exec(ad)?.[1] ?? -1);
  if (GIYILEBILIR.has(kind) && tur !== 4 && no % 10 === 0 && arti < 0) u.push('Beyaz eşya: kural gereği canavardan düşmez (yalnız GM Market)');
  if (arti > 6) u.push('+6 üstü: genel ganimet kuralının dışında');
  return u;
}

function tumJson(): Map<number, { ad: string; simge: string }> {
  try { return new Map((JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'esya', 'tum.json'), 'utf8')) as { no: number; ad: string; simge: string }[]).map((e) => [e.no, e])); } catch { return new Map(); }
}

let katalog: Map<number, Esya> | null = null;
const KATALOG_SORGUSU = `SELECT Num, ISNULL(strName, ''), Kind, ISNULL(ItemType, 0), ISNULL(Damage, 0), ISNULL(Ac, 0), ISNULL(ItemIconID1, 0), ${ALANLAR.map((a) => `ISNULL(${a}, 0)`).join(', ')} FROM ITEM WHERE Num IS NOT NULL ORDER BY Num`;
export const esyaKatalogu = (): Map<number, Esya> => katalog ?? (katalog = katalogKur(sqlSorgu(KATALOG_SORGUSU)));
/** Item Editor: bekletmeden yükler; sonrasında esyaKatalogu() bellekten döner. */
export const esyaKataloguYukle = async (): Promise<Map<number, Esya>> => katalog ?? (katalog = katalogKur(await sqlSorguAsync(KATALOG_SORGUSU)));
/** Eşya değiştirildi (Item Editor): ad ve değerler yeniden okunsun. */
export const esyaKataloguSifirla = (): void => { katalog = null; };
function katalogKur(satirlar: string[][]): Map<number, Esya> {
  const tum = tumJson(), k = new Map<number, Esya>();
  for (const r of satirlar) {
    const no = Number(r[0]), t = tum.get(no), taban = tum.get(no - (no % 1000));
    const ad = r[1].trim() || t?.ad || taban?.ad || `Item ${no}`;
    const kind = Number(r[2]), tur = Number(r[3]);
    const bilgi = [TUR_ADI[tur], Number(r[4]) ? `Hasar ${r[4]}` : '', Number(r[5]) ? `Savunma ${r[5]}` : '',
      ...ALANLAR.map((a, i) => (Number(r[7 + i]) ? `${a.replace(/B$/, '')} ${r[7 + i]}` : ''))].filter(Boolean).join(' · ');
    k.set(no, { no, ad, simge: t?.simge || taban?.simge || (Number(r[6]) ? `ikon/${r[6]}.png` : ''), tur, arti: Number(/\(\+(\d+)\)/.exec(ad)?.[1] ?? 0), bilgi, uyari: esyaUyarilari(no, ad, kind, tur) });
  }
  return k;
}

/** turler: yalnız bu ITEM.ItemType'lar (boş = hepsi). Numarayla arama kesin aramadır, tür süzgecine bakmaz. */
export function esyaAra(aranan: string, arti: number | null, turler: number[], azami = 100): { toplam: number; sonuc: Esya[] } {
  const q = aranan.trim().toLowerCase(), kelimeler = q.split(/\s+/).filter(Boolean);
  if (q.length < 2) return { toplam: 0, sonuc: [] };
  const sayi = /^\d+$/.test(q);
  const bulunan = [...esyaKatalogu().values()].filter((e) => {
    if (arti !== null && e.arti !== arti) return false;
    if (sayi) return String(e.no).startsWith(q);
    if (turler.length && !turler.includes(e.tur)) return false;
    const ad = e.ad.toLowerCase();
    return kelimeler.every((w) => ad.includes(w));
  });
  return { toplam: bulunan.length, sonuc: bulunan.slice(0, azami) };
}

// ---- Gruplar ----
/** satirlar: MAKE_ITEM_GROUP'un bütün sütunları; rastgeleler: MAKE_ITEM_GROUP_RANDOM'dan (GroupNo, ItemID). */
function grupHaritasi(satirlar: string[][], rastgeleler: string[][]): Map<number, number[]> {
  const g = new Map<number, number[]>();
  for (const r of satirlar) g.set(Number(r[1]), r.slice(2).map(Number).filter(Boolean));
  const rastgele = new Map<number, number[]>(); // sunucu kuralı: bu tabloda satırı olan grup oradan seçilir
  for (const [grup, no] of rastgeleler) rastgele.set(Number(grup), [...(rastgele.get(Number(grup)) ?? []), Number(no)]);
  for (const [grup, liste] of rastgele) g.set(grup, liste);
  return g;
}
const grupTablosu = () => grupHaritasi(sqlSorgu('SELECT * FROM MAKE_ITEM_GROUP'), sqlSorgu('SELECT GroupNo, ItemID FROM MAKE_ITEM_GROUP_RANDOM WHERE ItemID <> 0'));
/** Dosya yoksa boş; bozuksa hata (adların üstüne yazılmasın). */
function grupAdlari(): Record<string, string> {
  try { return JSON.parse(fs.readFileSync(ayar.grupAdlari, 'utf8')) as Record<string, string>; } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {}; throw e; }
}
function grupAdiYaz(no: number, ad: string | null): void {
  const adlar = grupAdlari();
  if (ad) adlar[no] = ad; else delete adlar[no];
  fs.mkdirSync(path.dirname(ayar.grupAdlari), { recursive: true });
  fs.writeFileSync(`${ayar.grupAdlari}.tmp`, JSON.stringify(adlar, null, 2), 'utf8');
  fs.renameSync(`${ayar.grupAdlari}.tmp`, ayar.grupAdlari);
}
const rastgeleGrup = (no: number) => sqlSorgu(`SELECT TOP 1 1 FROM MAKE_ITEM_GROUP_RANDOM WHERE GroupNo = ${no}`).length > 0;

export function gruplar(): { no: number; ad: string; adet: number; ornek: string }[] {
  const k = esyaKatalogu(), adlar = grupAdlari();
  return [...grupTablosu()].filter(([no, l]) => l.length || adlar[no]).sort(([a], [b]) => a - b)
    .map(([no, l]) => ({ no, ad: adlar[no] ?? '', adet: l.length, ornek: [...new Set(l.map((n) => k.get(n)?.ad ?? String(n)))].slice(0, 4).join(', ') }));
}

/** MAKE_ITEM_GROUP'taki hâl (yoksa null). */
function grupDurumu(no: number): Grup | null {
  const r = sqlSorgu(`SELECT * FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = ${no}`)[0];
  return r ? { ad: grupAdlari()[no] ?? '', icerik: r.slice(2).map(Number).filter(Boolean) } : null;
}

/** Grupları düşüş listesinde kullanan canavarlar: grup numarası → canavarlar. */
function grupKullananlar(nolar: number[]): Map<number, { sid: number; ad: string }[]> {
  const yuvalar = Array.from({ length: YUVA }, (_, i) => `(i.iItem${String(i + 1).padStart(2, '0')})`).join(', ');
  const m = new Map<number, { sid: number; ad: string }[]>(nolar.map((n) => [n, []]));
  for (const [grup, sid, ad] of sqlSorgu(`SELECT DISTINCT y.no, m.sSid, ISNULL(m.strName, '') FROM K_MONSTER m JOIN K_MONSTER_ITEM i ON i.sIndex = m.sItem CROSS APPLY (VALUES ${yuvalar}) y(no) WHERE y.no IN (${sayilar(nolar).join(',')}) ORDER BY y.no, m.sSid`)) m.get(Number(grup))!.push({ sid: Number(sid), ad: ad.trim() });
  return m;
}

/** Yalnız bizim adlandırdığımız gruplar (grup-adlari.json): farklı eşya sayısı ve kullanan canavarlar. */
export function ozelGruplar() {
  const adlar = grupAdlari(), nolar = Object.keys(adlar).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < GRUP_SINIRI);
  if (!nolar.length) return [];
  const tablo = grupTablosu(), kullanan = grupKullananlar(nolar);
  return nolar.map((no) => ({ no, ad: adlar[no], adet: new Set(tablo.get(no)).size, kullanan: kullanan.get(no)! }));
}

export function grupOku(no: number) {
  const n = tam(no, 1, GRUP_SINIRI - 1, 'Grup numarası');
  const icerik = grupTablosu().get(n) ?? [], k = esyaKatalogu(), esyalar: Record<number, Esya> = {};
  for (const e of icerik) { const x = k.get(e); if (x) esyalar[e] = x; }
  return { no: n, ad: grupAdlari()[n] ?? '', icerik, esyalar, salt: rastgeleGrup(n), kullanan: grupKullananlar([n]).get(n)! };
}

export function grupDenetle(yeni: unknown, eski: Grup | null, esyaVar: (no: number) => boolean): Grup {
  const g = yeni as Partial<Grup> | null;
  const ad = typeof g?.ad === 'string' ? g.ad.trim() : '';
  // ad yalnız yeni grupta zorunlu (özgün grupların adı yok)
  if ((!ad && !eski) || ad.length > 60 || /[\u0000-\u001f\u007f]/.test(ad)) throw hata(400, 'Grup adı 1–60 harf olmalı');
  if (!Array.isArray(g!.icerik) || g!.icerik.length > GRUP_ESYA) throw hata(400, `Bir grupta en çok ${GRUP_ESYA} girdi olabilir`);
  const eskiler = new Set(eski?.icerik ?? []);
  const icerik = g!.icerik.map((v) => tam(v, GRUP_SINIRI, 2_147_483_647, 'Gruptaki eşya numarası'));
  for (const no of icerik) if (!eskiler.has(no) && !esyaVar(no)) throw hata(400, `Eşya ${no} veritabanında yok`);
  return { ad, icerik };
}

/** durum = null grubu siler (yalnız yeni açılan grubun geri alınması). */
function grupYaz(no: number, durum: Grup | null): void {
  // Önce ad dosyası: yazılamazsa veritabanı hiç değişmez (yoksa geri alınamayan sahipsiz grup kalırdı).
  const eskiAd = grupAdlari()[no] ?? null;
  grupAdiYaz(no, durum?.ad ?? null);
  try { grupSatiriYaz(no, durum); } catch (e) { grupAdiYaz(no, eskiAd); throw e; }
}
function grupSatiriYaz(no: number, durum: Grup | null): void {
  ilkYedek('MAKE_ITEM_GROUP');
  const sutunlar = Array.from({ length: GRUP_ESYA }, (_, i) => `iItem_${i + 1}`);
  if (!durum) sqlSorgu(`DELETE FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = ${sayilar([no])[0]}`);
  else {
    const d = sayilar(sutunlar.map((_, i) => durum.icerik[i] ?? 0));
    sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN;
      IF EXISTS (SELECT 1 FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = ${sayilar([no])[0]}) UPDATE MAKE_ITEM_GROUP SET ${sutunlar.map((s, i) => `${s}=${d[i]}`).join(',')} WHERE iItemGroupNum = ${no}
      ELSE INSERT INTO MAKE_ITEM_GROUP (iItemGroupNum,${sutunlar.join(',')}) VALUES (${no},${d.join(',')});
      COMMIT`);
  }
}

/** no = 0: yeni grup açar (onceki = null). Aksi hâlde onceki sayfanın gördüğü hâl olmalı. */
export function grupKaydet(no: unknown, onceki: unknown, yeni: unknown): { no: number; kayit: Kayit | null } {
  let n = tam(no, 0, GRUP_SINIRI - 1, 'Grup numarası');
  let simdiki: Grup | null = null;
  if (n === 0) {
    const son = Number(sqlSorgu(`SELECT ISNULL(MAX(no), ${YENI_GRUP_BAS - 1}) FROM (SELECT iItemGroupNum no FROM MAKE_ITEM_GROUP UNION SELECT GroupNo FROM MAKE_ITEM_GROUP_RANDOM) x WHERE no BETWEEN ${YENI_GRUP_BAS} AND ${YENI_GRUP_BAS + 9999}`)[0][0]);
    n = son + 1; // aynı numaradan iki satır sunucunun grup tablosunu yükleyememesine yol açar
  } else {
    simdiki = grupDurumu(n);
    if (!simdiki) throw hata(404, `${n} numaralı grup yok`);
    if (rastgeleGrup(n)) throw hata(400, 'Bu numara rastgele eşya tablosundan okunuyor; buradan düzenlenemez');
  }
  if (!ayni(simdiki, onceki ?? null)) throw hata(409, BAYAT);
  const k = esyaKatalogu();
  const sonra = grupDenetle(yeni, simdiki, (e) => k.has(e));
  return { no: n, kayit: ayni(simdiki, sonra) ? null : kaydet('grup', { sid: n, sIndex: 0, ad: sonra.ad }, simdiki, sonra) };
}

// ---- Canavarlar ----
export function canavarListesi() {
  // ozel: bizim eklediğimiz ya da düşüşü/zarı editörden değiştirilen canavar; sahada doğmasa da sayfanın listesinde kalır.
  const degisen = new Set(gecmisOku().filter((k) => k.tur === 'dusus' || k.tur === 'zar').map((k) => k.sid));
  const bolgeAdi = new Map(sqlSorgu('SELECT ZoneNo, ISNULL(strZoneName, \'\') FROM ZONE_INFO1098').map((r) => [Number(r[0]), r[1].trim()]));
  const saha = new Map<number, { bolge: number; ad: string; adet: number }[]>();
  // NumNPC 0 olan satırdan sunucu hiç canavar doğurmaz (NpcThread.cpp döngüsü)
  for (const [bolge, sid, adet] of sqlSorgu('SELECT ZoneID, NpcID, SUM(NumNPC) FROM K_NPCPOS1098 WHERE ActType < 100 AND NumNPC > 0 GROUP BY ZoneID, NpcID ORDER BY ZoneID'))
    saha.set(Number(sid), [...(saha.get(Number(sid)) ?? []), { bolge: Number(bolge), ad: bolgeAdi.get(Number(bolge)) ?? '', adet: Number(adet) }]);
  const liste = new Map<number, { sid: number; ad: string; seviye: number; model: number; saha: { bolge: number; ad: string; adet: number }[]; ozel: boolean }>();
  for (const [sid, ad, seviye, model] of sqlSorgu('SELECT sSid, ISNULL(strName, \'\'), sLevel, sPid FROM K_MONSTER ORDER BY sSid'))
    if (!liste.has(Number(sid))) liste.set(Number(sid), { sid: Number(sid), ad: ad.trim(), seviye: Number(seviye), model: Number(model), saha: saha.get(Number(sid)) ?? [], ozel: Number(sid) >= OZEL_CANAVAR_BAS || degisen.has(Number(sid)) });
  return [...liste.values()];
}

function canavarTemel(sid: unknown): { sid: number; ad: string; seviye: number; sIndex: number; model: number } {
  const s = tam(sid, 1, 32767, 'Canavar numarası');
  const r = sqlSorgu(`SELECT TOP 1 ISNULL(strName, ''), sLevel, sItem, sPid FROM K_MONSTER WHERE sSid = ${s}`)[0];
  if (!r) throw hata(404, `${s} numaralı canavar yok`);
  return { sid: s, ad: r[0].trim(), seviye: Number(r[1]), sIndex: Number(r[2]), model: Number(r[3]) };
}

const SUTUNLAR = Array.from({ length: YUVA }, (_, i) => { const k = String(i + 1).padStart(2, '0'); return [`iItem${k}`, `sPersent${k}`]; }).flat();

const YUVA_SECIMI = SUTUNLAR.map((s) => `ISNULL(${s}, 0)`).join(', ');
const yuvaSatiri = (s: string[]): Yuva[] => Array.from({ length: YUVA }, (_, i) => ({ no: Number(s[i * 2]), oran: Number(s[i * 2 + 1]) }));

function dususOku(sIndex: number): { yuvalar: Yuva[] | null; satir: number; satirlar: Yuva[][] } {
  const r = sqlSorgu(`SELECT ${YUVA_SECIMI} FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex}`);
  const satirlar = r.map(yuvaSatiri);
  return { yuvalar: satirlar[0] ?? null, satir: r.length, satirlar };
}

const ZAR_SUTUNLARI = ['sEsik', 'sOran', ...Array.from({ length: ZAR_ODUL }, (_, i) => `iEsya${i + 1}`)];

/** s: sSid ve ardından sSira, ZAR_SUTUNLARI. */
const zarSatiri = (s: string[]): Zar => ({ sira: Number(s[1]), esik: Number(s[2]), oran: Number(s[3]), esyalar: s.slice(4).map(Number) });

/** sid verilmezse bütün zar satırları (canavar numarası -> sira düzeninde zar listesi). */
function zarlar(sid?: number): Map<number, Zar[]> {
  const r = sqlSorgu(`IF OBJECT_ID('ZAR_DUSUSU') IS NOT NULL SELECT sSid, sSira, ${ZAR_SUTUNLARI.join(', ')} FROM ZAR_DUSUSU${sid === undefined ? '' : ` WHERE sSid = ${sid}`} ORDER BY sSid, sSira`);
  const m = new Map<number, Zar[]>();
  for (const s of r) m.set(Number(s[0]), [...(m.get(Number(s[0])) ?? []), zarSatiri(s)]);
  return m;
}
const zarOku = (sid: number): Zar[] => zarlar(sid).get(sid) ?? [];

/** Her sqlcmd süreci onlarca ms sürer (ayrı sorgularla bir seçim yarım saniyeyi geçiyordu): hepsi tek süreçte okunur; ilk sütun satırın türü. */
export function canavarOku(sid: unknown) {
  const s = tam(sid, 1, 32767, 'Canavar numarası');
  const satirlar = sqlSorgu(`DECLARE @i int; DECLARE @n TABLE (v int);
    SELECT TOP 1 @i = sItem FROM K_MONSTER WHERE sSid = ${s};
    INSERT @n SELECT v FROM K_MONSTER_ITEM CROSS APPLY (VALUES ${Array.from({ length: YUVA }, (_, i) => `(${SUTUNLAR[i * 2]})`).join(',')}) x(v) WHERE sIndex = @i AND v > 0;
    IF OBJECT_ID('ZAR_DUSUSU') IS NOT NULL BEGIN
      INSERT @n SELECT v FROM ZAR_DUSUSU CROSS APPLY (VALUES ${ZAR_SUTUNLARI.slice(2).map((a) => `(${a})`).join(',')}) x(v) WHERE sSid = ${s} AND v > 0;
      SELECT 'Z', sSid, sSira, ${ZAR_SUTUNLARI.join(', ')} FROM ZAR_DUSUSU WHERE sSid = ${s} ORDER BY sSira;
    END
    SELECT TOP 1 'M', ISNULL(strName, ''), sLevel, sItem, sPid FROM K_MONSTER WHERE sSid = ${s};
    SELECT 'D', ${YUVA_SECIMI} FROM K_MONSTER_ITEM WHERE sIndex = @i;
    SELECT DISTINCT 'P', sSid, ISNULL(strName, '') FROM K_MONSTER WHERE sItem = @i AND sSid <> ${s};
    SELECT 'G', * FROM MAKE_ITEM_GROUP WHERE iItemGroupNum IN (SELECT v FROM @n);
    SELECT 'R', GroupNo, ItemID FROM MAKE_ITEM_GROUP_RANDOM WHERE ItemID <> 0 AND GroupNo IN (SELECT v FROM @n);
    SELECT 'F', ${FIYAT_SECIMI} AND Num IN (SELECT v FROM @n WHERE v >= ${GRUP_SINIRI});
    SELECT TOP 1 'B', ZoneID FROM K_NPCPOS1098 WHERE NpcID = ${s} AND ActType < 100 AND NumNPC > 0 GROUP BY ZoneID ORDER BY SUM(NumNPC) DESC, ZoneID`);
  const turu = (t: string) => satirlar.filter((r) => r[0] === t).map((r) => r.slice(1));
  const temel = turu('M')[0];
  if (!temel) throw hata(404, `${s} numaralı canavar yok`);
  const c = { sid: s, ad: temel[0].trim(), seviye: Number(temel[1]), sIndex: Number(temel[2]), model: Number(temel[3]) };
  const dususler = turu('D').map(yuvaSatiri), yuvalar = dususler[0] ?? null, satir = dususler.length, zarListesi = turu('Z').map(zarSatiri);
  const paylasan = turu('P').map((r) => ({ sid: Number(r[0]), ad: r[1].trim() }));
  const k = esyaKatalogu(), grup = grupHaritasi(turu('G'), turu('R')), esyalar: Record<number, Esya> = {}, grupIcerik: Record<number, number[]> = {};
  const nolar = [...(yuvalar ?? []).map((y) => y.no), ...zarListesi.flatMap((z) => z.esyalar)].filter(Boolean);
  for (const no of nolar) if (no < GRUP_SINIRI) grupIcerik[no] = grup.get(no) ?? [];
  for (const no of [...nolar, ...Object.values(grupIcerik).flat()]) { const e = k.get(no); if (e) esyalar[no] = e; }
  const tum = tumJson(); // +N eşya client listesinde yoksa oyunda düz adla görünür
  const gorunumEksik = [...new Set(nolar.filter((no) => no >= GRUP_SINIRI && no % 1000 !== 0 && !tum.has(no)))];
  // Önizlemenin arka planı: canavarın en çok doğduğu bölge (0 = sahada yok)
  const bolge = Number(turu('B')[0]?.[0] ?? 0);
  const adlar = grupAdlari(), grupAd = Object.fromEntries(Object.keys(grupIcerik).filter((g) => adlar[g]).map((g) => [g, adlar[g]]));
  // Fiyat yalnız doğrudan düşen eşyalar için; grup içeriği (binlerce olabilir) sayfada grup açılınca istenir.
  return { ...c, yuvalar, satir, zarlar: zarListesi, paylasan, esyalar, gruplar: grupIcerik, grupAdlari: grupAd, gorunumEksik, bolge, fiyatlar: fiyatHaritasi(turu('F')) };
}

// ---- Eşya fiyatları ----
/** Mağazaya satış birim fiyatı (sunucu NPCHandler.cpp ItemTrade; premium'da /6 yerine /4). SellPrice fiyat değil kural bayrağıdır: 1 = tam fiyat. */
export function satisHesapla(alis: number, sellPrice: number, npcTuru: number, npcFiyati: number): Fiyat {
  if (npcTuru === 1 && npcFiyati > 0) return { alis, satis: npcFiyati, kural: 'npc' };
  return sellPrice === 1 ? { alis, satis: alis, kural: 'tam' } : { alis, satis: Math.floor(alis / 6), kural: '' };
}

const FIYAT_SECIMI = 'Num, ISNULL(BuyPrice, 0), ISNULL(SellPrice, 0), ISNULL(SellNpcType, 0), ISNULL(SellNpcPrice, 0) FROM ITEM WHERE ISNULL(Countable, 0) <> 2';
const fiyatHaritasi = (satirlar: string[][]): Record<number, Fiyat> => Object.fromEntries(satirlar.map((r) => r.map(Number)).map(([no, alis, bayrak, tur, npc]) => [no, satisHesapla(alis, bayrak, tur, npc)]));

/** Verilen eşyaların fiyatı; tabloda olmayan ve özel kayıt (Coin, EXP: Countable 2) olan numaralar sonuçta yer almaz. */
export function fiyatlar(nolar: number[]): Record<number, Fiyat> {
  const liste = [...new Set(nolar)].map((n) => tam(n, 1, 2_147_483_647, 'Eşya numarası'));
  const satirlar: string[][] = [];
  // 1000'lik parçalar: sorgu sqlcmd'ye komut satırında gider, çok eşyalı canavarda (grup içerikleri) sınırı aşıyordu
  for (let i = 0; i < liste.length; i += 1000) satirlar.push(...sqlSorgu(`SELECT ${FIYAT_SECIMI} AND Num IN (${liste.slice(i, i + 1000).join(',')})`));
  return fiyatHaritasi(satirlar);
}

/** ITEM_EDITOR_YEDEK: fiyatı değiştirilen her eşyanın İLK hâli (yalnız değişen sütun). npm run esya-ek bu listeden oyun ekranı fiyatlarını da yazar. */
function fiyatYaz(no: number, alis: number): void {
  const n = tam(no, 1, 2_147_483_647, 'Eşya numarası'), v = tam(alis, 0, FIYAT_AZAMI, 'Alış fiyatı');
  sqlSorgu("IF OBJECT_ID('ITEM_EDITOR_YEDEK') IS NULL CREATE TABLE ITEM_EDITOR_YEDEK (Num int NOT NULL PRIMARY KEY, BuyPrice int NULL)");
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN;
    IF NOT EXISTS (SELECT 1 FROM ITEM_EDITOR_YEDEK WHERE Num = ${n}) INSERT INTO ITEM_EDITOR_YEDEK (Num, BuyPrice) SELECT Num, BuyPrice FROM ITEM WHERE Num = ${n};
    UPDATE ITEM SET BuyPrice = ${v} WHERE Num = ${n};
    COMMIT`);
}

/** sid 0: fiyat eşya grubu penceresinden değiştirildi (canavar sayfası yok). */
const fiyatSayfasi = (sid: unknown) => (sid === 0 ? { sid: 0, ad: 'Eşya grubu' } : canavarTemel(sid));

/** sid: fiyatın değiştirildiği canavar sayfası (geçmişte oraya dönmek için). onceki: sayfanın gördüğü alış fiyatı. */
export function fiyatKaydet(sid: unknown, esya: unknown, onceki: unknown, yeni: unknown): { fiyat: Fiyat; kayit: Kayit | null } {
  const c = fiyatSayfasi(sid), no = tam(esya, 1, 2_147_483_647, 'Eşya numarası'), simdiki = fiyatlar([no])[no];
  if (!simdiki) throw hata(400, `${no}: eşya tablosunda yok ya da fiyatı olmayan özel kayıt`);
  if (simdiki.alis !== onceki) throw hata(409, 'Bu eşyanın fiyatı başka bir sekmede (ya da araçla) değişmiş: sayfayı yenileyip tekrar deneyin.');
  const v = tam(yeni, 0, FIYAT_AZAMI, 'Alış fiyatı');
  if (v !== simdiki.alis && simdiki.kural === 'npc') coinAcigiDenetle(no, v, simdiki.satis);
  const kayit = v === simdiki.alis ? null : kaydet('fiyat', { sid: c.sid, sIndex: 0, ad: c.ad }, simdiki.alis, v, { esya: no });
  return { fiyat: fiyatlar([no])[no], kayit };
}

/** Mağazada satılan eşyada satış alıştan yüksek olursa al-sat ile sınırsız coin üretilir. 249000 = NP dükkânı (coinle alınmaz). */
function coinAcigiDenetle(no: number, alis: number, satis: number): void {
  if (satis <= alis) return;
  const sutunlar = Array.from({ length: 24 }, (_, i) => `Item${i + 1}`).join(', ');
  if (sqlSorgu(`SELECT TOP 1 1 FROM ITEM_SELLTABLE WHERE ISNULL(iSellingGroup, 0) <> 249000 AND ${no} IN (${sutunlar})`).length)
    throw hata(400, `Bu eşya mağazada satılıyor: satış fiyatı (${satis.toLocaleString('tr-TR')}) alıştan (${alis.toLocaleString('tr-TR')}) yüksek olamaz, al-sat ile sınırsız coin üretilir.`);
}

const satisAlani = (no: number): SatisAlani => sqlSorgu(`SELECT SellNpcType, SellNpcPrice FROM ITEM WHERE Num = ${tam(no, 1, 2_147_483_647, 'Eşya numarası')}`)[0].map((x) => (x === '' ? null : Number(x))) as SatisAlani; // sqlSorgu NULL'ı '' verir

/** ITEM_EDITOR_SATIS_YEDEK: satış fiyatı değiştirilen her eşyanın İLK hâli. */
function satisYaz(no: number, [tur, fiyat]: SatisAlani): void {
  const n = tam(no, 1, 2_147_483_647, 'Eşya numarası');
  const t = tur === null ? 'NULL' : tam(tur, 0, 255, 'SellNpcType'), f = fiyat === null ? 'NULL' : tam(fiyat, 0, FIYAT_AZAMI, 'Satış fiyatı');
  sqlSorgu("IF OBJECT_ID('ITEM_EDITOR_SATIS_YEDEK') IS NULL CREATE TABLE ITEM_EDITOR_SATIS_YEDEK (Num int NOT NULL PRIMARY KEY, SellNpcType tinyint NULL, SellNpcPrice int NULL)");
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN;
    IF NOT EXISTS (SELECT 1 FROM ITEM_EDITOR_SATIS_YEDEK WHERE Num = ${n}) INSERT INTO ITEM_EDITOR_SATIS_YEDEK SELECT Num, SellNpcType, SellNpcPrice FROM ITEM WHERE Num = ${n};
    UPDATE ITEM SET SellNpcType = ${t}, SellNpcPrice = ${f} WHERE Num = ${n};
    COMMIT`);
}

/**
 * Satış fiyatı. onceki/yeni: sabit satış fiyatı, ya da null = otomatik (alış/6; "tam fiyat" eşyada alışın kendisi).
 * Sunucu (NPCHandler.cpp ItemTrade) SellNpcType = 1 ve SellNpcPrice > 0 ise o fiyatı öder (premium farkı uygulanmaz).
 */
export function satisKaydet(sid: unknown, esya: unknown, onceki: unknown, yeni: unknown): { fiyat: Fiyat; kayit: Kayit | null } {
  const c = fiyatSayfasi(sid), no = tam(esya, 1, 2_147_483_647, 'Eşya numarası'), simdiki = fiyatlar([no])[no];
  if (!simdiki) throw hata(400, `${no}: eşya tablosunda yok ya da fiyatı olmayan özel kayıt`);
  const sabit = simdiki.kural === 'npc' ? simdiki.satis : null;
  if (sabit !== onceki) throw hata(409, 'Bu eşyanın satış fiyatı başka bir sekmede (ya da araçla) değişmiş: sayfayı yenileyip tekrar deneyin.');
  const v = yeni === null ? null : tam(yeni, 1, FIYAT_AZAMI, 'Satış fiyatı');
  if (v === sabit) return { fiyat: simdiki, kayit: null };
  if (v !== null) coinAcigiDenetle(no, simdiki.alis, v);
  const kayit = kaydet('satis', { sid: c.sid, sIndex: 0, ad: c.ad }, satisAlani(no), v === null ? [0, 0] : [1, v], { esya: no });
  return { fiyat: fiyatlar([no])[no], kayit };
}

// ---- Denetim ----
export function yuvaDenetle(yeni: unknown, eski: Yuva[] | null, esyaVar: (no: number) => boolean, grupVar: (no: number) => boolean): Yuva[] {
  if (!Array.isArray(yeni) || yeni.length !== YUVA) throw hata(400, `Drop listesi ${YUVA} yuva olmalı`);
  return yeni.map((y: Partial<Yuva> | null, i) => {
    const no = tam(y?.no, 0, 2_147_483_647, `${i + 1}. yuva eşya/grup numarası`), oran = tam(y?.oran, 0, 10000, `${i + 1}. yuva oranı`);
    if (!no && oran) throw hata(400, `${i + 1}. yuvada oran var ama eşya yok`);
    // Listede (hangi yuvada olursa olsun) zaten duran numara yeni eklenmiş sayılmaz: yuva değiştirme (sürükle-bırak) boş grubu da taşıyabilsin.
    if (no && !eski?.some((e) => e.no === no) && !(no < GRUP_SINIRI ? grupVar(no) : esyaVar(no))) throw hata(400, `${no < GRUP_SINIRI ? 'Grup' : 'Eşya'} ${no} veritabanında yok`);
    return { no, oran };
  });
}

/** Canavarın bütün zar listesini denetler (boş liste = zar yok). */
export function zarDenetle(liste: unknown, esyaVar: (no: number) => boolean): Zar[] {
  if (!Array.isArray(liste) || liste.length > ZAR_AZAMI) throw hata(400, `Bir canavarda en çok ${ZAR_AZAMI} zar olabilir`);
  const siralar = new Set<number>();
  return liste.map((z: Partial<Zar> | null, i) => {
    const ad = `${i + 1}. zar`;
    if (!z || !Array.isArray(z.esyalar) || z.esyalar.length !== ZAR_ODUL) throw hata(400, `${ad}: ${ZAR_ODUL} ödül yuvası olmalı`);
    const sira = tam(z.sira, 1, 255, `${ad} sırası`), esik = tam(z.esik, 1, 1_000_000, `${ad}: kaç kesimde bir`), oran = tam(z.oran, 0, 10000, `${ad} oranı`);
    if (siralar.has(sira)) throw hata(400, `${ad}: sıra numarası yineleniyor`);
    siralar.add(sira);
    const esyalar = z.esyalar.map((no) => tam(no, 0, 2_147_483_647, `${ad} ödül eşyası`));
    for (const no of esyalar) if (no && !esyaVar(no)) throw hata(400, `Eşya ${no} veritabanında yok`);
    if (!esyalar.some(Boolean)) throw hata(400, `${ad}: en az bir ödül eşyası gerekli (zarı kaldırmak için "Bu zarı sil")`);
    return { sira, esik, oran, esyalar };
  }).sort((a, b) => a.sira - b.sira);
}

// ---- Yazma ----
/** SQL'e girecek her değer tam sayı olmalı (geri almada değerler diskteki geçmiş dosyasından gelir). */
const sayilar = (l: unknown[]) => l.map((v) => tam(v, -32768, 2_147_483_647, 'Değer'));

/** Aynı sIndex'li birden çok satır (ör. Giant golem 2452) geri alınırken her biri kendi içeriğiyle yazılır. */
function satirlariYaz(sIndex: number, satirlar: Yuva[][]): void {
  const ekle = satirlar.map((s) => `INSERT INTO K_MONSTER_ITEM (sIndex, ${SUTUNLAR.join(', ')}) VALUES (${sayilar([sIndex, ...s.flatMap((y) => [y.no, y.oran])]).join(', ')});`);
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN; DELETE FROM K_MONSTER_ITEM WHERE sIndex = ${sayilar([sIndex])[0]};
    ${ekle.join('\n    ')}
    COMMIT`);
}

const ilkYedek = (tablo: string) => sqlSorgu(`IF OBJECT_ID('${tablo}_EDITOR_YEDEK') IS NULL SELECT * INTO ${tablo}_EDITOR_YEDEK FROM ${tablo}`); // ilk yazmadan önceki tam kopya

function dususYaz(sIndex: number, deger: Yuva[] | null): void {
  ilkYedek('K_MONSTER_ITEM');
  if (!deger) { sqlSorgu(`DELETE FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex}`); return; }
  const degerler = sayilar(deger.flatMap((y) => [y.no, y.oran]));
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN;
    IF EXISTS (SELECT 1 FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex}) UPDATE K_MONSTER_ITEM SET ${SUTUNLAR.map((s, i) => `${s} = ${degerler[i]}`).join(', ')} WHERE sIndex = ${sIndex}
    ELSE INSERT INTO K_MONSTER_ITEM (sIndex, ${SUTUNLAR.join(', ')}) VALUES (${sIndex}, ${degerler.join(', ')});
    COMMIT`);
}

/** Canavarın zar satırlarını verilen listeyle değiştirir. */
function zarYaz(sid: number, liste: Zar[]): void {
  ilkYedek('ZAR_DUSUSU');
  const ekle = liste.map((z) => `INSERT INTO ZAR_DUSUSU (sSid, sSira, ${ZAR_SUTUNLARI.join(', ')}) VALUES (${sayilar([sid, z.sira, z.esik, z.oran, ...z.esyalar]).join(', ')});`);
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN; DELETE FROM ZAR_DUSUSU WHERE sSid = ${sayilar([sid])[0]};
    ${ekle.join('\n    ')}
    COMMIT`);
}

// ---- Coin düşüşü (bütün oyun): GameServer.ini [BONUS] MONEY yüzde bonustur, çarpan = (100 + MONEY) / 100. Sunucu açılışta ve +res ile okur. ----
export const COIN_AZAMI = 5000; // sunucu yaması coin-ayari ile aynı sınır
export const coinSonraki = (money: number, yuzde: number) => Math.min(COIN_AZAMI, Math.round(((100 + money) * (100 + yuzde)) / 100 - 100));
const MONEY_SATIRI = /(^\[BONUS\][^[]*?^MONEY=)(\d+)/m;
function iniOku(): { metin: string; money: number } {
  const metin = fs.readFileSync(ayar.ini, 'latin1'); // latin1: bayt bayt korunur
  const m = MONEY_SATIRI.exec(metin);
  if (!m) throw hata(500, `${ayar.ini}: [BONUS] altında MONEY satırı yok`);
  return { metin, money: Number(m[2]) };
}
/** Yalnız MONEY'nin sayısını değiştirir (öbür satırlar ve satır sonları aynen kalır); önce yedek alır. */
function coinYaz(money: number): void {
  const { metin } = iniOku();
  fs.copyFileSync(ayar.ini, `${ayar.ini}.coin-${new Date().toISOString().replace(/\D/g, '')}`);
  fs.writeFileSync(ayar.ini, metin.replace(MONEY_SATIRI, (_, bas) => bas + money), 'latin1');
}
export function coin(): { money: number; sonraki: Record<number, number> } {
  const { money } = iniOku();
  return { money, sonraki: { 5: coinSonraki(money, 5), 10: coinSonraki(money, 10) } };
}
export function coinKaydet(yuzde: unknown, onceki: unknown): Kayit | null {
  if (yuzde !== 5 && yuzde !== 10) throw hata(400, 'Artış yüzdesi 5 ya da 10 olmalı');
  const { money } = iniOku();
  if (money !== onceki) throw hata(409, BAYAT);
  const sonra = coinSonraki(money, yuzde);
  return sonra === money ? null : kaydet('coin', { sid: 0, sIndex: 0, ad: 'Bütün oyun' }, money, sonra);
}

/** Önce geçmişe yazar (eski değer kaybolmasın), sonra veritabanına; veritabanı hata verirse geçmiş satırı geri alınır. */
function kaydet(tur: Kayit['tur'], c: { sid: number; sIndex: number; ad: string }, once: Kayit['once'], sonra: Kayit['sonra'], ek: { esya?: number; geriAlinan?: string; onceSatirlar?: Yuva[][]; geriYazilacak?: Yuva[][] } = {}): Kayit {
  const k: Kayit = { no: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`, zaman: new Date().toISOString(), sid: c.sid, sIndex: c.sIndex, ad: c.ad, tur, once, sonra, ...(ek.esya ? { esya: ek.esya } : {}), ...(ek.geriAlinan ? { geriAlinan: ek.geriAlinan } : {}), ...(ek.onceSatirlar && ek.onceSatirlar.length > 1 ? { onceSatirlar: ek.onceSatirlar } : {}) };
  fs.mkdirSync(path.dirname(ayar.gecmis), { recursive: true });
  const boy = fs.existsSync(ayar.gecmis) ? fs.statSync(ayar.gecmis).size : 0;
  fs.appendFileSync(ayar.gecmis, JSON.stringify(k) + '\n', 'utf8');
  try { if (tur === 'coin') coinYaz(sonra as number); else if (tur === 'fiyat') fiyatYaz(ek.esya!, sonra as number); else if (tur === 'satis') satisYaz(ek.esya!, sonra as SatisAlani); else if (ek.geriYazilacak) satirlariYaz(c.sIndex, ek.geriYazilacak); else if (tur === 'zar') zarYaz(c.sid, zarNormal(sonra)); else if (tur === 'grup') grupYaz(c.sid, sonra as Grup | null); else dususYaz(c.sIndex, sonra as Yuva[] | null); } catch (e) { fs.truncateSync(ayar.gecmis, boy); throw e; }
  return k;
}

const BAYAT = 'Bu kayıt başka bir sekmede (ya da araçla) değişmiş: sayfayı yenileyip tekrar deneyin.';

export function dususKaydet(sid: unknown, onceki: unknown, yeni: unknown): Kayit | null {
  const c = canavarTemel(sid);
  if (c.sIndex <= 0) throw hata(400, 'Bu canavarın drop listesi numarası (sItem) yok');
  const { yuvalar: simdiki, satirlar } = dususOku(c.sIndex);
  if (!ayni(simdiki, onceki)) throw hata(409, BAYAT);
  const k = esyaKatalogu(), grup = grupTablosu();
  const sonra = yuvaDenetle(yeni, simdiki, (no) => k.has(no), (no) => !!grup.get(no)?.length);
  return ayni(simdiki, sonra) ? null : kaydet('dusus', c, simdiki, sonra, { onceSatirlar: satirlar });
}

/** onceki/yeni: canavarın bütün zar listesi; yeni = [] zarların hepsini siler. */
export function zarKaydet(sid: unknown, onceki: unknown, yeni: unknown): Kayit | null {
  const c = canavarTemel(sid), simdiki = zarOku(c.sid);
  if (!ayni(simdiki, onceki)) throw hata(409, BAYAT);
  const k = esyaKatalogu();
  const sonra = zarDenetle(yeni, (no) => k.has(no));
  return ayni(simdiki, sonra) ? null : kaydet('zar', c, simdiki, sonra);
}

/** En yeni üstte. */
export const gecmisOku = (): Kayit[] => gecmisSatirlari<Kayit>(ayar.gecmis).kayitlar.reverse();

/** Geçmişin okunur hâli (adlarla). */
export function gecmisOzet(adet = 1000) {
  const k = esyaKatalogu();
  const ad = (no: number) => (no < GRUP_SINIRI ? `Grup ${no}` : (k.get(no)?.ad ?? String(no)));
  const yuzde = (o: number) => `%${(o / 100).toLocaleString('tr-TR')}`;
  const grupYazi = (g: Grup | null) => (!g ? 'yok' : `"${g.ad}" (${g.icerik.length} girdi): ${[...new Set(g.icerik)].slice(0, 6).map((n) => k.get(n)?.ad ?? String(n)).join(', ')}`);
  const satisYazi = ([tur, fiyat]: SatisAlani) => (tur === 1 && fiyat ? `satış ${fiyat.toLocaleString('tr-TR')} Coin (sabit)` : 'satış otomatik');
  const yazi = (tur: Kayit['tur'], d: Kayit['once']) => (tur === 'coin' ? `coin ${((100 + Number(d)) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} kat` : tur === 'fiyat' ? `alış ${Number(d).toLocaleString('tr-TR')} Coin` : tur === 'satis' ? satisYazi(d as SatisAlani) : tur === 'grup' ? grupYazi(d as Grup | null) : tur === 'zar'
    ? zarNormal(d).map((z) => `her ${z.esik}. kesim ${yuzde(z.oran)}: ${z.esyalar.filter(Boolean).map(ad).join(', ')}`).join(' | ') || 'yok'
    : !d ? 'yok' : (d as Yuva[]).filter((y) => y.no).map((y) => `${ad(y.no)} ${yuzde(y.oran)}`).join(', ') || 'boş');
  const { kayitlar, bozuk } = gecmisSatirlari<Kayit>(ayar.gecmis);
  const satirlar = kayitlar.reverse().slice(0, adet).map((x) => ({ no: x.no, zaman: x.zaman, sid: x.sid, ad: x.ad, tur: x.tur, esyaAdi: x.esya ? (k.get(x.esya)?.ad ?? String(x.esya)) : undefined, geriAlma: !!x.geriAlinan, once: yazi(x.tur, x.once), sonra: yazi(x.tur, x.sonra) }));
  return bozuk ? [{ no: '', bozuk }, ...satirlar] : satirlar;
}

export function geriAl(no: unknown): Kayit {
  const k = gecmisOku().find((x) => x.no === no);
  if (!k) throw hata(404, 'Geçmiş kaydı bulunamadı');
  // Geçmiş dosyası elle ya da birleştirmeyle bozulmuş olabilir: oradan gelen numaralar da denetlenmeden SQL'e girmez.
  tam(k.sid, k.tur === 'fiyat' || k.tur === 'satis' || k.tur === 'coin' ? 0 : 1, k.tur === 'grup' ? GRUP_SINIRI - 1 : 32767, 'Geçmişteki numara');
  tam(k.sIndex, 0, 2_147_483_647, 'Geçmişteki liste numarası');
  if (k.tur === 'coin') {
    const { money } = iniOku();
    if (money !== k.sonra) throw hata(409, 'Bu kayıttan sonra coin ayarı yeniden değişmiş: önce daha yeni değişikliği geri alın.');
    return kaydet('coin', k, money, tam(k.once, 0, COIN_AZAMI, 'Geçmişteki coin değeri'), { geriAlinan: k.no });
  }
  if (k.tur === 'fiyat') {
    const esya = tam(k.esya, 1, 2_147_483_647, 'Geçmişteki eşya numarası'), simdikiFiyat = fiyatlar([esya])[esya]?.alis;
    if (simdikiFiyat === undefined || simdikiFiyat !== k.sonra) throw hata(409, 'Bu kayıttan sonra aynı eşyanın fiyatı yeniden değişmiş: önce daha yeni değişikliği geri alın.');
    return kaydet('fiyat', k, simdikiFiyat, tam(k.once, 0, FIYAT_AZAMI, 'Geçmişteki fiyat'), { esya, geriAlinan: k.no });
  }
  if (k.tur === 'satis') {
    const esya = tam(k.esya, 1, 2_147_483_647, 'Geçmişteki eşya numarası'), simdikiAlan = satisAlani(esya), eski = k.once as SatisAlani;
    if (!ayni(simdikiAlan, k.sonra)) throw hata(409, 'Bu kayıttan sonra aynı eşyanın satış fiyatı yeniden değişmiş: önce daha yeni değişikliği geri alın.');
    if (!Array.isArray(eski) || eski.length !== 2) throw hata(400, 'Geçmişteki satış değeri bozuk');
    return kaydet('satis', k, simdikiAlan, eski, { esya, geriAlinan: k.no });
  }
  if (k.tur === 'grup') {
    const simdikiGrup = grupDurumu(k.sid);
    if (!ayni(simdikiGrup, k.sonra)) throw hata(409, 'Bu kayıttan sonra aynı grup yeniden değişmiş: önce daha yeni değişikliği geri alın.');
    if (!k.once && grupKullananlar([k.sid]).get(k.sid)!.length) throw hata(409, 'Bu grup canavarların drop listelerinde kullanılıyor: önce oralardan çıkarın.');
    return kaydet('grup', k, simdikiGrup, k.once, { geriAlinan: k.no });
  }
  // Zar mekaniği kapatıldı (kullanıcı kararı 2026-12-08): eski kaydın geri alınması ZAR_DUSUSU'na satır döndürürdü.
  if (k.tur !== 'dusus') throw hata(409, 'Zar mekaniği kapatıldı: zar kaydı geri alınamaz.');
  const dusus = dususOku(k.sIndex);
  if (!ayni(dusus.yuvalar, k.sonra)) throw hata(409, 'Bu kayıttan sonra aynı liste yeniden değişmiş: önce daha yeni değişikliği geri alın.');
  return kaydet('dusus', k, dusus.yuvalar, k.once, { geriAlinan: k.no, onceSatirlar: dusus.satirlar, geriYazilacak: k.onceSatirlar });
}

// ---- CSV ----
/** Sahadaki canavarların bütün düşüşleri (normal ve zar). */
export function csv(): string {
  const dusus = new Map<number, string[]>();
  for (const r of sqlSorgu(`SELECT sIndex, ${SUTUNLAR.map((s) => `ISNULL(${s}, 0)`).join(', ')} FROM K_MONSTER_ITEM`)) if (!dusus.has(Number(r[0]))) dusus.set(Number(r[0]), r.slice(1));
  const sIndex = new Map(sqlSorgu('SELECT sSid, sItem FROM K_MONSTER').map((r) => [Number(r[0]), Number(r[1])]));
  const k = esyaKatalogu(), tumZar = zarlar();
  const satirlar: (string | number)[][] = [['sid', 'canavar', 'seviye', 'haritalar', 'tur', 'sira', 'esya_veya_grup_no', 'ad', 'yuzde', 'ortalama_kac_kesimde_bir']];
  for (const c of canavarListesi()) {
    if (!c.saha.length) continue;
    const bas = [c.sid, c.ad, c.seviye, c.saha.map((s) => `${s.ad} (${s.bolge}): ${s.adet}`).join('; ')];
    const r = dusus.get(sIndex.get(c.sid) ?? 0) ?? [];
    for (let i = 0; i < r.length / 2; i++) {
      const no = Number(r[i * 2]), oran = Number(r[i * 2 + 1]);
      if (no) satirlar.push([...bas, 'normal', i + 1, no, no < GRUP_SINIRI ? `Grup ${no}` : (k.get(no)?.ad ?? ''), oran / 100, oran ? Math.round(10000 / oran) : '']);
    }
    (tumZar.get(c.sid) ?? []).forEach((zar, n) => zar.esyalar.forEach((no, i) => { if (no) satirlar.push([...bas, `zar ${n + 1} (her ${zar.esik}. kesim)`, i + 1, no, k.get(no)?.ad ?? '', zar.oran / 100, zar.oran ? Math.round((zar.esik * 10000) / zar.oran) : '']); }));
  }
  return satirlar.map((s) => s.map((h) => `"${String(h).replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n';
}
