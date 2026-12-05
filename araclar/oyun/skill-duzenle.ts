// Skill Editor'ün veri tarafı (client/vite.skill.ts çağırır): MAGIC ve MAGIC_TYPE* değerleri; okuma, yazma, geçmiş, geri alma, CSV.
// Alan tanımları client/src/skill/alanlar.ts'te. SQL'e yalnız denetlenmiş TAM SAYILAR girer. Geri alma kaynağı geçmiş dosyasıdır;
// *_EDITOR_YEDEK tabloları yalnız İLK yazmadan önceki hâli tutar. Kayıttan sonra client'ın oyuncu.json'u da güncellenir.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { esyaKatalogu, gecmisSatirlari } from './ganimet-duzenle.ts';
import { beceriKayitlari } from './beceriler.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { execFile } from 'node:child_process';
import { ALANLAR, ALAN_SIRASI, BUFF_ALANLARI, yaziDegeri, type Alan, type Degerler, type Grup, type SkillBilgisi } from '../../client/src/skill/alanlar.ts';

export interface Degisen { skill: number; once: Degerler; sonra: Degerler }
export interface Kayit { no: string; zaman: string; ad: string; skiller: Degisen[]; geriAlinan?: string }
interface Beceri { no: number; ad: string; seviye: number; sayfa: number }

// Ortam değişkenleri yalnız testler için: kullanıcının geçmişine ve client verisine yazılmasın.
export const ayar = {
  gecmis: process.env.KE_SKILL_GECMIS || path.join(DEPO_KOKU, 'skill-duzenlemeleri', 'gecmis.jsonl'),
  oyuncu: process.env.KE_SKILL_OYUNCU || path.join(CIKTI_DIZINI, 'web', 'oyun', 'oyuncu.json'),
};

const hata = (kod: number, mesaj: string) => Object.assign(new Error(mesaj), { kod });
const beceriler = (): Beceri[] => JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'beceri', 'beceriler.json'), 'utf8')) as Beceri[];
function tam(v: unknown, enAz: number, enCok: number, ad: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < enAz || v > enCok) throw hata(400, `${ad}: ${enAz}–${enCok} arası tam sayı olmalı`);
  return v;
}
const numara = (v: unknown) => tam(v, 1, 2_147_483_647, 'Skill numarası');

// ---- Hangi alan hangi skill'de gerçekten etkili (docs/bilgi/skill-alanlari.md) ----
// Sunucu yavaşlatma/sersemletme zarını yalnız bu durumda atar (MagicInstance.cpp ExecuteType4); hücum skill'leri ve kodda yazılı birkaç numara hariç.
const ETKI_BUFF = [6, 40, 47], DUSMAN = [7, 10], ETKI_HARIC = new Set([114509, 115509, 214509, 215509, 492027, 190673, 290673, 190773, 290773]);
/** TYPE3.DirectType 1 can, 2 mana: sayı yalnız bunlarda düzenlenir. */
const DUZ_MIKTAR = [1, 2];

/** MAGIC satırı + tür tablolarındaki satırlar (sütun adıyla). */
export interface HamSkill {
  no: number; ad: string; tip: number; tip2: number; moral: number; hazirlik: number; menzil: number; mana: number; ice: number | null; bekleme: number;
  turler: Partial<Record<number, Record<string, number>>>;
}

