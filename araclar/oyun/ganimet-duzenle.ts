// Ganimet düzenleyicisinin veri tarafı (client/vite.ganimet.ts çağırır): K_MONSTER_ITEM ve ZAR_DUSUSU okuma/yazma, geçmiş, geri alma, CSV.
// Yalnız bu iki tabloya yazar. SQL'e yalnız denetlenmiş TAM SAYILAR girer; arama metni bellekte eşleştirilir, sorguya konmaz.
// Geri alma kaynağı geçmiş dosyasıdır (her değişikliğin önceki/sonraki hâli). *_EDITOR_YEDEK tabloları yalnız İLK yazmadan önceki hâli tutar ve yenilenmez.
// shortcut: sqlcmd eşzamanlı çalışır (ilk eşya yüklemesi ~1 sn geliştirme sunucusunu bekletir); sorun olursa asenkron yapılır.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { ALANLAR } from './esya-ek.ts';

export const YUVA = 12, ZAR_ODUL = 8, GRUP_SINIRI = 100_000_000;
export interface Yuva { no: number; oran: number }
export interface Zar { esik: number; oran: number; esyalar: number[] }
export interface Esya { no: number; ad: string; simge: string; tur: number; arti: number; bilgi: string; uyari: string[] }
export interface Kayit { no: string; zaman: string; sid: number; sIndex: number; ad: string; tur: 'dusus' | 'zar'; once: Yuva[] | Zar | null; sonra: Yuva[] | Zar | null; geriAlinan?: string; onceSatirlar?: Yuva[][] }

export const ayar = { gecmis: path.join(DEPO_KOKU, 'ganimet-duzenlemeleri', 'gecmis.jsonl') };

const hata = (kod: number, mesaj: string) => Object.assign(new Error(mesaj), { kod });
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
export function esyaKatalogu(): Map<number, Esya> {
  if (katalog) return katalog;
  const tum = tumJson(), k = new Map<number, Esya>();
  for (const r of sqlSorgu(`SELECT Num, ISNULL(strName, ''), Kind, ISNULL(ItemType, 0), ISNULL(Damage, 0), ISNULL(Ac, 0), ISNULL(ItemIconID1, 0), ${ALANLAR.map((a) => `ISNULL(${a}, 0)`).join(', ')} FROM ITEM WHERE Num IS NOT NULL ORDER BY Num`)) {
    const no = Number(r[0]), t = tum.get(no), taban = tum.get(no - (no % 1000));
    const ad = r[1].trim() || t?.ad || taban?.ad || `Item ${no}`;
    const kind = Number(r[2]), tur = Number(r[3]);
    const bilgi = [TUR_ADI[tur], Number(r[4]) ? `Hasar ${r[4]}` : '', Number(r[5]) ? `Savunma ${r[5]}` : '',
      ...ALANLAR.map((a, i) => (Number(r[7 + i]) ? `${a.replace(/B$/, '')} ${r[7 + i]}` : ''))].filter(Boolean).join(' · ');
    k.set(no, { no, ad, simge: t?.simge || taban?.simge || (Number(r[6]) ? `ikon/${r[6]}.png` : ''), tur, arti: Number(/\(\+(\d+)\)/.exec(ad)?.[1] ?? 0), bilgi, uyari: esyaUyarilari(no, ad, kind, tur) });
  }
  return (katalog = k);
}

export function esyaAra(aranan: string, arti: number | null, hepsi: boolean, azami = 100): { toplam: number; sonuc: Esya[] } {
  const q = aranan.trim().toLowerCase(), kelimeler = q.split(/\s+/).filter(Boolean);
  if (q.length < 2) return { toplam: 0, sonuc: [] };
  const sayi = /^\d+$/.test(q);
  const bulunan = [...esyaKatalogu().values()].filter((e) => {
    if (arti !== null && e.arti !== arti) return false;
    if (sayi) return String(e.no).startsWith(q);
    if (!hepsi && (e.tur === 1 || e.tur === 2 || e.tur === 4)) return false;
    const ad = e.ad.toLowerCase();
    return kelimeler.every((w) => ad.includes(w));
  });
  return { toplam: bulunan.length, sonuc: bulunan.slice(0, azami) };
}

