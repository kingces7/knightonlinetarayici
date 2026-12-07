// Tek oyunculu mod verileri (canavar türleri, eşya listesi, seviye tablosu).
// Not: Gerçek değerler sunucu veritabanında; sunucu bağlandığında oradan gelecek.

import { premiumTamirUcreti, satisBoleni, tamirUcreti } from '../../../kopru/protokol/envanter.ts';
import { birKez } from './birKez.ts';

export interface EsyaTanimi {
  /** Şimdiki dayanıklılık (sunucu: giyili/çanta yuvası kaydı ve WIZ_DURATION); yoksa azami (`dayanim`) sayılır. */ suru?: number;
  /** Sunucu eşya bayrağı (1 kiralık, 3 kopya, 4 mühürlü, 8 bağlı); 0 ise yazılmaz. */ bayrak?: number;
  /** Görünüm kaynağı (Item_Org 7. sütun): zırh parçası dosya adı bundan türetilir (giyim/<ırk>/<kaynak>.glb); yoksa 0. */ kaynak?: number;
  /** Item Editor'de kopyalanan eşya: kaynağının numarası (elde taşınan silah/kalkan modeli numarayla bulunur). */ modelNo?: number;
  /** Sunucudaki TAM eşya numarası (son 3 hane yükseltme/ek kodu); sunucuya giden her istekte bu kullanılır. Yerel eşyalarda yoktur. */ sunucuNo?: number;
  /** Ad sunucu listesinden geldi (ek.json `ad`): ipucu numaradan (+N) eklemez. */ sunucuAdi?: boolean;
  no: number; ad: string; aciklama: string; simge: string;
  /** NPC mağazasındaki eşya: ipucundaki alış fiyatı bölge vergisiyle gösterilir. */ npcAlis?: boolean; /** Yığınlanabilir mi (eşya tablosu Countable: iksir, ok, kâğıt…)? `adet` = bu yuvadaki sayı. */ sayilabilir?: boolean; adet?: number; tur: 'silah' | 'zirh' | 'kalkan' | 'sarf'; /** Orijinal eşya bilgisi alanları (tum.json; npm run tum-esyalar). */ irk?: number; sinif?: number; menzil?: number; agirlik?: number; dayanim?: number; gerekSeviye?: number; gerekGuc?: number; gerekSta?: number; gerekCev?: number; gerekZeka?: number; gerekBuyu?: number; sinifDerece?: number; /** eşya türü numarası (silah: 21 kılıç, 31 balta…) */ tip: number; /** eşyanın giyileceği yuva kodu (sunucu ItemSlot: 0 çift el seçmeli, 1 sağ el, 3 iki elli, 5 gövde, 6 bacak, 7 kask, 8 eldiven, 9 bot…) */ yuva: number; /** başlangıç eşyası: ganimet olarak düşmez */ baslangic?: boolean; hasar: number; /** vuruş gecikmesi (100 = 1 sn) */ gecikme: number; savunma: number; fiyat: number;
}

export interface CanavarTuru {
  sid: number; // sunucu K_MONSTER numarası
  model: number; // NPC_Looks numarası (/karakter/<model>.glb)
  ad: string;
  seviye: number;
  can: number;
  hasar: number; // sunucu sDamage (formülde toplam vuruş gücü)
  ac: number; isabet: number; kacis: number; // sunucu sAc / sHitRate / sEvadeRate
  gecikme: number; // sunucu sAttackDelay (ms)
  exp: number; para: number; // sunucu iExp / iMoney
  arama: number; izleme: number; // sunucu bySearchRange (saldırgan canavarın fark etme menzili) / byTracingRange (doğduğu yerden en çok ne kadar kovalar), m
  hizGez: number; hizKovala: number; // m/sn: sunucu bySpeed1 (rastgele gezinme, RandomMove) ve bySpeed2 (kovalama/saldırı, NpcTracing)
  olcek: number;
  adet: number; // haritadaki sayı (burada)
}

/**
 * Tek oyunculu modda gösterilen canavar ailesi → sunucu K_MONSTER kaydı (Moradon bölgesi canavarları, araclar/sunucu/oyuncu-disa-aktar.ps1).
 * Her ailenin en düşük seviyeli üyesi alınır. Adet henüz tahmin; konumlar için K_NPCPOS1098 ileride kullanılacak.
 */