export function skillBilgisi(h: HamSkill, grup: Grup): SkillBilgisi {
  const degerler: Degerler = {}, etkisiz: [string, string][] = [];
  const s: SkillBilgisi = { no: h.no, grup, tip: h.tip, tip2: h.tip2, moral: h.moral, hazirlik: h.hazirlik, menzil: h.menzil, degerler, etkisiz };
  if (grup === 'oyuncu' && !h.tip && !h.mana) { etkisiz.push(['Pasif skill', 'ayarlanacak bir değeri yok']); return s; }
  const t = (n: number) => (h.tip === n || h.tip2 === n ? h.turler[n] : undefined);
  const ekle = (...alanlar: Alan[]) => { for (const a of alanlar) { const satir = h.turler[Number(ALANLAR[a].tablo.slice(-1))]; if (satir) degerler[a] = satir[ALANLAR[a].sutun]; } };
  const [t1, t2, t3, t4, t7] = [t(1), t(2), t(3), t(4), t(7)];

  // ---- kullanım ----
  if (grup === 'oyuncu') {
    degerler.mana = h.mana;
    if (h.tip === 1 && !h.hazirlik) etkisiz.push(['İsabet', 'yakın dövüş skill’i oyunda ıskalamaz'], ['Menzil', 'sunucuda sabit: 12 m (yürürken 18 m)']);
    else if (h.tip === 2 && t2) {
      ekle('isabet'); s.isabetTuru = t2.HitType;
      if (t2.NeedArrow) ekle('menzilOk'); else degerler.menzil = h.menzil;
    } else {
      if (h.moral !== 1 || h.menzil) degerler.menzil = h.menzil;
      etkisiz.push(['İsabet', 'bu skill türünde isabet ayarı yok']);
    }
    degerler.bekleme = h.bekleme;
    if (h.hazirlik > 0) degerler.hazirlik = h.hazirlik;
  } else if (grup === 'canavar') {
    if (h.hazirlik > 0) degerler.hazirlik = h.hazirlik;
    etkisiz.push(['Mana, menzil, tekrar kullanım', 'sunucu canavarda denetlemez; ne sıklıkla atılacağı sunucu kodunda sabit']);
  } else {
    etkisiz.push(['Tekrar kullanım ve hazırlık süresi', 'oyun ekranı bunları eşya skill’inde oyunun kendi tablosundan alır; buradan değiştirilmez']);
    if (h.tip === 3 && h.no > 400000 && h.moral === 1 && (t3?.FirstDamage ?? 0) > 0) etkisiz.push(['Ortak iksir beklemesi', 'bütün can/mana iksirlerinde 2,4 sn, sunucu kodunda sabit']);
  }
  if ((h.tip === 4 || h.tip2 === 4) && DUSMAN.includes(h.moral) && ETKI_BUFF.includes(t4?.BuffType ?? -1) && !ETKI_HARIC.has(h.no)) degerler.etkiSansi = h.ice;

  // ---- hasar / iyileştirme ----
  if (t1 && grup === 'oyuncu') { ekle('t1Vurus', 't1Ek', 't1User', 't1Npc'); if (t1.Range > 0) ekle('t1Alan'); }
  if (t2 && grup === 'oyuncu') ekle('t2Hasar', 't2User', 't2Npc');
  if (t3) {
    if (t3.DirectType === 2) s.mana = true;
    if (DUZ_MIKTAR.includes(t3.DirectType)) {
      ekle('t3Ilk', 't3Sureli', 't3Sure');
      if (grup === 'oyuncu') ekle('t3User', 't3Npc'); else if (grup === 'esya') ekle('t3User');
    } else etkisiz.push(['Hasar / iyileştirme miktarı', `özel tür (${t3.DirectType}): salt okunur — anlık ${t3.FirstDamage}, süreli ${t3.TimeDamage}`]);
    if (t3.Radius > 0) ekle('t3Alan');
  }
  if (t7 && grup === 'oyuncu') ekle('t7Hasar');

  // ---- süreli etki ----
  // Sunucu yalnız MAGIC.Type1/Type2'de yazan türü çalıştırır (ör. Master “Leg cutting”: etki satırı var, türü boş).
  if (!t4 && h.turler[4] && grup === 'oyuncu') etkisiz.push(['Süreli etki', 'tabloda bu skill için etki satırı var ama skill’in türü onu çalıştırmıyor']);
  if (t4) {
    ekle('t4Sure');
    if (t4.Radius > 0) ekle('t4Alan');
    const alanlar = BUFF_ALANLARI[t4.BuffType] ?? [];
    // Kullanıcı kararı (2026-12-05): saldırıyı hızlandıran iksir/parşömen oyunda olmayacak.
    if (grup === 'esya' && t4.BuffType === 5) etkisiz.push(['Saldırı hızı', 'saldırı hızlandıran iksir/parşömen kapalı (sizin kararınız)']);
    else ekle(...alanlar);
    if (!alanlar.length) etkisiz.push(['Etki miktarı', 'bu etki türünde (kör etme, sessizlik, görünmezlik gibi) sayı yok']);
  }
  return s;
}