// ---- Gruplar ----
function grupTablosu(): Map<number, number[]> {
  const g = new Map<number, number[]>();
  for (const r of sqlSorgu('SELECT * FROM MAKE_ITEM_GROUP')) g.set(Number(r[1]), r.slice(2).map(Number).filter(Boolean));
  const rastgele = new Map<number, number[]>(); // sunucu kuralı: bu tabloda satırı olan grup oradan seçilir
  for (const [grup, no] of sqlSorgu('SELECT GroupNo, ItemID FROM MAKE_ITEM_GROUP_RANDOM WHERE ItemID <> 0')) rastgele.set(Number(grup), [...(rastgele.get(Number(grup)) ?? []), Number(no)]);
  for (const [grup, liste] of rastgele) g.set(grup, liste);
  return g;
}
export function gruplar(): { no: number; adet: number; ornek: string }[] {
  const k = esyaKatalogu();
  return [...grupTablosu()].filter(([, l]) => l.length).sort(([a], [b]) => a - b)
    .map(([no, l]) => ({ no, adet: l.length, ornek: [...new Set(l.map((n) => k.get(n)?.ad ?? String(n)))].slice(0, 4).join(', ') }));
}

export function grupOku(no: number): { icerik: number[]; esyalar: Record<number, Esya> } {
  const icerik = grupTablosu().get(no) ?? [], k = esyaKatalogu(), esyalar: Record<number, Esya> = {};
  for (const n of icerik) { const e = k.get(n); if (e) esyalar[n] = e; }
  return { icerik, esyalar };
}

// ---- Canavarlar ----
export function canavarListesi() {
  const bolgeAdi = new Map(sqlSorgu('SELECT ZoneNo, ISNULL(strZoneName, \'\') FROM ZONE_INFO1098').map((r) => [Number(r[0]), r[1].trim()]));
  const saha = new Map<number, { bolge: number; ad: string; adet: number }[]>();
  for (const [bolge, sid, adet] of sqlSorgu('SELECT ZoneID, NpcID, SUM(CASE WHEN NumNPC > 0 THEN NumNPC ELSE 1 END) FROM K_NPCPOS1098 WHERE ActType < 100 GROUP BY ZoneID, NpcID ORDER BY ZoneID'))
    saha.set(Number(sid), [...(saha.get(Number(sid)) ?? []), { bolge: Number(bolge), ad: bolgeAdi.get(Number(bolge)) ?? '', adet: Number(adet) }]);
  const liste = new Map<number, { sid: number; ad: string; seviye: number; saha: { bolge: number; ad: string; adet: number }[] }>();
  for (const [sid, ad, seviye] of sqlSorgu('SELECT sSid, ISNULL(strName, \'\'), sLevel FROM K_MONSTER ORDER BY sSid'))
    if (!liste.has(Number(sid))) liste.set(Number(sid), { sid: Number(sid), ad: ad.trim(), seviye: Number(seviye), saha: saha.get(Number(sid)) ?? [] });
  return [...liste.values()];
}

function canavarTemel(sid: unknown): { sid: number; ad: string; seviye: number; sIndex: number } {
  const s = tam(sid, 1, 32767, 'Canavar numarası');
  const r = sqlSorgu(`SELECT TOP 1 ISNULL(strName, ''), sLevel, sItem FROM K_MONSTER WHERE sSid = ${s}`)[0];
  if (!r) throw hata(404, `${s} numaralı canavar yok`);
  return { sid: s, ad: r[0].trim(), seviye: Number(r[1]), sIndex: Number(r[2]) };
}

const SUTUNLAR = Array.from({ length: YUVA }, (_, i) => { const k = String(i + 1).padStart(2, '0'); return [`iItem${k}`, `sPersent${k}`]; }).flat();