const AILELER: { sid: number; adet: number }[] = [
  { sid: 750, adet: 6 }, // Worm
  { sid: 850, adet: 6 }, // Bandicoot
  { sid: 150, adet: 6 }, // Kecoon
  { sid: 250, adet: 4 }, // Bulcan
  { sid: 350, adet: 4 }, // Gavolt
  { sid: 550, adet: 3 }, // Werewolf
];
/** Sunucu K_MONSTER numarasından canavar türü (yerleşim kayıtları için). */
export function canavarTuruSid(sid: number, adet = 1): CanavarTuru | null {
  const m = kurallar?.canavar.find((x) => x.sid === sid);
  if (!m) return null;
  return { sid: m.sid, arama: m.arama, izleme: m.izleme, model: m.model, ad: m.ad, seviye: m.seviye, can: m.hp, hasar: m.hasar, ac: m.ac, isabet: m.isabet, kacis: m.kacis, gecikme: m.gecikme, exp: m.exp, para: m.para, hizGez: m.hizGez, hizKovala: m.hizKovala, olcek: m.boyut / 100, adet };
}
export function canavarTurleri(): CanavarTuru[] {
  const tur: CanavarTuru[] = [];
  for (const a of AILELER) {
    const m = kurallar?.canavar.find((x) => x.sid === a.sid);
    if (m) tur.push({ sid: m.sid, arama: m.arama, izleme: m.izleme, model: m.model, ad: m.ad, seviye: m.seviye, can: m.hp, hasar: m.hasar, ac: m.ac, isabet: m.isabet, kacis: m.kacis, gecikme: m.gecikme, exp: m.exp, para: m.para, hizGez: m.hizGez, hizKovala: m.hizKovala, olcek: m.boyut / 100, adet: a.adet });
  }
  return tur;
}

/** Oyuncunun görünümü: 931137 = upc_el_rm iskeleti + upc_el_rm_chitin_w.n3chr (savaşçı Chitin Shell seti; başlangıç eşyalarının görünümü). Ses/animasyon tabloları 31137 için. */
export const OYUNCU_MODELI = 931137;
export const OYUNCU_SES_MODELI = 31137;
/**
 * Irka göre oyuncu görünümü (sunucu ırk numarası: 1 Ark Tuarek, 2 Tuarek, 3 Wrinkle Tuarek, 4 Puri Tuarek; 11 Barbar, 12 Erkek, 13 Kadın).
 * Değerler NPC_Looks numaralarıdır (UPC_DefaultLooks iskeletleri); zırhlı hazır görünümler kullanılır, eşyaya göre giydirme henüz yok.
 * Üretim: npm run karakter -- 31121 31128 31142 31147 31152 31155 (araclar klasöründe).
 */
/** Çıplak ırk modelleri (araclar: npm run irk): 7000 + ırk numarası. Zırhlar eşyaya göre ayrıca giydirilir (araclar: npm run giyim). */
export const IRK_MODELLERI: Record<number, number> = { 1: 7001, 2: 7002, 3: 7003, 4: 7004, 11: 7011, 12: 7012, 13: 7013 };
/** Model numarasından ırk numarası (ırk modeli değilse 0). */
export const modeldenIrk = (model: number): number => (model > 7000 && model < 7100 ? model - 7000 : 0);
/** Eşya numarasından görünüm kaynağı (tüm eşya tablosundan; sunucu numarasının son 3 hanesi yükseltme kodudur). */
/** Ekipman dizisindeki eşyalara görünüm kaynağını ekler (modelin giyinmesi için). */
export const giyimEkipmani = (ekipman: ({ no: number; sunucuNo?: number; kaynak?: number } | null)[]): ({ no: number; kaynak?: number } | null)[] => ekipman.map((e) => (e ? { no: e.no, kaynak: e.kaynak ?? esyaKaynagi(e.sunucuNo ?? e.no) } : null));
/** Sunucu eşya numarasının tablo karşılığı (son 3 hane yükseltme kodu): yoksa null. Ad, varsa ek.json `ad` listesinden gelir. */
export const esyaTablo = (no: number): EsyaTanimi | null => { const t = tumEsya.get(no) ?? tumEsya.get(no - (no % 1000)) ?? esyaBul(no); return t ? sunucuAdli(t, no) : null; };
/** Elde taşınan silahın türü: sağ elde silah varsa o, yoksa sol eldeki yay/tatar (yay sol elde taşınır). */
export const YAY_TURLERI = [70, 71];
export const elSilahiTipi = (ekipman: ({ tip?: number } | null)[]): number => ekipman[6]?.tip ?? (YAY_TURLERI.includes(ekipman[8]?.tip ?? 0) ? ekipman[8]!.tip! : 0);
export const OK_NO = 391010000;
/** Sol eldeki (2. yuva) eşyanın türü (kalkan 60, çift silahın ikinci silahı, yay). */
export const solSilahTipi = (ekipman: ({ tip?: number } | null)[]): number => ekipman[8]?.tip ?? 0;
export const esyaKaynagi = (no: number): number => (tumEsya.get(no) ?? tumEsya.get(no - (no % 1000)) ?? esyaBul(no))?.kaynak ?? 0;
export const irkModeli = (irk: number): number => IRK_MODELLERI[irk] ?? IRK_MODELLERI[12];