// ---- Okuma ----
const TUR_SUTUNLARI = (t: number) => [...new Set([...(t === 2 ? ['HitType', 'NeedArrow'] : t === 3 ? ['DirectType'] : t === 4 ? ['BuffType'] : []), ...(t === 1 ? ['Range'] : t === 3 || t === 4 ? ['Radius'] : []),
  ...ALAN_SIRASI.filter((a) => ALANLAR[a].tablo === `MAGIC_TYPE${t}`).map((a) => ALANLAR[a].sutun)])];
const anahtarSutunu = (tablo: string) => (tablo === 'MAGIC' ? 'MagicNum' : tablo === 'MAGIC_TYPE7' ? 'nIndex' : 'iNum');

/** Skill'leri okur. Tür tablolarında yinelenen satırda İLK gelen alınır (sunucu da öyle: std::map). */
function oku(nolar: number[], grupBul: (no: number) => Grup, adlar?: Map<number, string>): Map<number, SkillBilgisi> {
  if (!nolar.length) return new Map();
  const liste = nolar.map(numara).join(',');
  const hamlar = new Map<number, HamSkill>(sqlSorgu(`SELECT MagicNum, Type1, Type2, Moral, CastTime, Range, Msp, icelightrate, ReCastTime,
      CASE WHEN EnName LIKE '%[^ -~]%' COLLATE Latin1_General_BIN THEN RTRIM(KrName) ELSE RTRIM(EnName) END FROM MAGIC WHERE MagicNum IN (${liste})`).map((r) => {
    const [no, tip, tip2, moral, hazirlik, menzil, mana, ice, bekleme] = r.slice(0, 9).map((h) => (h === '' ? null : Number(h)));
    adlar?.set(no!, r[9]?.trim() ?? '');
    return [no!, { no: no!, ad: r[9] ?? '', tip: tip ?? 0, tip2: tip2 ?? 0, moral: moral ?? 0, hazirlik: hazirlik ?? 0, menzil: menzil ?? 0, mana: mana ?? 0, ice, bekleme: bekleme ?? 0, turler: {} }];
  }));
  for (const t of [1, 2, 3, 4, 7]) {
    const sutunlar = TUR_SUTUNLARI(t), anahtar = anahtarSutunu(`MAGIC_TYPE${t}`);
    for (const r of sqlSorgu(`SELECT ${anahtar}, ${sutunlar.map((x) => `ISNULL([${x}], 0)`).join(', ')} FROM MAGIC_TYPE${t} WHERE ${anahtar} IN (${liste})`)) {
      const h = hamlar.get(Number(r[0]));
      if (h) h.turler[t] ??= Object.fromEntries(sutunlar.map((x, i) => [x, Number(r[i + 1])]));
    }
  }
  return new Map([...hamlar].map(([no, h]) => [no, skillBilgisi(h, grupBul(no))]));
}