function dususOku(sIndex: number): { yuvalar: Yuva[] | null; satir: number; satirlar: Yuva[][] } {
  const r = sqlSorgu(`SELECT ${SUTUNLAR.map((s) => `ISNULL(${s}, 0)`).join(', ')} FROM K_MONSTER_ITEM WHERE sIndex = ${sIndex}`);
  const satirlar = r.map((s) => Array.from({ length: YUVA }, (_, i) => ({ no: Number(s[i * 2]), oran: Number(s[i * 2 + 1]) })));
  return { yuvalar: satirlar[0] ?? null, satir: r.length, satirlar };
}

/** sid verilmezse bütün zar satırları. */
function zarlar(sid?: number): Map<number, Zar> {
  const sutun = Array.from({ length: ZAR_ODUL }, (_, i) => `iEsya${i + 1}`).join(', ');
  const r = sqlSorgu(`IF OBJECT_ID('ZAR_DUSUSU') IS NOT NULL SELECT sSid, sEsik, sOran, ${sutun} FROM ZAR_DUSUSU${sid === undefined ? '' : ` WHERE sSid = ${sid}`}`);
  return new Map(r.map((s) => [Number(s[0]), { esik: Number(s[1]), oran: Number(s[2]), esyalar: s.slice(3).map(Number) }]));
}
const zarOku = (sid: number): Zar | null => zarlar(sid).get(sid) ?? null;

export function canavarOku(sid: unknown) {
  const c = canavarTemel(sid);
  const { yuvalar, satir } = dususOku(c.sIndex), zar = zarOku(c.sid);
  const paylasan = sqlSorgu(`SELECT DISTINCT sSid, ISNULL(strName, '') FROM K_MONSTER WHERE sItem = ${c.sIndex} AND sSid <> ${c.sid}`).map((r) => ({ sid: Number(r[0]), ad: r[1].trim() }));
  const k = esyaKatalogu(), grup = grupTablosu(), esyalar: Record<number, Esya> = {}, grupIcerik: Record<number, number[]> = {};
  const nolar = [...(yuvalar ?? []).map((y) => y.no), ...(zar?.esyalar ?? [])].filter(Boolean);
  for (const no of nolar) if (no < GRUP_SINIRI) grupIcerik[no] = grup.get(no) ?? [];
  for (const no of [...nolar, ...Object.values(grupIcerik).flat()]) { const e = k.get(no); if (e) esyalar[no] = e; }
  const tum = tumJson(); // +N eşya client listesinde yoksa oyunda düz adla görünür
  const gorunumEksik = nolar.filter((no) => no >= GRUP_SINIRI && no % 1000 !== 0 && !tum.has(no));
  return { ...c, yuvalar, satir, zar, paylasan, esyalar, gruplar: grupIcerik, gorunumEksik };
}

// ---- Denetim ----
export function yuvaDenetle(yeni: unknown, eski: Yuva[] | null, esyaVar: (no: number) => boolean, grupVar: (no: number) => boolean): Yuva[] {
  if (!Array.isArray(yeni) || yeni.length !== YUVA) throw hata(400, `Düşüş listesi ${YUVA} yuva olmalı`);
  return yeni.map((y: Partial<Yuva> | null, i) => {
    const no = tam(y?.no, 0, 2_147_483_647, `${i + 1}. yuva eşya/grup numarası`), oran = tam(y?.oran, 0, 10000, `${i + 1}. yuva oranı`);
    if (!no && oran) throw hata(400, `${i + 1}. yuvada oran var ama eşya yok`);
    if (no && no !== eski?.[i].no && !(no < GRUP_SINIRI ? grupVar(no) : esyaVar(no))) throw hata(400, `${no < GRUP_SINIRI ? 'Grup' : 'Eşya'} ${no} veritabanında yok`);
    return { no, oran };
  });
}