/**
 * Oyuncu kuralları (sunucu veritabanı + NewChrValue.tbl; araclar: sunucu/oyuncu-disa-aktar.ps1 + npm run oyuncu).
 * Yüklenemezse eski tahmini değerler kullanılır.
 */
/** Sunucu MAGIC + MAGIC_TYPE1/4 (MagicInstance.cpp ExecuteType1 / ExecuteType4). */
export interface BeceriKurali {
  no: number; ad: string; msp: number;
  /** Tekrar kullanım: sunucu ReCastTime × 90 ms */
  yenidenKullanim: number; seviye: number;
  /** 1 = fiziksel saldırı skill'i (Type1), 4 = buff (Type4) */
  tip: number;
  /** Hedef türü (MORAL): 1 kendi, 2 dost (kendin dahil), 3 dost (kendin hariç), 4 parti, 7 düşman, 8 herkes, 10 düşman alan…; hazırlık süresi (CastTime × 100 ms), menzil (m), ikinci tür, skill sayfası. */
  moral?: number; hazirlik?: number; menzil?: number; tip2?: number; sayfa?: number;
  tip1?: { isabetTuru: number; isabet: number; vurus: number; ekHasar: number; canavarYuzde: number };
  /** Hasar bilgisi (skill penceresinde gösterilir): okçuluk (Type2), büyü (Type3), alan/özel (Type7). */
  tip2v?: { isabet: number; hasar: number }; tip3?: { turu: number; ilk: number; sureli: number; sure: number; yaricap: number }; tip7?: { hasar: number; yaricap: number; sure: number };
  tip4?: { turu: number; sure: number; hiz: number; ac: number; acYuzde: number; saldiriHizi: number; yaricap?: number };
  /** Gizlenme / göz skill'i (MAGIC_TYPE9): StateChange ve süre (sn). */
  tip9?: { turu: number; sure: number };
  /** Çantada bulunması gereken, harcanmayan eşyanın adı (MAGIC.UseItem). */
  gerekliEsya?: string;
}

