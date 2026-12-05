// Düzenleme dosyasının biçimi ve denetimi. three KULLANMAZ: hem tarayıcı (duzenleme.ts) hem Vite uç noktası (vite.duzenleme.ts, POST) AYNI denetimi çağırır.
// Biçim ve koordinat sözleşmesi: docs/duzenleyici.md ve duzenleme.ts başı.

/** Nesne kimliği: `.opd` sıra numarası (sayı) ya da EK_NESNELER için "ek_0" gibi yazı. Düzenleyicide eklenen yeni nesneler "e1"… */
export type NesneKimligi = number | string;
export interface NesneDonusumu { konum: [number, number, number]; donus: [number, number, number, number]; olcek: [number, number, number] }

/** NPC düzenlemesi: `kayit` = harita/<ad>/npc.json npc[] sırası (ekle'de yok), `eski` = o kaydın özgün değerleri (eşleşme güvencesi). sil'de sid/x/z/yon eski değerlerdir. yon derece 0-359. */
export interface NpcDuzenlemesi { islem: 'ekle' | 'tasi' | 'sil'; kayit?: number; eski?: { sid: number; x: number; z: number; yon: number }; sid: number; x: number; z: number; yon: number }
/** Canavar bölgesi düzenlemesi: `kayit` = harita/<ad>/canavar.json yerlesim[] sırası. Bölge KAREDİR (sunucu NpcThread): x,z merkez, alan yarı kenar (iRange), dogus saniye (RegTime). */
export interface CanavarDuzenlemesi { islem: 'ekle' | 'degistir' | 'sil'; kayit?: number; eski?: { sid: number; x: number; z: number; alan: number; adet: number; dogus: number }; sid: number; x: number; z: number; alan: number; adet: number; dogus: number; /** yalnız yön değiştirildiyse (0-359); yoksa veritabanındaki kalır */ yon?: number }

/** NPC/canavar TÜRÜ değişikliği (K_NPC / K_MONSTER): bütün haritaları etkiler. `eski` = düzenleyicinin gördüğü veritabanı değerleri; `boyut` (yüzde) yalnız canavarda. */
export interface TurDuzenlemesi { tur: 'npc' | 'canavar'; sid: number; eski: { ad: string; boyut?: number }; ad?: string; boyut?: number }
export const AD_SINIRI = 40;
export const BOY_SINIRI = [10, 1000] as const;
/** Yeni ad yazılabilir mi; değilse Türkçe nedeni. Veritabanı sütunu Latin1: ş ğ ı İ saklanamaz. */
export function adHatasi(ad: string): string | null {
  if (!ad || ad !== ad.trim()) return 'Ad boş olamaz; başında ya da sonunda boşluk olamaz.';
  if (ad.length > AD_SINIRI) return `Ad en çok ${AD_SINIRI} harf olabilir.`;
  if (/[ğĞşŞıİ]/.test(ad)) return 'ş, ğ, ı, İ harfleri veritabanına yazılamıyor; bu harfleri kullanma (ç, ö, ü olur).';
  if (!/^[\x20-\x7e\xa0-\xff]+$/.test(ad) || /[|$]/.test(ad)) return 'Adda yalnız Latin harfleri, sayılar ve noktalama olabilir (| ve $ olmaz).';
  return null;
}

