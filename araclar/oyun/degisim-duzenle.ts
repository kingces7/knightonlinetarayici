// Exchange Editor'ün veri tarafı (client/vite.degisim.ts çağırır): "Traveller" NPC'sinin değişim listesi (DEGISIM_LISTESI, bkz. sunucu/degisim-listesi.sql).
// Yalnız bu tabloya yazar. SQL'e yalnız denetlenmiş TAM SAYILAR girer. Geri alma kaynağı geçmiş dosyasıdır.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { DEPO_KOKU } from '../ortak/yollar.ts';
import { esyaAra, esyaKatalogu, type Esya } from './ganimet-duzenle.ts';

/** ENVANTER: sunucudaki çanta yuvası (HAVE_MAX); yığılmayan eşyada adet bunu geçemez. SATIR_AZAMI: sunucunun yüklediği en çok kayıt. */
export const ENVANTER = 28, ADET_AZAMI = 9999, SATIR_AZAMI = 500;
/** istenen: Traveller'ın oyuncudan aldığı; verilen: karşılığında verdiği. */
export interface Degisim { istenen: number; istenenAdet: number; verilen: number; verilenAdet: number }
export interface Kayit { no: string; zaman: string; kayitNo: number; once: Degisim | null; sonra: Degisim | null; geriAlinan?: string }
/** ITEM.Countable: 0 yığılmaz, 1 yığılır, 2 özel kayıt (Coin, EXP...). */
export type YiginTuru = (no: number) => number | undefined;

// Ortam değişkeni yalnız tarayıcı testi için: test sunucusu kullanıcının geçmişine yazmasın.
export const ayar = { gecmis: process.env.KE_DEGISIM_GECMIS || path.join(DEPO_KOKU, 'degisim-duzenlemeleri', 'gecmis.jsonl') };

const hata = (kod: number, mesaj: string) => Object.assign(new Error(mesaj), { kod });
const ayni = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function tam(v: unknown, enAz: number, enCok: number, ad: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < enAz || v > enCok) throw hata(400, `${ad}: ${enAz}–${enCok} arası tam sayı olmalı`);
  return v;
}

// ---- Eşyalar ----
let yiginlar: Map<number, number> | null = null;
const yiginTuru: YiginTuru = (no) => (yiginlar ??= new Map(sqlSorgu('SELECT Num, ISNULL(Countable, 0) FROM ITEM WHERE Num IS NOT NULL').map((r) => [Number(r[0]), Number(r[1])]))).get(no);
/** Sayfaya giden eşya bilgisi; `uyari` düşüş kurallarıdır, değişimde geçerli değil. */
const gorunum = (e: Esya) => ({ ...e, uyari: [] as string[], yigin: yiginTuru(e.no) === 1 });

export function ara(q: string, arti: number | null, hepsi: boolean) {
  const r = esyaAra(q, arti, hepsi);
  return { toplam: r.toplam, sonuc: r.sonuc.filter((e) => yiginTuru(e.no) !== 2).map(gorunum) };
}

// ---- Denetim ----
export function degisimDenetle(yeni: unknown, yigin: YiginTuru): Degisim {
  const d = (yeni ?? {}) as Partial<Degisim>;
  const taraf = (no: unknown, adet: unknown, ad: string): [number, number] => {
    const n = tam(no, 1, 2_147_483_647, `${ad} eşya numarası`), tur = yigin(n);
    if (tur === undefined) throw hata(400, `Eşya ${n} veritabanında yok`);
    if (tur === 2) throw hata(400, `${n} eşya değil, özel kayıt (Coin, EXP gibi)`);
    return [n, tam(adet, 1, tur === 1 ? ADET_AZAMI : ENVANTER, `${ad} adedi${tur === 1 ? '' : ' (yığılmayan eşya: her biri bir çanta yuvası)'}`)];
  };
  const [istenen, istenenAdet] = taraf(d.istenen, d.istenenAdet, 'İstenen'), [verilen, verilenAdet] = taraf(d.verilen, d.verilenAdet, 'Verilen');
  if (istenen === verilen) throw hata(400, 'İstenen ve verilen aynı eşya olamaz (eşya çoğaltmaya yol açar)');
  return { istenen, istenenAdet, verilen, verilenAdet };
}

// ---- Okuma ----
const SUTUNLAR = ['iIstenen', 'sIstenenAdet', 'iVerilen', 'sVerilenAdet'];
function oku(no?: number): Map<number, Degisim> {
  return new Map(sqlSorgu(`SELECT nNo, ${SUTUNLAR.join(', ')} FROM DEGISIM_LISTESI${no === undefined ? '' : ` WHERE nNo = ${no}`} ORDER BY nNo`).map((r) => {
    const [n, istenen, istenenAdet, verilen, verilenAdet] = r.map(Number);
    return [n, { istenen, istenenAdet, verilen, verilenAdet }];
  }));
}
const tek = (no: number): Degisim | null => oku(no).get(no) ?? null;

export function liste() {
  const kayitlar = [...oku()].map(([no, d]) => ({ no, ...d }));
  const k = esyaKatalogu(), esyalar: Record<number, ReturnType<typeof gorunum>> = {};
  for (const no of kayitlar.flatMap((d) => [d.istenen, d.verilen])) { const e = k.get(no); if (e) esyalar[no] = gorunum(e); }
  return { kayitlar, esyalar };
}