export interface OyuncuKurallari {
  /** Yavaşlatan (ve sersemleten: tür 47, hız 100) skill'ler (oyuncu-disa-aktar.ps1): MAGIC no → buff türü ve kalan hız yüzdesi. */ yavaslatma?: Record<string, { turu: number; hiz: number }>;
  beceri: Record<string, BeceriKurali>;
  deneyim: Record<string, number>;
  katsayi: Record<string, { hp: number; mp: number; sp: number; ac: number; isabet: number; kacis: number; kisaKilic: number; jamadar: number; kilic: number; balta: number; sopa: number; mizrak: number; mace: number; asa: number; yay: number }>;
  hasarAyar: { mondef: number; canavarHasarCarpani: number; rdamage: number };
  canavar: { sid: number; ad: string; model: number; boyut: number; seviye: number; hp: number; ac: number; isabet: number; kacis: number; hasar: number; gecikme: number; exp: number; para: number; hizGez: number; hizKovala: number; arama: number; izleme: number; adet: number }[];
  yeniKarakter: Record<string, { ad: string; str: number; sta: number; dex: number; int: number; cha: number; puan: number; esyalar: number[] }>;
}
export let kurallar: OyuncuKurallari | null = null;
/** Yeni karakter satırı (NewChrValue.tbl): 110201 = Human Warrior. */
export const YENI_KARAKTER = '110201';
/** Sunucu modu: Item_Org_us.tbl'deki TÜM eşyalar (araclar: npm run tum-esyalar); sunucu her eşyayı verebilir/düşürebilir. */
const tumEsya = new Map<number, EsyaTanimi>();
let kendiAdim = '<selfname>';
/** Hepa hatıra eşyalarının adındaki ve açıklamasındaki "<selfname>" kendi karakter adımızdır. Eşyalar kopyalanmadan ÖNCE çağır. */
export const kendiAdiAyarla = (ad: string): void => { kendiAdim = ad; };
function kendiAdli(t: EsyaTanimi): EsyaTanimi {
  const { ad, aciklama } = t;
  if (!/<selfname>/i.test(ad + aciklama)) return t;
  const yaz = (s: string) => s.replace(/<selfname>/gi, () => kendiAdim);
  return Object.defineProperties(t, { ad: { get: () => yaz(ad) }, aciklama: { get: () => yaz(aciklama) } });
}
const tumListeYukle = birKez(async () => { // başarısızsa yalnız küçük liste kullanılır
  for (const e of await (await fetch('/esya/tum.json')).json() as EsyaTanimi[]) tumEsya.set(e.no, kendiAdli({ ...e, ad: esyaAdiIngilizce(e.ad), simge: e.simge ? `/esya/${e.simge}` : '' })); // 'GÜNLÜK' (Türkçe 'günlük') bozuk karakterle gelir: İngilizce 'DAY'
});
export async function tumEsyalariYukle(): Promise<void> {
  await Promise.all([tumListeYukle(), esyaEkYukle()]); // ek.json beklenir: eşya kopyaları (esyaBulSunucu) adlarını ondan alır
  for (const [no, t] of ekYeni) tumEsya.set(no, kendiAdli({ ...t, ad: esyaAdiIngilizce(t.ad) })); // tum.json'dan SONRA: editörde açılan eşyalar
}
/** Client'ın yalnız tabanını bildiği numaraların adı (araclar/oyun/esya-ek.ts istemciAdFarki). */
const ekAd = new Map<number, string>();
/** Item Editor (ek.json `duzenlenen`): değiştirilen eşyanın client tablosunun yanlış bildiği alanları; yalnız TAM numaraya uygulanır. */
const ekDuzenlenen = new Map<number, Partial<EsyaTanimi>>();
/** Item Editor (ek.json `yeni`): kopyalanarak açılan, client tablosunda olmayan eşyaların tam tanımı (simge tam yol). */
const ekYeni = new Map<number, EsyaTanimi>();
/** Elde taşınan modelin numarası: kopya eşya kaynağının modelini kullanır (`modelNo`), diğerleri kendi numarasını. */
export const silahModelNo = (no: number): number => ekYeni.get(no)?.modelNo ?? no;
function sunucuAdli(t: EsyaTanimi, no: number): EsyaTanimi {
  const ad = ekAd.get(no), d = ekDuzenlenen.get(no);
  const adli = ad ? { ...t, ad: esyaAdiIngilizce(ad).replace(/<selfname>/gi, () => kendiAdim), sunucuAdi: true } : t;
  return d ? { ...adli, ...d } : adli;
}
/** Eşya ipucu ek bilgisi (araclar: npm run esya-ek): unique eşya numaraları ve sıfırdan farklı bonus/direnç/element alanları ([alanSırası, değer, ...]). */
let ekAlanlar: string[] = [];
const ekUnique = new Set<number>();
const ekBuyulu = new Set<number>(), ekNadir = new Set<number>(), ekUretim = new Set<number>(); // ItemType 1 (Magic, mavi), 2 (Rare, sarı), 3 (Craft, yeşil)
const ekYukseltmeTuru = new Set<number>(); // ItemType 5 (mor) olup adında +N görünmeyenler
const ekBilgi = new Map<number, number[]>();
const ekYukselt = new Map<number, number[]>(); // +N (1-9) → yükseltilmiş eşya numaraları
const ekTamFiyat = new Set<number>(); // SellPrice = 1: mağazaya alış fiyatının tamamıyla satılır (coin, külçe vb.)
const ekSatisNpc = new Map<number, number>(); // SellNpcType = 1: mağaza sabit fiyat öder
/** Mağazaya satış birim fiyatı (sunucu NPCHandler.cpp ItemTrade): sabit NPC fiyatı → tam fiyat bayrağı → alış fiyatı / 6 (satış yüzdeli premiumda / 4). Alış fiyatı sunucudaki gerçek değerdir (esyaDegeriUygula). */
export function satisFiyati(e: { no: number; sunucuNo?: number; fiyat: number }): number {
  const no = e.sunucuNo ?? e.no;
  const sabit = ekSatisNpc.get(no); if (sabit) return sabit;
  const alis = esyaDegeriUygula(e).fiyat;
  return ekTamFiyat.has(no) ? alis : Math.floor(alis / satisBoleni(premiumDurumu.tur));
}
/** Bulunulan bölgenin vergi tarifesi (0x5E; 10 = vergisiz, sunucusuz modda hep 10). */
export let bolgeVergisi = 10;
export const bolgeVergisiAyarla = (tarife: number): void => { bolgeVergisi = tarife; };
/** Drop Editor'de değiştirilen alış fiyatları (ek.json `fiyat`): client tabloları ve mağaza dosyası eskisini bilir. */
const ekFiyat = new Map<number, number>();
/** Drop Editor sayfası açıkken değiştirdiği fiyatı ipucunda hemen göstermek için. */
export const esyaFiyatiAyarla = (no: number, alis: number): void => { ekFiyat.set(no, alis); const d = ekDuzenlenen.get(no); if (d?.fiyat !== undefined) d.fiyat = alis; }; // en son uygulanan katman eski fiyatta kalmasın
/** Aynısı sabit satış fiyatı için; null = otomatik (alıştan hesaplanır). */
export const esyaSatisAyarla = (no: number, sabit: number | null): void => { if (sabit) ekSatisNpc.set(no, sabit); else ekSatisNpc.delete(no); };
const ekAlis = new Set<number>(); // alıcı pazarında istenebilen taban eşyalar
const ekDeger = new Map<number, number[]>(); // +N eşyanın gerçek [savunma, saldırı, dayanıklılık, güç, sağlık, çeviklik, zekâ, karizma, seviye]
/** İstemcinin yanlış bildiği eşyaların sunucudaki gerçek [alış fiyatı, azami dayanıklılık] değeri (tamir ücreti bununla hesaplanır). */
const ekTamir = new Map<number, [number, number]>();
/** +N eşyada ipucu değerlerini sunucudaki gerçek değerlerle değiştirir (client tablosu yalnız taban eşyayı bilir); verisi yoksa eşya aynen döner. */
export function esyaDegeriUygula<T extends { no: number; sunucuNo?: number; savunma?: number; hasar?: number; dayanim?: number; gerekGuc?: number; gerekSta?: number; gerekCev?: number; gerekZeka?: number; gerekBuyu?: number; gerekSeviye?: number; fiyat?: number }>(e: T): T {
  const no = e.sunucuNo ?? e.no, d = ekDeger.get(no), t = ekTamir.get(no), f = ekFiyat.get(no), dz = ekDuzenlenen.get(no); if (!d && !t && f === undefined && !dz) return e;
  return { ...e, ...(d ? { savunma: d[0], hasar: d[1], dayanim: d[2], gerekGuc: d[3], gerekSta: d[4], gerekCev: d[5], gerekZeka: d[6], gerekBuyu: d[7], gerekSeviye: d[8], ...(d[9] !== undefined ? { fiyat: d[9] } : {}) } : {}), ...(t ? { fiyat: t[0], dayanim: t[1] } : {}), ...(f !== undefined ? { fiyat: f } : {}), ...dz }; // d[9] = sunucu alış fiyatı (taban fiyat × +N çarpanı); editör değişikliği (dz) en son
}
/** Oyuncunun premium'u: girişte karakter bilgisinden (ag/sunucu.ts), sonra WIZ_PREMIUM paketlerinden (sunucuDunyasi.ts). Tamir ücretini değiştirir. */
export const premiumDurumu = { tur: 0, klan: false };
/** Eşyanın şu anki tamir ücreti (ipucu ve ödenen aynı; premium indirimi dahil). */
export function esyaTamirUcreti(e: EsyaTanimi): number {
  const g = esyaDegeriUygula(e), azami = g.dayanim ?? 0;
  return premiumTamirUcreti(tamirUcreti(g.fiyat, azami, e.suru ?? azami), premiumDurumu.tur, premiumDurumu.klan);
}
/** Türkçe/bozuk eşya adlarını İngilizceye çevirir (tablo değişmez). */
export const esyaAdiIngilizce = (ad: string): string => ad.replace(/\[?(\d+) G.NL.K\]?/g, (_, n) => `[${n} ${n === '1' ? 'DAY' : 'DAYS'}]`).replace(/\bHazir Paket\b/g, 'Ready Pack').replace(/\((\d+) Adet\)/g, '($1 pcs)');
export const esyaEkYukle = birKez(async () => { // başarısızsa ipucu yalnız temel satırları gösterir
  const j = await (await fetch('/esya/ek.json')).json() as { alanlar: string[]; unique: number[]; buyulu?: number[]; nadir?: number[]; uretim?: number[]; yukseltmeTuru?: number[]; yukselt?: Record<string, number[]>; ek: Record<string, number[]>; deger?: Record<string, number[]>; tamFiyat?: number[]; satisNpc?: Record<string, number>; tamir?: Record<string, [number, number]>; fiyat?: Record<string, number>; alis?: number[]; ad?: Record<string, string>; duzenlenen?: Record<string, Partial<EsyaTanimi>>; yeni?: Record<string, EsyaTanimi> };
  for (const [n, d] of Object.entries(j.duzenlenen ?? {})) ekDuzenlenen.set(Number(n), d);
  for (const [n, t] of Object.entries(j.yeni ?? {})) ekYeni.set(Number(n), t);
  for (const [n, f] of Object.entries(j.fiyat ?? {})) ekFiyat.set(Number(n), f);
  for (const [n, t] of Object.entries(j.tamir ?? {})) ekTamir.set(Number(n), t);
  for (const n of j.tamFiyat ?? []) ekTamFiyat.add(n);
  for (const [n, f] of Object.entries(j.satisNpc ?? {})) ekSatisNpc.set(Number(n), f);
  for (const [n, d] of Object.entries(j.deger ?? {})) ekDeger.set(Number(n), d);
  for (const n of j.unique) ekUnique.add(n);
  for (const n of j.alis ?? []) ekAlis.add(n);
  for (const [n, a] of Object.entries(j.ad ?? {})) ekAd.set(Number(n), a);
  for (const n of j.buyulu ?? []) ekBuyulu.add(n);
  for (const n of j.nadir ?? []) ekNadir.add(n);
  for (const n of j.uretim ?? []) ekUretim.add(n);
  for (const n of j.yukseltmeTuru ?? []) ekYukseltmeTuru.add(n);
  for (const [n, d] of Object.entries(j.ek)) ekBilgi.set(Number(n), d);
  for (const [n, d] of Object.entries(j.yukselt ?? {})) ekYukselt.set(Number(n), d);
  ekAlanlar = j.alanlar;
});
/** Sunucu eşya numarası (sunucuNo, yoksa no) unique eşya mı (ITEM.ItemType = 4)? */
export const esyaBuyuluMu = (e: { no: number; sunucuNo?: number }): boolean => ekBuyulu.has(e.sunucuNo ?? e.no);
export const esyaNadirMi = (e: { no: number; sunucuNo?: number }): boolean => ekNadir.has(e.sunucuNo ?? e.no);
export const esyaUretimMi = (e: { no: number; sunucuNo?: number }): boolean => ekUretim.has(e.sunucuNo ?? e.no);
export const esyaYukseltmeMi = (e: { no: number; sunucuNo?: number }): boolean => ekYukseltmeTuru.has(e.sunucuNo ?? e.no);
export const esyaUniqueMi = (e: { no: number; sunucuNo?: number }): boolean => ekUnique.has(e.sunucuNo ?? e.no);
/** Eşyanın sıfırdan farklı ek alanları: [{ alan: 'StrB', deger: 5 }, ...] (veritabanı sırasıyla). */
export function esyaEkAlanlari(e: { no: number; sunucuNo?: number }): { alan: string; deger: number }[] {
  const d = ekBilgi.get(e.sunucuNo ?? e.no); const s: { alan: string; deger: number }[] = [];
  if (d) for (let i = 0; i < d.length; i += 2) s.push({ alan: ekAlanlar[d[i]], deger: d[i + 1] });
  return s;
}
/** GM dükkanı (GM Market) sekmesi: "u" = unique eşyalar, "1".."9" = +N yükseltilmiş eşyalar. Sayfa başına 24 yuva; satın alınca sunucuya TAM numara (sunucuNo) gider. */
export function gmDukkaniSayfalari(sekme: string): EsyaTanimi[][] {
  const liste = sekme === "u" ? [...ekUnique] : (ekYukselt.get(Number(sekme)) ?? []);
  const sayfalar: EsyaTanimi[][] = []; let sayfa: EsyaTanimi[] = [];
  for (const no of liste) {
    const t = esyaBul(no - (no % 1000)); if (!t || !t.ad) continue;
    sayfa.push({ ...sunucuAdli(t, no), sunucuNo: no }); if (sayfa.length === 24) { sayfalar.push(sayfa); sayfa = []; }
  }
  if (sayfa.length) sayfalar.push(sayfa);
  return sayfalar;
}
/** Alıcı pazarında istenebilecek eşyalar: `arti` 0 = taban eşyalar, 1-9 = onların +N hâlleri. */
export function alisEsyalari(arti: number): EsyaTanimi[] {
  return (arti ? ekYukselt.get(arti) ?? [] : [...ekAlis]).flatMap((no) => {
    const b = arti ? no - (no % 1000) : no, t = tumEsya.get(b);
    return t?.ad && ekAlis.has(b) ? [sunucuAdli({ ...t, ad: arti ? `${t.ad} (+${arti})` : t.ad, sunucuNo: no }, no)] : [];
  });
}
export const esyaBul = (no: number): EsyaTanimi | undefined => esyalar.find((e) => e.no === no) ?? tumEsya.get(no);
/** Sunucu eşya numarası (son 3 hane yükseltme/ek kodu) → tanım; tabloda yoksa eşya yuvada kalsın diye yer tutucu döner (yuva asla kaybolmaz). */
export function esyaBulSunucu(no: number): EsyaTanimi {
  const t = esyaBul(no) ?? esyaBul(no - (no % 1000));
  return t ? { ...sunucuAdli(t, no), sunucuNo: no } : { no, ad: `Item ${no}`, aciklama: '', simge: '', tur: 'sarf', tip: 0, yuva: 0, hasar: 0, gecikme: 0, savunma: 0, fiyat: 0 };
}
export async function kurallariYukle(): Promise<void> {
  try { kurallar = await (await fetch('/oyun/oyuncu.json')).json() as OyuncuKurallari; } catch { kurallar = null; }
}

