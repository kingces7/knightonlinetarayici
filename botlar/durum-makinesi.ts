// Bot beyni (Aşama 1): her bot, sunucuya bağlı gerçek bir oyuncu client'ıdır; bu sınıf onun "elleri ve gözleri"dir.
// Dünyayı yalnız sunucunun yolladığı paketlerden öğrenir (canavarlar: NPC_BOLGESI/NPC_LISTESI/NPC_GIRIS_CIKIS/NPC_HAREKET; can: HP_CHANGE…)
// ve yalnız gerçek client'ın yolladığı paketleri yollar (WIZ_MOVE, WIZ_ATTACK, WIZ_TARGET_HP, WIZ_STATE_CHANGE, WIZ_REGENE, ganimet).
// Döngü 8 Hz (50 bot tek süreçte). Durumlar: idle → yuruyus (keşif) / savas → ganimet → dinlenme; oldu → yeniden doğma.
import { WIZ } from '../kopru/protokol/opcode.ts';
import { HareketGonderici } from '../kopru/protokol/hareket.ts';
import {
  SALDIRI_SONUCU, bildirilenMesafe, canDegisti, deneyimDegisti, esyaDustu, hedefCan, hedefCanIstegi, olum, saldiriIstegi, saldiriSonucu, seviyeDegisti, yenidenDogusCevabi, yenidenDogusIstegi,
} from '../kopru/protokol/savas.ts';
import { GIRIS_CIKIS, kimlikIstegi, kullaniciGirisCikis, kullaniciBolgesi, kullaniciHareketi, kullaniciListesi, npcBolgesi, npcGirisCikis, npcHareket, npcListesi, type BenimBilgim, type KullaniciBilgisi, type NpcBilgisi } from '../kopru/protokol/paketler.ts';
import { liderDevretIstegi, partiDavetCevabi, partiDavetiIstegi, partidenCikarIstegi, partiyiDagitIstegi } from '../kopru/protokol/parti.ts';
import { SOHBET_TURU, sohbetIstegi } from '../kopru/protokol/sohbet.ts';
import { BotPartisi, PARTI_SINIRI, PARTI_SURESI, seviyeUygun, type Sosyal } from './parti.ts';
import { panoCikIstegi, panoKaydolIstegi } from '../kopru/protokol/partiPanosu.ts';
import { ALTIN_NO, GANIMET_KODU, KUTU_OMRU_SN, KUTU_UZAMA_SN, almaCevabi, esyaAlmaIstegi, kutuAcmaIstegi, kutuIcerigi } from '../kopru/protokol/ganimet.ts';
import { STAT_ANAHTARLARI, oturmaIstegi, statArtirmaIstegi, statCevabi } from '../kopru/protokol/karakter.ts';
import { ESYA_YONU, dayanimDegisti, esyaAdediDegisti, esyaTamirCevabi, esyaTamirIstegi, esyaTasimaCevabi, esyaTasimaIstegi } from '../kopru/protokol/envanter.ts';
import { magazaCevabi, satinAlmaIstegi, satisIstegi } from '../kopru/protokol/magaza.ts';
import { BECERI_KOMUTU, beceriIstegi, beceriPaketi } from '../kopru/protokol/beceri.ts';
import { altinDegisti, sinifDegisti } from '../kopru/protokol/sinif.ts';
import { skillPuaniIstegi } from '../kopru/protokol/skillPuani.ts';
import { npcOlayiIstegi, secimCevabi, secimMesaji } from '../kopru/protokol/diyalog.ts';
import { manaDegisti } from '../kopru/protokol/beceri.ts';
import { BOLGE_DEGISIMI, bolgeDegisimiIstegi, bolgeIsinlanmasi, isinlanmaPaketi, kapiSecimiIstegi, nesneOlayiIstegi, warpKonumu } from '../kopru/protokol/isinlanma.ts';
import type { Paket } from '../kopru/protokol/kanal.ts';
import type { DevirDurumu } from '../kopru/protokol/otopilot.ts';
import type { OlayBot } from '../araclar/performans/botlar-telemetri.ts';
import type { BotBaglantisi } from './baglanti.ts';
import { AvHakki, Zorlanma, altSeviye, noktaSec, type AvNoktasi, type AvOrtak } from './av.ts';
import { Dunya } from './dunya.ts';
import { KALE, KALE_SEVIYESI, KALE_UCRETI, KUNABARL, siradakiStat, skillAgaci, terfiGerekli, terfiliMi } from './gelisim.ts';
import { beceriBeklemesi, beceriSec, sinifBecerileri, type BeceriTuru, type BotBecerisi } from './beceri.ts';
import { CAN_IKSIRLERI, MANA_IKSIRI, YUVA, alinacak, bankaPlani, bankalik, iksirSayisi, manaIksiriSayisi, kusanmaPlani, satilacak, type Banka, type Giyen, type PazarVerisi, type Satici, type Yigin } from './esya.ts';
import { BANKA_ISLEMI, SAYFA_YUVASI, bankaAcIstegi, bankaCevabi, bankaIslemIstegi } from '../kopru/protokol/banka.ts';
import { MESLEK_ADI, ULUS_ADI, hataYaz, type BotHesabi } from './ortak.ts';
import type { OlayTuru, PanelSatiri } from './telemetri.ts';

/** Döngü aralığı (ms): 8 Hz. */
export const TIK_MS = 125;
/** Koşu hızı (m/sn): client'ın oyuncu hızı (client/src/main.ts OYUNCU_HIZI 4,5). Sunucu sınırı 4,5–9 (User.cpp SpeedHackUser). */
export const KOSU_HIZI = 4.5;
/** Yakın dövüş mesafesi (m): bu kadar yaklaşınca durup vurur (sunucu 15 m'ye kadar kabul eder: Unit::isInAttackRange). */
export const VURUS_MESAFESI = 2.2;
/** İki saldırı arası (sn): sunucu en az 0,9 sn ister (PLAYER_R_HIT_REQUEST_INTERVAL); elde silah yokken gecikme ≥ 100. */
const SALDIRI_ARALIGI = [1.15, 1.45] as const;
const SALDIRI_GECIKMESI = 110, SALDIRI_MENZILI = 10;
/** İki skill arası (ms): oyuncu gibi; Mage bu kadar uzaktan büyü atar (m). */
const BECERI_ARASI = 1500, BUYU_UZAKLIGI = 20;
/** Koşu hızı skill'inin güçlendirme türü; yolu bundan (m) uzunsa atılır. */
const HIZ_BUFF = 6, HIZ_MESAFESI = 15;
/** Av noktasına bu kadar yakınsa "oradadır" (m). */
const AV_YARICAPI = 30;
/** "+keyanina" bot komutu GM duyurusu türüyle gider: sunucu yaması yoksa oyuncu olmayan göndericiden sessizce atılır, kimse görmez. */
const BOT_KOMUTU_TURU = 7;

export type DurumAdi = 'giris' | 'idle' | 'yuruyus' | 'savas' | 'dinlenme' | 'ganimet' | 'oldu' | 'koptu';

export interface CanavarKaydi { id: number; protoNo: number; seviye: number; x: number; z: number; olu: boolean; gorulme: number }

/** Beynin bağlantıdan kullandığı kısım: botta TCP bağlantısı, otopilotta oyuncunun sekmesi. */
export type BeyinBaglantisi = Pick<BotBaglantisi, 'gonder' | 'kapandi' | 'dinleyici' | 'kuyruguBosalt'>;

/** Botlar arası ortak bilgi (yönetmen sağlar): partide değillerse aynı canavara iki bot gitmesin. */
export interface OrtakHedefler { kacBot(bolge: number, id: number): number; al(bolge: number, id: number, bot: string): void; birak(bolge: number, id: number, bot: string): void }

export type OlayYazici = (tur: OlayTuru, bilgi?: Record<string, unknown>) => void;
/** NPC'ye gidip yapılacak iş: `islem` her çağrıda tek istek yollar, iş bitince false döner. */
interface Durak { sid?: number; x: number; z: number; islem: (npcId: number) => boolean } // sid yoksa NPC değil harita nesnesi (kapı)

/** Saldırılabilecek en yüksek canavar seviyesi farkı: cesur bot biraz daha güçlüye de gider. */
export function seviyeToleransi(cesaret: number): number { return cesaret > 0.7 ? 3 : cesaret > 0.4 ? 2 : 1; }
/** Bu canın altında (saldırı altında değilken) oturup dinlenir. */
export function dinlenmeEsigi(cesaret: number): number { return 0.3 + 0.3 * (1 - cesaret); }

/** En yakın uygun canavar: canlı, seviyesi uygun (`alt`..bot+tolerans), türü yasaksız, arama yarıçapında, ulaşılabilir; `kalabalik` dedikleri (başkasının savaştığı, kullanıcının av yeri) atlanır. */
export function hedefSec(
  canavarlar: Iterable<CanavarKaydi>, x: number, z: number, seviye: number, cesaret: number, yaricap: number,
  ulasilir: (c: CanavarKaydi) => boolean, kalabalik: (c: CanavarKaydi) => boolean,
  alt = 0, yasakli: (c: CanavarKaydi) => boolean = () => false,
): CanavarKaydi | null {
  const ust = seviye + seviyeToleransi(cesaret);
  let en: CanavarKaydi | null = null, enD = yaricap;
  for (const c of canavarlar) {
    if (c.olu || c.seviye <= 0 || c.seviye > ust || c.seviye < alt || yasakli(c)) continue;
    const d = Math.hypot(c.x - x, c.z - z);
    if (d >= enD || kalabalik(c) || !ulasilir(c)) continue;
    en = c; enD = d;
  }
  return en;
}

const rastgele = (a: number, b: number) => a + Math.random() * (b - a);
/** Sunucunun kabul ettiği skill'ler günlüğe bir kez yazılır (canlıda çalıştığı görülsün). */
const bildirilen = new Set<number>();

export class BotBeyni<B extends BeyinBaglantisi = BotBaglantisi> {
  readonly h: BotHesabi;
  readonly b: B;
  /** Kullanıcının kendi karakterini sürüyor (arka plandaki sekme): puan harcamaz, eşya giymez/satmaz, terfi etmez, haritadan çıkmaz, sohbete yazmaz. */
  otopilot = false;
  partiKapali = false;
  readonly soketNo: number;
  durum: DurumAdi = 'idle';
  dunya: Dunya;
  x: number; z: number; y: number;
  can: number; canMax: number; mana: number; manaMax: number;
  seviye: number; deneyim: bigint; altin: number;
  kazanilanCoin = 0;
  readonly esyalar = new Map<number, number>(); // eşya no → toplam alınan adet
  oldurme = 0; olum = 0;
  sonOlay = 'login'; sonOlayZamani = Date.now();