export interface HaritaDuzenlemesi {
  surum: 1;
  harita: string;
  /** Düzenleme yapıldığı andaki glb kök düğüm sayısı (eklenenler hariç): glb yeniden üretilip kimlikler kayarsa uyarı için. */
  kokSayisi?: number;
  /** Aynı glb'nin kök düğüm kimlik+ad özeti (8 onaltılık hane): sayı aynı kalıp kimlikler kayarsa da uyuşmazlık yakalanır. */
  kokOzeti?: string;
  nesneler: {
    degisti: (NesneDonusumu & { id: NesneKimligi })[];
    silindi: NesneKimligi[];
    eklendi: (NesneDonusumu & { yeniId: string; ornek: string })[];
  };
  npc: NpcDuzenlemesi[];
  canavar: CanavarDuzenlemesi[];
  /** Ad / boy değişiklikleri (yoksa alan hiç yazılmaz). */
  turler?: TurDuzenlemesi[];
  /** Düzenleme yapıldığı andaki harita/<ad>/npc.json ve canavar.json'un kayıt sayısı + özeti: dosya (dışa aktarım) sonradan değiştiyse npc/canavar işlemleri reddedilir/uygulanmaz. */
  npcTaban?: Taban;
  canavarTaban?: Taban;
  /** Araç bu haritanın npc/canavar kayıtlarını her uygulayışında bir artırır: açık eski bir editör sekmesi (eski sayı) kayıt yapamaz. */
  uygulamaNo?: number;
  /** Sunucu bölge numarası (ZONE_INFO1098.ZoneNo); çok bölgeli haritalarda hangi bölgeye uygulanacağı. Araç .smd'sinin bu haritayla aynı olduğunu doğrular. */
  bolge?: number;
  /** Nesne çarpışmasının son uygulanışı (yalnız duzenleme-uygula.ts yazar; uç nokta diskteki hâlini korur, editör göndermez). */
  carpisma?: CarpismaIsareti;
}
/** `ozet` = uygulanan `nesneler` bölümünün, `istemci` = yazılan carpisma.bin'in SHA-256'sı (sunucuya çarpışma yazılmaz). */
export interface CarpismaIsareti { uygulamaNo: number; ozet: string; istemci: string }
export interface Taban { sayi: number; ozet: string }

export const HARITA_ADI = /^[a-z0-9_]+$/;