/** Can/mana iksiri (araclar: npm run iksirler — sunucu MAGIC/MAGIC_TYPE3 miktarları + client SkillMagicTable efekt/süreleri). Süreler sn. */
export interface IksirKurali {
  beceri: number; esya: number; ad: string; esyaTuru: number; tur: 'can' | 'mana'; miktar: number; sureliMiktar: number; sure: number;
  hazirlik: number; tabloBekleme: number; sunucuBekleme: number; efektKendi: number | null; parcaKendi: number; efektHedef: number | null; parcaHedef: number;
}
/** Eşya numarası → iksir; MAGIC numarası → iksir. */
export const iksirEsya = new Map<number, IksirKurali>(), iksirBeceri = new Map<number, IksirKurali>();
export async function iksirleriYukle(): Promise<void> {
  try {
    const v = await (await fetch('/oyun/iksir.json')).json() as { iksirler: IksirKurali[]; parsomenler?: ParsomenKurali[] };
    for (const i of v.iksirler) { iksirEsya.set(i.esya, i); iksirBeceri.set(i.beceri, i); }
    for (const p of v.parsomenler ?? []) parsomenler.set(p.beceri, p);
  } catch { /* iksir.json yok (npm run iksirler): iksirler kullanılamaz */ }
}

/** Hız parşömeni (npm run iksirler): iksir gibi skill çubuğuna konur ama normal skill yolundan atılır. hazirlik/yenidenKullanim sunucu MAGIC birimiyle. */
export interface ParsomenKurali {
  beceri: number; esya: number; ad: string; anim: number; hazirlik: number; yenidenKullanim: number; sure: number; saldiriHizi: number;
  efektKendi: number | null; parcaKendi: number; efektHedef: number | null; parcaHedef: number;
}
export const parsomenler = new Map<number, ParsomenKurali>(); // MAGIC no → parşömen
/** kurallar ve iksir.json yüklendikten sonra çağrılır: parşömenler skill kurallarına eklenir (iksirler.ts yalnız kendine uygulananları verir: moral 1). */
export function parsomenKurallariniEkle(): void {
  if (!kurallar) return;
  for (const p of parsomenler.values()) {
    kurallar.beceri[String(p.beceri)] = { no: p.beceri, ad: p.ad, msp: 0, seviye: 0, tip: 4, moral: 1, hazirlik: p.hazirlik, yenidenKullanim: p.yenidenKullanim,
      tip4: { turu: 5, sure: p.sure, hiz: 0, ac: 0, acYuzde: 100, saldiriHizi: p.saldiriHizi } };
  }
}