// ---- Yazma ----
function yaz(no: number, durum: Degisim | null): void {
  sqlSorgu("IF OBJECT_ID('DEGISIM_LISTESI_EDITOR_YEDEK') IS NULL SELECT * INTO DEGISIM_LISTESI_EDITOR_YEDEK FROM DEGISIM_LISTESI");
  const n = tam(no, 1, 2_147_483_647, 'Kayıt numarası');
  if (!durum) { sqlSorgu(`DELETE FROM DEGISIM_LISTESI WHERE nNo = ${n}`); return; }
  const d = [durum.istenen, durum.istenenAdet, durum.verilen, durum.verilenAdet].map((v) => tam(v, 1, 2_147_483_647, 'Değer'));
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN;
    IF EXISTS (SELECT 1 FROM DEGISIM_LISTESI WHERE nNo = ${n}) UPDATE DEGISIM_LISTESI SET ${SUTUNLAR.map((s, i) => `${s} = ${d[i]}`).join(', ')} WHERE nNo = ${n}
    ELSE INSERT INTO DEGISIM_LISTESI (nNo, ${SUTUNLAR.join(', ')}) VALUES (${n}, ${d.join(', ')});
    COMMIT`);
}

export function gecmisOku(): Kayit[] {
  if (!fs.existsSync(ayar.gecmis)) return [];
  return fs.readFileSync(ayar.gecmis, 'utf8').split('\n').filter(Boolean).map((s) => JSON.parse(s) as Kayit).reverse();
}

/** Önce geçmişe yazar (eski değer kaybolmasın), sonra veritabanına; veritabanı hata verirse geçmiş satırı geri alınır. */
function kaydet(kayitNo: number, once: Degisim | null, sonra: Degisim | null, geriAlinan?: string): Kayit {
  const k: Kayit = { no: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`, zaman: new Date().toISOString(), kayitNo, once, sonra, ...(geriAlinan ? { geriAlinan } : {}) };
  fs.mkdirSync(path.dirname(ayar.gecmis), { recursive: true });
  const boy = fs.existsSync(ayar.gecmis) ? fs.statSync(ayar.gecmis).size : 0;
  fs.appendFileSync(ayar.gecmis, JSON.stringify(k) + '\n', 'utf8');
  try { yaz(kayitNo, sonra); } catch (e) { fs.truncateSync(ayar.gecmis, boy); throw e; }
  return k;
}

/** no = 0: yeni kayıt. yeni = null: siler. onceki: sayfanın gördüğü hâl (değiştiyse reddedilir). */
export function degisimKaydet(no: unknown, onceki: unknown, yeni: unknown): { no: number; kayit: Kayit | null } {
  let n = tam(no, 0, 2_147_483_647, 'Kayıt numarası');
  let simdiki: Degisim | null = null;
  if (n === 0) {
    if (yeni === null) throw hata(400, 'Silinecek kayıt yok');
    if (Number(sqlSorgu('SELECT COUNT(*) FROM DEGISIM_LISTESI')[0][0]) >= SATIR_AZAMI) throw hata(400, `En çok ${SATIR_AZAMI} değişim olabilir`);
    // silinen numara yeniden kullanılmaz: geçmişten geri alma yanlış kaydın üstüne gelmesin
    n = 1 + Math.max(Number(sqlSorgu('SELECT ISNULL(MAX(nNo), 0) FROM DEGISIM_LISTESI')[0][0]), ...gecmisOku().map((k) => k.kayitNo));
  } else {
    simdiki = tek(n);
    if (!simdiki) throw hata(404, `${n} numaralı kayıt yok`);
  }
  if (!ayni(simdiki, onceki ?? null)) throw hata(409, 'Bu kayıt sayfa açıldıktan sonra değişmiş. Sayfayı yenileyip tekrar deneyin.');
  const sonra = yeni === null ? null : degisimDenetle(yeni, yiginTuru);
  return { no: n, kayit: ayni(simdiki, sonra) ? null : kaydet(n, simdiki, sonra) };
}

export function geriAl(no: unknown): Kayit {
  const k = gecmisOku().find((x) => x.no === no);
  if (!k) throw hata(404, 'Geçmiş kaydı bulunamadı');
  const simdiki = tek(k.kayitNo);
  if (!ayni(simdiki, k.sonra)) throw hata(409, 'Bu kayıttan sonra aynı satır yeniden değişmiş: önce daha yeni değişikliği geri alın.');
  return kaydet(k.kayitNo, simdiki, k.once ? degisimDenetle(k.once, yiginTuru) : null, k.no);
}

/** Geçmişin okunur hâli (adlarla). */
export function gecmisOzet(adet = 500) {
  const k = esyaKatalogu();
  const ad = (no: number) => k.get(no)?.ad ?? String(no);
  const yazi = (d: Degisim | null) => (d ? `${ad(d.istenen)} ×${d.istenenAdet} → ${ad(d.verilen)} ×${d.verilenAdet}` : 'yok');
  return gecmisOku().slice(0, adet).map((x) => ({ no: x.no, zaman: x.zaman, kayitNo: x.kayitNo, geriAlma: !!x.geriAlinan, once: yazi(x.once), sonra: yazi(x.sonra) }));
}