  readonly canavarlar = new Map<number, CanavarKaydi>();
  /** Görülen canavar olmayan NPC'ler (konuşma/alışveriş için kimlik ve yer). */
  readonly dostlar = new Map<number, { id: number; protoNo: number; x: number; z: number }>();
  readonly parti = new BotPartisi();
  #sonKonumSorgusu = 0;
  /** Görüş alanındaki (ve partideki) diğer oyuncular. */
  readonly oyuncular = new Map<number, { ad: string; x: number; z: number; seviye: number; ulus: number; bolge: number; zaman: number }>();
  readonly avHakki = new AvHakki();
  readonly #bilinmeyen = new Set<number>(); // adı sorulacak oyuncular
  #sonDavetBakisi = 0;
  #sosyal: Sosyal | undefined;
  // parti arama panosu ve parti üyesinin yanına ışınlanma
  #panoda = false;
  #panoZamani = Date.now() + rastgele(10_000, 60_000);
  #gidilecek: { ad: string; zaman: number; deneme: number } | null = null;
  #kullaniciyaGidildi = -1;
  /** Az önce partisinden çıkan kullanıcı (harita değiştirince yeniden bağlanır): bu sürede boşta bekler, onun davetini kesin kabul eder. */
  #donus: { ad: string; bitis: number } | null = null;
  readonly #liderBuff = new Map<number, number>(); // lidere attığım güçlendirme türü → bitiş
  sinif: number;
  // boş puanlar ve NPC işi
  #bosStat: number;
  readonly #skill: number[];
  #statSira = 0;
  #sonPuan = 0;
  #duraklar: Durak[] = [];
  #isSure = 0; #isSonIslem = 0; #sonrakiPlan = 0; #alisverisSeviyesi = 0;
  // Inn Hostess: açılınca dolan banka kopyası, cevap beklenen taşıma, sunucunun almadığı eşyalar
  #banka: Yigin[] | null = null; #bankaSeviyesi = 0;
  #bankaBekleyen: { tur: 'cek' | 'yatir'; banka: number; canta: number; no: number; zaman: number } | null = null;
  readonly #bankaRed = new Set<number>();
  // eşya: çanta (28), giyili (14), temel statlar
  #pazar: PazarVerisi | undefined;
  readonly #canta: Yigin[];
  readonly #ustunde: Yigin[];
  readonly #dayanim: number[]; // giyili yuvaların dayanıklılığı
  readonly #statlar: Record<(typeof STAT_ANAHTARLARI)[number], number>;
  #bekleyenGiyme: { canta: number; yuva: number; no: number } | null = null;
  #bekleyenTakas: { tur: 'al' | 'sat'; yuva: number; no: number; adet: number; zaman: number; olmadi: () => void } | null = null;
  readonly #reddedilen = new Set<number>();
  #sonGiyme = 0; #sonIksir = 0;
  // skill
  #tumBeceriler: readonly BotBecerisi[] = [];
  #sinifBecerileri: { sinif: number; liste: BotBecerisi[] } | null = null;
  readonly #bekleme = new Map<number, number>(); // skill no → ne zaman yeniden atılır
  readonly #buffBitis = new Map<number, number>(); // güçlendirme türü → bitiş
  #hizEtkisi = { carpan: 1, bitis: 0 }; // sunucunun kabul ettiği koşu hızı skill'i
  readonly #ret = new Map<number, number>(); // skill no → art arda ret
  #sonBeceri = 0;
  #atis: { no: number; hedef: number; zaman: number; ucus: boolean } | null = null; // hazırlık süreli büyü
  readonly #buyuyle = new Map<number, number>(); // skill attığım canavar → zaman (büyüyle ölüm sayılsın)
  readonly #sayilan = new Map<number, number>(); // öldürme sayılan canavar → zaman
  #olayYaz: OlayYazici;
  #ortak: OrtakHedefler;
  #hareket: HareketGonderici;
  #zamanlayici: ReturnType<typeof setInterval> | null = null;
  #sonTik = Date.now();
  // hareket
  #yol: Array<{ x: number; z: number }> = [];
  #yolHedefi: { x: number; z: number } | null = null;
  #ilerlemeKontrol = { t: 0, x: 0, z: 0 };
  #beklemeBitis = 0;
  readonly #ziyaret = new Set<string>();
  // savaş
  #hedef: CanavarKaydi | null = null;
  #hedefBaslangic = 0;
  #sonSaldiri = 0;
  #sonrakiSaldiriAraligi = 1.3;
  #saldirgan: { id: number; zaman: number } | null = null;
  readonly #vurulanlar = new Map<number, number>(); // canavar id → son vuruş zamanı (ganimet sahipliği için)
  // dinlenme / ölüm
  #oturuyor = false;
  #olu = false;
  #dogusZamani = 0;
  #dogusIstendi = 0;
  // ganimet
  readonly #torbalar = new Map<number, { x: number; z: number; zaman: number; acildi: number }>();
  #alinacaklar: Array<{ torba: number; no: number; yuva: number }> = [];
  #bekleyenBolge: number | null = null;
  #kaleSonra = 0; // ışınlanma tutmazsa dükkân işleri sonsuza dek ertelenmesin
  // av noktası ve zorlanma
  readonly zorlanma = new Zorlanma();
  #av: AvOrtak | undefined;
  #nokta: AvNoktasi | null = null;
  #hedefsiz = 0; // seçili noktada/yolunda hedef bulamadan geçen süre (sn)
  readonly #atlanan = new Map<AvNoktasi, number>(); // boş çıkan nokta → ne zamana kadar bakılmasın
  #noktaYokOlayi = 0;

  constructor(h: BotHesabi, b: B, benim: BenimBilgim, bolge: number, olayYaz: OlayYazici, ortak: OrtakHedefler, av?: AvOrtak, pazar?: PazarVerisi, beceriler: readonly BotBecerisi[] = [], sosyal?: Sosyal) {
    this.h = h; this.b = b; this.soketNo = benim.soketNo;
    this.#olayYaz = olayYaz; this.#ortak = ortak; this.#av = av; this.#pazar = pazar; this.#tumBeceriler = beceriler; this.#sosyal = sosyal;
    const yigin = (bas: number, adet: number): Yigin[] => Array.from({ length: adet }, (_, i) => { const e = benim.envanter?.[bas + i]; return e?.no ? { no: e.no, adet: e.adet } : null; });
    this.#ustunde = yigin(0, 14); this.#canta = yigin(14, 28);
    this.#dayanim = Array.from({ length: 14 }, (_, i) => benim.envanter?.[i]?.dayaniklilik ?? 0);
    this.#statlar = Object.fromEntries(STAT_ANAHTARLARI.map((ad) => [ad, benim.statlar?.[ad].deger ?? h.statlar[ad]])) as Record<(typeof STAT_ANAHTARLARI)[number], number>;
    this.dunya = Dunya.yukle(bolge);
    this.x = benim.x; this.z = benim.z; this.y = this.dunya.zeminY(benim.x, benim.z);    this.can = benim.can; this.canMax = benim.azamiCan; this.mana = benim.mana; this.manaMax = benim.azamiMana;
    this.seviye = benim.seviye; this.deneyim = benim.deneyim; this.altin = benim.altin;
    this.sinif = benim.sinif ?? h.sinif;
    this.#bosStat = benim.bosPuan ?? 0;
    this.#skill = [...(benim.skillPuanlari ?? [])];
    this.#hareket = this.#yeniHareket();
    this.#beklemeBitis = Date.now() + rastgele(1500, 6000); // girişte biraz etrafa bakar
  }