export function zarDenetle(zar: unknown, esyaVar: (no: number) => boolean): Zar {
  const z = zar as Partial<Zar> | null;
  if (!z || !Array.isArray(z.esyalar) || z.esyalar.length !== ZAR_ODUL) throw hata(400, `Zar düşüşünde ${ZAR_ODUL} ödül yuvası olmalı`);
  const esik = tam(z.esik, 1, 1_000_000, 'Kaç kesimde bir'), oran = tam(z.oran, 0, 10000, 'Zar oranı');
  const esyalar = z.esyalar.map((no) => tam(no, 0, 2_147_483_647, 'Ödül eşyası'));
  for (const no of esyalar) if (no && !esyaVar(no)) throw hata(400, `Eşya ${no} veritabanında yok`);
  if (!esyalar.some(Boolean)) throw hata(400, 'En az bir ödül eşyası gerekli (hepsini kaldırmak için "Zar düşüşünü sil")');
  return { esik, oran, esyalar };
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

function yaz(tur: 'dusus' | 'zar', sid: number, sIndex: number, deger: Yuva[] | Zar | null): void {
  const tablo = tur === 'dusus' ? 'K_MONSTER_ITEM' : 'ZAR_DUSUSU';
  const anahtar = tur === 'dusus' ? 'sIndex' : 'sSid', no = tur === 'dusus' ? sIndex : sid;
  sqlSorgu(`IF OBJECT_ID('${tablo}_EDITOR_YEDEK') IS NULL SELECT * INTO ${tablo}_EDITOR_YEDEK FROM ${tablo}`); // ilk yazmadan önceki tam kopya
  if (!deger) { sqlSorgu(`DELETE FROM ${tablo} WHERE ${anahtar} = ${no}`); return; }
  const sutunlar = tur === 'dusus' ? SUTUNLAR : ['sEsik', 'sOran', ...Array.from({ length: ZAR_ODUL }, (_, i) => `iEsya${i + 1}`)];
  const degerler = sayilar(Array.isArray(deger) ? deger.flatMap((y) => [y.no, y.oran]) : [deger.esik, deger.oran, ...deger.esyalar]);
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN;
    IF EXISTS (SELECT 1 FROM ${tablo} WHERE ${anahtar} = ${no}) UPDATE ${tablo} SET ${sutunlar.map((s, i) => `${s} = ${degerler[i]}`).join(', ')} WHERE ${anahtar} = ${no}
    ELSE INSERT INTO ${tablo} (${anahtar}, ${sutunlar.join(', ')}) VALUES (${no}, ${degerler.join(', ')});
    COMMIT`);
}

/** Önce geçmişe yazar (eski değer kaybolmasın), sonra veritabanına; veritabanı hata verirse geçmiş satırı geri alınır. */
function kaydet(tur: 'dusus' | 'zar', c: { sid: number; sIndex: number; ad: string }, once: Yuva[] | Zar | null, sonra: Yuva[] | Zar | null, ek: { geriAlinan?: string; onceSatirlar?: Yuva[][]; geriYazilacak?: Yuva[][] } = {}): Kayit {
  const k: Kayit = { no: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`, zaman: new Date().toISOString(), sid: c.sid, sIndex: c.sIndex, ad: c.ad, tur, once, sonra, ...(ek.geriAlinan ? { geriAlinan: ek.geriAlinan } : {}), ...(ek.onceSatirlar && ek.onceSatirlar.length > 1 ? { onceSatirlar: ek.onceSatirlar } : {}) };
  fs.mkdirSync(path.dirname(ayar.gecmis), { recursive: true });
  const boy = fs.existsSync(ayar.gecmis) ? fs.statSync(ayar.gecmis).size : 0;
  fs.appendFileSync(ayar.gecmis, JSON.stringify(k) + '\n', 'utf8');
  try { if (ek.geriYazilacak) satirlariYaz(c.sIndex, ek.geriYazilacak); else yaz(tur, c.sid, c.sIndex, sonra); } catch (e) { fs.truncateSync(ayar.gecmis, boy); throw e; }
  return k;
}

const BAYAT = 'Bu kayıt sayfa açıldıktan sonra değişmiş. Canavarı yeniden seçip tekrar deneyin.';