interface Kaynaklar { oyuncu: Map<number, Beceri>; canavar: Map<number, { adlar: Set<string>; model: number }>; esya: Map<number, number[]> }
/** Sahada (açık ve haritası olan bölgelerde) doğan canavar 'm:<sSid>' ve NPC 'n:<sSid>' kayıtları. Ölçü: tarama DOS-16. */
function sahadakiler(): Set<string> {
  const harita = JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'harita', 'bolgeler.json'), 'utf8').replace(/^﻿/, '')) as Record<string, unknown>;
  return new Set(sqlSorgu(`SELECT DISTINCT p.ZoneID, p.NpcID, CASE WHEN p.ActType >= 100 THEN 'n' ELSE 'm' END FROM K_NPCPOS1098 p
      JOIN ZONE_INFO1098 z ON z.ZoneNo = p.ZoneID AND z.Status = 1 WHERE p.NumNPC > 0`).filter(([bolge]) => harita[bolge]).map(([, sid, tur]) => `${tur}:${sid}`));
}
/** Hangi skill kimin: oyuncu (beceriler.json), canavar/NPC (K_MONSTER ve K_NPC.iMagic1..3), eşya (yığılan eşyanın Effect1/2'si). */
function kaynaklar(): Kaynaklar {
  const oyuncu = new Map(beceriler().map((b) => [b.no, b]));
  const canavar: Kaynaklar['canavar'] = new Map(), saha = sahadakiler();
  for (const [no, tur, sid, ad, model] of sqlSorgu(`SELECT x.v, m.tur, m.sSid, RTRIM(m.strName), m.sPid FROM (SELECT 'm' tur, sSid, strName, sPid, iMagic1, iMagic2, iMagic3 FROM K_MONSTER UNION ALL SELECT 'n', sSid, strName, sPid, iMagic1, iMagic2, iMagic3 FROM K_NPC) m
      CROSS APPLY (VALUES (m.iMagic1), (m.iMagic2), (m.iMagic3)) x(v) WHERE x.v > 0 ORDER BY m.sSid`)) {
    const resimli = fs.existsSync(path.join(CIKTI_DIZINI, 'web', 'karakter', `${Number(model)}.glb`));
    // Kullanıcı kararı (2026-12-05): resmi (modeli) olmayan VE sahada doğmayan canavar editörde yok; veritabanından silinmez.
    if (!resimli && !saha.has(`${tur}:${sid}`)) continue;
    const k = canavar.get(Number(no)) ?? { adlar: new Set<string>(), model: 0 };
    k.adlar.add(ad); if (!k.model && resimli) k.model = Number(model);
    canavar.set(Number(no), k);
  }
  const esya: Kaynaklar['esya'] = new Map();
  for (const [no, v] of sqlSorgu('SELECT i.Num, x.v FROM ITEM i CROSS APPLY (VALUES (i.Effect1), (i.Effect2)) x(v) WHERE x.v > 0 AND i.Countable = 1 ORDER BY i.Num')) {
    const l = esya.get(Number(v)) ?? [];
    if (l.at(-1) !== Number(no)) l.push(Number(no));
    esya.set(Number(v), l);
  }
  return { oyuncu, canavar, esya };
}
const grubu = (k: Kaynaklar) => (no: number): Grup => (k.oyuncu.has(no) ? 'oyuncu' : k.canavar.has(no) ? 'canavar' : 'esya');

function okuHepsi(): SkillBilgisi[] {
  const k = kaynaklar(), adlar = new Map<number, string>(), katalog = esyaKatalogu();
  return [...oku([...new Set([...k.oyuncu.keys(), ...k.canavar.keys(), ...k.esya.keys()])], grubu(k), adlar).values()].map((s) => {
    const c = k.canavar.get(s.no), e = [...new Set((k.esya.get(s.no) ?? []).map((n) => katalog.get(n)?.ad ?? `Eşya ${n}`))];
    const kullanan = [...new Set([...(c ? c.adlar : []), ...e].filter(Boolean))];
    if (kullanan.length) { s.kullanan = kullanan.slice(0, 30); s.kullananAdedi = kullanan.length; }
    if (s.grup !== 'oyuncu') s.ad = adlar.get(s.no) || `Skill ${s.no}`;
    if (s.grup === 'canavar') s.model = c!.model;
    if (s.grup === 'esya') { s.ad = e.length ? `${e[0]}${e.length > 1 ? ` (+${e.length - 1})` : ''}` : s.ad; s.simge = katalog.get(k.esya.get(s.no)![0])?.simge; }
    return s;
  });
}
/** Canavar/eşya skill'leri beceriler.json'da yok: önizleme kaydı oyunun skill tablosundan aynı biçimde üretilir. */
function onizlemeEkle(skiller: SkillBilgisi[]): SkillBilgisi[] {
  const od = new OyunDosyalari();
  try {
    const { satirlar, kayit, duzelt } = beceriKayitlari(od);
    const tablo = new Map(satirlar.map((r) => [Number(r[0]), r]));
    for (const s of skiller) {
      const r = s.grup === 'oyuncu' ? undefined : tablo.get(s.no);
      if (!r) continue;
      s.onizleme = duzelt(kayit(r, null));
      if (s.grup === 'canavar' && s.onizleme.ad) s.ad = String(s.onizleme.ad); // veritabanındaki adlar çoğunlukla not/açıklama
    }
  } finally { od.kapat(); }
  return skiller;
}
export const liste = (): SkillBilgisi[] => onizlemeEkle(okuHepsi());