/** FNV-1a (32 bit), 8 onaltılık hane. Tarayıcı, uç nokta ve araç aynı işlevi kullanır. */
function fnv(metin: string): string {
  let h = 0x811c9dc5;
  for (const ch of metin) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
const tabanHesapla = (liste: Record<string, unknown>[], alanlar: string[]): Taban => ({ sayi: liste.length, ozet: fnv(liste.map((k) => `${alanlar.map((a) => String(k[a])).join(',')};`).join('')) });
/** glb kök düğümlerinin (sırayla) kimlik + özgün ad özeti: düzenleme dosyasının `kokOzeti` alanı. */
export const kokOzetiHesapla = (ciftler: [NesneKimligi, string][]): string => fnv(ciftler.map(([id, ad]) => `${id}|${ad};`).join(''));
/** harita/<ad>/npc.json içindeki npc[] dizisinin tabanı. */
export const npcTabani = (npc: Record<string, unknown>[]): Taban => tabanHesapla(npc, ['sid', 'x', 'z', 'yon']);
/** harita/<ad>/canavar.json içindeki yerlesim[] dizisinin tabanı. */
export const canavarTabani = (yerlesim: Record<string, unknown>[]): Taban => tabanHesapla(yerlesim, ['sid', 'x', 'z', 'alan', 'adet', 'dogus']);
export const tabanEsit = (a: Taban | undefined, b: Taban): boolean => !!a && a.sayi === b.sayi && a.ozet === b.ozet;
const KONUM_SINIRI = 1e6;
const SIFIR = 1e-6;

const sayilar = (a: unknown, n: number): a is number[] => Array.isArray(a) && a.length === n && a.every((x) => typeof x === 'number' && Number.isFinite(x));
const kimlikMi = (x: unknown): x is NesneKimligi => typeof x === 'number' || (typeof x === 'string' && x.length > 0);
const nesneMi = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function donusumDenetle(o: unknown, yer: string): NesneDonusumu {
  if (!nesneMi(o)) throw new Error(`${yer} bir nesne değil`);
  const { konum, donus, olcek } = o;
  if (!sayilar(konum, 3) || konum.some((v) => Math.abs(v) > KONUM_SINIRI)) throw new Error(`${yer}: konum geçersiz`);
  if (!sayilar(donus, 4) || Math.hypot(...donus) < SIFIR) throw new Error(`${yer}: dönme geçersiz (dört sayı, sıfır olamaz)`);
  if (!sayilar(olcek, 3) || olcek.some((v) => Math.abs(v) < SIFIR || Math.abs(v) > KONUM_SINIRI)) throw new Error(`${yer}: ölçek geçersiz (sıfır olamaz)`);
  return { konum: [konum[0], konum[1], konum[2]], donus: [donus[0], donus[1], donus[2], donus[3]], olcek: [olcek[0], olcek[1], olcek[2]] };
}

const sayi = (v: unknown, en: number, cok: number, tam = false): v is number => typeof v === 'number' && Number.isFinite(v) && v >= en && v <= cok && (!tam || Number.isInteger(v));
type Alanlar = [string, number, number, boolean][];
function kayitDenetle<T extends { islem: string; kayit?: number; eski?: Record<string, number> }>(o: unknown, yer: string, islemler: string[], alanlar: Alanlar, eskiAlanlar: Alanlar = alanlar): T {
  if (!nesneMi(o)) throw new Error(`${yer} bir nesne değil`);
  if (typeof o.islem !== 'string' || !islemler.includes(o.islem)) throw new Error(`${yer}: islem geçersiz (${islemler.join('|')})`);
  const cikti: Record<string, unknown> = { islem: o.islem };
  for (const [ad, en, cok, tam] of alanlar) { if (!sayi(o[ad], en, cok, tam)) throw new Error(`${yer}: ${ad} geçersiz (${en}-${cok}${tam ? ', tam sayı' : ''})`); cikti[ad] = o[ad]; }
  if (o.islem === 'ekle') { if (o.kayit !== undefined || o.eski !== undefined) throw new Error(`${yer}: ekle kaydında kayit/eski olmaz`); return cikti as unknown as T; }
  if (!sayi(o.kayit, 0, 1e6, true)) throw new Error(`${yer}: kayit (sıra numarası) geçersiz`);
  if (!nesneMi(o.eski)) throw new Error(`${yer}: eski (özgün değerler) eksik`);
  if (o.eski.sid !== o.sid) throw new Error(`${yer}: sid eski.sid ile aynı olmalı (tür değiştirilemez; sil + ekle kullanın)`);
  const eski: Record<string, number> = {};
  for (const [ad, en, cok, tam] of eskiAlanlar) { if (!sayi(o.eski[ad], en, cok, tam)) throw new Error(`${yer}: eski.${ad} geçersiz`); eski[ad] = o.eski[ad] as number; }
  return { ...cikti, kayit: o.kayit, eski } as unknown as T;
}
// Sınırlar (müdür kararı + gerçek veri): x,z haritanın içinde (0..genişlik); yön 0-359; alan 1-200; adet 1-100; doğma 5-32767 sn (veritabanı RegTime smallint). İSTİSNA: gerçek haritalarda alan 0 olan patron bölgeleri var (sabit noktada doğma);
// alan 0 yalnız mevcut kaydın alanı 0'dan DEĞİŞTİRİLMEDEN kalıyorsa kabul edilir (başka bölgeye alan 0 verilemez).
/** Harita genişliği (m): arazi.json'daki boyut ve birimden; Arazi sınıfıyla aynı formül. */
export const haritaGenisligi = (arazi: { boyut: number; birim: number }): number => (arazi.boyut - 1) * arazi.birim;
const npcAlanlari = (g: number): Alanlar => [['sid', 0, 1e6, true], ['x', 0, g, true], ['z', 0, g, true], ['yon', 0, 359, true]];
/** Özgün kayıttaki yön veritabanında ne yazıyorsa odur (360 olan satırlar var). */
const eskiNpcAlanlari = (g: number): Alanlar => npcAlanlari(g).map((a): Alanlar[number] => (a[0] === 'yon' ? ['yon', -32768, 32767, true] : a));
const canavarAlanlari = (g: number, alanEn: number): Alanlar => [['sid', 0, 1e6, true], ['x', 0, g, true], ['z', 0, g, true], ['alan', alanEn, 200, true], ['adet', 1, 100, true], ['dogus', 5, 32767, true]];

function turDenetle(o: unknown, yer: string): TurDuzenlemesi {
  if (!nesneMi(o) || (o.tur !== 'npc' && o.tur !== 'canavar') || !sayi(o.sid, 0, 1e6, true)) throw new Error(`${yer}: tur (npc|canavar) ya da sid geçersiz`);
  const e = o.eski;
  // eski ad veritabanında ne yazıyorsa odur; yalnız SQL'e sorunsuz girebilmesi denetlenir
  if (!nesneMi(e) || typeof e.ad !== 'string' || e.ad.length > 150 || /[\x00-\x1f]|\$\(/.test(e.ad)) throw new Error(`${yer}: eski.ad geçersiz`);
  const k: TurDuzenlemesi = { tur: o.tur, sid: o.sid, eski: { ad: e.ad } };
  if (o.ad !== undefined) {
    const neden = typeof o.ad === 'string' ? adHatasi(o.ad) : 'Ad yazı olmalı.';
    if (neden) throw new Error(`${yer}: ${neden}`);
    k.ad = o.ad as string;
  }
  if (o.boyut !== undefined) {
    if (o.tur !== 'canavar' || !sayi(o.boyut, BOY_SINIRI[0], BOY_SINIRI[1], true) || !sayi(e.boyut, 0, 32767, true)) throw new Error(`${yer}: boy geçersiz (yalnız canavarda, ${BOY_SINIRI[0]}-${BOY_SINIRI[1]}, eski.boyut ile)`);
    k.boyut = o.boyut; k.eski.boyut = e.boyut as number;
  }
  if (k.ad === undefined && k.boyut === undefined) throw new Error(`${yer}: değişen ad ya da boy yok`);
  return k;
}

/** Dosyayı denetler ve YALNIZ bilinen alanlarla temizlenmiş hâlini döndürür; geçersizse nedenini söyleyen bir Error fırlatır. */
export function duzenlemeDenetle(x: unknown, harita: string, genislik = 4096): HaritaDuzenlemesi {
  if (!nesneMi(x)) throw new Error('dosya bir nesne değil');
  if (x.surum !== 1) throw new Error(`desteklenmeyen sürüm: ${String(x.surum)}`);
  if (x.harita !== harita) throw new Error(`dosya başka bir harita için (${String(x.harita)})`);
  const n = nesneMi(x.nesneler) ? x.nesneler : null;
  if (!n || !Array.isArray(n.degisti) || !Array.isArray(n.silindi) || !Array.isArray(n.eklendi)) throw new Error('nesneler bölümü eksik (degisti, silindi, eklendi dizileri)');
  const degisti = n.degisti.map((c, i) => {
    const yer = `degisti[${i}]`;
    if (!nesneMi(c) || !kimlikMi(c.id)) throw new Error(`${yer}: kimlik geçersiz`);
    return { id: c.id, ...donusumDenetle(c, yer) };
  });
  const silindi = n.silindi.map((id, i) => { if (!kimlikMi(id)) throw new Error(`silindi[${i}]: kimlik geçersiz`); return id; });
  const eklendi = n.eklendi.map((e, i) => {
    const yer = `eklendi[${i}]`;
    if (!nesneMi(e) || typeof e.yeniId !== 'string' || !e.yeniId || typeof e.ornek !== 'string' || !e.ornek) throw new Error(`${yer}: yeniId/ornek geçersiz`);
    return { yeniId: e.yeniId, ornek: e.ornek, ...donusumDenetle(e, yer) };
  });
  if (x.npc !== undefined && !Array.isArray(x.npc)) throw new Error('npc bir dizi olmalı');
  if (x.canavar !== undefined && !Array.isArray(x.canavar)) throw new Error('canavar bir dizi olmalı');
  const npc = ((x.npc as unknown[] | undefined) ?? []).map((e, i) => kayitDenetle<NpcDuzenlemesi>(e, `npc[${i}]`, ['ekle', 'tasi', 'sil'], npcAlanlari(genislik), eskiNpcAlanlari(genislik)));
  const canavar = ((x.canavar as unknown[] | undefined) ?? []).map((e, i) => {
    const sifirAlan = nesneMi(e) && e.islem !== 'ekle' && e.alan === 0 && nesneMi(e.eski) && e.eski.alan === 0;
    const k = kayitDenetle<CanavarDuzenlemesi>(e, `canavar[${i}]`, ['ekle', 'degistir', 'sil'], canavarAlanlari(genislik, sifirAlan ? 0 : 1), canavarAlanlari(genislik, 0));
    const yon = (e as Record<string, unknown>).yon;
    if (yon === undefined) return k;
    if (!sayi(yon, 0, 359, true)) throw new Error(`canavar[${i}]: yon geçersiz (0-359, tam sayı)`);
    return { ...k, yon };
  });
  if (x.turler !== undefined && !Array.isArray(x.turler)) throw new Error('turler bir dizi olmalı');
  const turler = ((x.turler as unknown[] | undefined) ?? []).map((e, i) => turDenetle(e, `turler[${i}]`));
  if (new Set(turler.map((t) => `${t.tur}:${t.sid}:${t.eski.ad}`)).size !== turler.length) throw new Error('turler: aynı tür birden çok kez geçiyor');
  if (x.kokSayisi !== undefined && !(Number.isInteger(x.kokSayisi) && (x.kokSayisi as number) >= 0)) throw new Error('kokSayisi geçersiz');
  if (x.kokOzeti !== undefined && !(typeof x.kokOzeti === 'string' && /^[0-9a-f]{8}$/.test(x.kokOzeti))) throw new Error('kokOzeti geçersiz');
  const taban = (t: unknown, ad: string): Taban | undefined => {
    if (t === undefined) return undefined;
    if (!nesneMi(t) || !sayi(t.sayi, 0, 1e7, true) || typeof t.ozet !== 'string' || !/^[0-9a-f]{8}$/.test(t.ozet)) throw new Error(ad + ' geçersiz (sayi, ozet)');
    return { sayi: t.sayi, ozet: t.ozet };
  };
  const npcTaban = taban(x.npcTaban, 'npcTaban'), canavarTaban = taban(x.canavarTaban, 'canavarTaban');
  if (x.uygulamaNo !== undefined && !sayi(x.uygulamaNo, 0, 1e9, true)) throw new Error('uygulamaNo geçersiz');
  if (x.bolge !== undefined && !sayi(x.bolge, 0, 65535, true)) throw new Error('bolge geçersiz (sunucu bölge numarası)');
  const c = x.carpisma, sha = (v: unknown) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
  if (c !== undefined && !(nesneMi(c) && sayi(c.uygulamaNo, 1, 1e9, true) && sha(c.ozet) && sha(c.istemci))) throw new Error('carpisma işareti geçersiz');
  const carpisma = c as CarpismaIsareti | undefined;
  return {
    surum: 1, harita, ...(carpisma ? { carpisma: { uygulamaNo: carpisma.uygulamaNo, ozet: carpisma.ozet, istemci: carpisma.istemci } } : {}),
    ...(npcTaban ? { npcTaban } : {}), ...(canavarTaban ? { canavarTaban } : {}), ...(x.uygulamaNo !== undefined ? { uygulamaNo: x.uygulamaNo as number } : {}), ...(x.bolge !== undefined ? { bolge: x.bolge as number } : {}), ...(x.kokSayisi !== undefined ? { kokSayisi: x.kokSayisi as number } : {}), ...(x.kokOzeti !== undefined ? { kokOzeti: x.kokOzeti as string } : {}),
    nesneler: { degisti, silindi, eklendi }, npc, canavar, ...(turler.length ? { turler } : {}),
  };
}