/** Seviye atlamak için gereken deneyim (sunucu LEVEL_UP tablosu). */
export const gerekenDeneyim = (seviye: number): number => kurallar?.deneyim[String(seviye)] ?? 80 + seviye * seviye * 40;

export function rastgele(a: number, b: number): number { return a + Math.random() * (b - a); }
export function rastgeleTam(a: number, b: number): number { return Math.floor(rastgele(a, b + 1)); }

let esyalar: EsyaTanimi[] = [];
export async function esyalariYukle(): Promise<EsyaTanimi[]> {
  try {
    esyalar = (await (await fetch('/esya/esyalar.json')).json() as EsyaTanimi[]).map((e) => ({ ...e, simge: `/esya/${e.simge}` }));
  } catch { esyalar = []; }
  return esyalar;
}

/** NPC mağazaları: satış grupları (sunucu ITEM_SELLTABLE; sayfa başına 24 yuva) ve eşya bilgileri (araclar: npm run magaza). */
let magazaVeri: { gruplar: Record<string, number[][]>; esyalar: Record<string, EsyaTanimi> } | null = null;
export async function magazaYukle(): Promise<void> {
  try {
    const m = await (await fetch('/magaza/magaza.json')).json() as { gruplar: Record<string, number[][]>; esyalar: Record<string, EsyaTanimi> };
    for (const e of Object.values(m.esyalar)) e.simge = e.simge ? `/esya/${e.simge}` : '';
    magazaVeri = m;
  } catch { magazaVeri = null; }
}
/** Mağaza grubunda eşyanın (sayfa, sayfadaki sıra) konumu: sunucu satın almada bunu doğrular. */
export function magazaKonum(grup: number, no: number): { sayfa: number; sira: number } | null {
  const g = magazaVeri?.gruplar[String(grup)]; if (!g) return null;
  for (let s = 0; s < g.length; s++) { const i = g[s].indexOf(no); if (i >= 0) return { sayfa: s, sira: i }; }
  return null;
}
/** Satış grubunun sayfaları (boş yuvalar atılır). Grup yoksa null. */
export function magazaSayfalari(grup: number): EsyaTanimi[][] | null {
  const g = magazaVeri?.gruplar[String(grup)];
  if (!g || !magazaVeri) return null;
  return g.map((sayfa) => sayfa.filter(Boolean).map((no) => { const e = magazaVeri!.esyalar[String(no)]; if (!e) return e; const a = sunucuAdli(e, no), f = ekFiyat.get(no); return f !== undefined ? { ...a, fiyat: f, ...ekDuzenlenen.get(no) } : a; }).filter(Boolean));
}