// ---- Denetim ----
/** Sayfanın gördüğü (onceki) ile istediği (yeni) arasındaki farkı denetler; yalnız değişen alanlar döner. */
export function farkDenetle(simdiki: Degerler, onceki: Degerler, yeni: Degerler): Degerler {
  const fark: Degerler = {};
  for (const [alan, deger] of Object.entries(yeni) as [Alan, number | null][]) {
    if (!Object.hasOwn(ALANLAR, alan)) throw hata(400, `Bilinmeyen alan: ${alan}`);
    if (deger === onceki[alan]) continue;
    const t = ALANLAR[alan];
    if (!(alan in simdiki)) throw hata(400, `${t.ad} bu skill'de yok`);
    if (simdiki[alan] !== onceki[alan]) throw hata(409, 'Bu skill sayfa açıldıktan sonra değişmiş. Sayfayı yenileyip tekrar deneyin.');
    fark[alan] = tam(deger, t.enAz, t.enCok, t.ad);
  }
  return fark;
}

/** Farkın bir hedef skill'e (kendisi ya da kopyası) uygulanışı: hedefte olmayan ve zaten aynı olan alanlar atlanır. */
export function degisen(hedef: { no: number; degerler: Degerler }, fark: Degerler): Degisen | null {
  const alanlar = (Object.keys(fark) as Alan[]).filter((a) => a in hedef.degerler && hedef.degerler[a] !== fark[a]);
  if (!alanlar.length) return null;
  return { skill: hedef.no, once: Object.fromEntries(alanlar.map((a) => [a, hedef.degerler[a]])), sonra: Object.fromEntries(alanlar.map((a) => [a, fark[a]])) };
}

// ---- Yazma ----
function sqlYaz(yazilacak: { skill: number; degerler: Degerler }[]): void {
  const komutlar: string[] = [], tablolar = new Set<string>();
  for (const { skill, degerler } of yazilacak) {
    for (const [alan, v] of Object.entries(degerler) as [Alan, number | null][]) {
      // Aralık denetimi farkDenetle'de; burada yalnız tam sayı güvencesi (geri almada eski değer editör sınırının dışında olabilir).
      const t = ALANLAR[alan], deger = v === null ? 'NULL' : tam(v, -2_147_483_648, 2_147_483_647, t.ad), nerede = `${anahtarSutunu(t.tablo)} = ${numara(skill)}`;
      tablolar.add(t.tablo);
      // MAGIC_TYPE1'de bazı numaralar iki satır ve farklı: yalnız sunucunun kullandığı ilk satır yazılır.
      komutlar.push(t.tablo === 'MAGIC_TYPE1'
        ? `;WITH ilk AS (SELECT TOP (1) * FROM MAGIC_TYPE1 WHERE ${nerede}) UPDATE ilk SET [${t.sutun}] = ${deger}`
        : `UPDATE ${t.tablo} SET [${t.sutun}] = ${deger} WHERE ${nerede}`);
    }
  }
  for (const t of tablolar) sqlSorgu(`IF OBJECT_ID('${t}_EDITOR_YEDEK') IS NULL SELECT * INTO ${t}_EDITOR_YEDEK FROM ${t}`);
  sqlSorgu(`SET XACT_ABORT ON; BEGIN TRAN; ${komutlar.join('; ')}; COMMIT`);
}

type Yazilan = { skill: number; degerler: Degerler }[];
/** oyuncu.json'daki skill kuralları (oyuncu-disa-aktar.ps1 ile tam yeniden üretim aynı sonucu verir). Client'ın okumadığı alanlar yazılmaz. */
export function oyuncuYamala(oyuncu: { beceri: Record<string, Record<string, unknown>>; yavaslatma?: Record<string, { hiz: number }> }, yazilan: Yazilan): number {
  // alan → [oyuncu.json'daki alt nesne ('' = kuralın kendisi), ad]
  const YER: Partial<Record<Alan, [string, string]>> = {
    mana: ['', 'msp'], menzil: ['', 'menzil'], bekleme: ['', 'yenidenKullanim'], hazirlik: ['', 'hazirlik'], isabet: ['tip2v', 'isabet'], t2Hasar: ['tip2v', 'hasar'],
    t1Vurus: ['tip1', 'vurus'], t1Ek: ['tip1', 'ekHasar'], t1Npc: ['tip1', 'canavarYuzde'], t3Ilk: ['tip3', 'ilk'], t3Sureli: ['tip3', 'sureli'], t3Sure: ['tip3', 'sure'], t3Alan: ['tip3', 'yaricap'],
    t7Hasar: ['tip7', 'hasar'], t4Sure: ['tip4', 'sure'], t4Hiz: ['tip4', 'hiz'], t4AC: ['tip4', 'ac'], t4ACPct: ['tip4', 'acYuzde'], t4SaldiriHizi: ['tip4', 'saldiriHizi'],
  };
  let n = 0;
  for (const { skill, degerler } of yazilan) {
    const b = oyuncu.beceri[String(skill)], yavas = oyuncu.yavaslatma?.[String(skill)];
    if (yavas && typeof degerler.t4Hiz === 'number') { yavas.hiz = degerler.t4Hiz; n++; }
    if (!b) continue;
    for (const [alan, v] of Object.entries(degerler) as [Alan, number][]) {
      const yer = YER[alan];
      if (!yer) continue;
      const hedef = (yer[0] ? b[yer[0]] : b) as Record<string, unknown> | undefined;
      if (hedef) { hedef[yer[1]] = v; n++; }
    }
  }
  return n;
}