  #yeniHareket(): HareketGonderici {
    // azami hız client ile aynı (sunucu sınırı): hız skill'iyle savaşçı/büyücü/rahip 67, haydut 90
    return new HareketGonderici((govde) => this.b.gonder(WIZ.HAREKET, govde), [2, 7, 8].includes(this.sinif % 100) ? 90 : 67);
  }

  baslat(): void {
    this.b.dinleyici = (p) => this.paketIsle(p);
    for (const p of this.b.kuyruguBosalt()) this.paketIsle(p); // oyuna girerken gelenler (NPC bölgesi vb.)
    this.#sonTik = Date.now();
    this.#zamanlayici = setInterval(() => { try { this.tik(); } catch (e) { hataYaz(`tik:${(e as Error).message}`, `[${this.h.karakter}] tik hatası: ${(e as Error).stack ?? e}`); } }, TIK_MS);
  }

  durdur(): void {
    if (this.#zamanlayici) clearInterval(this.#zamanlayici);
    this.#zamanlayici = null;
    this.b.dinleyici = null;
    this.#hedefBirak();
    this.#noktaBirak();
  }

  #olay(tur: OlayTuru, bilgi?: Record<string, unknown>, metin?: string): void {
    this.sonOlay = metin ?? tur; this.sonOlayZamani = Date.now();
    this.#olayYaz(tur, bilgi);
  }

  // ------------------------------------------------------------------ paketler
  paketIsle(p: Paket): void {
    switch (p.opcode) {
      case WIZ.NPC_BOLGESI: {
        const idler = npcBolgesi(p.govde), liste = new Set(idler);
        for (const id of [...this.canavarlar.keys()]) if (!liste.has(id)) { this.canavarlar.delete(id); if (this.#hedef?.id === id) this.#hedefBirak(); }
        for (const id of [...this.dostlar.keys()]) if (!liste.has(id)) this.dostlar.delete(id);
        const eksik = idler.filter((id) => !this.canavarlar.has(id) && !this.dostlar.has(id));
        if (eksik.length) this.b.gonder(WIZ.NPC_LISTESI, kimlikIstegi(eksik));
        break;
      }
      case WIZ.NPC_LISTESI: for (const n of npcListesi(p.govde).npcler) this.#npcEkle(n); break;
      case WIZ.NPC_GIRIS_CIKIS: {
        const g = npcGirisCikis(p.govde);
        if (g.tur === GIRIS_CIKIS.CIKIS) { this.canavarlar.delete(g.id); this.dostlar.delete(g.id); if (this.#hedef?.id === g.id) this.#hedefBirak(); }
        else if (g.npc) this.#npcEkle(g.npc);
        break;
      }
      case WIZ.NPC_HAREKET: { const m = npcHareket(p.govde), c = this.canavarlar.get(m.id); if (c) { c.x = m.x; c.z = m.z; c.gorulme = Date.now(); } break; }
      case WIZ.SALDIRI: {
        const s = saldiriSonucu(p.govde);
        this.#savasGoruldu(s.saldiran, s.hedef);
        if (s.saldiran === this.soketNo && (s.sonuc === SALDIRI_SONUCU.HEDEF_OLDU || s.sonuc === SALDIRI_SONUCU.HEDEF_OLDU_TAMAM)) this.#oldurdum(s.hedef);
        else if (s.hedef === this.soketNo && this.canavarlar.has(s.saldiran)) this.#saldirgan = { id: s.saldiran, zaman: Date.now() };
        break;
      }
      case WIZ.HEDEF_CAN: { const t = hedefCan(p.govde); if (t.can <= 0) this.#canavarOldu(t.id); break; }
      case WIZ.CAN_DEGISTI: {
        const c = canDegisti(p.govde);
        if (c.can < this.can && c.saldiran !== 0xffff && this.canavarlar.has(c.saldiran)) this.#saldirgan = { id: c.saldiran, zaman: Date.now() };
        this.can = c.can; this.canMax = c.enCok;
        break;
      }
      case WIZ.MANA_DEGISTI: { const m = manaDegisti(p.govde); this.mana = m.mana; this.manaMax = m.enCok; break; }
      case WIZ.OLUM: {
        const id = olum(p.govde).id;
        if (id === this.soketNo) this.#oldum(); else this.#canavarOldu(id);
        break;
      }
      case WIZ.DENEYIM_DEGISTI: this.deneyim = deneyimDegisti(p.govde).deneyim; break;
      case WIZ.SEVIYE_DEGISTI: {
        const s = seviyeDegisti(p.govde);
        if (s.id !== this.soketNo) break;
        const eski = this.seviye;
        this.seviye = s.seviye; this.canMax = s.enCokCan; this.can = s.can; this.manaMax = s.enCokMana; this.mana = s.mana; this.deneyim = s.deneyim;
        this.#bosStat = s.bosPuan; this.#skill[0] = s.bosSkillPuani;
        if (s.seviye !== eski) { this.#olay('seviye', { seviye: s.seviye, onceki: eski }, `seviye ${s.seviye}`); console.log(`[${this.h.karakter}] seviye ${eski} → ${s.seviye}`); }
        if (s.seviye !== eski && this.#panoda) { this.b.gonder(WIZ.PARTI_PANOSU, panoCikIstegi()); this.#panoda = false; } // listedeki seviye eskir: silip yeniden yazılır
        break;
      }
      case WIZ.ESYA_DUSTU: {
        const d = esyaDustu(p.govde), c = this.canavarlar.get(d.canavarId), vurus = this.#vurulanlar.get(d.canavarId);
        if (vurus !== undefined && Date.now() - vurus < 60000) this.#torbalar.set(d.torbaNo, { x: c?.x ?? this.x, z: c?.z ?? this.z, zaman: Date.now(), acildi: 0 });
        break;
      }
      case WIZ.KUTU_AC: {
        const k = kutuIcerigi(p.govde);
        if (!this.#torbalar.has(k.torbaNo)) break;
        if (!k.dolu || !k.yuvalar.length) { this.#torbalar.delete(k.torbaNo); break; }
        const sirali = [...k.yuvalar].sort((a, b) => (a.no === ALTIN_NO ? -1 : 0) - (b.no === ALTIN_NO ? -1 : 0)); // önce altın
        for (const y of sirali) this.#alinacaklar.push({ torba: k.torbaNo, no: y.no, yuva: y.yuva });
        break;
      }
      case WIZ.ESYA_AL: {
        const a = almaCevabi(p.govde);
        if (a.kod === GANIMET_KODU.TEK || a.kod === GANIMET_KODU.PARTI_BANA || a.kod === GANIMET_KODU.PARTI_ALTIN) {
          if (a.no === ALTIN_NO && a.altin !== undefined) {
            const fark = a.altin - this.altin; this.altin = a.altin;
            if (fark > 0) { this.kazanilanCoin += fark; this.#olay('coin', { miktar: fark, toplam: a.altin }, `+${fark} coin`); }
          } else if (a.no) {
            const adet = a.adet ?? 1; this.esyalar.set(a.no, (this.esyalar.get(a.no) ?? 0) + adet);
            if (a.cantaYuvasi !== undefined && a.cantaYuvasi >= 0) this.#canta[a.cantaYuvasi] = { no: a.no, adet }; // sunucunun yuvası, yığınlıysa toplam adet
            this.#olay('esya', { no: a.no, adet }, `eşya ${a.no}`);
          }
        } else if (a.kod === GANIMET_KODU.AGIRLIK_YOK) this.#alinacaklar = [];
        break;
      }
      case WIZ.ALTIN_DEGISTI: this.altin = altinDegisti(p.govde).toplam; break;
      case WIZ.YENIDEN_DOGUS: {
        const y = yenidenDogusCevabi(p.govde);
        this.#isinla(y.x, y.z);
        this.#olu = false; this.#dogusIstendi = 0; this.durum = 'idle';
        this.#beklemeBitis = Date.now() + rastgele(2000, 5000);
        const k = this.#kullaniciUyesi(); // ölüyken kullanıcı harita ya da kamp değiştirmiş olabilir
        if (k) this.yaninaGit(k[1].ad);
        break;
      }
      case WIZ.ISINLA: { const w = warpKonumu(p.govde); this.#gidilecek = null; this.#hedefBirak(); this.#noktaBirak(); this.#isinla(w.x, w.z); break; }
      case WIZ.BOLGE_DEGISIMI: {
        const alt = p.govde[0];
        if (alt === BOLGE_DEGISIMI.ISINLANMA) {
          const t = bolgeIsinlanmasi(p.govde); if (!t) break;
          this.#gidilecek = null;
          if (t.bolge === this.dunya.bolge) { this.#isinla(t.x, t.z); break; }
          this.#bekleyenBolge = t.bolge; this.x = t.x; this.z = t.z;
          this.b.gonder(WIZ.BOLGE_DEGISIMI, bolgeDegisimiIstegi(BOLGE_DEGISIMI.YUKLENIYOR));
        } else if (alt === BOLGE_DEGISIMI.YUKLENDI && this.#bekleyenBolge !== null) {
          const yeni = this.#bekleyenBolge; this.#bekleyenBolge = null;
          this.b.gonder(WIZ.BOLGE_DEGISIMI, bolgeDegisimiIstegi(BOLGE_DEGISIMI.YUKLENDI));
          try { this.dunya = Dunya.yukle(yeni); } catch (e) { console.error(`[${this.h.karakter}] bölge ${yeni} haritası yok: ${(e as Error).message}`); }
          this.dostlar.clear(); this.canavarlar.clear(); this.oyuncular.clear(); this.#bilinmeyen.clear(); this.avHakki.temizle(); this.#duraklar = []; this.#sonrakiPlan = 0; this.#hedefBirak(); this.#noktaBirak(); this.#torbalar.clear(); this.#isinla(this.x, this.z);
          this.#olay('harita', { bolge: yeni, harita: this.dunya.bolgeAdi }, `harita ${this.dunya.bolgeAdi}`);
        }
        break;
      }
      case WIZ.STAT_DEGISTI: {
        const s = statCevabi(p.govde); this.canMax = s.azamiCan; this.manaMax = s.azamiMana; this.can = s.can; this.mana = s.mana;
        const ad = STAT_ANAHTARLARI[s.statNo - 1]; if (ad) this.#statlar[ad] = s.deger;
        break;
      }
      case WIZ.ESYA_ADEDI: for (const y of esyaAdediDegisti(p.govde)) if (y.yuva < this.#canta.length) this.#canta[y.yuva] = y.no && y.adet ? { no: y.no, adet: y.adet } : null; break;
      case WIZ.ESYA_TASI: {
        const g = this.#bekleyenGiyme;
        if (!g || p.govde[0] !== 1) break;
        this.#bekleyenGiyme = null;
        const c = esyaTasimaCevabi(p.govde);
        if (!c.basarili) { this.#reddedilen.add(g.no); break; }
        [this.#ustunde[g.yuva], this.#canta[g.canta]] = [this.#canta[g.canta], this.#ustunde[g.yuva]];
        this.canMax = c.azamiCan!; this.manaMax = c.azamiMana!;
        this.#dayanim[g.yuva] = this.#pazar?.esyalar.get(g.no)?.dayanim ?? 0; // yeni sayılır; sunucu dayanım değiştikçe bildirir
        this.#olay('kusan', { no: g.no, yuva: g.yuva }, 'eşya giydi');
        break;
      }
      case WIZ.DAYANIM: { const d = dayanimDegisti(p.govde); if (d.yuva < 14) this.#dayanim[d.yuva] = d.dayanim; break; }
      case WIZ.ESYA_TAMIR: { const t = esyaTamirCevabi(p.govde); if (t.basarili) this.altin = t.altin; break; }
      case WIZ.ESYA_ALIM_SATIM: {
        const t = this.#bekleyenTakas;
        if (!t) break;
        this.#bekleyenTakas = null;
        const c = magazaCevabi(p.govde);
        if (!c.basarili) { t.olmadi(); break; }
        this.altin = c.altin!;
        this.#canta[t.yuva] = t.tur === 'sat' ? null : { no: t.no, adet: (this.#canta[t.yuva]?.adet ?? 0) + t.adet };
        this.#olay('alisveris', { tur: t.tur, no: t.no, adet: t.adet, tutar: c.fiyat }, t.tur === 'sat' ? 'eşya sattı' : 'alışveriş');
        break;
      }
      case WIZ.BANKA: {
        const c = bankaCevabi(p.govde);
        if (c.islem === BANKA_ISLEMI.AC) { if (c.yuvalar) this.#banka = c.yuvalar; break; }
        const i = this.#bankaBekleyen;
        if (!i || !this.#banka) break;
        this.#bankaBekleyen = null;
        if (!c.basarili) { this.#bankaRed.add(i.no); break; }
        [this.#canta[i.canta], this.#banka[i.banka]] = [this.#banka[i.banka], this.#canta[i.canta]];
        this.sonOlay = i.tur === 'yatir' ? 'bankaya koydu' : 'bankadan aldı'; this.sonOlayZamani = Date.now();
        console.log(`[banka] [${this.h.karakter}] ${this.sonOlay}: ${i.no}`);
        break;
      }
      case WIZ.BECERI: this.#beceriCevabi(p.govde); break;
      case WIZ.SKILL_PUANI: this.#skill[0] = 0; break; // sunucu yalnız reddedince yollar: sonraki seviyeye kadar deneme
      case WIZ.ISINLANMA_LISTESI: {
        const l = isinlanmaPaketi(p.govde), kale = KALE[this.h.ulus];
        if (l.tur === 'liste' && this.#duraklar.length && this.seviye >= KALE_SEVIYESI && l.kapilar.some((k) => k.no === kale.warp)) this.b.gonder(WIZ.ISINLANMA_LISTESI, kapiSecimiIstegi(kale.kapi, kale.warp));
        break;
      }
      case WIZ.SECIM_MESAJI: {
        const m = secimMesaji(p.govde);
        if (m.npcSid === KUNABARL.sid && terfiGerekli(this.sinif, this.seviye, this.altin)) this.b.gonder(WIZ.SECIM_MESAJI, secimCevabi(0, m.lua)); // 1. düğme: onay
        break;
      }
      case WIZ.SINIF_DEGISTI: {
        const s = sinifDegisti(p.govde);
        if (s.alt === 6 && s.id === this.soketNo && s.sinif) { this.sinif = s.sinif; this.#olay('terfi', { sinif: s.sinif, seviye: this.seviye }, 'terfi etti'); }
        break;
      }
      case WIZ.PARTI: this.#partiPaketi(p.govde); break;
      case WIZ.HAREKET: case WIZ.KULLANICI_GIRIS_CIKIS: case WIZ.KULLANICI_LISTESI: case WIZ.KULLANICI_BOLGESI: this.#oyuncuGoruldu(p); break;
      default: break; // diğer paketler (sohbet, hava…) kullanılmıyor
    }
  }

  #npcEkle(n: NpcBilgisi): void {
    if (n.tur !== 1) { this.dostlar.set(n.id, { id: n.id, protoNo: n.protoNo, x: n.x, z: n.z }); return; } // tür 1: canavar
    const var_ = this.canavarlar.get(n.id);
    if (var_) { var_.x = n.x; var_.z = n.z; var_.olu = false; var_.seviye = n.seviye; var_.gorulme = Date.now(); return; }
    this.canavarlar.set(n.id, { id: n.id, protoNo: n.protoNo, seviye: n.seviye, x: n.x, z: n.z, olu: false, gorulme: Date.now() });
  }

  #canavarOldu(id: number): void {
    if (Date.now() - (this.#buyuyle.get(id) ?? 0) < 4000) { this.#buyuyle.delete(id); this.#oldurdum(id); } // büyüyle ölümde vuruş sonucu gelmez
    const c = this.canavarlar.get(id);
    if (c) c.olu = true;
    this.avHakki.sil(id);
    if (this.#hedef?.id === id) this.#hedefBirak();
  }

  #oldurdum(id: number): void {
    if (Date.now() - (this.#sayilan.get(id) ?? 0) < 5000) return;
    this.#sayilan.set(id, Date.now()); this.#buyuyle.delete(id);
    const c = this.canavarlar.get(id);
    this.oldurme++;
    this.#olay('oldur', { canavar: c?.protoNo ?? null, seviye: c?.seviye ?? null, toplam: this.oldurme }, `öldürdü (${this.oldurme})`);
    if (c) this.zorlanma.oldurdum(c.protoNo);
    this.#canavarOldu(id);
  }

  #oldum(): void {
    if (this.#olu) return;
    this.#olu = true; this.olum++; this.durum = 'oldu';
    this.#hedefBirak(); this.#yol = []; this.#yolHedefi = null; this.#alinacaklar = []; this.#oturuyor = false;
    this.#atis = null; this.#buffBitis.clear(); this.#hizEtkisi.bitis = 0; // ölünce güçlendirmeler düşer
    const s = this.#saldirgan && Date.now() - this.#saldirgan.zaman < 10000 ? this.canavarlar.get(this.#saldirgan.id) : undefined;
    this.#olay('oldu', { saldiran: s?.protoNo ?? null, x: Math.round(this.x), z: Math.round(this.z), toplam: this.olum }, 'öldü');
    if (s && this.zorlanma.oldum(s.protoNo)) this.#olay('zorlanma', { canavar: s.protoNo, neden: 'olum', seviye: this.seviye }, 'zorlanıyor');
    this.#dogusZamani = Date.now() + rastgele(3000, 4000 + 6000 * (1 - this.h.kisilik.sabir));
  }

  #isinla(x: number, z: number): void {
    this.x = x; this.z = z; this.y = this.dunya.zeminY(x, z);
    this.#yol = []; this.#yolHedefi = null;
    this.#hareket = this.#yeniHareket(); // ışınlanma sıçramasını hareket sanmasın
  }

  #hedefBirak(): void {
    if (this.#hedef) this.#ortak.birak(this.dunya.bolge, this.#hedef.id, this.h.id);
    this.#hedef = null;
  }

  // ------------------------------------------------------------------ karar döngüsü
  tik(): void {
    const simdi = Date.now(), dt = Math.min(0.5, (simdi - this.#sonTik) / 1000);
    this.#sonTik = simdi;
    if (this.b.kapandi) { this.durum = 'koptu'; return; }
    if (this.#bekleyenBolge !== null) return;
    this.#partiZamani(simdi);

    if (this.#olu) {
      this.durum = 'oldu';
      if (simdi >= this.#dogusZamani && (!this.#dogusIstendi || simdi - this.#dogusIstendi > 10000)) { this.b.gonder(WIZ.YENIDEN_DOGUS, yenidenDogusIstegi()); this.#dogusIstendi = simdi; }
      return;
    }

    // ganimet alma kuyruğu (her tikte bir parça; gerçek oyuncu da tek tek tıklar)
    if (this.#alinacaklar.length) { const a = this.#alinacaklar.shift()!; this.b.gonder(WIZ.ESYA_AL, esyaAlmaIstegi(a.torba, a.no, a.yuva)); }

    // av hakkı: kullanıcının (ve partisinin) savaştığı canavar anında bırakılır, saldırsa da vurulmaz
    if (this.#atis && this.#korunaninCanavari(this.#atis.hedef, simdi)) this.#atis = null;
    if (this.#hedef && this.#korunaninCanavari(this.#hedef.id, simdi)) this.#hedefBirak();
    const saldirgan = this.#saldirgan && simdi - this.#saldirgan.zaman < 5000 && !this.#korunaninCanavari(this.#saldirgan.id, simdi) ? this.canavarlar.get(this.#saldirgan.id) : undefined;
    const k = this.h.kisilik;
    if (!this.otopilot) this.#puanHarca(simdi);

    // hazırlanan büyü: kımıldamadan bekler
    if (this.#atis) { this.#atisSurdur(dt, simdi); return; }

    // oturuyor: can dolunca ya da saldırı gelince kalkar
    if (this.#oturuyor) {
      if (saldirgan || this.can >= this.canMax * 0.95 || this.#liderUzak(10)) { this.#kalk(); this.#beklemeBitis = simdi + rastgele(500, 2000); }
      else { this.durum = 'dinlenme'; this.#durgun(dt); return; }
    }

    // iyileştirme / güçlendirme (otururken atılmaz; oturmadan önce denenir)
    if (this.#destek(dt, simdi)) return;

    // can azaldı, saldırı yok: otur (zorlanan bot daha erken oturur)
    const zorda = this.zorlanma.zorda(simdi);
    if (!saldirgan && !this.#hedef && !this.#liderUzak(10) && this.can < this.canMax * (dinlenmeEsigi(k.cesaret) + (zorda ? 0.2 : 0))) {
      if (this.#hareket.hareketli) { this.#durgun(dt); return; }
      this.#otur(); this.durum = 'dinlenme'; return;
    }

    // saldırı altında: korkak bot canı çok azsa kaçar (zorlandığı türden herkes erken kaçar), değilse karşılık verir
    if (saldirgan && !saldirgan.olu) {
      const kacisEsigi = this.zorlanma.yasakli(saldirgan.protoNo, simdi) ? 0.5 : k.cesaret < 0.35 ? 0.2 : 0;
      if (this.can < this.canMax * kacisEsigi) { this.#hedefBirak(); this.#kac(dt); return; }
      if (this.#hedef?.id !== saldirgan.id) this.#hedefAyarla(saldirgan);
    }

    // partide: lider çok uzaklaştıysa kendi seçtiği canavarı bırakıp peşinden gider
    if (this.#hedef && this.#liderUzak(30) && this.#hedef.id !== saldirgan?.id && this.#hedef.id !== this.parti.liderHedefi?.id) this.#hedefBirak();

    if (this.#hedef && this.#hedef.id !== saldirgan?.id && this.#korunanYeri(this.#hedef, simdi)) this.#hedefBirak(); // kullanıcının av yeri

    // ganimet torbası
    if (!this.#hedef && !this.#liderUzak(20) && this.#ganimet(dt, simdi)) return;

    // savaş
    if (this.#hedef) { this.#iksirIc(simdi); this.#savas(dt, simdi); return; }

    // duvar itmesi botu duvar dibine ya da kapalı cebe sokabilir: oradan yol ve hedef bulunamaz.
    // Yürüyerek çıkmayı da duvar itmesi engellediğinden birkaç metrelik adım doğrudan atılır.
    if (!this.dunya.acikAlanda(this.x, this.z)) {
      const y = this.dunya.enYakinYurunebilir(this.x, this.z);
      if (y) { this.#isinla(y.x, y.z); this.#hareket.guncelle(this.x, this.z, this.y, dt); return; }
    }

    // eşya giy, NPC işleri (terfi, dükkân)
    if (!this.otopilot) this.#giy(simdi);
    // partide dükkân gezisi ve kendi av noktası yok; otopilot, lideri başka haritadaysa kendi başına avlanır
    if (this.parti.izlenen >= 0 && (!this.otopilot || this.#lider())) { this.#partide(dt, simdi); return; }
    this.#isPlanla(simdi);
    if (this.#durakIsi(dt, simdi)) return;

    // yeni hedef ara: av noktası varsa alt seviye sınırlı; nokta yoksa (uygun doğuş yok) yakındaki her uygun canavar
    const etkin = Math.max(1, this.seviye - (zorda ? 2 : 0)); // zorlanan bot daha kolay canavar arar
    const nokta = this.#avNoktasi(simdi, etkin);
    if (simdi >= this.#beklemeBitis || this.#yolHedefi) {
      const c = hedefSec(this.canavarlar.values(), this.x, this.z, etkin, k.cesaret, 25 + k.merak * 45,
        (c) => this.dunya.bilesenNo(c.x, c.z) === this.dunya.bilesenNo(this.x, this.z),
        (c) => (!this.parti.partide && this.#ortak.kacBot(this.dunya.bolge, c.id) >= 1) || this.#uzakDur(c, simdi), // parti üyeleri aynı canavarı paylaşır
        nokta ? altSeviye(etkin) : 0, (c) => this.zorlanma.yasakli(c.protoNo, simdi));
      if (c) { this.#hedefAyarla(c); this.#savas(dt, simdi); return; }
    }

    // av noktasına yürü; oradayken hedef çıkmazsa başka nokta seç
    if (nokta) {
      this.#hedefsiz += dt;
      const uzak = Math.hypot(nokta.x - this.x, nokta.z - this.z) > AV_YARICAPI;
      // 400 sn: kale haritasında nokta 1 km'den uzak olabilir
      if (this.#hedefsiz > (uzak ? 400 : 20)) { this.#noktayiAtla(simdi, nokta, uzak ? 'ulasilamadi' : 'bos'); return; }
      if (uzak) {
        if (!this.#yolHedefi || Math.hypot(this.#yolHedefi.x - nokta.x, this.#yolHedefi.z - nokta.z) > 20) {
          if (!this.#yolaCik(nokta.x, nokta.z)) { this.#noktayiAtla(simdi, nokta, 'yol-yok'); return; }
        }
        this.durum = 'yuruyus'; this.#yuru(dt); return;
      }
    }

    // keşif
    if (this.#yolHedefi) { this.durum = 'yuruyus'; if (this.#yuru(dt)) { this.#yolHedefi = null; this.#beklemeBitis = simdi + rastgele(1500, 2000 + 7000 * k.sabir); } return; }
    if (simdi < this.#beklemeBitis) { this.durum = 'idle'; this.#durgun(dt); return; }
    const hedef = this.#kesifNoktasi();
    if (hedef) { this.#yolaCik(hedef.x, hedef.z); this.durum = 'yuruyus'; }
    else { this.#beklemeBitis = simdi + 3000; this.#durgun(dt); }
  }

  // ------------------------------------------------------------------ parti ve av hakkı
  /** Yönetmen: botlar arası partiye alınabilir mi. */
  get partiyeUygun(): boolean { return !this.#olu && !this.b.kapandi && !this.parti.mesgul && !this.#duraklar.length && this.#bekleyenBolge === null && !this.#donusBekliyor(); }
  #donusBekliyor(): boolean { return !!this.#donus && Date.now() < this.#donus.bitis; }
  /** Kullanıcının partisinde mi (öteki botlar avına dokunmaz). */
  get izlenenAdi(): string | undefined { const i = this.parti.izlenen; return i >= 0 ? this.parti.uyeler.get(i)?.ad ?? this.oyuncular.get(i)?.ad : undefined; }

  /** Yönetmen: bot arkadaşını (haritanın neresinde olursa olsun) partiye çağırır. */
  partiDavet(ad: string, soket: number): void {
    const uyeVar = this.parti.uyeler.size > 0;
    this.parti.davetGonderildi(soket, false, Date.now());
    this.b.gonder(WIZ.PARTI, partiDavetiIstegi(ad, uyeVar));
  }

  /** Parti üyesinin yanına ışınlanır (sunucu yaması: yalnız bot hesapları, yalnız kendi partisi). */
  yaninaGit(ad: string): void { if (!this.otopilot) this.#gidilecek = { ad, zaman: Date.now() + rastgele(500, 2500), deneme: 0 }; }

  #kullaniciUyesi() { return [...this.parti.uyeler].find(([id, u]) => id !== this.soketNo && !!this.#sosyal?.kullanici(u.ad)); }

  #partiPaketi(govde: Uint8Array): void {
    const simdi = Date.now(), kullanici = this.#kullaniciUyesi()?.[1].ad, olay = this.parti.paket(govde, this.soketNo, simdi);
    if (olay === 'davet') this.b.gonder(WIZ.KULLANICI_LISTESI, kimlikIstegi([this.parti.davet!.kimden])); // davet edenin seviyesi ve yeri
    else if (olay === 'katildi' || olay === 'devret') {
      if (olay === 'devret') this.b.gonder(WIZ.PARTI, liderDevretIstegi(this.parti.izlenen)); // kullanıcı lider olsun, başkalarını da çağırabilsin
      this.#hedefBirak(); this.#noktaBirak(); this.#duraklar = []; this.#bekleyenTakas = null; this.#yol = []; this.#yolHedefi = null; this.#beklemeBitis = 0; this.#liderBuff.clear();
      this.#donus = null; this.sonOlay = 'partiye katıldı'; this.sonOlayZamani = simdi; console.log(`[parti] [${this.h.karakter}] partiye katıldı`);
    } else if (olay === 'bitti') {
      if (kullanici) this.#donus = { ad: kullanici, bitis: simdi + 120_000 };
      this.#partidenAyril(simdi);
    }

    // partide kullanıcı varsa: liderlik onun, peşinden gidilir, yanına ışınlanılır
    const k = this.parti.partide ? this.#kullaniciUyesi() : undefined;
    if (k && this.#kullaniciyaGidildi !== k[0]) {
      this.#kullaniciyaGidildi = k[0];
      if (this.parti.kurucu) this.b.gonder(WIZ.PARTI, liderDevretIstegi(k[0]));
      this.parti.izlenen = k[0]; this.parti.kurucu = false; this.parti.bitis = simdi + rastgele(...PARTI_SURESI); // süre kullanıcıyla baştan başlar
      this.yaninaGit(k[1].ad);
    }
  }

  /** Partiden çıkar ve başka yere gider: yakındaki av noktaları 10 dk seçilmez. */
  #partidenAyril(simdi: number): void {
    this.b.gonder(WIZ.PARTI, partidenCikarIstegi(this.soketNo)); // sunucu zaten çıkardıysa yok sayar; kurucuda partiyi dağıtır
    this.parti.sifirla(); this.#gidilecek = null; this.#kullaniciyaGidildi = -1;
    this.#hedefBirak(); this.#noktaBirak(); this.#yol = []; this.#yolHedefi = null; this.#sonrakiPlan = simdi + 5000; this.#liderBuff.clear();
    for (const a of this.#av?.noktalar ?? []) if (a.bolge === this.dunya.bolge && Math.hypot(a.x - this.x, a.z - this.z) < 40) this.#atlanan.set(a, simdi + 600_000);
    this.sonOlay = 'partiden ayrıldı'; this.sonOlayZamani = simdi; console.log(`[parti] [${this.h.karakter}] partiden ayrıldı`);
  }

  /** Her tik: davete cevap, süre dolunca ayrılma, ışınlanma isteği, parti arama panosu, kullanıcıya davet, uzaktaki oyuncuyu sorma. */
  #partiZamani(simdi: number): void {
    const p = this.parti, d = p.davet;
    const uygun = !!d && !this.partiKapali && (!!this.#sosyal?.kullanici(d.ad) || seviyeUygun([this.seviye, this.oyuncular.get(d.kimden)?.seviye ?? this.seviye]));
    const kesin = !!d && ((d.ad === this.#donus?.ad && this.#donusBekliyor()) || (this.otopilot && !!this.#sosyal?.kullanici(d.ad))); // oyuncunun kendi öteki karakteri çağırıyorsa hayır denmez
    const kabul = p.cevap(simdi, this.#olu, uygun, kesin ? 0 : undefined);
    if (kabul !== null) {
      this.b.gonder(WIZ.PARTI, partiDavetCevabi(kabul));
      console.log(`[parti] [${this.h.karakter}] daveti ${kabul ? 'kabul etti' : 'geri çevirdi'}`);
    }
    if (p.yalnizKaldi(simdi)) { this.b.gonder(WIZ.PARTI, partiyiDagitIstegi()); p.sifirla(); } // davet cevapsız: geri çekilir
    // botlar arası partide seviye farkı açılırsa en yüksek seviyeli ayrılır
    const digerleri = [...p.uyeler].filter(([id]) => id !== this.soketNo).map(([, u]) => u.seviye);
    const asildi = digerleri.length > 0 && !this.#kullaniciUyesi() && this.seviye >= Math.max(...digerleri) && !seviyeUygun([this.seviye, ...digerleri]);
    if (p.partide && (simdi >= p.bitis || asildi) && !(this.otopilot && this.#kullaniciUyesi())) {
      if (!this.otopilot) this.b.gonder(WIZ.SOHBET, sohbetIstegi(SOHBET_TURU.PARTI, 'Benim gitmem lazım, kolay gelsin.'));
      this.#partidenAyril(simdi);
    }

    const g = this.#gidilecek;
    if (g && p.partide && !this.#olu && simdi >= g.zaman) {
      this.b.gonder(WIZ.SOHBET, sohbetIstegi(BOT_KOMUTU_TURU, `+keyanina ${g.ad}`));
      g.zaman = simdi + 5000;
      if (++g.deneme >= 3) this.#gidilecek = null;
    }

    // boştaki bot "Seeking Party" listesine yazılır (partiye girince sunucu siler)
    if (p.partide) { this.#panoda = false; this.#panoZamani = simdi + 30_000; }
    else if (!this.#panoda && !this.partiKapali && this.partiyeUygun && simdi >= this.#panoZamani) { this.#panoda = true; this.b.gonder(WIZ.PARTI_PANOSU, panoKaydolIstegi('Parti arıyorum')); }

    this.#kullaniciyiDavetEt(simdi);

    if (simdi - this.#sonKonumSorgusu < 2000) return;
    const sor = new Set(this.#bilinmeyen);
    if (p.partide) for (const id of [p.izlenen, ...p.uyeler.keys()]) if (id >= 0 && id !== this.soketNo && simdi - (this.oyuncular.get(id)?.zaman ?? 0) > 3000) sor.add(id);
    if (!sor.size) return;
    this.#sonKonumSorgusu = simdi; this.#bilinmeyen.clear();
    this.b.gonder(WIZ.KULLANICI_LISTESI, kimlikIstegi([...sor]));
  }

  /** Kullanıcıya arada parti daveti: partisinde yer olan bot lider uzaktan, boştaki bot yalnız yanındakine yollar. */
  #kullaniciyiDavetEt(simdi: number): void {
    const s = this.#sosyal, p = this.parti;
    const lider = p.kurucu && p.uyeler.size > 1 && p.uyeler.size < PARTI_SINIRI;
    if (!s || this.partiKapali || this.#olu || p.davet || this.#donusBekliyor() || (!lider && (p.mesgul || this.#duraklar.length)) || simdi - this.#sonDavetBakisi < 10_000) return;
    this.#sonDavetBakisi = simdi;
    const seviyeler = [this.seviye, ...[...p.uyeler.values()].map((u) => u.seviye)];
    const adaylar = lider
      ? s.cevrimici().map((o) => ({ ...o, id: -1 }))
      : [...this.oyuncular].filter(([, o]) => Math.hypot(o.x - this.x, o.z - this.z) <= 20).map(([id, o]) => ({ ...o, id }));
    for (const o of adaylar) {
      if (!s.kullanici(o.ad) || s.partideki(o.ad) || !seviyeUygun([...seviyeler, o.seviye])) continue;
      if (o.ulus !== this.h.ulus && (lider || this.dunya.bolge !== KUNABARL.bolge)) continue; // iki ulus yalnız Moradon'da parti olur
      if (!s.defter.uygun(this.h.karakter, o.ad, simdi) || Math.random() >= 0.15) continue;
      s.defter.yollandi(this.h.karakter, o.ad, simdi);
      if (!lider) p.davetGonderildi(o.id, true, simdi);
      this.b.gonder(WIZ.PARTI, partiDavetiIstegi(o.ad, lider));
      return;
    }
  }

  #oyuncuGoruldu(p: Paket): void {
    const simdi = Date.now();
    const ekle = (o: KullaniciBilgisi) => this.oyuncular.set(o.id, { ad: o.ad, x: o.x, z: o.z, seviye: o.seviye, ulus: o.ulus, bolge: o.bolge, zaman: simdi });
    try {
      if (p.opcode === WIZ.HAREKET) {
        const h = kullaniciHareketi(p.govde), o = this.oyuncular.get(h.id);
        if (o) { o.x = h.x; o.z = h.z; o.bolge = this.dunya.bolge; o.zaman = simdi; } else if (h.id !== this.soketNo) this.#bilinmeyen.add(h.id);
      } else if (p.opcode === WIZ.KULLANICI_BOLGESI) {
        for (const id of kullaniciBolgesi(p.govde) ?? []) if (id !== this.soketNo && !this.oyuncular.has(id)) this.#bilinmeyen.add(id);
      } else if (p.opcode === WIZ.KULLANICI_LISTESI) {
        for (const o of kullaniciListesi(p.govde).oyuncular) ekle(o);
      } else {
        const g = kullaniciGirisCikis(p.govde);
        if (g.oyuncu) ekle(g.oyuncu);
        else if (g.id !== this.parti.izlenen && !this.parti.uyeler.has(g.id)) this.oyuncular.delete(g.id); // partidekinin son yeri kalır
      }
    } catch (e) { hataYaz('oyuncu-paketi', `[${this.h.karakter}] oyuncu paketi okunamadı: ${(e as Error).message}`); }
  }

  /** Birinin canavara vurması ya da canavarın birine saldırması: av hakkı o oyuncunundur. */
  #savasGoruldu(saldiran: number, hedef: number): void {
    const canavar = this.canavarlar.has(hedef) ? hedef : this.canavarlar.has(saldiran) ? saldiran : -1;
    if (canavar < 0) return;
    const oyuncu = canavar === hedef ? saldiran : hedef;
    if (oyuncu === this.soketNo || oyuncu >= 8000) return; // 8000 ve üstü NPC (sunucu NPC_BAND)
    const simdi = Date.now();
    this.avHakki.kaydet(canavar, oyuncu, simdi);
    if (!this.oyuncular.has(oyuncu)) this.#bilinmeyen.add(oyuncu);
    if (oyuncu === this.parti.izlenen && canavar === hedef) this.parti.liderHedefi = { id: hedef, zaman: simdi };
  }

  readonly #bizden = (oyuncu: number): boolean => oyuncu === this.soketNo || this.parti.uyeler.has(oyuncu);
  readonly #korunan = (oyuncu: number): boolean => { const o = this.oyuncular.get(oyuncu); return !!o && !this.#bizden(oyuncu) && !!this.#sosyal?.korunan(o.ad); };
  #korunaninCanavari(canavar: number, simdi: number): boolean { return this.avHakki.korunaninCanavari(canavar, simdi, this.#korunan); }
  #korunanYeri(y: { x: number; z: number }, simdi: number, yaricap?: number): boolean { return this.avHakki.korunanYeri(y.x, y.z, simdi, this.#korunan, (o) => this.oyuncular.get(o), yaricap); }
  /** Yeni hedef seçerken uzak durulacak canavar: başkası savaşıyor ya da kullanıcının av yeri. */
  #uzakDur(c: CanavarKaydi, simdi: number): boolean {
    return this.avHakki.baskasinda(c.id, simdi, this.#bizden) || this.#korunaninCanavari(c.id, simdi) || this.#korunanYeri(c, simdi);
  }

  /** İzlenen oyuncu. Otopilot haritadan çıkamaz: başka haritadaki lider yok sayılır. */
  #lider() {
    const l = this.parti.izlenen >= 0 ? this.oyuncular.get(this.parti.izlenen) : undefined;
    return l && (!this.otopilot || l.bolge === this.dunya.bolge) ? l : undefined;
  }

  #liderUzak(metre: number): boolean {
    const l = this.#lider();
    return !!l && Math.hypot(l.x - this.x, l.z - this.z) > metre;
  }

  #uyeMenzilde(id: number, menzil: number): boolean {
    const k = this.oyuncular.get(id);
    return !!k && (!this.otopilot || k.bolge === this.dunya.bolge) && Math.hypot(k.x - this.x, k.z - this.z) <= (menzil || BUYU_UZAKLIGI);
  }

  /** Partide: izlediğinin vurduğuna, yoksa onun yanındaki canavara saldırır; canavar yoksa onu izler. */
  #partide(dt: number, simdi: number): void {
    const p = this.parti, l = this.oyuncular.get(p.izlenen);
    if (!l) { this.durum = 'idle'; this.#durgun(dt); return; }
    const d = Math.hypot(l.x - this.x, l.z - this.z);
    const ulasilir = (c: CanavarKaydi) => this.dunya.bilesenNo(c.x, c.z) === this.dunya.bilesenNo(this.x, this.z);
    const vurdugu = p.liderHedefi && simdi - p.liderHedefi.zaman < 6000 ? this.canavarlar.get(p.liderHedefi.id) : undefined;
    const c = vurdugu && !vurdugu.olu && !this.#korunaninCanavari(vurdugu.id, simdi) ? vurdugu
      : d < 20 ? hedefSec(this.canavarlar.values(), l.x, l.z, this.seviye, this.h.kisilik.cesaret, 12, ulasilir, (c) => this.#uzakDur(c, simdi), 0, (c) => this.zorlanma.yasakli(c.protoNo, simdi)) : null;
    if (c && Math.hypot(c.x - this.x, c.z - this.z) < 40) { this.#hedefAyarla(c); this.#savas(dt, simdi); return; }
    if (d <= 4 || simdi < this.#beklemeBitis) { this.durum = 'idle'; this.#yol = []; this.#yolHedefi = null; this.#durgun(dt); return; }
    this.durum = 'yuruyus';
    // uzaktayken izlediğinin her adımında yol yeniden aranmaz
    if (!this.#yolHedefi || !this.#yol.length || Math.hypot(this.#yolHedefi.x - l.x, this.#yolHedefi.z - l.z) > Math.max(3, d * 0.2)) {
      if (!this.#yolaCik(l.x, l.z)) { this.#beklemeBitis = simdi + 2000; this.#durgun(dt); return; }
    }
    this.#yuru(dt, 3);
  }

  /** Boş stat ve skill puanlarını tek tek harcar (oyuncu gibi, 0,3 sn arayla). */
  #puanHarca(simdi: number): void {
    if (simdi - this.#sonPuan < 300) return;
    if (this.#bosStat > 0) {
      const no = siradakiStat(this.h.meslek, STAT_ANAHTARLARI.map((ad) => this.#statlar[ad]), this.#statSira++, this.h.yol);
      this.#bosStat--; this.#sonPuan = simdi;
      this.b.gonder(WIZ.STAT_DEGISTI, statArtirmaIstegi(no));
    } else if ((this.#skill[0] ?? 0) > 0 && terfiliMi(this.sinif)) {
      const a = skillAgaci(this.#skill, this.seviye, this.h.meslek);
      if (!a) return;
      this.#skill[0]--; this.#skill[a] = (this.#skill[a] ?? 0) + 1; this.#sonPuan = simdi;
      this.b.gonder(WIZ.SKILL_PUANI, skillPuaniIstegi(a));
    }
  }

  /** Saldırı paketinin gecikme ve mesafe alanı: sunucu silahlıda silahın değerlerini ister, uymazsa vuruşu sessizce yok sayar (Mage'de bakmaz). */
  #silah(): { gecikme: number; mesafe: number } {
    const e = this.#pazar?.esyalar.get(this.#ustunde[YUVA.SAG_EL]?.no ?? 0);
    return e && this.h.meslek !== 3 ? { gecikme: Math.max(SALDIRI_GECIKMESI, e.gecikme), mesafe: bildirilenMesafe(e.menzil) } : { gecikme: SALDIRI_GECIKMESI, mesafe: SALDIRI_MENZILI };
  }

  /** Dayanımı %30'un altına inen giyili yuva; yoksa -1. */
  #yipranan(): number {
    return this.#ustunde.findIndex((y, i) => { const e = y && this.#pazar?.esyalar.get(y.no); return !!e && e.dayanim > 1 && this.#dayanim[i] < e.dayanim * 0.3; });
  }

  #giyen(): Giyen {
    return { sinif: this.sinif, meslek: this.h.meslek, yol: this.h.yol, seviye: this.seviye, ...this.#statlar };
  }

  /** Çantadaki daha iyi eşyayı giyer (saniyede en çok bir istek; sunucunun reddettiği bir daha denenmez). */
  #giy(simdi: number): void {
    const p = this.#pazar;
    if (!p || simdi - this.#sonGiyme < 1000 || (this.#bekleyenGiyme && simdi - this.#sonGiyme < 3000)) return;
    this.#sonGiyme = simdi;
    const plan = kusanmaPlani(this.#canta.map((y) => (y && !this.#reddedilen.has(y.no) ? y : null)), this.#ustunde, this.#giyen(), p.esyalar);
    this.#bekleyenGiyme = plan;
    if (plan) this.b.gonder(WIZ.ESYA_TASI, esyaTasimaIstegi(ESYA_YONU.CANTADAN_YUVAYA, plan.no, plan.canta, plan.yuva));
  }

  #benimBecerilerim(): BotBecerisi[] {
    if (this.#sinifBecerileri?.sinif !== this.sinif) this.#sinifBecerileri = { sinif: this.sinif, liste: sinifBecerileri(this.#tumBeceriler, this.sinif) };
    return this.#sinifBecerileri.liste;
  }

  #sec(tur: BeceriTuru, uygun?: (b: BotBecerisi) => boolean): BotBecerisi | null {
    const el = (yuva: number) => this.#pazar?.esyalar.get(this.#ustunde[yuva]?.no ?? 0)?.tur ?? 0;
    return beceriSec(this.#benimBecerilerim(), tur, { seviye: this.seviye, puanlar: this.#skill, mana: this.mana, sag: el(YUVA.SAG_EL), sol: el(YUVA.SOL_EL) }, uygun);
  }

  #hazir(simdi: number): (b: BotBecerisi) => boolean { return (b) => (this.#bekleme.get(b.no) ?? 0) <= simdi; }

  /** Skill'i başlatır: hazırlık süresi yoksa doğrudan etki, varsa hazırlık (gerisini #atisSurdur yapar). */
  #at(b: BotBecerisi, hedef: number, simdi: number): void {
    this.#sonBeceri = simdi;
    this.#bekleme.set(b.no, simdi + b.hazirlik * 100 + beceriBeklemesi(b, this.sinif));
    if (hedef !== this.soketNo && !this.parti.uyeler.has(hedef)) { this.#vurulanlar.set(hedef, simdi); this.#buyuyle.set(hedef, simdi + b.hazirlik * 100); }
    this.b.gonder(WIZ.BECERI, beceriIstegi(b.hazirlik ? BECERI_KOMUTU.HAZIRLAMA : BECERI_KOMUTU.ETKI, b.no, this.soketNo, hedef));
    if (b.hazirlik) this.#atis = { no: b.no, hedef, zaman: simdi + b.hazirlik * 100 + 50, ucus: false };
  }

  /** Client'ın sırası: hazırlık → (süre dolunca) uçuş → etki. */
  #atisSurdur(dt: number, simdi: number): void {
    const a = this.#atis!;
    this.#durgun(dt);
    this.#ilerlemeKontrol = { t: simdi, x: this.x, z: this.z }; // büyü için durmak "takıldı" sayılmasın
    if (a.hedef !== this.soketNo && !this.parti.uyeler.has(a.hedef) && this.canavarlar.get(a.hedef)?.olu !== false) { this.#atis = null; return; }
    if (simdi < a.zaman) return;
    this.b.gonder(WIZ.BECERI, beceriIstegi(a.ucus ? BECERI_KOMUTU.ETKI : BECERI_KOMUTU.UCUS, a.no, this.soketNo, a.hedef));
    if (a.ucus) this.#atis = null; else { a.ucus = true; a.zaman = simdi + 400; }
  }

  /** Canı azsa kendini (partide üyeyi de) iyileştirir, süresi biten güçlendirmeyi yeniler (partide lidere de). Tiki harcadıysa true. */
  #destek(dt: number, simdi: number): boolean {
    if (simdi - this.#sonBeceri < BECERI_ARASI) return false;
    const hazir = this.#hazir(simdi);
    let hedef = this.soketNo;
    let b = this.can < this.canMax * 0.65 ? this.#sec('iyilestirme', hazir) : null;
    if (!b) {
      for (const [id, u] of this.parti.uyeler) {
        if (id === this.soketNo || u.can <= 0 || u.can >= u.enCok * 0.65) continue;
        b = this.#sec('iyilestirme', (x) => hazir(x) && x.moral === 2 && this.#uyeMenzilde(id, x.menzil));
        if (b) { hedef = id; break; }
      }
    }
    b ??= this.#sec('guc', (x) => hazir(x) && (this.#buffBitis.get(x.buffTuru) ?? 0) <= simdi);
    if (!b && this.parti.izlenen >= 0) {
      b = this.#sec('guc', (x) => hazir(x) && x.moral === 2 && (this.#liderBuff.get(x.buffTuru) ?? 0) <= simdi && this.#uyeMenzilde(this.parti.izlenen, x.menzil));
      if (b) hedef = this.parti.izlenen;
    }
    // yürürken koşu hızı: etkisi bitince yeniden (savaşta, dinlenirken, kısa yolda atılmaz; manayı %30'un altına indirmez)
    const son = this.#yol.at(-1);
    if (!b && this.durum === 'yuruyus' && son && Math.hypot(son.x - this.x, son.z - this.z) > HIZ_MESAFESI && (this.#buffBitis.get(HIZ_BUFF) ?? 0) <= simdi) {
      const uygun = (x: BotBecerisi) => hazir(x) && this.mana - x.msp >= this.manaMax * 0.3;
      b = this.#sec('hiz', (x) => uygun(x) && x.sure >= 60) ?? this.#sec('hiz', uygun); // uzun süreli (Swift) varsa o
    }
    if (!b) return false;
    if (b.hazirlik) { this.#durgun(dt); if (this.#hareket.hareketli) return true; }
    if (b.tur === 'guc' || b.tur === 'hiz') (hedef === this.soketNo ? this.#buffBitis : this.#liderBuff).set(b.buffTuru, simdi + b.sure * 1000 + (b.tur === 'hiz' ? 500 : 0)); // sunucu etki sürerken yenisini reddeder
    this.#at(b, hedef, simdi);
    return b.hazirlik > 0;
  }

  /** Sunucunun skill cevabı: üst üste 5 kez reddedilen skill 10 dk bırakılır; biten güçlendirme yenilenebilir. */
  #beceriCevabi(govde: Uint8Array): void {
    if (govde[0] === BECERI_KOMUTU.BUFF_TURU && govde.length === 2) { this.#buffBitis.delete(govde[1]); if (govde[1] === HIZ_BUFF) this.#hizEtkisi.bitis = 0; return; }
    if (govde[0] !== BECERI_KOMUTU.ETKI && govde[0] !== BECERI_KOMUTU.BASARISIZ) return;
    const s = beceriPaketi(govde);
    if (s.komut === BECERI_KOMUTU.ETKI) this.#savasGoruldu(s.kullanan, s.hedef);
    if (s.kullanan !== this.soketNo) return;
    if (s.komut === BECERI_KOMUTU.ETKI) {
      this.#ret.delete(s.no);
      const b = this.#benimBecerilerim().find((x) => x.no === s.no);
      if (b?.tur === 'hiz') this.#hizEtkisi = { carpan: b.hiz! / 100, bitis: Date.now() + b.sure * 1000 };
      if (b && !bildirilen.has(s.no)) { bildirilen.add(s.no); console.log(`[beceri] sunucu kabul etti: ${b.ad} (${b.no})`); }
      return;
    }
    if (s.veri[3] !== -100 && s.veri[3] !== -103) return; // -104 yalnız ıskalama
    if (this.#atis?.no === s.no) this.#atis = null;
    if (this.#benimBecerilerim().some((x) => x.no === s.no && x.tur === 'hiz')) this.#buffBitis.delete(HIZ_BUFF); // tutmadıysa yeniden denenir
    const n = (this.#ret.get(s.no) ?? 0) + 1;
    this.#ret.set(s.no, n % 5);
    if (n >= 5) { this.#bekleme.set(s.no, Date.now() + 600_000); console.log(`[beceri] [${this.h.karakter}] ${s.no} 5 kez reddedildi (kod ${s.veri[3]}), 10 dk bırakıldı`); }
  }

  /** Savaşırken: can yarının altındaysa can iksiri, mana %30'un altındaysa mana iksiri (sunucu en az 2,4 sn ister). */
  #iksirIc(simdi: number): void {
    if (simdi - this.#sonIksir < 3000) return;
    const varMi = (no: number) => this.#canta.some((y) => y?.no === no);
    const i = (this.can < this.canMax * 0.5 ? CAN_IKSIRLERI.find((i) => varMi(i.no)) : undefined)
      ?? (this.mana < this.manaMax * 0.3 && varMi(MANA_IKSIRI.no) ? MANA_IKSIRI : undefined);
    if (!i) return;
    this.#sonIksir = simdi;
    this.b.gonder(WIZ.BECERI, beceriIstegi(BECERI_KOMUTU.ETKI, i.beceri, this.soketNo, this.soketNo));
  }

  /** Moradon'daki bot, kendi kalesinde seviyesine uygun canavar varsa (ve terfiliyse, parası yetiyorsa) kapıdan oraya taşınır. */
  #kaleDuragi(): Durak | null {
    const kale = KALE[this.h.ulus];
    if (this.dunya.bolge !== KUNABARL.bolge || this.seviye < KALE_SEVIYESI || this.altin < KALE_UCRETI || !terfiliMi(this.sinif)) return null;
    if (!this.#av?.noktalar.some((n) => n.bolge === kale.bolge && n.seviye <= this.seviye + 1 && n.seviye >= altSeviye(this.seviye))) return null;
    let adim = 0;
    return {
      x: kale.x, z: kale.z,
      islem: () => {
        if (adim >= 12) return false;
        if (adim++ % 4 === 0) this.b.gonder(WIZ.NESNE_OLAYI, nesneOlayiIstegi(kale.kapi)); // sunucu kapı listesini yollar
        return true;
      },
    };
  }

  /** Gidilecek işleri sıraya koyar: ilk terfi; çanta dolunca, iksir bitince ya da 3 seviyede bir dükkân gezisi; zamanı gelince kaleye taşınma. */
  #isPlanla(simdi: number): void {
    if (this.#duraklar.length || simdi < this.#sonrakiPlan) return;
    this.#sonrakiPlan = simdi + 60000;
    const kale = !this.otopilot && simdi >= this.#kaleSonra ? this.#kaleDuragi() : null;
    if (kale) { this.#kaleSonra = simdi + 600_000; this.#duraklar.push(kale); return; } // kalede de satıcı var: alışveriş orada
    if (!this.otopilot && this.dunya.bolge === KUNABARL.bolge && terfiGerekli(this.sinif, this.seviye, this.altin)) {
      let soru = 0;
      this.#duraklar.push({
        sid: KUNABARL.sid, x: KUNABARL.x, z: KUNABARL.z,
        islem: (npcId) => {
          if (!terfiGerekli(this.sinif, this.seviye, this.altin) || soru++ >= 3) return false;
          this.b.gonder(WIZ.NPC_OLAYI, npcOlayiIstegi(npcId));
          return true;
        },
      });
    }
    const p = this.#pazar;
    if (!p) return;
    const dolu = this.#canta.filter(Boolean).length > 23;
    // silahsız gezi yalnız bu bölgede giyebileceği ve parasının yettiği bir silah varsa (yoksa boşuna gidip gelir)
    const silahsiz = !this.#ustunde[YUVA.SAG_EL] && p.saticilar.some((s) => {
      const al = s.bolge === this.dunya.bolge ? alinacak(s, this.#canta, this.#ustunde, this.#alici(), p.esyalar) : null;
      return !!al && !this.#reddedilen.has(al.urun.no) && (p.esyalar.get(al.urun.no)?.yuva ?? 99) <= 4;
    });
    const bakim = this.#yipranan() >= 0 || (this.altin >= 1500 && (iksirSayisi(this.#canta) < 5 || (this.#manaIster() && manaIksiriSayisi(this.#canta) < 5))); // tamir, iksir
    const uzaklik = (s: { x: number; z: number }) => Math.hypot(s.x - this.x, s.z - this.z);
    // Inn Hostess: 3 değerli eşya birikince ya da başka iş için uğrarken
    const banka = this.otopilot ? undefined : p.bankalar?.filter((b) => b.bolge === this.dunya.bolge).sort((a, b) => uzaklik(a) - uzaklik(b))[0];
    const bankaya = banka ? bankalik(this.#canta, this.#ustunde, this.#giyen(), p.esyalar, this.#bankaRed).length : 0;
    if (!(bakim || (!this.otopilot && (dolu || silahsiz || bankaya >= 3 || (this.seviye >= this.#alisverisSeviyesi + 3 && this.altin >= 3000))))) return;
    this.#alisverisSeviyesi = this.seviye;
    if (banka && (bankaya > 0 || this.seviye >= this.#bankaSeviyesi + 3)) this.#duraklar.push(this.#bankaDuragi(banka)); // satıştan önce: çanta boşalsın
    for (const grup of this.otopilot ? [253000] : [253000, 201001, 202001]) {
      const s = p.saticilar.filter((s) => s.bolge === this.dunya.bolge && s.grup === grup).sort((a, b) => uzaklik(a) - uzaklik(b))[0];
      if (s) this.#duraklar.push(this.#saticiDuragi(s));
    }
  }

  /** Inn Hostess durağı: bankayı açar, giyilince kazandıranı çeker, değerli eşyayı yatırır; her adımda tek istek. */
  #bankaDuragi(yer: Banka): Durak {
    let adim = 0, istendi = false;
    this.#banka = null;
    return {
      sid: yer.sid, x: yer.x, z: yer.z,
      islem: (npcId) => {
        const simdi = Date.now();
        if (adim++ > 60) return false;
        if ((this.#bankaBekleyen && simdi - this.#bankaBekleyen.zaman < 5000) || this.#bekleyenGiyme) return true;
        this.b.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(npcId)); // sunucu bankayı yalnız hedefteki NPC'de işletir
        if (!this.#banka) { if (!istendi) { istendi = true; this.b.gonder(WIZ.BANKA, bankaAcIstegi()); } return adim <= 8; }
        const i = bankaPlani(this.#banka, this.#canta, this.#ustunde, this.#giyen(), this.#pazar!.esyalar, new Set([...this.#bankaRed, ...this.#reddedilen]));
        if (!i) { this.#bankaSeviyesi = this.seviye; return false; }
        this.#bankaBekleyen = { ...i, zaman: simdi };
        const yatir = i.tur === 'yatir', sira = i.banka % SAYFA_YUVASI;
        this.b.gonder(WIZ.BANKA, bankaIslemIstegi(yatir ? BANKA_ISLEMI.YATIR : BANKA_ISLEMI.CEK, npcId, i.no, Math.floor(i.banka / SAYFA_YUVASI), yatir ? i.canta : sira, yatir ? sira : i.canta, i.adet));
        return true;
      },
    };
  }

  /** Dükkânda harcayabileceği: kale ücreti dükkâna gitmesin. */
  #alici() {
    const yolParasi = this.dunya.bolge === KUNABARL.bolge && this.seviye >= KALE_SEVIYESI ? KALE_UCRETI : 0;
    return { ...this.#giyen(), altin: this.altin - yolParasi, canMax: this.canMax, manaIster: this.#manaIster() };
  }

  #manaIster(): boolean { return this.#benimBecerilerim().length > 0; }

  /** Dükkân durağı: önce işe yaramayanı satar, sonra iksir ve daha iyi eşya alır; her adımda tek istek. */
  #saticiDuragi(s: Satici): Durak {
    let adim = 0;
    const satilmaz = new Set<number>(), alinan = new Set<number>(); // bir gezide aynı ürün bir kez (yoksa paranın yarısı tekrar tekrar iksire gider)
    return {
      sid: s.sid, x: s.x, z: s.z,
      islem: (npcId) => {
        const p = this.#pazar!, simdi = Date.now();
        if (adim++ > 60) return false;
        if (this.#bekleyenTakas && simdi - this.#bekleyenTakas.zaman < 5000) return true; // cevap bekleniyor
        if (this.#bekleyenGiyme) return true; // önce giy, eskisi sonra satılır
        const t = this.#yipranan();
        if (t >= 0) { // tamir (satıcı da tamir eder); yuva bir kez denenir
          const no = this.#ustunde[t]!.no;
          this.#dayanim[t] = p.esyalar.get(no)!.dayanim;
          this.b.gonder(WIZ.ESYA_TAMIR, esyaTamirIstegi(1, t, npcId, no));
          return true;
        }
        const sat = this.otopilot ? null : satilacak(this.#canta, satilmaz, p.esyalar);
        if (sat) {
          this.#bekleyenTakas = { tur: 'sat', yuva: sat.yuva, no: sat.no, adet: sat.adet, zaman: simdi, olmadi: () => satilmaz.add(sat.yuva) };
          this.b.gonder(WIZ.ESYA_ALIM_SATIM, satisIstegi(s.grup, npcId, [sat]));
          return true;
        }
        const al = alinacak(s, this.#canta, this.#ustunde, this.#alici(), p.esyalar, this.otopilot);
        if (!al || alinan.has(al.urun.no) || this.#reddedilen.has(al.urun.no)) return false;
        alinan.add(al.urun.no);
        this.#bekleyenTakas = { tur: 'al', yuva: al.yuva, no: al.urun.no, adet: al.adet, zaman: simdi, olmadi: () => this.#reddedilen.add(al.urun.no) };
        this.b.gonder(WIZ.ESYA_ALIM_SATIM, satinAlmaIstegi(s.grup, npcId, [{ no: al.urun.no, yuva: al.yuva, adet: al.adet, sayfa: al.urun.sayfa, sira: al.urun.sira }]));
        return true;
      },
    };
  }

  /** Sıradaki durağa yürür ve işini yapar. Bir iş yaptıysa true. 5 dk'da bitmeyen durak atlanır. */
  #durakIsi(dt: number, simdi: number): boolean {
    const d = this.#duraklar[0];
    if (!d) return false;
    const bitir = () => {
      this.#duraklar.shift(); this.#isSure = 0; this.#bekleyenTakas = null; this.#yol = []; this.#yolHedefi = null;
      if (!this.#duraklar.length) this.#sonrakiPlan = simdi + 300000;
    };
    this.#isSure += dt;
    if (this.#isSure > 300) { bitir(); return false; }
    const n = d.sid ? [...this.dostlar.values()].find((n) => n.protoNo === d.sid && Math.hypot(n.x - d.x, n.z - d.z) < 30) : undefined;
    const hx = n?.x ?? d.x, hz = n?.z ?? d.z;
    this.durum = 'yuruyus';
    if (Math.hypot(hx - this.x, hz - this.z) > 8) { // sunucu menzili: NPC 18,7 m, kapı 10 m
      if (!this.#yolHedefi || !this.#yol.length || Math.hypot(this.#yolHedefi.x - hx, this.#yolHedefi.z - hz) > 2) {
        if (!this.#yolaCik(hx, hz)) { bitir(); return false; }
      }
      this.#yuru(dt, 4); return true;
    }
    this.#durgun(dt);
    if (this.#hareket.hareketli || (d.sid && !n) || simdi - this.#isSonIslem < 1000) return true;
    this.#isSonIslem = simdi;
    if (!d.islem(n?.id ?? 0)) bitir();
    return true;
  }

  /** Seçili av noktası hâlâ uygunsa o, değilse yenisi; uygun doğuş yoksa null. */
  #avNoktasi(simdi: number, seviye: number): AvNoktasi | null {
    const av = this.#av;
    if (!av) return null;
    const n = this.#nokta;
    if (n && n.bolge === this.dunya.bolge && n.seviye >= altSeviye(seviye) && n.seviye <= seviye + 1 && !this.zorlanma.yasakli(n.protoNo, simdi)) return n;
    this.#noktaBirak();
    const mevcut = this.dunya.bilesenNo(this.x, this.z);
    this.#nokta = noktaSec(av.noktalar, {
      bolge: this.dunya.bolge, x: this.x, z: this.z, seviye, doluluk: (a) => av.doluluk(a),
      uygun: (a) => {
        if (this.zorlanma.yasakli(a.protoNo, simdi) || (this.#atlanan.get(a) ?? 0) > simdi || this.#korunanYeri(a, simdi, AV_YARICAPI)) return false;
        const y = this.dunya.yurunebilir(a.x, a.z) ? a : this.dunya.enYakinYurunebilir(a.x, a.z);
        return !!y && this.dunya.bilesenNo(y.x, y.z) === mevcut;
      },
    });
    if (this.#nokta) { av.al(this.#nokta, this.h.id); this.#hedefsiz = 0; }
    else if (simdi - this.#noktaYokOlayi > 60000) {
      this.#noktaYokOlayi = simdi;
      this.#olay('hedef-yok', { bolge: this.dunya.bolge, seviye: this.seviye, neden: 'nokta-yok' }, 'av alanı yok');
    }
    return this.#nokta;
  }

  #noktaBirak(): void {
    if (this.#nokta) this.#av?.birak(this.#nokta, this.h.id);
    this.#nokta = null;
  }

  #noktayiAtla(simdi: number, n: AvNoktasi, neden: 'bos' | 'ulasilamadi' | 'yol-yok'): void {
    this.#atlanan.set(n, simdi + 60000);
    this.#noktaBirak(); this.#yol = []; this.#yolHedefi = null;
    this.#olay('hedef-yok', { bolge: n.bolge, seviye: this.seviye, canavar: n.protoNo, x: n.x, z: n.z, neden }, 'hedef yok');
  }

  #hedefAyarla(c: CanavarKaydi): void {
    this.#hedefBirak();
    this.#hedef = c; this.#hedefBaslangic = Date.now(); this.#hedefsiz = 0;
    this.#ortak.al(this.dunya.bolge, c.id, this.h.id);
    this.#yol = []; this.#yolHedefi = null;
    this.b.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(c.id)); // client da hedef seçince canını ister
  }

  #savas(dt: number, simdi: number): void {
    const c = this.#hedef!;
    this.durum = 'savas';
    const d = Math.hypot(c.x - this.x, c.z - this.z);
    // 40 sn'de öldüremediyse ya da çok uzaklaştıysa bırak (takılı kalmasın)
    if (simdi - this.#hedefBaslangic > 40000 || d > 90 || c.olu) {
      // vurduğu halde süresinde öldüremedi: zorlanma sayılır (yürürken biten süre sayılmaz)
      if (!c.olu && simdi - this.#hedefBaslangic > 40000 && (this.#vurulanlar.get(c.id) ?? 0) >= this.#hedefBaslangic && this.zorlanma.kacirdim(c.protoNo, simdi)) {
        this.#olay('zorlanma', { canavar: c.protoNo, neden: 'sure', seviye: this.seviye }, 'zorlanıyor');
      }
      this.#hedefBirak(); this.#beklemeBitis = simdi + rastgele(500, 1500); this.#durgun(dt); return;
    }
    // Mage büyüsü varken uzakta durur
    const buyu = this.h.meslek === 3 ? this.#sec('saldiri', (b) => b.tip === 3) : null;
    const erim = buyu ? Math.max(VURUS_MESAFESI, Math.min(buyu.menzil || BUYU_UZAKLIGI, BUYU_UZAKLIGI) * 0.8) : VURUS_MESAFESI;
    if (d > erim) {
      // canavar hareket ettikçe yol yenilenir
      if (!this.#yolHedefi || Math.hypot(this.#yolHedefi.x - c.x, this.#yolHedefi.z - c.z) > 3) {
        if (!this.#yolaCik(c.x, c.z)) { this.#hedefBirak(); this.#durgun(dt); return; }
      }
      this.#yuru(dt, erim * 0.8);
      return;
    }
    this.#yol = []; this.#yolHedefi = null;
    this.#durgun(dt);
    if (this.#hareket.hareketli) return; // önce dur ("durdu" paketi gitsin)
    if (simdi - this.#sonBeceri >= BECERI_ARASI) {
      const hazir = this.#hazir(simdi);
      const s = this.#sec('saldiri', (b) => hazir(b) && d <= (b.tip === 3 ? Math.max(VURUS_MESAFESI, b.menzil) : VURUS_MESAFESI));
      if (s) { this.#at(s, c.id, simdi); return; }
    }
    if (d > VURUS_MESAFESI) return; // büyücü uzaktan sıradaki büyüyü bekler
    if (simdi - this.#sonSaldiri >= this.#sonrakiSaldiriAraligi * 1000) {
      const { gecikme, mesafe } = this.#silah();
      this.b.gonder(WIZ.SALDIRI, saldiriIstegi(c.id, gecikme, mesafe));
      this.b.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(c.id));
      this.#vurulanlar.set(c.id, simdi);
      const enAz = Math.max(SALDIRI_ARALIGI[0], gecikme / 100); // ağır silah yavaş vurur
      this.#sonSaldiri = simdi; this.#sonrakiSaldiriAraligi = rastgele(enAz, enAz + SALDIRI_ARALIGI[1] - SALDIRI_ARALIGI[0]);
      if (this.#vurulanlar.size > 200) for (const [id, t] of this.#vurulanlar) if (simdi - t > 120000) this.#vurulanlar.delete(id);
    }
  }

  /** Yakındaki torbaya gider ve açar. Bir iş yaptıysa true. */
  #ganimet(dt: number, simdi: number): boolean {
    for (const [no, t] of this.#torbalar) if (simdi - t.zaman > (KUTU_OMRU_SN + (t.acildi ? KUTU_UZAMA_SN : 0)) * 1000) this.#torbalar.delete(no);
    if (!this.#torbalar.size) return false;
    // en yakın torba
    let enNo = -1, en: { x: number; z: number; zaman: number; acildi: number } | null = null, enD = Infinity;
    for (const [no, t] of this.#torbalar) { const d = Math.hypot(t.x - this.x, t.z - this.z); if (d < enD) { enD = d; en = t; enNo = no; } }
    if (!en) return false;
    if (enD > 60) { this.#torbalar.delete(enNo); return false; }
    this.durum = 'ganimet';
    if (enD > 2.5) {
      if (!this.#yolHedefi || Math.hypot(this.#yolHedefi.x - en.x, this.#yolHedefi.z - en.z) > 1) { if (!this.#yolaCik(en.x, en.z)) { this.#torbalar.delete(enNo); return false; } }
      this.#yuru(dt, 1.5);
      return true;
    }
    this.#durgun(dt);
    if (this.#hareket.hareketli) return true;
    if (!en.acildi) { en.acildi = simdi; this.b.gonder(WIZ.KUTU_AC, kutuAcmaIstegi(enNo, true)); return true; }
    if (simdi - en.acildi > 4000 && !this.#alinacaklar.length) { this.#torbalar.delete(enNo); this.#beklemeBitis = simdi + rastgele(300, 1200); }
    return true;
  }

  #kac(dt: number): void {
    this.durum = 'yuruyus';
    const g = this.#guvenliYer();
    if (!this.#yolHedefi || Math.hypot(this.#yolHedefi.x - g.x, this.#yolHedefi.z - g.z) > 5) this.#yolaCik(g.x, g.z);
    this.#yuru(dt);
  }

  /** Kaçılacak/dönülecek yer: Moradon'da şehir; kalede varış noktası (haritanın başlangıç noktası ulusa göre değil). */
  #guvenliYer(): { x: number; z: number } {
    const kale = KALE[this.h.ulus];
    return this.dunya.bolge === kale.bolge ? kale.varis : this.dunya.meta?.baslangic ?? { x: this.x, z: this.z };
  }

  #otur(): void { if (this.#oturuyor) return; this.#oturuyor = true; this.b.gonder(WIZ.DURUM_DEGISTI, oturmaIstegi(true)); }
  #kalk(): void { if (!this.#oturuyor) return; this.#oturuyor = false; this.b.gonder(WIZ.DURUM_DEGISTI, oturmaIstegi(false)); }

  /** Keşif noktası: gezilmemiş 32 m'lik bölgelere öncelik; meraklı bot daha uzağa gider. Av noktası varsa onun çevresinde, yoksa doğum noktasından en çok ~260 m. */
  #kesifNoktasi(): { x: number; z: number } | null {
    const k = this.h.kisilik, mevcut = this.dunya.bilesenNo(this.x, this.z);
    const merkez = this.#nokta ?? this.#guvenliYer();
    const menzil = this.#nokta ? 20 : 40 + k.merak * 110, evdenUzak = this.#nokta ? AV_YARICAPI - 5 : 80 + k.merak * 180;
    let en: { x: number; z: number } | null = null, enPuan = -Infinity;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2, r = rastgele(15, menzil);
      const x = this.x + Math.cos(a) * r, z = this.z + Math.sin(a) * r;
      if (!this.dunya.yurunebilir(x, z) || this.dunya.bilesenNo(x, z) !== mevcut) continue;
      const ev = Math.hypot(x - merkez.x, z - merkez.z);
      if (ev > evdenUzak) continue;
      const anahtar = `${Math.floor(x / 32)},${Math.floor(z / 32)}`;
      const puan = (this.#ziyaret.has(anahtar) ? 0 : 1 + k.merak) + Math.random() * 0.8 - ev / (evdenUzak * 2);
      if (puan > enPuan) { enPuan = puan; en = { x, z }; }
    }
    return en;
  }

  #yolaCik(hx: number, hz: number): boolean {
    let hedef = { x: hx, z: hz };
    if (!this.dunya.yurunebilir(hx, hz)) { const y = this.dunya.enYakinYurunebilir(hx, hz); if (!y) return false; hedef = y; }
    const yol = this.dunya.yol(this.x, this.z, hedef.x, hedef.z);
    if (!yol) return false;
    this.#yol = yol; this.#yolHedefi = { x: hx, z: hz };
    this.#ilerlemeKontrol = { t: Date.now(), x: this.x, z: this.z };
    return true;
  }

  /** Yol boyunca ilerler; hedefe `yakin` m kalınca true döner. Takılırsa yolu bırakır. */
  #yuru(dt: number, yakin = 0.6): boolean {
    if (this.#oturuyor) this.#kalk();
    const n = this.#yol[0];
    if (!n) { this.#durgun(dt); return true; }
    const son = this.#yol.length === 1;
    const d = Math.hypot(n.x - this.x, n.z - this.z);
    if (d <= (son ? yakin : 0.8)) { this.#yol.shift(); if (!this.#yol.length) { this.#durgun(dt); return true; } }
    const h = this.#yol[0];
    const hiz = KOSU_HIZI * (this.#hizEtkisi.bitis > Date.now() ? this.#hizEtkisi.carpan : 1);
    const yeni = this.dunya.ilerle(this.x, this.z, this.y, h.x, h.z, hiz * dt);
    this.x = yeni.x; this.z = yeni.z; this.y = yeni.y;
    this.#ziyaret.add(`${Math.floor(this.x / 32)},${Math.floor(this.z / 32)}`);
    this.#hareket.guncelle(this.x, this.z, this.y, dt);
    // takılma denetimi: 2 sn'de beklenen yolun %25'i alınmadıysa yol bırakılır
    const simdi = Date.now();
    if (simdi - this.#ilerlemeKontrol.t > 2000) {
      const alinan = Math.hypot(this.x - this.#ilerlemeKontrol.x, this.z - this.#ilerlemeKontrol.z);
      if (alinan < KOSU_HIZI * 2 * 0.25) { this.#yol = []; this.#yolHedefi = null; this.#beklemeBitis = simdi + 500; if (this.#hedef) this.#hedefBirak(); }
      this.#ilerlemeKontrol = { t: simdi, x: this.x, z: this.z };
    }
    return false;
  }

  /** Yerinde dur (hareket göndericisine "kıpırdamadı" bilgisi: gerekirse "durdu" paketi gider). */
  #durgun(dt: number): void { this.#hareket.guncelle(this.x, this.z, this.y, dt); }

  // ------------------------------------------------------------------ otopilot devri
  /** Karakteri elle oynayandan devralır: sekmenin bildirdikleri, beynin yalnız izlerken tahmin ettiklerinin üstüne yazılır. */
  devral(a: DevirDurumu): void {
    const simdi = Date.now();
    this.#hedefBirak(); this.#noktaBirak();
    this.sinif = a.sinif; this.#isinla(a.x, a.z); // sınıf önce: hareket hız sınırı sınıfa bağlı
    this.can = a.can; this.canMax = a.canMax; this.mana = a.mana; this.manaMax = a.manaMax; this.seviye = a.seviye; this.altin = a.altin;
    this.#canta.splice(0, this.#canta.length, ...a.canta); this.#ustunde.splice(0, this.#ustunde.length, ...a.ustunde);
    this.#dayanim.splice(0, this.#dayanim.length, ...a.dayanim); this.#skill.splice(0, this.#skill.length, ...a.skill);
    this.#olu = a.olu; this.durum = a.olu ? 'oldu' : 'idle'; this.#dogusZamani = simdi + 3000; this.#dogusIstendi = 0;
    this.#oturuyor = false; this.#atis = null; this.#saldirgan = null; this.#alinacaklar = []; this.#torbalar.clear();
    this.#duraklar = []; this.#bekleyenTakas = null; this.#bekleyenGiyme = null; this.#gidilecek = null; this.#donus = null;
    this.#sonTik = simdi; this.#sonDavetBakisi = simdi; this.#sonrakiPlan = simdi + 10_000; this.#beklemeBitis = simdi + rastgele(500, 1500);
    this.#panoda = false; this.#panoZamani = simdi + rastgele(10_000, 30_000);
    this.partiKapali = a.partiKapali;
    const p = this.parti;
    p.sifirla(); this.#kullaniciyaGidildi = -1;
    if (a.parti.length < 2) return;
    for (const u of a.parti) p.uyeler.set(u.id, { ad: u.ad, seviye: u.seviye, can: u.can, enCok: u.enCokCan });
    const kullanici = this.#kullaniciUyesi()?.[0];
    p.kurucu = a.parti[0].id === this.soketNo;
    p.izlenen = kullanici ?? (p.kurucu ? -1 : a.parti[0].id);
    p.bitis = Infinity; // oyuncunun kurduğu partiden kendiliğinden çıkmaz
    this.#kullaniciyaGidildi = kullanici ?? -1; // liderliği devretmez
  }

  /** Karakteri geri verir: durur, kalkar, hedefini ve parti ilanını bırakır. */
  devret(): void {
    this.#hareket.durdur(this.x, this.z, this.y); this.#kalk(); this.#atis = null;
    this.#hedefBirak(); this.#noktaBirak(); this.#yol = []; this.#yolHedefi = null; this.#alinacaklar = [];
    if (this.#panoda) { this.b.gonder(WIZ.PARTI_PANOSU, panoCikIstegi()); this.#panoda = false; }
  }

  /** Sekmeye geri yazılacak durum. shortcut: cevabı henüz gelmemiş bir iksir alımı çantada görünmez (yeniden girişte görünür). */
  devirCikisi() { return { x: this.x, z: this.z, altin: this.altin, canta: this.#canta, dayanim: this.#dayanim }; }

  // ------------------------------------------------------------------ telemetri
  panelSatiri(): PanelSatiri {
    return {
      id: this.h.id, adı: this.h.karakter, ırkı: ULUS_ADI[this.h.ulus], sınıfı: MESLEK_ADI[this.h.meslek], seviye: this.seviye,
      harita: this.dunya.bolgeAdi, x: Math.round(this.x), z: Math.round(this.z), durum: this.durum, can: this.can, canMax: this.canMax,
      kisilik: this.h.kisilik, sonOlay: this.sonOlay, olayZaman: new Date(this.sonOlayZamani).toLocaleTimeString('tr-TR'),
    };
  }

  anlik(): OlayBot {
    return {
      id: this.h.id, ad: this.h.karakter, seviye: this.seviye, can: this.can, mana: this.mana, coin: this.kazanilanCoin,
      esya: [...this.esyalar].map(([no, adet]) => ({ id: no, ad: String(no), adet })),
      ulus: ULUS_ADI[this.h.ulus], sinif: MESLEK_ADI[this.h.meslek], harita: this.dunya.bolgeAdi,
      konum: { x: Math.round(this.x * 10) / 10, y: Math.round(this.y * 10) / 10, z: Math.round(this.z * 10) / 10 },
    };
  }
}