/**
 * Mağaza simgeleri önceden indirilip çözülür (eskiden pencere açılınca tek tek indiriliyordu: simgeler gecikmeli beliriyordu).
 * `Image` nesneleri tutulur ki tarayıcı önbelleği ve çözülmüş görüntü bellekte kalsın. `arkaPlan`: harita açılışında oyunu yavaşlatmamak için küçük gruplar halinde.
 */
const onYuklenenSimgeler = new Map<string, HTMLImageElement>();
const simgeKuyrugu: string[] = []; let simgeKuyrukCalisiyor = false;
function simgeYukle(url: string): void {
  if (onYuklenenSimgeler.has(url)) return;
  const i = new Image(); i.decoding = 'async'; i.src = url; onYuklenenSimgeler.set(url, i);
  void i.decode().catch(() => undefined); // çözülemeyen (eksik) simge sessizce atlanır; pencere yine kendi arka planını dener
}
function simgeKuyruguIsle(): void {
  if (simgeKuyrukCalisiyor) return; simgeKuyrukCalisiyor = true;
  const tur = () => { for (let n = 0; n < 12 && simgeKuyrugu.length; n++) simgeYukle(simgeKuyrugu.shift()!); if (simgeKuyrugu.length) setTimeout(tur, 40); else simgeKuyrukCalisiyor = false; };
  tur();
}
export function magazaSimgeleriniOnYukle(grup: number, arkaPlan = false): void {
  const sayfalar = magazaSayfalari(grup); if (!sayfalar) return;
  for (const sayfa of sayfalar) for (const e of sayfa) if (e.simge) { if (arkaPlan) { if (!onYuklenenSimgeler.has(e.simge)) simgeKuyrugu.push(e.simge); } else simgeYukle(e.simge); }
  if (arkaPlan) simgeKuyruguIsle();
}