function oyuncuGuncelle(yazilan: Yazilan): string | undefined {
  try {
    const o = JSON.parse(fs.readFileSync(ayar.oyuncu, 'utf8').replace(/^\uFEFF/, ''));
    if (!oyuncuYamala(o, yazilan)) return;
    fs.writeFileSync(`${ayar.oyuncu}.yeni`, JSON.stringify(o));
    fs.renameSync(`${ayar.oyuncu}.yeni`, ayar.oyuncu);
  } catch (e) {
    return `Veritabanına yazıldı ama oyun ekranının verisi (oyuncu.json) güncellenemedi: ${(e as Error).message}`;
  }
}

/** İksir/parşömen miktarı değişince oyun ekranının iksir.json'u yeniden üretilir (npm run iksirler). */
function iksirleriYenile(yazilan: Yazilan): Promise<string | undefined> {
  const esya = kaynaklar().esya;
  if (!yazilan.some((y) => esya.has(y.skill))) return Promise.resolve(undefined);
  return new Promise((bitti) => {
    execFile(process.execPath, [path.join(DEPO_KOKU, 'araclar', 'oyun', 'iksirler.ts')], { cwd: path.join(DEPO_KOKU, 'araclar'), windowsHide: true, timeout: 60_000 },
      (e) => bitti(e ? 'Veritabanına yazıldı ama iksir verisi yenilenemedi: araclar klasöründe npm run iksirler çalıştırın.' : undefined));
  });
}