export function dususKaydet(sid: unknown, onceki: unknown, yeni: unknown): Kayit | null {
  const c = canavarTemel(sid);
  if (c.sIndex <= 0) throw hata(400, 'Bu canavarın düşüş listesi numarası (sItem) yok');
  const { yuvalar: simdiki, satirlar } = dususOku(c.sIndex);
  if (!ayni(simdiki, onceki)) throw hata(409, BAYAT);
  const k = esyaKatalogu(), grup = grupTablosu();
  const sonra = yuvaDenetle(yeni, simdiki, (no) => k.has(no), (no) => !!grup.get(no)?.length);
  return ayni(simdiki, sonra) ? null : kaydet('dusus', c, simdiki, sonra, { onceSatirlar: satirlar });
}

/** yeni = null: zar düşüşünü siler. */
export function zarKaydet(sid: unknown, onceki: unknown, yeni: unknown): Kayit | null {
  const c = canavarTemel(sid), simdiki = zarOku(c.sid);
  if (!ayni(simdiki, onceki)) throw hata(409, BAYAT);
  const k = esyaKatalogu();
  const sonra = yeni === null ? null : zarDenetle(yeni, (no) => k.has(no));
  return ayni(simdiki, sonra) ? null : kaydet('zar', c, simdiki, sonra);
}

export function gecmisOku(): Kayit[] {
  if (!fs.existsSync(ayar.gecmis)) return [];
  return fs.readFileSync(ayar.gecmis, 'utf8').split('\n').filter(Boolean).map((s) => JSON.parse(s) as Kayit).reverse();
}

/** Geçmişin okunur hâli (adlarla). */
export function gecmisOzet(adet = 200) {
  const k = esyaKatalogu();
  const ad = (no: number) => (no < GRUP_SINIRI ? `Grup ${no}` : (k.get(no)?.ad ?? String(no)));
  const yazi = (d: Yuva[] | Zar | null) => (!d ? 'yok' : Array.isArray(d) ? d.filter((y) => y.no).map((y) => `${ad(y.no)} %${(y.oran / 100).toLocaleString('tr-TR')}`).join(', ') || 'boş' : `her ${d.esik}. kesim %${(d.oran / 100).toLocaleString('tr-TR')}: ${d.esyalar.filter(Boolean).map(ad).join(', ')}`);
  return gecmisOku().slice(0, adet).map((x) => ({ no: x.no, zaman: x.zaman, sid: x.sid, ad: x.ad, tur: x.tur, geriAlma: !!x.geriAlinan, once: yazi(x.once), sonra: yazi(x.sonra) }));
}

export function geriAl(no: unknown): Kayit {
  const k = gecmisOku().find((x) => x.no === no);
  if (!k) throw hata(404, 'Geçmiş kaydı bulunamadı');
  const dusus = k.tur === 'dusus' ? dususOku(k.sIndex) : null, simdiki = dusus ? dusus.yuvalar : zarOku(k.sid);
  if (!ayni(simdiki, k.sonra)) throw hata(409, 'Bu kayıttan sonra aynı liste yeniden değişmiş: önce daha yeni değişikliği geri alın.');
  return kaydet(k.tur, k, simdiki, k.once, { geriAlinan: k.no, onceSatirlar: dusus?.satirlar, geriYazilacak: k.onceSatirlar });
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
    const zar = tumZar.get(c.sid);
    const bas = [c.sid, c.ad, c.seviye, c.saha.map((s) => `${s.ad} (${s.bolge}): ${s.adet}`).join('; ')];
    const r = dusus.get(sIndex.get(c.sid) ?? 0) ?? [];
    for (let i = 0; i < r.length / 2; i++) {
      const no = Number(r[i * 2]), oran = Number(r[i * 2 + 1]);
      if (no) satirlar.push([...bas, 'normal', i + 1, no, no < GRUP_SINIRI ? `Grup ${no}` : (k.get(no)?.ad ?? ''), oran / 100, oran ? Math.round(10000 / oran) : '']);
    }
    zar?.esyalar.forEach((no, i) => { if (no) satirlar.push([...bas, `zar (her ${zar.esik}. kesim)`, i + 1, no, k.get(no)?.ad ?? '', zar.oran / 100, zar.oran ? Math.round((zar.esik * 10000) / zar.oran) : '']); });
  }
  return satirlar.map((s) => s.map((h) => `"${String(h).replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n';
}