/** Canavar seviyesine göre ganimet: altın + 0-2 eşya (ucuz eşyalar daha sık). */
/**
 * Canavar ganimeti (sunucu Npc.cpp CNpc::GiveNpcHaveItem): para = iMoney × rastgele(70..100)/100 (en çok 32000);
 * K_MONSTER_ITEM'in her yuvası için rastgele(0..10000) ≤ yüzde ise eşya düşer. Eşya numarası 100000000'dan küçükse bir eşya GRUBUdur
 * (içinden rastgele biri seçilir), değilse doğrudan eşyadır. Veri: araclar `npm run ganimet` (ganimet.json). Yığın adedi (ok 20 adet) henüz yok.
 */
interface GanimetVerisi { canavar: Record<string, { para: number; ogeler: { no: number; yuzde: number }[] }>; gruplar: Record<string, number[]>; esyalar: Record<string, EsyaTanimi> }
let ganimetVeri: GanimetVerisi | null = null;
export async function ganimetYukle(): Promise<void> {
  try {
    const g = await (await fetch('/oyun/ganimet.json')).json() as GanimetVerisi;
    for (const e of Object.values(g.esyalar)) e.simge = e.simge ? `/esya/${e.simge}` : '';
    ganimetVeri = g;
  } catch { ganimetVeri = null; }
}
export function ganimetUret(tur: CanavarTuru): { altin: number; esyalar: EsyaTanimi[] } {
  const g = ganimetVeri?.canavar[String(tur.sid)];
  if (!g || !ganimetVeri) { // ganimet verisi yoksa (dosya üretilmediyse) yalnızca para
    return { altin: Math.floor(tur.para * rastgeleTam(70, 100) / 100), esyalar: [] };
  }
  let altin = Math.floor(g.para * rastgeleTam(70, 100) / 100);
  if (altin >= 32767) altin = 32000;
  const sonuc: EsyaTanimi[] = [];
  for (const o of g.ogeler) {
    if (rastgeleTam(0, 10000) > o.yuzde) continue;
    let no = o.no;
    if (no < 100000000) { const grup = ganimetVeri.gruplar[String(no)]; if (!grup?.length) continue; no = grup[Math.floor(Math.random() * grup.length)]; }
    const e = ganimetVeri.esyalar[String(no)];
    if (!e) continue;
    const ok = o.no >= 391010000 && o.no < 392010000; // sunucu: ok doğrudan düşerse 20 adet (ARROW_MIN..ARROW_MAX)
    sonuc.push(ok ? { ...e, adet: 20 } : e);
  }
  return { altin, esyalar: sonuc };
}