/** Önce geçmişe yazar (eski değer kaybolmasın), sonra veritabanına; veritabanı hata verirse geçmiş satırı geri alınır. */
async function uygula(ad: string, skiller: Degisen[], geriAlinan?: string): Promise<{ kayit: Kayit; uyari?: string }> {
  const kayit: Kayit = { no: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`, zaman: new Date().toISOString(), ad, skiller, ...(geriAlinan ? { geriAlinan } : {}) };
  const yazilacak = skiller.map((s) => ({ skill: s.skill, degerler: s.sonra }));
  fs.mkdirSync(path.dirname(ayar.gecmis), { recursive: true });
  const boy = fs.existsSync(ayar.gecmis) ? fs.statSync(ayar.gecmis).size : 0;
  fs.appendFileSync(ayar.gecmis, JSON.stringify(kayit) + '\n', 'utf8');
  try { sqlYaz(yazilacak); } catch (e) { fs.truncateSync(ayar.gecmis, boy); throw e; }
  const uyari = [oyuncuGuncelle(yazilacak), await iksirleriYenile(yazilacak)].filter(Boolean).join(' ');
  return { kayit, uyari: uyari || undefined };
}

/** no: sayfada düzenlenen skill; kopyalar: aynı değişikliğin uygulanacağı aynı adlı oyuncu skill'leri. */
export async function skillKaydet(no: unknown, onceki: unknown, yeni: unknown, kopyalar: unknown = []): Promise<{ kayit: Kayit | null; uyari?: string }> {
  const n = numara(no), k = kaynaklar(), ad = (x: number) => k.oyuncu.get(x)?.ad.toLowerCase();
  if (!k.oyuncu.has(n) && !k.canavar.has(n) && !k.esya.has(n)) throw hata(404, `${n} düzenlenebilir bir skill değil`);
  if (!Array.isArray(kopyalar) || kopyalar.length > 40 || kopyalar.some((x) => !ad(x as number) || ad(x as number) !== ad(n))) throw hata(400, 'Kopyalar yalnız aynı adlı oyuncu skill’leri olabilir');
  const hepsi = [...new Set([n, ...(kopyalar as number[])])], simdiki = oku(hepsi, grubu(k));
  const asil = simdiki.get(n);
  if (!asil) throw hata(404, `${n} veritabanında yok`);
  const fark = farkDenetle(asil.degerler, (onceki ?? {}) as Degerler, (yeni ?? {}) as Degerler);
  const skiller = hepsi.flatMap((x) => { const s = simdiki.get(x); return s ? degisen(s, fark) ?? [] : []; });
  if (!skiller.length) return { kayit: null };
  return uygula(k.oyuncu.get(n)?.ad ?? `Skill ${n}`, skiller);
}

export const gecmisOku = (): Kayit[] => gecmisSatirlari<Kayit>(ayar.gecmis).kayitlar.reverse();

export async function geriAl(no: unknown): Promise<{ kayit: Kayit; uyari?: string }> {
  const k = gecmisOku().find((x) => x.no === no);
  if (!k) throw hata(404, 'Geçmiş kaydı bulunamadı');
  const kaynak = kaynaklar(), simdiki = oku(k.skiller.map((s) => s.skill), grubu(kaynak));
  for (const s of k.skiller) {
    const d = simdiki.get(s.skill)?.degerler ?? {};
    if ((Object.keys(s.sonra) as Alan[]).some((a) => !Object.hasOwn(ALANLAR, a) || d[a] !== s.sonra[a])) throw hata(409, `Bu kayıttan sonra skill ${s.skill} yeniden değişmiş: önce daha yeni değişikliği geri alın.`);
  }
  return uygula(k.ad, k.skiller.map((s) => ({ skill: s.skill, once: s.sonra, sonra: s.once })), k.no);
}

// ---- Okunur çıktılar ----
export function gecmisOzet(adet = 500) {
  const { kayitlar, bozuk } = gecmisSatirlari<Kayit>(ayar.gecmis);
  const yazi = (d: Degerler) => (Object.entries(d) as [Alan, number | null][]).map(([a, v]) => `${ALANLAR[a]?.ad ?? a} ${ALANLAR[a] ? yaziDegeri(a, v) : v}`).join(' · ');
  const satirlar = kayitlar.reverse().slice(0, adet).map((k) => ({
    no: k.no, zaman: k.zaman, geriAlma: !!k.geriAlinan, skill: k.skiller[0].skill, ad: k.ad,
    diger: k.skiller.length - 1, once: yazi(k.skiller[0].once), sonra: yazi(k.skiller[0].sonra),
  }));
  return bozuk ? [{ no: '', bozuk }, ...satirlar] : satirlar;
}

/** CSV'de sütun adları tekil olsun: aynı ad birden çok tür tablosunda geçiyor. */
const csvBasligi = (a: Alan) => { const t = ALANLAR[a]; return t.bolum === 'hasar' ? `${t.ad} (${({ 1: 'yakın dövüş', 2: 'ok', 3: 'büyü', 7: 'tür 7' } as Record<string, string>)[t.tablo.slice(-1)]})` : t.bolum === 'etki' ? `Etki: ${t.ad}` : t.ad; };
export function csv(): string {
  const oyuncu = new Map(beceriler().map((b) => [b.no, b]));
  const hucre = (v: unknown) => { const s = String(v ?? ''); return /[",\r\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"` : s; };
  const satirlar = okuHepsi().map((s) => [s.no, s.grup, oyuncu.get(s.no)?.ad ?? s.ad, oyuncu.get(s.no)?.sayfa, oyuncu.get(s.no)?.seviye, ...ALAN_SIRASI.map((a) => (s.degerler[a] === undefined || s.degerler[a] === null ? '' : yaziDegeri(a, s.degerler[a])))]);
  return '﻿' + [['numara', 'grup', 'ad', 'sayfa', 'seviye_veya_puan', ...ALAN_SIRASI.map(csvBasligi)], ...satirlar].map((s) => s.map(hucre).join(',')).join('\r\n') + '\r\n';
}
