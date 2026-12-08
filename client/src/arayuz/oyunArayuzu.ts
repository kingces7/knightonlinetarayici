import { davetGoster, girdiSor, onayKutusu } from './davetPenceresi';
import { TakasPenceresi } from './takasPenceresi';
import { sinifAdi } from './girisEkrani';
import type { MesajTuru } from './hud';
const IRK_ADLARI: Record<number, string> = { 1: 'Arch Tuarek', 2: 'Tuarek', 3: 'Wrinkle Tuarek', 4: 'Puri Tuarek', 11: 'Barbarian', 12: 'Human', 13: 'Human' };
import * as THREE from 'three';
// Orijinal oyun arayüzünün (re_el_* pencereleri) oyun verisine bağlanması.
//   U: karakter durumu (re_el_page_state) · K: skill (re_el_skill) · I: envanter (re_el_inventory)
//   Üstte HP/MP/EXP çubuğu (re_el_hpbar), altta görev çubuğu (re_el_taskbar_main).
// Pencere düzenleri ve dokular araclar/arayuz ile oyunun kendi dosyalarından çıkarılır (docs/formatlar/uif.md).
import { GenelPencereler } from './genelPencereler';
import { SerbestPencere } from './serbestPencere';
import { MesajListesi, cubukParcalari } from './mesajListesi';
import { SOHBET_ON_EKLERI, shoutManaBedeli } from './sohbetKurallari';
import { uyariRengi } from './uyariRengi';
import { bilgiPenceresiYukle } from './bilgiPenceresi';
import { envanterPenceresiYukle } from './envanterPenceresi';
import { ustCerceveEkle } from './pencereCercevesi';
import { YamaNotlari } from './yamaNotlari';
import { guncellemeSeridi, SERIT_ALTI } from './guncellemeYazisi';
import { UiPencere, arayuzOlcegi, karusMu, ulusDokusu, ulusKaydet } from './orijinal';
import { KarakterOnizleme } from './karakterOnizleme';
import type { GanimetKutusu, Oyuncu, YuvaKonumu } from '../oyun/varliklar';
import type { EsyaTanimi } from '../oyun/veri';
import type { OrsIslemleri, OrsSonucu } from '../oyun/yukseltme';
import { YukseltmePenceresi } from './yukseltmePenceresi';
import { esyaAdi } from './esyaBilgisi';
import { MagazaPenceresi } from './magazaPenceresi';
import { adetKutusu } from './adetKutusu';
import { yuvaSurukle } from './yuvaSurukle';
import { DiyalogPenceresi } from './diyalogPenceresi';
import { IsinlanmaPenceresi, type KapiSatiri } from './isinlanmaPenceresi';

/** Hazır metinli NPC seçeneği (sunucu Lua betiği olmayan NPC'ler). `pasif` seçenek gri görünür ve tıklanmaz. */
export interface DuzSecenek { yazi: string; sec: () => void; pasif?: boolean }
import { diyalogVerisi } from '../oyun/diyalogVeri';
import { PartiPanosu, type PanoIstekleri, type PanoListesi } from './partiPanosu';
import { KlanPenceresi, type KlanIstekleri, type KlanListesi } from './klanPenceresi';
import { MektupPenceresi, type Mektup, type MektupIstekleri } from './mektupPenceresi';
import { grafikAyari, grafikDuzeyi } from '../oyun/grafik';
import { DegisimPenceresi, type DegisimIstekleri } from './degisimPenceresi';
import type { DegisimKaydi } from '../../../kopru/protokol/degisim.ts';
import { PazarAlisveris, PazarSistemi, type PazarIstekleri, type PazarKancalari, type PazarMali } from './pazarPenceresi';
import { ustalikPanosu } from './ustalikPanosu';
import { MASTERMIND_BOY, MASTERMIND_EN, MastermindPenceresi } from './mastermindPenceresi';
import { AlisSatis, AlisTezgahi } from './alisPazari';
import type { AlisIstegi } from '../../../kopru/protokol/pazar.ts';
import { baskinStatlar, sinifMesleki, statRengiUygula, statRengiUygulaRenk, sekmeRenkleri } from './baskinStat';
import { silahEngeli } from '../../../kopru/protokol/beceri.ts';
import { KOSTUM_YUVALARI } from '../../../kopru/protokol/envanter.ts';
import { pusKur, pusPenceresiYukle, type PusVerisi } from './pusPenceresi';
import { DOST, DOST_SINIRI, type Dost, type DostPaketi } from '../../../kopru/protokol/dost.ts';
import { esyaBulSunucu, esyaTablo, esyaTamirUcreti, gerekenDeneyim, giyimEkipmani, gmDukkaniSayfalari, iksirEsya, kurallar, premiumDurumu } from '../oyun/veri';
import type { TakipKamerasi } from '../dunya/kamera';

export interface Beceri { /** yakın dövüş skill'inin VURUŞ animasyonu (skill_magic_1 iAct[0]); hazırlık süresi olan skill'lerde hazırlık animasyonu ayrı, vuruş bunla oynar */ vurusAnim?: number; /** yakın dövüş kombo animasyonları (orijinal iAct[0..2]); yalnız birden çok vuruşlu skill'lerde */ kombo?: number[]; okSayisi?: number; /** yakın dövüş skill'inin silah hasarı yüzdesi (skill_magic_1) */ hasarYuzde?: number; /** skill sayfası: ulus × 1000 + meslek × 10 (2010 El Morad Warrior, 2020 Rogue, 2030 Mage, 2040 Priest; Karus 1010–1040) */ sayfa?: number; no: number; ad: string; aciklama: string; seviye: number; msp: number; simge: string | null; /** oyuncu iskeletindeki animasyon numarası (tablo iSelfAnimID1) */ anim?: number; /** fx.tbl numaraları: kendinde / hedefte / uçan efekt */ efektKendi?: number | null; efektHedef?: number | null; efektUcan?: number | null; /** eklem numaraları (iSelfPart1, iTargetPart) ve ikinci kendi efekti (iSelfFX2) */ parcaKendi?: number; parcaHedef?: number; efektKendi2?: number; /** elde silah şartı (kopru/protokol/beceri.ts silahEngeli) */ silah?: string; /** skill'in harcadığı eşya (ok, taş…; tablo dwExhaustItem) */ tuketim?: number }

export interface ArayuzBaglami {
  kok: HTMLElement;
  oyuncu: Oyuncu;
  kamera: TakipKamerasi;
  esyaKusan: (i: number) => void;
  /** Sunucudan gelen görev durumları: [görev no, durum] (1 sürüyor, 2 tamamlandı, 3 teslim edilebilir…). */
  gorevler?: () => [number, number][];
  /** NPC diyaloğunda düğme seçildi (sunucuya gider) / diyalog kapatıldı. */
  /** Parti: üye listesi ve işlemler (sunucu WIZ_PARTY). */
  parti?: () => { uyeler: { id: number; ad: string; enCokCan: number; can: number; seviye: number; sinif: number; enCokMana: number; mana: number }[]; benimId: number };
  hedefOyuncu?: () => { ad: string; seviye: number; can: number; enCok: number } | null; partiSec?: (id: number) => void; partiAyril?: (id: number) => void; partiLider?: (id: number) => void; partiDagit?: () => void;
  /** Boş skill puanını bir ağaca ver (5–8). */
  skillPuaniVer?: (agac: number) => void;
  /** Skill penceresindeki "Reset Skill" düğmesi. */
  skillSifirla?: () => void;
  diyalogSec?: (sira: number) => void; diyalogKapandi?: () => void;
  /** Envanterde sürükle-bırak: kaynak yuvadaki eşyayı hedef yuvaya taşır/yer değiştirir. */
  esyaTasi: (kaynak: YuvaKonumu, hedef: YuvaKonumu) => void;
  ipucuGoster: (e: EsyaTanimi, ev: MouseEvent, satin?: boolean, tamir?: number) => void;
  /** Tamir modunda tıklanan eşyayı tamir ettirir; açık mağaza tamirci NPC'ye mi ait? */
  tamirEt?: (k: YuvaKonumu) => void; tamirmi?: () => boolean; gmDukkani?: () => boolean;
  ipucuGizle: () => void;
  mesaj: (m: string) => void;
  /** Yüklü haritanın adı ve kenar uzunluğu (m): mini harita için. */
  haritaBilgi: () => { ad: string; genislik: number };
  /** Haritadaki dost NPC'ler (mini harita işaretleri ve NPC listesi). */
  npcler: () => { ad: string; x: number; y: number; sid?: number }[];
  /** Mini harita renkleri: sunucudan görülen NPC türlerinin ulusu (sid → 1 Karus, 2 El Morad, 3 ortak) ve görüş alanındaki canavarlar. */
  npcUluslari?: () => ReadonlyMap<number, number>;
  canavarlar?: () => readonly { konum: { x: number; y: number }; olu: boolean }[];
  /** Bu haritadaki ışınlanma kapıları (mini harita işaretleri). */
  kapilar?: () => { x: number; y: number }[];
  /** Görüş alanındaki diğer oyuncular (mini harita noktaları). */
  oyuncular?: () => readonly { kimlik: number; konum: { x: number; y: number }; ulus: number; gm: boolean; oturuyor: boolean }[];
  /** Statü puanı harcandığında oyun kuralları (en çok can/mana vb.) güncellensin. */
  statDegisti: () => void;
  /** Sunucu modunda stat harcama/sıfırlama sunucuda yapılır (true = ele alındı). `ad`: str | sta | dex | int | cha | reset. */
  statSunucu?: (ad: string) => boolean;
  /** Eşyayı yok et (çöp kutusu, onaydan sonra). Sunucu modunda sunucuya gider. */
  esyaAt?: (k: YuvaKonumu) => void;
  /** Sunucu modunda banka işlemi sunucuya gider (true = ele alındı; sonuç sunucudan gelince uygulanır). */
  /** Banka işlemleri (sunucu modunda true döner = işlem sunucuya gitti). `hedef` verilirse eşya o yuvaya konur (sürükle-bırak); yoksa ilk boş yuvaya. */
  bankaIslem?: (i: { tur: 'esya-yatir'; canta: number; hedef?: number; adet?: number } | { tur: 'esya-cek'; banka: number; hedef?: number; adet?: number } | { tur: 'banka-ici'; kaynak: number; hedef: number } | { tur: 'canta-ici'; kaynak: number; hedef: number } | { tur: 'altin-yatir'; miktar?: number } | { tur: 'altin-cek'; miktar?: number }) => boolean;
  /** Town komutu: Moradon'daki şehir noktasına ışınlan. */
  sehreDon: () => void;
  /** Command > Save: karakteri sunucuya kaydettirir; sunucu bağlantısı yoksa false, 5 dakika dolmadıysa 'bekle' (orijinal client sınırı). */
  kaydet?: () => boolean | 'bekle';
  /** Çıkış menüsü > Exit: oturumu kapatıp giriş ekranına döner. */
  oyundanCik?: () => void;
  /** Oyuncular arası takas (WIZ_EXCHANGE; main.ts doldurur). `ekle`: çanta yuvası ya da Coin; her eklemeye `takasEklendi` ile cevap beklenir. */
  takas?: { iste(): void; cevap(kabul: boolean): void; ekle(yuva: number | 'coin', adet: number): void; onayla(): void; iptal(): void };
  /** Oyuncu animasyonu numarasını oynat (selamlama, savaş çığlığı). */
  emote: (animNo: number) => void;
  /** Seçili oyuncuya parti daveti gönder (görev çubuğundaki Party düğmesi). */
  partiDavet: (ad?: string) => void;
  /** "Seeking party" panosu istekleri (WIZ_PARTY_BBS); verilmezse menü "henüz hazır değil" der. */
  partiPanosu?: PanoIstekleri;
  /** Klan kurma isteği (WIZ_KNIGHTS_PROCESS); verilmezse "kurulamıyor" iletisi yazılır. Seviye/Coin şartını sunucu denetler. */
  klanKur?: (ad: string) => void;
  /** Klan bilgisi ve üye işlemleri (klanPenceresi.ts); verilmezse pencere "No Clan" kalır, düğmeler "henüz hazır değil" der. */
  klan?: KlanIstekleri;
  /** Mektup istekleri (mektupPenceresi.ts); verilmezse pencere boş açılır, düğmeler "henüz hazır değil" der. */
  mektup?: MektupIstekleri;
  /** Satıcı pazarı (WIZ_MERCHANT); bağlı değilse "henüz hazır değil". */
  pazar?: PazarIstekleri;
  /** "Traveller" eşya değişimi (0xF1); bağlı değilse "henüz hazır değil". */
  degisim?: DegisimIstekleri;
  /** Örs, eşya yükseltme (yukseltmePenceresi.ts); bağlı değilse "henüz hazır değil". */
  ors?: OrsIslemleri;
  /** Dost listesi sunucuda (WIZ_FRIEND_PROCESS); false = sunucu bağlantısı yok. */
  dost?: (istek: { tur: 'liste' } | { tur: 'ekle' | 'sil'; ad: string }) => boolean;
  /** Seçili diğer oyuncunun kimliği (yoksa null): Party düğmesi davet mi, parti penceresi mi diye bakar. */
  seciliOyuncu?: () => number | null;
  /** Otur / kalk (görev çubuğu düğmesi ve C tuşu). */
  otur: () => void;
  /** Yürüme ↔ koşma geçişi (görev çubuğu düğmesi ve R tuşu). */
  yuruKos: () => void;
  /** Ekipman yuvasındaki eşyayı çantaya al. */
  esyaCikar: (yuva: number) => void;
  /** Ganimet sandığından altın/eşya al (main.ts → hud.ganimetAl). */
  ganimetAl: (k: GanimetKutusu, secim: 'altin' | number) => void;
  /** Sunucu modunda sohbet mesajı sunucuya gider (true = ele alındı; false = yerel yankı). `mod`: normal | shout | party | clan. */
  sohbetGonder?: (mod: string, mesaj: string) => boolean;
  /** NPC'ye çantadaki eşyayı sat (çanta yuvası). */
  magazaSat: (yuva: number, adet?: number) => void;
  /** Power Up Store listesi (sunucu oyuna girişte yollar). */
  pus?: () => PusVerisi;
  /** kimlik = ürünün mağaza sırası (eşya numarası değil); sonuç sohbet iletisi ve bakiye olarak döner. */
  pusSatinAl?: (kimlik: number, adet: number) => void;
  /** NPC mağazasından eşya satın al. */
  magazaSatinAl: (e: EsyaTanimi) => void;
  /** Skill kullan (skill numarası). */
  beceriKullan: (no: number) => void;
  /** İksir bilgisi (eşya no ya da MAGIC no ile): çubuğa iksirin MAGIC numarası konur (orijinal UIHotKeyDlg dwEffectID1). Yoksa null. */
  iksir?: (no: number) => { beceri: number; esya: number; simge: string; ad: string } | null;
  /** Görev çubuğu simgeleri için anlık durum. */
  durum: () => { oturuyor: boolean; kosuyor: boolean };
}

/** Eşya simgeleri 64×64 dokunun sol üst 45×45'ine çizilir; yuvayı tam doldurmak için büyütülür. */
/**
 * Mini harita (M) ekrandaki SABİT yeri: sol üst; görünen resmin sol ve üst kenarı bu değerlerde (ekran pikseli). Konum ces'ten gelince yalnız bu değerler değişir.
 */
const CUBUK_BUYUTME = 1.2; // skill çubuğu diğer pencerelere göre (kullanıcı isteği: "10 birimse 13", sonra 1 birim küçültüldü)
const MINIHARITA_KONUMU = { sol: 45, ust: 105 }; // sol-üst, karakter çubuğunun (HP/MP) hemen altı (ces'in fotoğrafı)
/** Depo resminin üstündeki (kapatma düğmesi hizası) ve altındaki saydam paylar: koyu zemin bunların arasında kalır. */
const DEPO_UST_PAYI = 40, DEPO_ALT_PAYI = 13;
/** Haritanın görünür çerçevesinin iç kenarı (kutuya oranla): NPC noktaları bunun dışına taşınca (çerçeve/kenar üstünde) gizlenir. */
const MINIHARITA_IC_PAYI = 0.12;
/** Mini haritada düşman oyuncunun gösterildiği haritalar (Zones tablosu 11. sütun, bIndicateEnemyPlayer = 1; her klasörün bütün bölgeleri aynı değerde). */
const DUSMAN_GOSTERILEN_HARITALAR = new Set(['karus2004', 'elmo2004', 'old_elmo', 'battlezone_e', 'battlezone_e_fl', 'new_runawar', 'freezone_new', 'freezone_a_event2012',
  'freezone_b_2012event', 'warfreezone_a_event2012', 'in_dungeon04', 'in_dungeon06', 'sky_war_2009', 'dungeon_defense', 'xmas_battle']);

/** Görev çubuğu düğmesi → orijinal pencere (eşleşme pencerenin metinlerinden tahmin edildi). */
const GOREV_PENCERELERI: Record<string, string> = {
  btn_map: 're_minimap', btn_exit: 're_exitmenu', btn_command: 're_el_cmdlist', btn_option: 're_el_various_frame',
  btn_menu: 're_minimenu', btn_question: 'usko_co_help_us', btn_rank: 're_el_dailyoverallrank', btn_trade: 're_el_personaltrade', btn_powerup: 're_powerupstore',
};
/** Sohbette sistem iletilerinin rengi (oyundaki ### ... ### satırları sarı). */
/** Oyundaki skill'lerin en yüksek seviyesi (temel sayfada seviye, ağaçlarda ağaç puanı): 70. */
export const BECERI_EN_YUKSEK = 70;
const ESYA_SIMGE = '142.22% 142.22%';
/** Görev ayrıntısı (av hedefi, ödül): fast'in ürettiği /oyun/gorev-ayrinti.json; anahtar görev numarası. Dosya yoksa ayrıntı paneli hiç açılmaz. */
interface GorevAyrinti { hedefler?: { grup: number; adlar: string[]; adet: number }[]; oduller?: { ad: string; adet: number; simge?: string }[]; exp?: number; coin?: number; np?: number }
let gorevAyrintiIstegi: Promise<Record<string, GorevAyrinti>> | null = null;
const gorevAyrintilari = (): Promise<Record<string, GorevAyrinti>> => (gorevAyrintiIstegi ??= fetch('/oyun/gorev-ayrinti.json').then((r) => (r.ok ? (r.json() as Promise<Record<string, GorevAyrinti>>) : {})).catch(() => ({})));

/** Ganimet penceresinde kullanılan yuva kimlikleri (re_droppeditem): sol sütun 0-2, sağ sütun 4-6. */
const GANIMET_KARELERI = ['0', '1', '2', '4', '5', '6'];
type Ad = 'durum' | 'beceri' | 'envanter' | 'depo';
/** Sohbet ve Information yazısı: orijinal Option.ini [FontState] ChatFontSize=10, MsgFontSize=10 nokta = 10 × 96/72 px (docs/raporlar/2026-12-06-ross-yazi-tipleri.md). */
const MESAJ_YAZI_PX = 40 / 3;

/** Eşyanın tamir ücreti (sunucu formülü); tamir gerekmiyorsa 0. */

export class OyunArayuzu {
  private b: ArayuzBaglami;
  private hpbar!: UiPencere; private gorev!: UiPencere;
  private sohbet!: UiPencere; private bilgi!: UiPencere;
  private yamaNotlari: YamaNotlari | null = null;
  private seritBakildi = false; private ustOlcek = 1; private seritYeri: (olcek: number) => void = () => {};
  private sohbetListe: MesajListesi | null = null; private bilgiListe: MesajListesi | null = null;
  /** Skill çubuğu (re_el_hotkey, yatay): 8 yuva, 1-8 tuşları; yuvalara skill penceresinden sürükleyip bırakılır. */
  private cubuk!: UiPencere;
  /** Skill çubuğu: 8 sayfa × 8 yuva (sunucu en çok 64 kısayol kaydeder). */
  private cubukBeceri: (number | null)[] = new Array(64).fill(null);
  private cubukSayfa = 0;
  private cubukKilitli = false;
  private cubukImza = '';
  private cubukSecili = -1; private cubukSagZamani = 0; // sağ tıkla seçili yuva (sayfa*8+sıra) ve son sağ tık zamanı
  private minimapCiz: (() => void) | null = null;
  /** Sohbet ve bilgi pencereleri: köşeden büyütme, kenardan taşıma, sağ alttaki toptan kilit. */
  private sohbetSerbest: SerbestPencere | null = null;
  private bilgiSerbest: SerbestPencere | null = null;
  /** Oyunun öbür orijinal pencereleri (harita, parti, dost, klan, komutlar…): ad ile açılır. */
  genel!: GenelPencereler;
  /** Skill çubuğu yönü: dikey (varsayılan, ekranın solunda) ya da yatay; çevirme düğmesiyle değişir. */
  private cubukDikey = true;
  private onizleme: KarakterOnizleme | null = null;
  /** Hedef çerçevesi (re_target_framebar): seçili canavarın adı ve canı; renk çubuğu seviye farkına göre. */
  private hedefCubugu!: UiPencere;
  /** Ganimet penceresi (re_droppeditem): 12 yuva; ilk yuva Coin varsa Coin. */
  private ganimetPencere!: UiPencere;
  private ganimetKutusu: GanimetKutusu | null = null;
  private ganimetImza = '';
  private depoSayfa = 0;
  private depoImza = '';
  private depoSoruKapat: () => void = () => {};
  private sohbetGiris!: HTMLInputElement;
  private pencereler = {} as Record<Ad, UiPencere>;
  private acik = new Set<Ad>();
  private z = 10;
  private beceriler: Beceri[] = [];
  private tumBeceriler: Beceri[] = [];
  private cubukSinif = 201;
  private seciliBeceri = 0;
  /** Sınıfın tüm skill'leri (çubuk/kullanım için) ve skill penceresindeki sekmeler: 0 temel, 1–3 ağaçlar, 4 Master; her sekme sayfalara bölünür. */
  private sinifBecerileri: Beceri[] = [];
  private sekmeBeceriler: Beceri[][] = [[], [], [], [], []];
  private sekmeRengiUygula: () => void = () => {};
  /** Master sekmesinin kilitli panosu ve usta olmayan sınıfın veri anahtarı (ustada null). */
  private ustaPanosu: (anahtar: number | null) => void = () => {};
  private ustaAnahtari: number | null = null;
  private beceriSekme = 0; private beceriSayfa = 0; private beceriYuvaSayisi = 6;
  private beceriCerceveleri: HTMLElement[] = [];
  /** Pasif skill (kullanılmaz, kendiliğinden etki eder: sunucu tablosunda tür 0 ve MP 0): skill ağacında yalnızca bilgi verir; çubuğa konmaz, basılmaz. */
  private pasifMi(no: number): boolean { const v = kurallar?.beceri[String(no)]; return !!v && v.tip === 0 && v.msp === 0; }
  private beceriBul(no: number): Beceri | undefined { return this.sinifBecerileri.find((x) => x.no === no) ?? this.tumBeceriler.find((x) => x.no === no); }
  /** Skill kullanılabilir mi: temel sayfada seviye, ağaçlarda o ağaca verilen puan yeter mi. */
  private beceriAcik(b: Beceri): boolean {
    const o = this.b.oyuncu, agac = (b.sayfa ?? 0) % 10;
    return agac >= 5 && agac <= 8 ? (o.skillPuanlari[agac] ?? 0) >= b.seviye : o.seviye >= b.seviye;
  }
  private fps = 60; private fpsSayac = 0;
  private sonEnvanterImza = '';
  private sonFare: MouseEvent | null = null;
  /**
   * Eşya karesine bilgi kutusunu bağlar (envanter ve depo). İmleç kare üstünde dururken içeriği değişirse (sağ tıkla takas/çıkarma, sürükle-bırak)
   * tarayıcı "üzerine geldi" olayını yeniden göndermez ve yeni eşyanın bilgisi açılmaz: bu yüzden kare çizilirken burada da gösterilir/kapatılır.
   */
  private yuvaIpucu(el: HTMLElement, e: EsyaTanimi | null, tamir = 0): void {
    const goster = e ? (ev: MouseEvent) => this.b.ipucuGoster(e, ev, false, tamir) : null;
    el.onmouseenter = goster; el.onmouseleave = () => this.b.ipucuGizle();
    if (this.sonFare && el.matches(':hover')) { if (goster) goster(this.sonFare); else this.b.ipucuGizle(); }
  }

  constructor(b: ArayuzBaglami) { this.b = b; }

  async baslat(): Promise<void> {
    const [hp, gorev, durum, beceri, env, sohbet, bilgi, cubuk, depo, hedefCubugu, ganimetPencere, bec, sohbetKucuk, bilgiKucuk] = await Promise.all([
      UiPencere.yukle('re_el_hpbar'), UiPencere.yukle('re_el_taskbar_main'), UiPencere.yukle('re_el_page_state'),
      UiPencere.yukle('re_el_skill'), envanterPenceresiYukle(),
      UiPencere.yukle('el_chat_us'), bilgiPenceresiYukle(), UiPencere.yukle('re_el_hotkey'), UiPencere.yukle('re_el_warehouse'), UiPencere.yukle('re_target_framebar'), UiPencere.yukle('re_droppeditem'),
      fetch('/beceri/beceriler.json').then((r) => r.json() as Promise<Beceri[]>).catch(() => [] as Beceri[]),
      UiPencere.yukle('el_chat_small_us'), UiPencere.yukle('el_msgoutput_small_us'),
    ]);
    this.sohbetKucuk = sohbetKucuk; this.bilgiKucuk = bilgiKucuk;
    this.hpbar = hp; this.gorev = gorev; this.sohbet = sohbet; this.bilgi = bilgi; this.cubuk = cubuk; this.hedefCubugu = hedefCubugu; this.ganimetPencere = ganimetPencere; this.tumBeceriler = Array.isArray(bec) ? bec.filter((b: Beceri) => b.seviye <= BECERI_EN_YUKSEK && !['Dribble', 'Shoot', 'Anger Explosion', 'Magic blade'].includes(b.ad)) : []; // oyunda skill'ler en çok 70'e kadar; üstündekiler kullanım dışı (veritabanında durur, gösterilmez). Anger Explosion ve Magic blade oyunda yok (kullanıcı kararı, 2026-12-06)
    this.beceriler = this.tumBeceriler.filter((b) => b.sayfa === 2010); // sunucusuz kipte temel Warrior skill'leri; sunucuda sinifAyarla değiştirir
    this.pencereler = { durum, beceri, envanter: env, depo };
    this.b.kok.classList.add('orijinal-arayuz');
    document.body.classList.toggle('ke-karus', karusMu()); // stil.css: Karus atlasları
    for (const olay of ['pointermove', 'pointerup'] as const) addEventListener(olay, (ev) => { this.sonFare = ev; }, true); // yuvaIpucu için imlecin son yeri

    this.hpbarKur(); this.gorevKur(); this.durumKur(); this.beceriKur(); this.envanterKur(); this.sohbetKur(); this.bilgiKur(); this.cubukKur(); this.depoKur(); this.hedefKur(); this.ganimetKur();
    this.b.kok.append(this.hpbar.el, this.sohbet.el, this.bilgi.el, this.cubuk.el, this.hedefCubugu.el, this.ganimetPencere.el, this.gorev.el, durum.el, beceri.el, env.el, depo.el);
    // Katlanmış (küçük) sohbet ve bilgi pencereleri: başlangıçta gizli; katlama düğmesine basılınca görünür.
    for (const [k, ad] of [[this.sohbetKucuk, 'sohbet'], [this.bilgiKucuk, 'bilgi']] as const) {
      k.el.style.display = 'none'; k.el.style.zIndex = '1';
      k.tikla.set('btn_on', () => this.katla(ad, false));
      this.b.kok.appendChild(k.el);
    }
    this.hpbar.el.style.left = '0px'; this.hpbar.el.style.top = '0px';
    // Skill ve envanter sağdan, aynı yerden açılır; durum penceresi soldan. Konum ve ölçek pencereYerlestir()'de.
    const yerles: [Ad, number][] = [['durum', -150], ['beceri', 150], ['envanter', 150], ['depo', 150]]; // banka sağdan açılır
    for (const [ad, kay] of yerles) {
      const p = this.pencereler[ad];
      p.el.style.display = 'none';
      // 2. kayarak açılma/kapanma (stil.css: .ui-pencere.kayan / .kapali)
      p.el.classList.add('kayan', 'kapali'); p.el.style.setProperty('--kay', `${kay}px`);
      p.surukle();
      p.el.addEventListener('pointerdown', () => { p.el.style.zIndex = String(++this.z); });
    }
    this.genel = new GenelPencereler({ sagUst: () => this.sagUstKenar(), kok: this.b.kok, altBos: () => this.gorev.boyut[1] * this.gorevOlcegi() + 14, mesaj: (m) => this.b.mesaj(m), acilirken: (ad) => { if (ad === 're_el_cmdlist') { this.orsPencere?.kapat(); for (const o of ['envanter', 'beceri'] as Ad[]) if (this.acik.has(o)) this.ac(o, false); } } });
    this.genel.davranis.set('re_el_clan_window', (p) => { this.sekmeDugmeleriBagla(p, 'klan'); this.klanPenceresi().bagla(p); });
    this.genel.acildi.set('re_el_clan_window', () => this.klanPenceresi().acildi()); // her açılışta üye listesi yenilenir
    this.genel.davranis.set('re_mailsystem', (p) => this.mektupPenceresi().bagla(p));
    this.genel.davranis.set('re_el_store_select', (p) => {
      p.tikla.set('btn_sell', () => { this.genel.kapat('re_el_store_select'); this.pazar().baslat(); });
      p.tikla.set('btn_buy', () => { this.genel.kapat('re_el_store_select'); this.alisTezgahiAl().baslat(); });
    });
    this.genel.acildi.set('re_mailsystem', () => this.mektupPenceresi().acildi());
    this.genel.davranis.set('re_mailsystem_read', (p) => this.mektupPenceresi().okumaBagla(p));
    this.genel.davranis.set('re_mailsystem_alarm', (p) => p.gizle('group_Mail')); // gönderen adı bildirimde yok; uzun satır kutusuna sığacak kadar küçülür (orijinal.ts sigdir)
    // Mini harita (re_minimap): oyunun kendi mini harita resmi (Zones/<harita>.dxt → harita/<ad>/minimap.png), oyuncu noktası, koordinat ve yakınlaştırma
    this.genel.davranis.set('re_minimap', (p) => {
      p.gizleDesen(/^(Group_NpcList|Group_Battle|Group_Toggle|Group_Note|Group_WarMap|scroll_Alpah_line|btn_battle_[apn]|Btn_WarMap|btn_paper|Btn_globalmap|area_note)$/);
      const hb = this.b.haritaBilgi();
      p.metin('str_zoneid', 'Moradon:');
      const kap = p.alan('Img_MiniMap'); if (!kap) return;
      const kutu = document.createElement('div'); Object.assign(kutu.style, { position: 'absolute', inset: '0', overflow: 'hidden', background: '#000' });
      const harita = document.createElement('div'); Object.assign(harita.style, { position: 'absolute', backgroundImage: `url(/harita/${hb.ad}/minimap.png)`, backgroundSize: '100% 100%' });
      const nokta = document.createElement('div'); Object.assign(nokta.style, { position: 'absolute', width: '9px', height: '9px', marginLeft: '-5px', marginTop: '-5px', borderRadius: '50%', background: '#ffe84a', border: '1px solid #000', boxShadow: '0 0 4px #fff', zIndex: '2' });
      kutu.append(harita); kap.appendChild(kutu);
      // NPC işaretleri ve NPC listesi (btn_NpcListopen ile açılır): ad listesi haritadaki NPC'lerden, tekrarsız. Renk orijinaldeki gibi: karşı ulus koyu kırmızı, diğerleri (aynı ulus ve ortak) açık mavi
      const npcler = this.b.npcler();
      const kucukNokta = (): HTMLElement => { const e = document.createElement('div'); Object.assign(e.style, { position: 'absolute', width: '5px', height: '5px', marginLeft: '-3px', marginTop: '-3px', borderRadius: '50%', border: '1px solid #000', zIndex: '1' }); return e; };
      const npcNoktalari = npcler.map(() => { const e = kucukNokta(); kutu.appendChild(e); return e; });
      // Işınlanma kapıları: mor eşkenar dörtgen (konumlar oyunun kapı listesinden)
      const kapiNoktalari = (this.b.kapilar?.() ?? []).map((k) => { const e = document.createElement('div'); e.title = 'Warp Gate'; e.dataset.kapi = ''; Object.assign(e.style, { position: 'absolute', width: '8px', height: '8px', marginLeft: '-5px', marginTop: '-5px', transform: 'rotate(45deg)', background: '#ff6ae0', border: '1px solid #000', boxShadow: '0 0 4px #ff6ae0', zIndex: '1' }); kutu.appendChild(e); return { x: k.x, y: k.y, e }; });
      kutu.appendChild(nokta);
      // Diğer oyuncular (orijinal UpdateUI_MiniMap): parti sarı (üstte), aynı ulus mavi, düşman kırmızı; oturan düşman ve GM gizli
      const oyuncuNoktalari: HTMLElement[] = [], canavarNoktalari: HTMLElement[] = [], dusmanGorunur = DUSMAN_GOSTERILEN_HARITALAR.has(hb.ad.toLowerCase());
      // sayısı değişen noktalar (oyuncu, canavar): eksikse eklenir (kendi noktamızın altına), fazlası gizlenir
      const havuz = (liste: HTMLElement[], adet: number, tur: string): void => {
        while (liste.length < adet) { const e = kucukNokta(); e.dataset[tur] = ''; kutu.insertBefore(e, nokta); liste.push(e); }
        for (const e of liste.slice(adet)) e.style.display = 'none';
      };
      const adlar = [...new Set(npcler.map((n) => n.ad))];
      for (let i = 0; i < 12; i++) p.metin(`str_NpcName_${i}`, adlar[i] ?? '');
      p.tikla.set('btn_NpcListopen', () => p.goster('Group_NpcList', true));
      p.tikla.set('btn_Listminimize', () => p.gizle('Group_NpcList'));
      let yakin = 6; // orijinal UIStateBar::ZoomSet: 1–6, başlangıç 6, düğme başına ×1,1 / ×0,9; harita oyuncuyu izler
      p.tikla.set('Btn_ZoomIn', () => { yakin = Math.min(6, yakin * 1.1); });
      p.tikla.set('Btn_ZoomOut', () => { yakin = Math.max(1, yakin * 0.9); });
      this.minimapCiz = () => {
        const o = this.b.oyuncu, w = kutu.clientWidth, h = kutu.clientHeight; if (!w) return;
        const px = o.konum.x / hb.genislik, py = 1 - o.konum.y / hb.genislik; // kuzey yukarıda (z büyüdükçe yukarı)
        const ox = yakin > 1 ? Math.min(0, Math.max(w - w * yakin, w / 2 - px * w * yakin)) : 0, oy = yakin > 1 ? Math.min(0, Math.max(h - h * yakin, h / 2 - py * h * yakin)) : 0;
        Object.assign(harita.style, { width: `${w * yakin}px`, height: `${h * yakin}px`, left: `${ox}px`, top: `${oy}px` });
        nokta.style.left = `${ox + px * w * yakin}px`; nokta.style.top = `${oy + py * h * yakin}px`;
        const ix = w * MINIHARITA_IC_PAYI, iy = h * MINIHARITA_IC_PAYI;
        const parti = new Set(this.b.parti?.().uyeler.map((u) => u.id));
        const digerleri = (this.b.oyuncular?.() ?? []).filter((d) => !d.gm && (d.ulus === o.ulus || (dusmanGorunur && !d.oturuyor)));
        havuz(oyuncuNoktalari, digerleri.length, 'oyuncu');
        const canlilar = (this.b.canavarlar?.() ?? []).filter((c) => !c.olu);
        havuz(canavarNoktalari, canlilar.length, 'canavar');
        const canavarIsaretleri = canlilar.map((c, i) => { const e = canavarNoktalari[i]; e.style.background = '#800000'; e.style.zIndex = '0'; return { x: c.konum.x, y: c.konum.y, e }; });
        const npcUlus = this.b.npcUluslari?.();
        npcler.forEach((n, i) => { npcNoktalari[i].style.background = n.sid !== undefined && npcUlus?.get(n.sid) === 3 - o.ulus ? '#800000' : '#00a0ff'; });
        const oyuncuIsaretleri = digerleri.map((d, i) => {
          const e = oyuncuNoktalari[i], uye = d.ulus === o.ulus && parti.has(d.kimlik);
          e.style.background = d.ulus !== o.ulus ? '#ff4040' : uye ? '#ffff00' : '#0040ff'; e.style.zIndex = uye ? '2' : '1';
          return { x: d.konum.x, y: d.konum.y, e };
        });
        [...canavarIsaretleri, ...npcler.map((n, i) => ({ x: n.x, y: n.y, e: npcNoktalari[i] })), ...kapiNoktalari, ...oyuncuIsaretleri].forEach(({ x, y, e }) => {
          const sx = ox + (x / hb.genislik) * w * yakin, sy = oy + (1 - y / hb.genislik) * h * yakin;
          e.style.left = `${sx}px`; e.style.top = `${sy}px`;
          e.style.display = sx < ix || sx > w - ix || sy < iy || sy > h - iy ? 'none' : ''; // görünür harita alanının dışındakiler gizli
        });
        p.metin('Text_Position', `${Math.round(o.konum.x)} ${Math.round(o.konum.y)}`);
      };
    });
    // Mini harita her açılışta sabit yere oturur; sol kenardaki skill çubuğuyla çakışıyorsa harita çubuğun hemen sağında açılır (çubuk yerinden oynamaz, sohbetin üstüne itilmez)
    this.genel.acildi.set('re_minimap', (p) => {
      const ol = p.olcek || 1, [sl, st, sr, sb] = p.sinir(), c = this.cubuk, [cl, ct, cr, cb] = c.sinir(), co = c.olcek || 1, k = c.el.getBoundingClientRect();
      // sinir() görünen resmi verir: saydam kutu boşlukları çakışma sayılmaz
      let sol = MINIHARITA_KONUMU.sol;
      const ust = MINIHARITA_KONUMU.ust, cubukSag = k.left + cr * co;
      if (k.left + cl * co < sol + (sr - sl) * ol && cubukSag > sol && k.top + ct * co < ust + (sb - st) * ol && k.top + cb * co > ust) sol = cubukSag + 4;
      const [x, y] = p.ekranIcinde(sol - sl * ol, ust - st * ol);
      p.el.style.left = `${x}px`; p.el.style.top = `${y}px`;
    });
    // Power Up Store (pusPenceresi.ts)
    this.genel.yukleyici.set('re_powerupstore', () => pusPenceresiYukle(this.b.pus?.().kategoriler.filter((k) => k.acik).length ?? 0));
    this.genel.davranis.set('re_powerupstore', (p) => {
      this.pusEkrani = pusKur(p, { veri: () => this.b.pus?.(), satinAl: (kimlik) => this.b.pusSatinAl?.(kimlik, 1), ipucu: (el, e) => this.yuvaIpucu(el, e) });
      for (const id of ['btn_reseller', 'btn_useesn', 'btn_search']) p.tikla.set(id, () => this.yok());
    });
    this.genel.acilista.set('re_powerupstore', () => this.pusEkrani?.ciz());
    this.genel.davranis.set('usko_co_help_us', (p) => this.yardimKur(p));
    this.genel.acildi.set('usko_co_help_us', (p) => { const [l, t, r, b] = p.sinir(), o = p.olcek; p.el.style.left = `${(innerWidth - (r - l) * o) / 2 - l * o}px`; p.el.style.top = `${(innerHeight - (b - t) * o) / 2 - t * o}px`; }); // orijinal: ekranın ortası
    this.genel.davranis.set('re_el_cmdlist', (p) => this.komutListesi(p));
    this.genel.acilista.set('re_el_cmdlist', (p) => this.komutListesi(p)); // her açılışta yeşil çerçeve Private ve PM üzerinde başlar
    this.genel.davranis.set('re_title_window', (p) => this.sekmeSeridi(p, 'baslik', -37)); // bu pencerenin kendi sekmeleri farklı (Character/Clan/Friend/Achievements resimde); dört sekme üstüne dizilir
    this.genel.davranis.set('re_el_page_quest', (p) => { this.sekmeDugmeleriBagla(p, 'gorev'); this.gorevSayfasiKur(p); });
    this.genel.davranis.set('re_el_party', (p) => this.partiKur(p));
    this.genel.acilista.set('re_el_party', (p) => this.partiCiz(p));
    this.genel.kapaninca.set('re_el_party', () => { this.partiDolu = false; });
    this.genel.acilista.set('re_el_page_quest', (p) => void this.gorevSayfasiDoldur(p));
    this.genel.davranis.set('re_el_page_friend', (p) => { ustCerceveEkle(p, () => this.genel.kapat('re_el_page_friend')); this.sekmeSeridi(p, 'dost', 44); this.dostBagla(p); });
    this.genel.acildi.set('re_el_page_friend', () => { this.b.dost?.({ tur: 'liste' }); }); // her açılışta liste ve durumlar yenilenir
    this.genel.davranis.set('re_exitmenu', (p, kapat) => {
      p.tikla.set('btn_exit', () => { kapat(); if (this.b.oyundanCik) this.b.oyundanCik(); else this.b.mesaj('Oyundan çıkmak için bu tarayıcı sekmesini kapat.'); });
      p.tikla.set('btn_option', () => { kapat(); this.grafikSor(); }); // orijinalde Option.exe açılır; tarayıcıdaki karşılığı şimdilik yalnız "Düşük grafik"
      p.tikla.set('btn_cancel', kapat);
    });
    const topAyari = { doku: 'co_show_icon', w: 512, h: 512, uv: [0.678, 0.178, 0.711, 0.213] as [number, number, number, number] };
    this.sohbetSerbest = new SerbestPencere(this.sohbet, { anahtar: 'ke_pencere_sohbet', xBolme: 300, yBolme: 60, enCokDw: 700, enCokDh: 400, top: topAyari, topSol: true, seritY: 122, tasi: { sol: 20, genislik: 62, yukseklik: 24 } }, () => this.gorevYerlestir());
    this.bilgiSerbest = new SerbestPencere(this.bilgi, { anahtar: 'ke_pencere_bilgi', xBolme: 150, yBolme: 60, enCokDw: 600, enCokDh: 400, top: topAyari, seritY: 123, seritSag: true, tasi: { sag: this.bilgi.boyut[0] - 84, genislik: 84, yukseklik: 22 } }, () => this.gorevYerlestir());
    this.pencereYerlestir(true); this.gorevYerlestir();
    // Skill çubuğunun resim dosyasındaki saydam sol boşluk piksel taramasıyla atılır; sonra yeniden yerleştirilir (çubuk ekranın sol kenarına tam yapışır).
    void this.cubuk.sinirKesinles().then((tamam) => { if (tamam) this.gorevYerlestir(); });
    addEventListener('resize', () => { this.pencereYerlestir(false); this.gorevYerlestir(); });
  }

  /**
   * Açılır pencereleri (durum, skill, envanter) ekrana sığdırır: görev çubuğunun üstünde kalacak şekilde ölçeği küçültür (en az 0,45),
   * ilk yerleşimde varsayılan konuma koyar, yeniden boyutlandırmada konumu ekran içinde tutar.
   */
  private pencereYerlestir(ilk: boolean): void {
    const altBos = this.gorev.boyut[1] * this.gorevOlcegi() + 14;
    for (const ad of ['durum', 'beceri', 'envanter', 'depo'] as Ad[]) {
      const p = this.pencereler[ad];
      // Pencere kutusundaki saydam boşluklar atılır: yalnızca görünen resim ekrana yaslanır (sinir()).
      const [sl, st, sr, sb] = p.sinir();
      const ol = Math.max(0.45, Math.min(arayuzOlcegi(), (innerWidth - 16) / (sr - sl), (innerHeight - altBos - 8) / (sb - st)));
      p.olcekAyarla(ol);
      const [l2, t2, r2, b2] = p.sinir();
      let x = ilk ? (ad === 'durum' ? -l2 * ol : innerWidth - r2 * ol) : parseFloat(p.el.style.left) || 0;
      // Envanter ve Skill aynı yerden açılır: ikisinin GÖRÜNEN üst kenarı 70 pikselde (pencere kutuları saydam boşluklarla farklı başladığı için kutu değil resim hizalanır).
      let y = ilk ? (ad === 'durum' ? 110 : ad === 'depo' ? 20 : 70 - t2 * ol) : parseFloat(p.el.style.top) || 0;
      x = Math.max(-l2 * ol, Math.min(x, innerWidth - r2 * ol)); y = Math.max(-t2 * ol, Math.min(y, innerHeight - altBos - b2 * ol));
      p.el.style.left = `${x}px`; p.el.style.top = `${y}px`;
    }
  }


  // ---------------------------------------------------------------- pencere yönetimi
  ac(ad: Ad, acik: boolean): void {
    const p = this.pencereler[ad]; if (!p) return;
    if (acik && this.takas && ad === 'envanter') { this.b.mesaj('Takas sırasında envanter açılamaz.'); return; } // yuva değişirse sunucudaki takas bozulur
    if (acik) {
      if (ad === 'beceri' || ad === 'durum') this.mastermindKapat(); // skill envanterin yerine, karakter penceresi Mastermind'ın yerine açılır
      // Sağdan açılan pencereler (envanter, skill, Command) aynı yeri kullanır: biri açılınca öbürleri kapanır.
      if (ad === 'envanter' || ad === 'beceri') {
        this.genel?.kapat('re_el_cmdlist'); this.orsPencere?.kapat(); // örs de sağdaki aynı yeri kullanır
        for (const o of ['envanter', 'beceri'] as Ad[]) if (o !== ad && this.acik.has(o)) this.ac(o, false);
        this.sagYerineOturt(ad);
      }
      this.acik.add(ad); p.el.style.display = ''; p.el.style.zIndex = String(++this.z);
      void p.el.offsetWidth; // başlangıç konumu işlensin, sonra kayarak gelsin
      p.el.classList.remove('kapali');
    } else {
      if (ad === 'envanter' && this.tamirModu) this.tamirModuDegistir(false); // envanter (X) kapanınca tamir modu da biter
      if (ad === 'envanter') this.silmeCevap(false);
      if (ad === 'depo') this.depoSoruKapat(); // banka kapanınca adet kutusu da kapanır (orijinal)
      this.acik.delete(ad); p.el.classList.add('kapali');
      setTimeout(() => { if (!this.acik.has(ad)) p.el.style.display = 'none'; }, 300);
    }
    this.sonEnvanterImza = '';
  }
  /**
   * Envanter ile Skill birbirinin yerine aynı yerden açılır: açılan pencerenin görünen sağ ve üst kenarı, ötekinin en son durduğu yerle birebir aynı olur
   * (kullanıcı birini sürüklediyse öbürü de oraya gelir).
   */
  private sagYerineOturt(ad: Ad): void {
    const p = this.pencereler[ad], d = this.pencereler[ad === 'envanter' ? 'beceri' : 'envanter'];
    const [, dt, dr] = d.sinir(), [, t2, r2] = p.sinir();
    const sag = (parseFloat(d.el.style.left) || 0) + dr * d.olcek, ust = (parseFloat(d.el.style.top) || 0) + dt * d.olcek;
    const [x, y] = p.ekranIcinde(sag - r2 * p.olcek, ust - t2 * p.olcek);
    p.el.style.left = `${x}px`; p.el.style.top = `${y}px`;
  }
  degistir(ad: Ad): void { this.ac(ad, !this.acik.has(ad)); }
  /** Sağdan açılan pencerelerin ortak görünen üst kenarı: envanterin durduğu yer. */
  private sagUstKenar(): number { const e = this.pencereler.envanter; return (parseFloat(e.el.style.top) || 0) + e.sinir()[1] * e.olcek; }

  /** Kısayol tuşlarını işler; işlendiyse true. */
  tus(kod: string): boolean {
    if (kod === 'NumpadEnter') kod = 'Enter'; // klavyenin en sağındaki Enter de aynı işi yapar (sohbet, silme sorusu, Command, ışınlanma)
    if (this.silinecek && (kod === 'Enter' || kod === 'Escape')) { this.silmeCevap(kod === 'Enter'); return true; } // silme sorusu (orijinal OnKeyPress)
    if (this.genel.acik('re_el_cmdlist') && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(kod) && this.komutTusu(kod)) return true; // Command açıkken klavye gezintisi
    if (kod === 'KeyN') { this.yamaNotlari ??= new YamaNotlari(this.b.kok); this.yamaNotlari.degistir(); return true; }
    if (kod === 'Escape' && this.yamaNotlari?.acik) { this.yamaNotlari.kapat(); return true; }
    if (kod === 'KeyU') {
      // U bir sekme penceresindeyken (Quest/Clan/Friend/Title) o pencereyi kapatır; arkada Character Report açılmaz
      const acikSekme = Object.values(OyunArayuzu.SEKME_PENCERE).find((a) => this.genel.acik(a));
      if (acikSekme) { this.genel.kapat(acikSekme); return true; }
      for (const a of Object.values(OyunArayuzu.SEKME_PENCERE)) this.genel.onYukle(a); this.degistir('durum'); return true;
    } // sekme pencereleri önceden yüklenir
    if (kod === 'KeyK') { this.degistir('beceri'); return true; }
    if (kod === 'KeyI') { this.degistir('envanter'); return true; }
    // Orijinal tuş tablosu (GameDef.h eKeyMap): M mini harita, H komut listesi, F10 yardım, PageUp/PageDown skill çubuğu sayfası
    if (kod === 'KeyM') { void this.genel.degistir('re_minimap'); return true; }
    if (kod === 'KeyH') { void this.genel.degistir('re_el_cmdlist'); return true; }
    if (kod === 'KeyL') { void this.genel.degistir('re_mailsystem'); return true; } // orijinal: "Press L or the mail icon"
    if (kod === 'F10') { void this.genel.degistir('usko_co_help_us'); return true; }
    if ((kod === 'PageUp' || kod === 'PageDown') && this.genel.acik('usko_co_help_us')) { this.yardimSayfa(kod === 'PageUp' ? -1 : 1); return true; } // yardım açıkken tuşlar onundur (UIHelp::OnKeyPress)
    if (kod === 'PageUp') { if (this.cubukSayfa > 0) this.cubukSayfaDegistir(-1); return true; }
    if (kod === 'PageDown') { if (this.cubukSayfa < 7) this.cubukSayfaDegistir(1); return true; }
    if (kod === 'Enter' && this.isinlanma?.acik) { this.isinlanma.onayla(); return true; } // orijinal: Enter = Confirm
    if (kod === 'Enter') { if (this.katli.sohbet) this.katla('sohbet', false); this.sohbetGiris?.focus(); return true; }
    const fSayfa = /^F([1-8])$/.exec(kod);
    if (fSayfa) { this.cubukSayfa = Number(fSayfa[1]) - 1; this.cubukSayfaDegistir(0); return true; }
    const rakam = /^Digit([1-8])$/.exec(kod);
    if (rakam) { this.cubukKullan(Number(rakam[1]) - 1); return true; }
    if (kod === 'Escape' && this.degisimPenceresi) { this.degisimPenceresi.kapat(); return true; }
    if (kod === 'Escape' && this.orsPencere) { this.orsPencere.kapat(); return true; }
    if (kod === 'Escape' && this.pazarAlis) { this.pazarAlis.kapat(); return true; }
    if (kod === 'Escape' && this.alisTezgahi?.aramaKapat()) return true;
    if (kod === 'Escape' && this.magazaYeni?.acik) { this.magazaYeni.kapat(); return true; }
    if (kod === 'Escape' && this.tamirModu) { this.tamirModuDegistir(false); this.ac('envanter', false); return true; } // tamir modundan çık: imleç normale döner
    if (kod === 'Escape' && this.mastermind) { this.mastermindKapat(); return true; }
    if (kod === 'Escape' && this.isinlanma?.acik) { this.isinlanma.kapat(); return true; }
    if (kod === 'Escape' && this.diyalog?.acik) { this.diyalog.kapat(); return true; }
    if (kod === 'Escape' && this.pano?.acik) { this.pano.esc(); return true; }
    if (kod === 'Escape' && this.genel.enUsttekiniKapat()) return true;
    if (kod === 'Escape' && this.acik.size) {
      const son = [...this.acik].sort((a, c) => Number(this.pencereler[a].el.style.zIndex) - Number(this.pencereler[c].el.style.zIndex)).pop()!;
      this.ac(son, false); return true;
    }
    if (kod === 'Escape' && this.takas) return true; // takasta Esc çıkış menüsünü açmasın; iptal yalnız penceredeki X ile
    if (kod === 'Escape' && this.pazarMesgul() && !this.pazarNesnesi?.acik && !this.alisTezgahi?.acik) return true; // pazar hazırlığında da aynı
    return false;
  }

  /** F10 yardım penceresi (orijinal USKO co_help_us + UIHelp.cpp): sayfa sayfa; geri ilk sayfada durur, ileri başa döner. */
  private yardimSayfa: (yon: number) => void = () => undefined;
  private yardimKur(p: UiPencere): void {
    let sayfa = 0;
    this.yardimSayfa = (yon) => { sayfa = yon < 0 ? Math.max(0, sayfa - 1) : (sayfa + yon) % 3; for (let i = 0; i < 3; i++) p.goster(`Page${i}`, i === sayfa); };
    p.tikla.set('btn_left', () => this.yardimSayfa(-1)); p.tikla.set('btn_right', () => this.yardimSayfa(1));
    p.gizle('btn_dontdisplayagain'); // yardım kendiliğinden açılmıyor: "bir daha gösterme" kutusunun işlevi yok
    for (const e of p.el.querySelectorAll('span')) if (e.textContent?.startsWith('Do not display')) e.textContent = '';
    this.yardimSayfa(0);
  }

  /** Alttaki görev çubuğu diğer pencerelerden %25 büyük çizilir (kullanıcı isteği); ekrana sığmazsa küçülür. */
  private gorevOlcegi(): number { return Math.min(arayuzOlcegi() * 1.25, innerWidth / (this.gorev.boyut[0] + 4)); }
  private gorevYerlestir(): void {
    const ol = this.gorevOlcegi();
    const s = this.gorev.el.style;
    s.transformOrigin = '0 0'; s.transform = `scale(${ol})`;
    // Görev çubuğu ekranın ALT kenarına yapışır: pencere kutusundaki saydam alt boşluk sinir() ile hesaba katılır (resmin alt kenarı = ekran alt kenarı).
    this.gorev.olcek = ol; this.gorev.sinirTemizle();
    const [gsl, gst, gsr, gsb] = this.gorev.sinir();
    s.left = `${(innerWidth - (gsr - gsl) * ol) / 2 - gsl * ol}px`;
    s.top = `${innerHeight - gsb * ol}px`;
    const gorevUst = innerHeight - (gsb - gst) * ol; // görev çubuğu resminin üst kenarı (ekran koordinatı)
    // Sohbet (sol) ve bilgi/hasar penceresi (sağ) görev çubuğunun hemen üstünde; resimlerinin alt kenarı görev çubuğuna değmez.
    const ust = gorevUst - 3;
    // Dar ekranda üçü birden aynı oranda küçülür (sohbet | skill çubuğu | bilgi yan yana sığsın).
    const sw = this.sohbet.boyut[0], bw = this.bilgi.boyut[0], cw = 356;
    const hol = Math.min(arayuzOlcegi(), innerWidth / (sw + bw + cw + 24));
    for (const x of [this.sohbet, this.bilgi, this.hpbar]) x.olcekAyarla(hol);
    this.sohbetSerbest?.olcek(hol); this.bilgiSerbest?.olcek(hol);
    this.sohbet.sinirTemizle(); this.bilgi.sinirTemizle();
    const yerles = (p: UiPencere, ser: SerbestPencere | null, sag: boolean): void => {
      if (ser?.konumuUygula()) return;
      const [l, t, r, b] = p.sinir();
      p.el.style.left = `${sag ? innerWidth - r * hol : -l * hol}px`;
      p.el.style.top = `${ust - b * hol}px`;
    };
    yerles(this.sohbet, this.sohbetSerbest, false); yerles(this.bilgi, this.bilgiSerbest, true);
    // Sohbet ve bilgi pencereleri kullanıcının bıraktığı yerde kalır: birbirine ya da görev çubuğuna değseler de köşelerine geri atılmazlar (yalnızca ekran içinde tutulurlar).
    // Skill çubuğu CUBUK_BUYUTME kat büyük (kullanıcı isteği); dikeyken HP penceresi ile sohbetin, yatayken sohbet ile bilgi penceresinin arasına sığmıyorsa sığdığı kadar (en az eski boyu)
    const [cl, ct, cr, cb] = this.cubuk.sinir(), [, hust, , halt] = this.hpbar.sinir(), [sl, sust, sr, salt] = this.sohbet.sinir(), [bl, , br] = this.bilgi.sinir();
    // fps yazısı HP penceresinin altına taşar; sinir() yalnız resimleri saydığı için ayrıca ölçülür
    const hpAlt = Math.max((parseFloat(this.hpbar.el.style.top) || 0) + Math.max(hust, halt) * hol, this.hpbar.bul('text_fps')[0]?.getBoundingClientRect().bottom ?? 0), sohbetUst = ust - (salt - sust) * hol;
    const sohbetSag = (sr - sl) * hol, bilgiSol = innerWidth - (br - bl) * hol;
    const bos = this.cubukDikey ? sohbetUst - hpAlt : bilgiSol - sohbetSag, boy = (this.cubukDikey ? cb - ct : cr - cl) * hol;
    const co = hol * Math.max(1, Math.min(CUBUK_BUYUTME, bos / boy));
    this.cubuk.olcekAyarla(co);
    // Yeri: dikeyken sol kenarda; yatayken sohbet ile bilgi penceresinin ortasında, görev çubuğunun üstünde
    let kayit: number[] | null = null;
    try { kayit = JSON.parse(localStorage.getItem(this.cubukDikey ? 'ke_skillcubugu_konum_dikey' : 'ke_skillcubugu_konum_yatay') ?? 'null'); } catch { /* kayıt yok */ }
    if (kayit && kayit.length === 2) { // kullanıcının taşıdığı konum (ekran içinde tutulur)
      const [kx, ky] = this.cubuk.ekranIcinde(kayit[0], kayit[1]);
      this.cubuk.el.style.left = `${kx}px`; this.cubuk.el.style.top = `${ky}px`;
    } else if (this.cubukDikey) { // ekranın solunda, dikey ortada (dikey grup pencere kutusunda +10,+9 kayık)
      this.cubuk.el.style.left = `${-cl * co}px`; // görünen çubuk ekranın sol kenarına yaslanır
      this.cubuk.el.style.top = `${Math.max(hpAlt - ct * co, Math.min(Math.max(40, (innerHeight - 390 * co) / 2 - 40 * co) + 9 * co, sohbetUst - cb * co))}px`;
    } else {
      this.cubuk.el.style.left = `${(sohbetSag + bilgiSol - (cr - cl) * co) / 2 - cl * co}px`;
      this.cubuk.el.style.top = `${ust - cb * co}px`;
    }
    // Hedef çerçevesi: üstte ortada, güncelleme şeridinin altında
    this.hedefCubugu.olcekAyarla(hol);
    this.hedefCubugu.el.style.left = `${Math.max(350 * hol, (innerWidth - 353 * hol) / 2)}px`; this.hedefCubugu.el.style.top = `${SERIT_ALTI * hol}px`;
    this.ustOlcek = hol; this.seritYeri(hol);
    this.katliKonumlariniYenile();
  }

  // ---------------------------------------------------------------- ganimet penceresi (re_droppeditem)
  private ganimetKur(): void {
    const g = this.ganimetPencere;
    g.el.style.display = 'none'; g.el.style.zIndex = '6';
    // Altı kareli pencere, 3 solda 3 sağda (kullanıcı isteği): orijinal 3×4 ızgaranın ilk iki sütununun üst üç sırası; kök de daraltılır ki boş alan tıklamayı yutmasın
    g.gizleDesen(/^(img_(3|7|8|9|10|11)|3|7|8|9|10|11)$/); g.el.style.width = '103px'; g.el.style.height = '149px';
    g.el.addEventListener('click', (ev) => {
      const el = (ev.target as HTMLElement).closest('.ui-t9') as HTMLElement | null; const k = this.ganimetKutusu; if (!el || !k) return;
      const yuva = this.ganimetKare?.[GANIMET_KARELERI.indexOf(el.dataset.id ?? '')]; if (yuva === undefined) return;
      if (yuva === k.altinSatiri) { if (k.altin > 0) this.b.ganimetAl(k, 'altin'); }
      else { const j = k.yerler.indexOf(yuva); if (j >= 0 && k.esyalar[j]) this.b.ganimetAl(k, j); }
    });
    // Sandık değişince (açılış/kapanış/eşya alma) hud bu kancayı çağırır.
    this.ganimetPencere.el.dataset.hazir = '1';
  }
  /** Ganimet sandığını gösterir/gizler. */
  ganimetGoster(k: GanimetKutusu | null): void {
    if (k !== this.ganimetKutusu) this.ganimetKare = null; // yeni açılış (aynı kutunun yenilenmesi dizilişi bozmaz)
    this.ganimetKutusu = k; this.ganimetImza = '';
    const g = this.ganimetPencere;
    g.el.style.display = k ? '' : 'none';
    if (k) this.ganimetCiz(); // içerik pencere açılır açılmaz çizilir (bir kare sonra belirmesin)
    if (k) {
      // Pencere sandığın hemen yanında açılır: sandığın ekrandaki yeri hesaplanır, pencere sağına (sığmazsa soluna) dikey ortalı konur.
      const ol = arayuzOlcegi(); g.olcekAyarla(ol);
      const p = new THREE.Vector3(k.konum.x, this.b.oyuncu.grup.position.y + 0.4, -k.konum.y).project(this.b.kamera.kamera); // sandık yerde, oyuncuyla yaklaşık aynı yükseklikte
      const sx = (p.x * 0.5 + 0.5) * innerWidth, sy = (-p.y * 0.5 + 0.5) * innerHeight;
      const w = 103 * ol, sn = g.sinir(), h = (sn[3] - sn[1] || 160) * ol, bos = this.gorev.boyut[1] * this.gorevOlcegi() + 14;
      let sol = sx + 44 * ol; if (sol + w > innerWidth - 8) sol = sx - 44 * ol - w;
      g.el.style.left = `${Math.max(8, sol)}px`;
      g.el.style.top = `${Math.max(8, Math.min(sy - h / 2, innerHeight - bos - h)) - sn[1] * ol}px`;
    }
  }
  /**
   * Kare → kutudaki yuva (sunucu kutu başına en çok 8 yuva yollar). Pencere açılışında BİR kez dizilir ve kapanana kadar değişmez:
   * alınan eşyanın karesi boş kalır, hiçbir eşya yer değiştirmez; 6'ya sığmayanlar pencere kapatılıp yeniden açılınca gösterilir (kullanıcı isteği).
   */
  private ganimetKare: number[] | null = null;
  private ganimetCiz(): void {
    const k = this.ganimetKutusu; if (!k) return;
    const g = this.ganimetPencere;
    const imza = `${k.altin}|${k.altinSatiri}|${k.esyalar.map((e, j) => `${e.no}x${e.adet ?? 1}@${k.yerler[j]}`).join(',')}`;
    if (imza === this.ganimetImza) return;
    this.ganimetImza = imza;
    const dolu = [...(k.altin > 0 && k.altinSatiri >= 0 ? [k.altinSatiri] : []), ...k.yerler].sort((a, b) => a - b);
    if (!this.ganimetKare && dolu.length) this.ganimetKare = dolu.slice(0, GANIMET_KARELERI.length); // içerik gelince bir kez
    GANIMET_KARELERI.forEach((kimlik, n) => {
      const alan = g.alan(kimlik); if (!alan) return;
      const yuva = this.ganimetKare?.[n], noah = yuva !== undefined && yuva === k.altinSatiri && k.altin > 0;
      const j = yuva === undefined || noah ? -1 : k.yerler.indexOf(yuva), e = j < 0 ? null : k.esyalar[j];
      alan.style.backgroundImage = noah ? 'url(/esya/noah.png)' : e?.simge ? `url(${e.simge})` : ''; // Coin simgesi oyunun eşya tablosundan (Coin, 90001000)
      alan.dataset.adet = (e?.adet ?? 1) > 1 ? String(e!.adet) : '';
      alan.style.backgroundSize = ESYA_SIMGE; alan.style.backgroundPosition = '0 0';
      alan.style.cursor = noah || e ? 'pointer' : 'default';
      const coin = { no: 0, kaynak: 0, ad: '', aciklama: `${k.altin.toLocaleString('en-US')} Coin`, simge: '', tur: 'sarf', tip: 0, yuva: -1, hasar: 0, gecikme: 0, savunma: 0, fiyat: 0 } as unknown as EsyaTanimi; // ganimet penceresinde coin ipucu: başlıksız, yalnız miktar
      alan.onmouseenter = noah ? (ev) => this.b.ipucuGoster(coin, ev) : e ? (ev) => this.b.ipucuGoster(e, ev) : null; alan.onmouseleave = () => this.b.ipucuGizle();
      g.adet(kimlik, noah ? k.altin.toLocaleString('en-US') : '');
    });
  }

  // ---------------------------------------------------------------- hedef çerçevesi (re_target_framebar)
  private hedefKur(): void {
    const h = this.hedefCubugu;
    h.gizleDesen(/^(frame_[1-9][0-9]?|base_mon_hp_level_long|base_player_hp_state|base_cover|Button_Board|mark_pos)$/); // yalnız frame_0 (sade çerçeve) kullanılır
    h.el.style.display = 'none'; h.el.style.zIndex = '4';
    // Referans görünüm: canavar adı kırmızı-somon ve büyük, altında yazısız parlak kırmızı can çubuğu.
    for (const e of h.bul('name')) { e.style.color = '#ff5a5a'; e.querySelectorAll<HTMLElement>('*').forEach((k) => { k.style.color = '#ff5a5a'; k.style.fontSize = '17px'; k.style.fontWeight = '600'; k.style.textShadow = '0 1px 2px #000'; }); }
  }
  private hedefAdi = '';
  /** Canavar adı çubuğun üstünde ortalanır ve kesilmez; çubuğun ≈1,6 katından uzunsa yazı tipi küçülür (en uzun ad: 35 karakter). */
  private hedefAdiSigdir(ad: string): void {
    for (const e of this.hedefCubugu.bul('name')) {
      e.style.overflow = 'visible'; e.style.whiteSpace = 'nowrap'; e.style.textAlign = 'center'; e.style.justifyContent = 'center';
      const ic = [e, ...Array.from(e.querySelectorAll<HTMLElement>('*'))];
      const sar = (px: number) => { for (const k of ic) { k.style.fontSize = `${px}px`; k.style.whiteSpace = 'nowrap'; k.style.overflow = 'visible'; k.style.textOverflow = 'clip'; } };
      const cubuk = this.hedefCubugu.bul('grpg_level_1')[0], genis = (cubuk?.offsetWidth || 179) * 1.6;
      let px = 17; sar(px);
      const span = e.querySelector('span') ?? e;
      for (let i = 0; i < 12 && span.scrollWidth > genis && px > 10; i++) { px -= 1; sar(px); }
      if (span.scrollWidth > genis) sar(Math.max(8, Math.floor(px * genis / span.scrollWidth)));
    }
    void ad;
  }
  private opHedef: { olu: boolean; tur: { ad: string; seviye: number }; can: number; enCok: number } | null = null;
  private hedefCubukHedef: unknown = null; private hedefCubukSon = 0; private hedefCubukOran = 1;
  private hedefCiz(): void {
    const h = this.hedefCubugu, hd0 = this.b.oyuncu.hedef, op = !hd0 ? this.b.hedefOyuncu?.() ?? null : null;
    // seçili başka oyuncu (PvP) de aynı çerçevede görünür; nesne kimliği sabit tutulur ki can çubuğunun 'geriden gelen' animasyonu çalışsın (her karede yeni nesne animasyonu sıfırlıyordu)
    if (op) { if (!this.opHedef || this.opHedef.tur.ad !== op.ad) this.opHedef = { olu: false, tur: { ad: op.ad, seviye: op.seviye }, can: op.can, enCok: op.enCok }; this.opHedef.can = op.can; this.opHedef.enCok = op.enCok; this.opHedef.tur.seviye = op.seviye; } else this.opHedef = null;
    const hd = hd0 ?? this.opHedef;
    if (!hd || hd.olu) { if (h.el.style.display !== 'none') h.el.style.display = 'none'; return; }
    h.el.style.display = '';
    // Can çubuğu (grpg_level_0..3) seviye farkına göre gruplanır; canavar adı rengi orijinaldeki gibi sabit (GameProcMain.cpp:5343 farklı ulus NPC = 0xff6060, seviye farkı rengi hiçbir yerde kullanılmaz)
    const fark = hd.tur.seviye - this.b.oyuncu.seviye;
    const k = fark >= 5 ? 3 : fark >= 2 ? 2 : fark >= -4 ? 1 : 0;
    for (let i = 0; i < 4; i++) h.goster(`grpg_level_${i}`, i === k);
    h.metin('name', hd.tur.ad);
    if (hd0) { const r = '#ff6060'; for (const e of h.bul('name')) { e.style.color = r; e.querySelectorAll<HTMLElement>('*').forEach((x) => { x.style.color = r; }); } }
    if (this.hedefAdi !== hd.tur.ad) { this.hedefAdi = hd.tur.ad; this.hedefAdiSigdir(hd.tur.ad); }
    h.metin('Text_Health', ''); // referans görünüm: çubuğun üstünde yazı yok, can çubuğun doluluğundan izlenir
    // Can çubuğu: ön katman gerçek canı anında gösterir; arkadaki katman (orijinaldeki "geriden gelen") ~0,8 sn'de yavaşça akarak kaybolan canı gösterir.
    const oran = Math.max(0, hd.can / Math.max(1, hd.enCok)), simdi = performance.now(), dt = Math.min(0.1, (simdi - this.hedefCubukSon) / 1000); this.hedefCubukSon = simdi;
    if (this.hedefCubukHedef !== hd) { this.hedefCubukHedef = hd; this.hedefCubukOran = oran; }
    else if (this.hedefCubukOran > oran) this.hedefCubukOran = Math.max(oran, this.hedefCubukOran - Math.max(0.12, (this.hedefCubukOran - oran) * 0.9) * dt * 1.6); // beklemeden, orantılı + en az 0,12/sn hızla akar
    else this.hedefCubukOran = oran;
    for (let i = 0; i < 4; i++) { h.ilerleme(`grpg_level_${i}`, oran); h.ilerleme(`grpg_level_${i}:geri`, this.hedefCubukOran); }
  }

  // ---------------------------------------------------------------- banka (re_el_warehouse)
  /** Bankayı açar: üstte depo sayfası (6×4), altta çanta; yuvaya tıklayınca eşya öbür tarafa geçer. */
  depoAc(): void {
    this.npcPencereAcilis = performance.now(); this.tamirModuKapat();
    this.depoSayfa = 0; this.depoImza = ''; this.ac('depo', true);
    // Sağ kenara boşluksuz yaslanır (mağaza gibi), üstten 10 px; görev çubuğunun üstünde kalacak şekilde ölçeklenir.
    const p = this.pencereler.depo; p.olcekAyarla(1);
    const [sl, st, sr, sb] = p.sinir(), altBos = this.gorev.boyut[1] * this.gorevOlcegi() + 14;
    if (!p.el.querySelector(':scope > .depo-zemin')) { // üst (depo) bölümünün dokusu yarı saydam: arkadaki oyun görünüyordu; envanterle aynı koyu zemin
      const z = document.createElement('div'); z.className = 'depo-zemin';
      Object.assign(z.style, { position: 'absolute', left: `${sl}px`, top: `${st + DEPO_UST_PAYI}px`, width: `${sr - sl}px`, height: `${sb - st - DEPO_UST_PAYI - DEPO_ALT_PAYI}px`, background: '#14100c', zIndex: '-1', pointerEvents: 'none' });
      p.el.style.isolation = 'isolate'; p.el.insertBefore(z, p.el.firstChild);
    }
    const ol = Math.max(0.4, Math.min(arayuzOlcegi(), (innerWidth - 16) / (sr - sl), (innerHeight - altBos - 14) / (sb - st)));
    p.olcekAyarla(ol); const [, t2, r2] = p.sinir();
    p.el.style.left = `${innerWidth - r2 * ol}px`; p.el.style.top = `${10 - t2 * ol}px`;
  }
  private depoUst(): HTMLElement[] { return this.pencereler.depo.tumAlanlar().filter((a) => a.offsetTop < 300 && /^\d+$/.test(a.dataset.id ?? '')).sort((a, c) => Number(a.dataset.id) - Number(c.dataset.id)); }
  private depoAlt(): HTMLElement[] { return this.pencereler.depo.tumAlanlar().filter((a) => a.offsetTop >= 340 && /^\d+$/.test(a.dataset.id ?? '')).sort((a, c) => Number(a.dataset.id) - Number(c.dataset.id)); }
  private depoKur(): void {
    const p = this.pencereler.depo, o = this.b.oyuncu;
    p.gizleDesen(/^(Edt_search|Btn_search)$/);
    for (const el of p.tumDugmeler()) if (/close|cancel/i.test(el.dataset.id ?? '')) p.tikla.set(el.dataset.id!, () => { this.ac('depo', false); }); // sağ üstteki çarpı dahil her kapatma düğmesi
    const sayfaDegistir = (d: number) => { this.depoSayfa = (this.depoSayfa + d + 8) % 8; this.depoImza = ''; };
    p.tikla.set('btn_page_up', () => sayfaDegistir(-1)); p.tikla.set('btn_page_down', () => sayfaDegistir(1));
    // Fare tekerleği (Mouse3 topu): aşağı çevirince sayfa 1→2→3…, yukarı çevirince 3→2→1 (her tık bir sayfa)
    p.el.addEventListener('wheel', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      const yeni = Math.max(0, Math.min(7, this.depoSayfa + (ev.deltaY > 0 ? 1 : ev.deltaY < 0 ? -1 : 0)));
      if (yeni !== this.depoSayfa) { this.depoSayfa = yeni; this.depoImza = ''; }
    }, { passive: false });
    // Coin: çantadaki tüm Coin'yı yatır / depodakinin tamamını çek
    // Coin: kaç tane yatırılacağı / çekileceği sorulur (hepsini tek tıkla aktarmaz)
    const noahSor = (yatir: boolean) => {
      const toplam = yatir ? o.altin : o.depoAltin; if (toplam <= 0) { this.b.mesaj(yatir ? 'You don\'t have enough Coins.' : 'Bankada Coin yok.'); return; }
      this.depoSoruKapat = adetKutusu(p.el, {
        soru: 'Please enter the amount.', maks: toplam,
        onay: (miktar) => {
          if (this.b.bankaIslem?.({ tur: yatir ? 'altin-yatir' : 'altin-cek', miktar })) return;
          if (yatir) { o.depoAltin += miktar; o.altin -= miktar; } else { o.altin += miktar; o.depoAltin -= miktar; }
          this.b.mesaj(`${miktar.toLocaleString('en-US')} Coin ${yatir ? 'deposited' : 'withdrawn'}.`); this.depoImza = ''; this.sonEnvanterImza = '';
        },
      });
    };
    p.tikla.set('btn_gold', () => noahSor(true));
    p.tikla.set('btn_gold_warehouse', () => noahSor(false));
    // Yuva tıklamaları pencere düzeyinde ve tıklama anında çözülür (yuvalar pencere gizliyken konumlanmamış olur).
    // Yuvaların üzerindeki adet/fiyat yazı katmanları fare olaylarını yakalamasın: yuvanın alt kısmından da tutup sürüklenebilsin ve sağ tık çalışsın
    p.el.querySelectorAll<HTMLElement>('.ui-yazi').forEach((y) => { if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none'; });
    // Yuva çözümü olay anında yapılır: { yer: 'depo' (sayfadaki sıra → genel yuva) | 'canta', i }
    const yuvaBul = (hedef: EventTarget | null): { yer: 'depo' | 'canta'; i: number } | null => {
      const el = (hedef as HTMLElement | null)?.closest('.ui-t9') as HTMLElement | null; if (!el) return null;
      const ust = this.depoUst().indexOf(el); if (ust >= 0) return { yer: 'depo', i: this.depoSayfa * 24 + ust };
      const alt = this.depoAlt().indexOf(el); return alt >= 0 ? { yer: 'canta', i: alt } : null;
    };
    type Yuva = { yer: 'depo' | 'canta'; i: number };
    const dolu = (x: Yuva) => (x.yer === 'depo' ? o.depo[x.i] : o.envanter[x.i]);
    /** Aynı eşyanın bankada (herhangi bir sayfada) bulunan yığını: sağ tıkta üstüne yığılır. */
    const bankadaAyniYigin = (e: EsyaTanimi) => (e.sayilabilir ? o.depo.findIndex((x) => !!x && x.no === e.no) : -1);
    /** Bulunulan sayfadaki ilk boş yuva; sayfa doluysa sayfaya en yakın boş yuva. */
    const bankaBosYuva = () => {
      const a = this.depoSayfa * 24, b = a + 23;
      for (let j = a; j <= b; j++) if (!o.depo[j]) return j;
      let en = -1, uzak = 1e9;
      for (let j = 0; j < o.depo.length; j++) if (!o.depo[j]) { const m = j < a ? a - j : j - b; if (m < uzak) { uzak = m; en = j; } }
      return en;
    };
    /** Seçilen adetle (yığınsa) işlemi uygular; yerel modda envanter/banka dizilerini kendisi günceller. */
    const aktar = (k: Yuva, hedef: number, n: number) => {
      const e = dolu(k)!;
      if (k.yer === 'canta') {
        if (this.b.bankaIslem?.({ tur: 'esya-yatir', canta: k.i, hedef, adet: n })) return;
        const m = o.depo[hedef]; if (m && e.sayilabilir && m.no === e.no) m.adet = (m.adet ?? 1) + n; else o.depo[hedef] = e.sayilabilir ? { ...e, adet: n } : e;
        const kalan = (e.adet ?? 1) - n; o.envanter[k.i] = kalan > 0 && e.sayilabilir ? { ...e, adet: kalan } : null;
      } else {
        if (this.b.bankaIslem?.({ tur: 'esya-cek', banka: k.i, hedef, adet: n })) return;
        const m = o.envanter[hedef]; if (m && e.sayilabilir && m.no === e.no) m.adet = (m.adet ?? 1) + n; else o.envanter[hedef] = e.sayilabilir ? { ...e, adet: n } : e;
        const kalan = (e.adet ?? 1) - n; o.depo[k.i] = kalan > 0 && e.sayilabilir ? { ...e, adet: kalan } : null;
      }
      this.depoImza = ''; this.sonEnvanterImza = '';
    };
    /** Yığınlanabilir eşyada (1'den çok) "kaç tane?" kutusu açılır; diğerlerinde doğrudan aktarılır. */
    const adetliAktar = (k: Yuva, hedef: number) => {
      const e = dolu(k)!, toplam = e.adet ?? 1;
      if (!e.sayilabilir || toplam <= 1) { aktar(k, hedef, toplam); return; }
      this.b.ipucuGizle();
      this.depoSoruKapat = adetKutusu(p.el, { soru: 'Please enter the quantity.', maks: toplam, onay: (n) => aktar(k, hedef, n) });
    };
    /** Eşyayı kaynak yuvadan hedef yuvaya taşır (hedef yoksa otomatik: bankada aynı yığın → bulunulan sayfanın boş yuvası → en yakın boş yuva). */
    const tasi = (k: Yuva, h: Yuva | null) => {
      const e = dolu(k); if (!e) return;
      if (h && h.yer === k.yer && h.i === k.i) return;
      const hedefDolu = h ? dolu(h) : null;
      const yiginUstu = !!h && !!hedefDolu && !!e.sayilabilir && hedefDolu.no === e.no && h.yer !== k.yer; // aynı eşyanın yığınının üstüne bırakma
      if (h && hedefDolu && !yiginUstu) h = null; // başka eşyanın üstü: otomatik yuvaya düşer
      if (k.yer === 'canta' && (!h || h.yer === 'depo')) { // çantadan bankaya
        let hedef = bankadaAyniYigin(e); // bankada aynı eşyanın yığını varsa, hangi yuvaya bırakılırsa bırakılsın üstüne yığılır
        if (hedef < 0) hedef = h ? h.i : bankaBosYuva();
        if (hedef < 0) { this.b.mesaj('Deponda yer yok.'); return; }
        adetliAktar(k, hedef);
      } else if (k.yer === 'depo' && (!h || h.yer === 'canta')) { // bankadan çantaya
        let hedef = e.sayilabilir ? o.envanter.findIndex((x) => !!x && x.no === e.no) : -1; // çantada aynı yığın varsa üstüne yığılır
        if (hedef < 0) hedef = h ? h.i : o.envanter.indexOf(null);
        if (hedef < 0) { this.b.mesaj('Your inventory is full.'); return; }
        adetliAktar(k, hedef);
      } else if (k.yer === 'depo' && h) { // banka içinde taşıma (aynı sayfada; sunucu: hedef boş olmalı)
        if (Math.floor(h.i / 24) !== this.depoSayfa || Math.floor(k.i / 24) !== this.depoSayfa) return;
        if (this.b.bankaIslem?.({ tur: 'banka-ici', kaynak: k.i, hedef: h.i })) return;
        o.depo[h.i] = e; o.depo[k.i] = null; this.depoImza = ''; this.sonEnvanterImza = '';
      } else if (k.yer === 'canta' && h) { // çanta içinde taşıma
        if (this.b.bankaIslem?.({ tur: 'canta-ici', kaynak: k.i, hedef: h.i })) return;
        o.envanter[h.i] = e; o.envanter[k.i] = null; this.depoImza = ''; this.sonEnvanterImza = '';
      }
    };
    // SAĞ tık: çanta eşyası bankaya, banka eşyası çantaya (ilk boş yuva)
    p.el.addEventListener('contextmenu', (ev) => { const k = yuvaBul(ev.target); if (!k) return; ev.preventDefault(); this.b.ipucuGizle(); tasi(k, null); });
    // SÜRÜKLE-BIRAK (fare olaylarıyla; tarayıcının HTML5 sürüklemesine bağlı değil): sol tuşla tut → yuvaya bırak
    // çanta ↔ banka (herhangi bir yuva), banka içinde (aynı sayfa), çanta içinde
    yuvaSurukle<Yuva>(p.el, {
      yuvaBul,
      kaynakEleman: (k) => (dolu(k) ? (k.yer === 'depo' ? this.depoUst()[k.i - this.depoSayfa * 24] : this.depoAlt()[k.i]) ?? null : null),
      birak: (k, h) => { if (h) tasi(k, h); },
    });
  }
  private depoCiz(): void {
    const p = this.pencereler.depo, o = this.b.oyuncu;
    const imza = `${this.depoSayfa}|${o.altin}|${o.depoAltin}|${o.depo.map((e) => `${e?.no ?? 0}x${e?.adet ?? 1}`).join(',')}|${o.envanter.map((e) => `${e?.no ?? 0}x${e?.adet ?? 1}`).join(',')}`;
    if (imza === this.depoImza) return;
    this.depoImza = imza;
    const yuvaCiz = (el: HTMLElement, e: EsyaTanimi | null) => { el.draggable = false;
      el.style.backgroundImage = e?.simge ? `url(${e.simge})` : ''; el.style.backgroundSize = ESYA_SIMGE; el.style.backgroundPosition = '0 0'; el.dataset.adet = (e?.adet ?? 1) > 1 ? String(e!.adet) : '';
      this.yuvaIpucu(el, e);
    };
    this.depoUst().forEach((el, i) => yuvaCiz(el, o.depo[this.depoSayfa * 24 + i] ?? null));
    this.depoAlt().forEach((el, i) => yuvaCiz(el, o.envanter[i] ?? null));
    p.metin('string_page', this.depoSayfa + 1);
    p.para('string_item_name', o.altin.toLocaleString('en-US')); p.para('string_wareitem_name', o.depoAltin.toLocaleString('en-US'));
    p.metin('text_weight', `${o.envanter.filter(Boolean).length} / 28`);
  }

  // ---------------------------------------------------------------- NPC mağazası (magazaPenceresi.ts)
  /** Tamir modu (orijinaldeki INV_STATE_REPAIR): açıkken çanta/giyili eşyaya tıklamak onu tamir ettirir, bilgi kutusu tamir ücretini gösterir. */
  private tamirModu = false;
  private magazaYeni: MagazaPenceresi | null = null;

  // ---------------------------------------------------------------- oyuncular arası takas (takasPenceresi.ts); main.ts bu yöntemleri paket geldikçe çağırır
  private takas: TakasPenceresi | null = null;
  private takasKutusu: Promise<() => void> | null = null;
  private takasKutusunuKapat(): void { void this.takasKutusu?.then((kapat) => kapat()); this.takasKutusu = null; }
  /** İstek gönderildi: karşının cevabı beklenir. */
  takasBekle(karsiAd: string): void {
    this.takasKutusunuKapat();
    this.takasKutusu = davetGoster(this.b.kok, { baslik: '', mesaj: `${this.b.oyuncu.ad} has sent a request for a trade to ${karsiAd}. Please wait for a reply.`, yalnizIptal: true, sonuc: () => { this.b.takas?.iptal(); this.takasKapat(); } });
  }
  /** Gelen takas isteği (Block Trade açıksa main.ts çağırmaz, kendisi reddeder). */
  takasIstegi(karsiAd: string): void {
    this.takasKutusunuKapat();
    this.takasKutusu = davetGoster(this.b.kok, { baslik: '', mesaj: `${this.b.oyuncu.ad} has received a request for a trade from ${karsiAd}. Will you accept?`, sonuc: (kabul) => this.b.takas?.cevap(kabul) });
  }
  takasAc(karsiAd: string): void {
    this.takasKapat();
    for (const a of [...this.acik]) this.ac(a, false);
    this.genel.kapat('re_el_cmdlist'); this.magazaYeni?.kapat(); this.diyalog?.kapat(); this.degisimPenceresi?.kapat(); this.orsPencere?.kapat();
    this.takas = new TakasPenceresi(this.b.kok, {
      envanter: () => this.b.oyuncu.envanter, altin: () => this.b.oyuncu.altin,
      ipucu: (e, ev) => this.b.ipucuGoster(e, ev), ipucuGizle: () => this.b.ipucuGizle(), mesaj: (m) => this.b.mesaj(m),
      olcek: () => arayuzOlcegi(), altBos: () => this.gorev.boyut[1] * this.gorevOlcegi() + 14,
      ekle: (yuva, adet) => this.b.takas?.ekle(yuva, adet), onayla: () => this.b.takas?.onayla(), iptal: () => { this.b.takas?.iptal(); this.takasKapat(); },
    }, this.b.oyuncu.ad, karsiAd);
  }
  takasEklendi(basarili: boolean): void { this.takas?.eklendi(basarili); }
  takasKarsiEkledi(e: EsyaTanimi | null, adet: number): void { this.takas?.karsiEkledi(e, adet); }
  takasKarsiOnayladi(): void { this.takas?.karsiOnayladi(); }
  takasBitti(basarili: boolean): void { this.takasKapat(basarili ? 'Takas tamamlandı.' : `Failed trading. ${'You cannot trade or pick up items because you have either exceeded the possible quantity or the weight.'}`); }
  /** İptal, bağlantı kopması ya da hata: pencere ve kutular kapanır. */
  takasKapat(ileti?: string): void {
    this.takasKutusunuKapat(); this.takas?.kapat(); this.takas = null;
    if (ileti) this.b.mesaj(ileti);
  }
  private npcPencereAcilis = 0;
  /** Örs penceresi (seçim, eşya ya da takı) açık mı? Açıkken örse yeniden sağ tık seçim penceresini yeniden açar (main.ts). */
  orsAcik(): boolean { return !!this.orsPencere; }
  /** Mağaza ya da banka (NPC penceresi) açık mı? */
  npcPencereAcik(): boolean { return !!this.mastermind || !!this.degisimPenceresi || !!this.orsPencere || !!this.pazarAlis || !!this.magazaYeni?.acik || this.acik.has('depo') || !!this.diyalog?.acik || !!this.isinlanma?.acik; }
  private diyalog: DiyalogPenceresi | null = null;
  /** NPC diyalog menüsü (sunucudan gelen SelectMsg): pencere ilk kullanımda yüklenir. */
  diyalogGoster(npcAdi: string, konusmaNo: number, dugmeler: number[]): void {
    this.npcPencereAcilis = performance.now(); this.tamirModuKapat();
    if (!this.diyalog) {
      void DiyalogPenceresi.olustur({ sec: (i) => this.b.diyalogSec?.(i), kapandi: () => this.b.diyalogKapandi?.(), olcek: () => arayuzOlcegi(), oyuncuAdi: () => this.b.oyuncu.ad }, this.b.kok).then((d) => { this.diyalog = d; d.goster(npcAdi, konusmaNo, dugmeler); });
      return;
    }
    this.diyalog.goster(npcAdi, konusmaNo, dugmeler);
  }
  /** Hazır metinle diyalog (görev NPC konuşması): düğmelerin her biri kendi işlevini çalıştırır. `konusmaNo` Quest_Talk, `metinNo` Quest_Guide (görev adı) numarası. */
  diyalogMetinle(npcAdi: string, konusmaNo: number, dugmeler: { metinNo: number; sec: () => void }[]): void {
    this.npcPencereAcilis = performance.now(); this.tamirModuKapat();
    const ac = (d: DiyalogPenceresi) => d.gosterMetin(npcAdi, d.konusmaMetni(konusmaNo), dugmeler.map((x) => ({ yazi: d.gorevAdi(x.metinNo), sec: x.sec })));
    if (this.diyalog) { ac(this.diyalog); return; }
    void DiyalogPenceresi.olustur({ sec: (i) => this.b.diyalogSec?.(i), kapandi: () => this.b.diyalogKapandi?.(), olcek: () => arayuzOlcegi(), oyuncuAdi: () => this.b.oyuncu.ad }, this.b.kok).then((d) => { this.diyalog = d; ac(d); });
  }
  /**
   * Hazır metinli diyalog (sunucu Lua betiği olmayan NPC'ler: mağaza tüccarları, Inn Hostess): Lua NPC'lerle AYNI orijinal pencere (re_Quest_Npc_Menu).
   * `pasif` seçenek gri görünür ve tıklanmaz.
   */
  diyalogDuz(npcAdi: string, konusma: string, dugmeler: DuzSecenek[]): void {
    this.npcPencereAcilis = performance.now(); this.tamirModuKapat();
    this.isinlanma?.kapat();
    const ac = (d: DiyalogPenceresi) => d.gosterMetin(npcAdi, konusma, dugmeler);
    if (this.diyalog) { ac(this.diyalog); return; }
    void DiyalogPenceresi.olustur({ sec: (i) => this.b.diyalogSec?.(i), kapandi: () => this.b.diyalogKapandi?.(), olcek: () => arayuzOlcegi(), oyuncuAdi: () => this.b.oyuncu.ad }, this.b.kok).then((d) => { this.diyalog = d; ac(d); });
  }
  diyalogKapat(): void { this.diyalog?.sessizKapat(); this.isinlanma?.kapat(); }

  /** Mastermind NPC penceresi (usta olma): ekranın ortasında, envanter sağında; ikisi aynı boyda ve üst kenarları hizada (mastermindPenceresi.ts). */
  private mastermind: MastermindPenceresi | null = null;
  mastermindAc(npcAdi: string, uyandir: () => void): void {
    this.mastermindKapat(); this.npcPencereAcilis = performance.now(); this.tamirModuKapat();
    if (this.acik.has('durum')) this.ac('durum', false);
    this.ac('envanter', true);
    const env = this.pencereler.envanter, [sol, ust] = env.sinir();
    const mmSol = Math.max(0, (innerWidth - MASTERMIND_EN * env.olcek) / 2), mmUst = Math.max(0, (innerHeight - MASTERMIND_BOY * env.olcek) / 2); // ekranın tam ortası
    this.mastermind = new MastermindPenceresi(this.b.kok, env.olcek, mmSol, mmUst, npcAdi, this.b.oyuncu.sinif, { uyandir, kapat: () => this.mastermindKapat(), ipucu: (el, e) => this.yuvaIpucu(el, e) });
    this.mastermind.el.style.zIndex = String(++this.z);
    // envanter yanında kalır: üst kenarı Mastermind'la hizalanır; kullanıcı onu ortaya doğru sürüklemişse üst üste binmesin diye sağ kenara alınır
    const envUst = mmUst - ust * env.olcek;
    let envSol = parseFloat(env.el.style.left) || 0;
    if (envSol + sol * env.olcek < this.mastermind.sag) envSol = env.ekranIcinde(innerWidth, envUst)[0];
    const [nx, ny] = env.ekranIcinde(envSol, envUst); env.el.style.left = `${nx}px`; env.el.style.top = `${ny}px`;
  }
  mastermindKapat(): void {
    if (!this.mastermind) return;
    this.mastermind.kapat(); this.mastermind = null; this.b.ipucuGizle(); this.ac('envanter', false);
  }

  /** Işınlanma kapısı listesi: oyunun kendi Zone List penceresi (El Morad için re_el_warp, Karus için re_ka_warp). */
  private isinlanma: IsinlanmaPenceresi | null = null; private isinlanmaUlus = 0;
  isinlanmaListesi(satirlar: KapiSatiri[]): void {
    this.npcPencereAcilis = performance.now(); this.tamirModuKapat();
    this.diyalog?.sessizKapat();
    const ulus = Math.floor(this.b.oyuncu.sinif / 100) === 1 ? 1 : 2;
    if (this.isinlanma && this.isinlanmaUlus === ulus) { this.isinlanma.goster(satirlar); return; }
    this.isinlanmaUlus = ulus;
    void IsinlanmaPenceresi.olustur(ulus === 1 ? 're_ka_warp' : 're_el_warp', this.b.kok, () => arayuzOlcegi(), (m) => this.b.mesaj(m)).then((w) => { this.isinlanma?.kapat(); this.isinlanma = w; w.goster(satirlar); });
  }
  /** Oyuncu hareket edince NPC pencereleri (mağaza, banka) kapanır; açılışın hemen ardından 0,4 sn tolerans vardır. */
  // ---------------------------------------------------------------- parti penceresi (re_el_party: 8 üye satırı, can/mana çubukları, lider menüsü)
  private partiPenceresi: UiPencere | null = null; private partiSecili = -1; private partiDolu = false;
  private partiKur(p: UiPencere): void {
    this.partiPenceresi = p; p.goster('Base_menu', false);
    // Pencere hep üstte kaldığı için boş alanı oyun tıklamalarını yutmasın: kök tıklanmaz; yalnız başlık (sürükleme), üye satırları ve düğmeler tıklanır
    p.el.style.pointerEvents = 'none';
    const tutamak = document.createElement('div'); tutamak.className = 'ui-dugum parti-baslik';
    Object.assign(tutamak.style, { left: '17px', top: '0px', width: '114px', height: '25px', pointerEvents: 'auto' }); // UIF taşıma bölgesi
    p.el.prepend(tutamak);
    p.tikla.set('btn_party', () => this.genel.kapat('re_el_party')); // başlıktaki ✕ (kimliği "btn_party"; ad deseniyle kapatma düğmesi sayılmıyordu)
    for (let i = 0; i < 8; i++) for (const satir of p.bul(`Base_Party${i}`)) for (const x of satir.querySelectorAll<HTMLElement>('*')) if (!x.closest(`[data-id="base_choice${i}"]`)) x.style.pointerEvents = 'none'; // can/mana çubukları ve yazılar satır tıklamasını yutuyordu: satırın her yerine tıklayınca üye seçilir
    for (let i = 0; i < 8; i++) {
      for (const e of p.bul(`base_choice${i}`)) { e.style.pointerEvents = 'auto'; e.style.cursor = 'pointer'; e.addEventListener('click', () => { this.partiSecili = i; const u = this.b.parti?.().uyeler[i]; if (u) this.b.partiSec?.(u.id); this.partiCiz(p); }); }
      for (const id of [`btn_up_${i}`, `btn_down_${i}`, `btn_commander_zoom_${i}`]) p.goster(id, false); // sıra değiştirme okları bu sürümde yok
    }
    // Her üye satırında beş can çubuğu üst üste durur (normal + zehir/yavaşlama/ölümsüz/kalıcı hasar katmanları); hepsi açıkken üstteki koyu katman asıl can çubuğunu örtüyordu.
    // Yalnız normal çubuk (progress_hp_N) gösterilir. Başlıktaki varsayılan "999" (str_Count) ne olduğu belirsiz bir sayaç: gizli.
    for (let i = 0; i < 8; i++) for (const k of ['lasting', 'drop', 'slow', 'undead']) p.gizle(`progress_hp_${i}_${k}`);
    p.gizle('str_Count');
    for (const e of p.bul('str_hp')) Object.assign(e.style, { color: '#fff', textShadow: '0 1px 1px #000, 0 0 2px #000' }); // dosyada siyah: boş (koyu) çubukta okunmuyordu; ana can yazısı gibi beyaz
    // Lider her zaman en üst satırdadır (PartiDurumu.liste): yanındaki "P" orijinal by_myko3 resminden (dosyalarda ayrı bir lider simgesi yok)
    for (const satir of p.bul('Base_Party0')) {
      const f = 16 / 28, simge = document.createElement('div'); simge.className = 'ui-dugum parti-lider'; simge.title = 'Party Leader';
      Object.assign(simge.style, { left: '134px', top: '8px', width: '16px', height: '16px', background: `url(/arayuz/doku/by_myko3.png) ${-290 * f}px ${-248 * f}px / ${596 * f}px ${449 * f}px` });
      satir.appendChild(simge);
    }
    const sec = () => this.b.parti?.().uyeler[this.partiSecili];
    p.tikla.set('btn_out', () => { const u = sec(), pt = this.b.parti?.(); if (u && pt) { if (u.id === pt.benimId && pt.uyeler[0]?.id === pt.benimId && pt.uyeler.length > 1) this.b.partiDagit?.(); else this.b.partiAyril?.(u.id); } this.partiSecili = -1; });
    p.tikla.set('btn_chief', () => { const u = sec(); if (u) this.b.partiLider?.(u.id); this.partiSecili = -1; });
  }
  /** Üye satırlarını sunucudaki parti bilgisiyle doldurur; boş satırlar gizlenir. */
  private partiCiz(p: UiPencere): void {
    const pt = this.b.parti?.(); const uyeler = (pt?.uyeler.length ?? 0) >= 2 ? pt!.uyeler : []; // parti listesi yalnız en az 2 oyuncu birlikteyken görünür
    for (let i = 0; i < 8; i++) {
      const u = uyeler[i]; p.goster(`Base_Party${i}`, !!u);
      if (!u) continue;
      p.metin(`str_name${i}`, `${u.ad} Lv.${u.seviye}`); for (const e of p.bul(`str_name${i}`)) { e.style.whiteSpace = 'nowrap'; e.style.overflow = 'hidden'; e.style.textOverflow = 'clip'; } // orijinal yerleşim: ad çubukların altında tek satır (uzun yazı iki satıra bölünüp çubuğa biniyordu)
      p.ilerleme(`progress_hp_${i}`, u.enCokCan ? u.can / u.enCokCan : 0); p.ilerleme(`progress_mp_${i}_curse`, u.enCokMana ? u.mana / u.enCokMana : 0);
      // can çubuğunun üstündeki sayı (her satırın kendi str_hp'si; Myko'da WIZ_PARTY_HP ile gelir)
      for (const satir of p.bul(`Base_Party${i}`)) { const y = satir.querySelector(':scope > [data-id="str_hp"] span'), m = `${u.can}/${u.enCokCan}`; if (y && y.textContent !== m) y.textContent = m; }
      // base_choice resimleri orijinaldeki yeşil seçim çerçevesidir: yalnız seçili üyede görünür (tıklama alanı hep açık)
      for (const e of p.bul(`base_choice${i}`)) for (const x of e.querySelectorAll<HTMLElement>(':scope > .ui-t4')) x.style.visibility = i === this.partiSecili ? '' : 'hidden';
    }
    const benLider = !!pt && uyeler[0]?.id === pt.benimId, sec = uyeler[this.partiSecili];
    const menu = !!sec && (benLider || sec.id === pt?.benimId);
    p.goster('Base_menu', menu);
    p.goster('btn_chief', !!sec && benLider && sec.id !== pt?.benimId);
    // kutu görünen içerik kadar: üye sayısına göre yükseklik, menü yoksa dar
    p.el.style.height = `${uyeler.length ? 68 + 44 * (uyeler.length - 1) : 25}px`; p.el.style.width = menu ? '257px' : '157px';
    // Pencere sağ kenara yaslı açılır: lider menüsü (x 163-256) ekrana sığmıyorsa listenin soluna alınır
    const sigmaz = (parseFloat(p.el.style.left) || 0) + 256 * (p.olcek || 1) > innerWidth;
    for (const e of p.bul('Base_menu')) e.style.translate = sigmaz ? '-256px 0' : '';
  }

  // ---------------------------------------------------------------- "Seeking party" panosu (partiPanosu.ts)
  private pano: PartiPanosu | null = null; private panoYukleme: Promise<PartiPanosu> | null = null;
  private panoKur(): Promise<PartiPanosu> {
    return (this.panoYukleme ??= PartiPanosu.olustur({
      istek: this.b.partiPanosu!, benimAd: () => this.b.oyuncu.ad,
      lider: () => { const pt = this.b.parti?.(); return !!pt && pt.uyeler.length >= 2 && pt.uyeler[0]?.id === pt.benimId; },
      partide: () => (this.b.parti?.()?.uyeler.length ?? 0) >= 2,
      sinifAdi, ozelYaz: (ad) => this.sohbetKomutu(`/${ad} `), davet: (ad) => this.b.partiDavet(ad), olcek: () => arayuzOlcegi(), yok: () => this.yok(),
    }, this.b.kok).then((p) => (this.pano = p)));
  }
  /** Klan adı sorulur, ücret onaylanır, istek gider (orijinal UICreateClanName). Ad kullanılıyorsa Texts 6508 metniyle yeniden çağrılır. */
  klanAdiSor(mesaj = 'Oh~ho~.. Welcome my brave friend.. Tell me, what would you like to name your clan? '): void {
    void girdiSor(document.body, { pencere: 're_creat_clan', alan: 'Edit_Clan', baslik: '', mesaj, maks: 20, bosOlmaz: true, sonuc: (ad) => {
      if (!ad) return;
      void onayKutusu(document.body, 'You need 500000 Coins to create a clan. ', 'Yes', 'No', (evet) => {
        if (!evet) return;
        if (this.b.klanKur) this.b.klanKur(ad); else this.b.mesaj("Hm.. You can't create a can right now.  Please come back later. ");
      });
    } });
  }
  // ---------------------------------------------------------------- klan penceresi (klanPenceresi.ts)
  private klanP: KlanPenceresi | null = null;
  private klanPenceresi(): KlanPenceresi {
    return (this.klanP ??= new KlanPenceresi({
      istek: () => this.b.klan, benimAd: () => this.b.oyuncu.ad, sinifAdi,
      onayla: (soru, evet) => void onayKutusu(document.body, soru, 'Yes', 'No', (e) => { if (e) evet(); }),
      partiDavet: (ad) => this.b.partiDavet(ad), ozelYaz: (ad) => this.sohbetKomutu(`/${ad} `), mesaj: (m) => this.b.mesaj(m), yok: () => this.yok(),
    }));
  }
  /** Sunucunun üye listesi cevabı (null: liste alınamadı / klan yok). */
  klanListesiGoster(liste: KlanListesi | null): void { this.klanPenceresi().veri(liste); }
  /** Kendi klan bilgisi değişti (kuruldu, katıldı, ayrıldı, atıldı, görev değişti): pencere açıksa yenilenir. */
  klanDegisti(): void { if (this.genel.acik('re_el_clan_window')) this.klanPenceresi().acildi(); }
  /** Başkasından gelen klana katılma daveti (alt 17); `cevap` seçimi sunucuya yollar. */
  klanDaveti(klanAdi: string, cevap: (kabul: boolean) => void): void { void onayKutusu(document.body, `Will you join the clan ${klanAdi} ? `, 'Yes', 'No', cevap); }
  // ---------------------------------------------------------------- mektup (mektupPenceresi.ts)
  private mektupP: MektupPenceresi | null = null;
  private mektupPenceresi(): MektupPenceresi {
    return (this.mektupP ??= new MektupPenceresi({
      istek: () => this.b.mektup, benimAd: () => this.b.oyuncu.ad, azami: () => (premiumDurumu.tur ? 20 : 10),
      esya: (no) => esyaTablo(no),
      okumaAc: () => void this.genel.ac('re_mailsystem_read'), okumaKapat: () => this.genel.kapat('re_mailsystem_read'), anaAc: () => void this.genel.ac('re_mailsystem'),
      onayla: (soru, evet) => void onayKutusu(document.body, soru, 'Yes', 'No', (e) => { if (e) evet(); }),
      mesaj: (m) => this.b.mesaj(m), yok: () => this.yok(),
    }));
  }
  /** Mektup cevapları (WIZ_SHOPPING_MALL / STORE_LETTER); main.ts çağırır. */
  mektupListesi(eski: boolean, liste: Mektup[] | null): void { this.mektupPenceresi().listeGeldi(eski, liste); }
  mektupMetni(no: number, metin: string | null): void { this.mektupPenceresi().metinGeldi(no, metin); }
  mektupGonderildi(sonuc: number): void { this.mektupPenceresi().gonderildi(sonuc); }
  mektupEsyaSonucu(sonuc: number): void { this.mektupPenceresi().esyaSonucu(sonuc); }
  mektupSilindi(nolar: number[] | null): void { this.mektupPenceresi().silindi(nolar); }
  /** Okunmamış mektup sayısı (alt 1): karakter çubuğundaki zarf simgesi görünür, tıklayınca kutu açılır. */
  mektupOkunmamis(adet: number): void {
    this.hpbar.goster('img_mail_on', adet > 0);
    for (const e of this.hpbar.bul('img_mail_on')) { Object.assign(e.style, { pointerEvents: 'auto', cursor: 'pointer' }); e.title = 'A new mail has arrived.'; e.onclick = () => void this.genel.ac('re_mailsystem'); e.onpointerdown = (ev) => ev.stopPropagation(); }
  }
  /** Oyun sırasında yeni mektup bildirimi: orijinal uyarı penceresi ve zarf simgesi. */
  mektupGeldi(): void { this.mektupOkunmamis(1); void this.genel.ac('re_mailsystem_alarm'); }

  /** Çıkış menüsü → Option: "Düşük grafik" aç / kapat (oyun/grafik.ts). */
  private grafikSor(): void {
    const dusuk = grafikDuzeyi() === 'dusuk';
    void onayKutusu(document.body, `Düşük grafik: ${dusuk ? 'AÇIK' : 'KAPALI'}\nZayıf ekran kartlarında oyunu hızlandırır.`, dusuk ? 'Kapat' : 'Aç', 'Vazgeç', (evet) => {
      if (!evet) return;
      const yenile = grafikAyari(dusuk ? 'yuksek' : 'dusuk');
      this.b.mesaj(`Düşük grafik ${dusuk ? 'kapatıldı' : 'açıldı'}.${yenile ? ' Kenar yumuşatma, sayfa yeniden yüklenince geçerli olur.' : ''}`);
    });
  }

  // ---------------------------------------------------------------- "Traveller" eşya değişimi (degisimPenceresi.ts); main.ts gezginAc'ı NPC'ye tıklanınca, diğerlerini paket geldikçe çağırır
  private degisimPenceresi: DegisimPenceresi | null = null;
  /** Traveller'a tıklanınca (menzil denetimi main.ts'te): konuşma menüsü, "I want to exchange." pencereyi açar. */
  gezginAc(npcAdi: string, npcKimligi: number): void {
    const istek = this.b.degisim; if (!istek) { this.yok(); return; }
    this.diyalogDuz(npcAdi, 'Uzun yoldan geliyorum. İstediğim eşyayı getirirsen karşılığını veririm.', [
      { yazi: 'I want to exchange.', sec: () => {
        this.diyalogKapat();
        for (const a of [...this.acik]) this.ac(a, false);
        this.npcPencereAcilis = performance.now();
        this.degisimPenceresi?.kapat();
        this.degisimPenceresi = new DegisimPenceresi({
          kok: this.b.kok, istek, envanter: () => this.b.oyuncu.envanter, esya: esyaBulSunucu,
          ipucu: (e, ev) => this.b.ipucuGoster(e, ev), ipucuGizle: () => this.b.ipucuGizle(), mesaj: (m) => this.b.mesaj(m),
          olcek: () => arayuzOlcegi(), kapandi: () => { this.degisimPenceresi = null; },
        }, npcAdi, npcKimligi);
      } },
      { yazi: 'Walk away.', sec: () => this.diyalogKapat() }]);
  }
  degisimListesi(kayitlar: DegisimKaydi[]): void { this.degisimPenceresi?.liste(kayitlar); }
  /** Envanter güncellendikten SONRA çağrılmalı. */
  degisimSonucu(sonuc: number, no: number): void { this.degisimPenceresi?.sonuc(sonuc, no); }

  // ---------------------------------------------------------------- örs (yukseltmePenceresi.ts); main.ts sunucu onayında orsAc'ı, cevap gelince orsSonucu'nu çağırır
  private orsPencere: YukseltmePenceresi | null = null;
  orsAc(): void {
    const istek = this.b.ors; if (!istek) { this.yok(); return; }
    this.orsPencere?.kapat();
    for (const a of [...this.acik]) this.ac(a, false);
    this.genel.kapat('re_el_cmdlist'); this.magazaYeni?.kapat(); this.diyalog?.kapat(); this.degisimPenceresi?.kapat(); this.mastermindKapat(); this.tamirModuKapat();
    this.npcPencereAcilis = performance.now();
    this.orsPencere = new YukseltmePenceresi({
      kok: this.b.kok, istek, envanter: () => this.b.oyuncu.envanter, altin: () => this.b.oyuncu.altin,
      ipucu: (e, ev) => this.b.ipucuGoster(e, ev), ipucuGizle: () => this.b.ipucuGizle(), mesaj: (m) => this.b.mesaj(m),
      sonucYaz: (s) => this.orsIletisi(s), bilgi: (metin, renk) => this.orsBilgisi(metin, renk), onayla: (soru, cevap) => onayKutusu(document.body, soru, 'Yes', 'No', cevap, 1), // örs/yüzük onayı: orijinal boyut (kullanıcı kararı 2026-12-06)
      olcek: () => arayuzOlcegi(), altBos: () => this.gorev.boyut[1] * this.gorevOlcegi() + 14, sagUst: () => this.sagUstKenar(),
      sohbetAc: () => { if (this.katli.sohbet) this.katla('sohbet', false); this.sohbetGiris?.focus(); }, kapandi: () => { this.orsPencere = null; },
    });
  }
  orsSonucu(s: OrsSonucu): void { if (!this.orsPencere?.sonuc(s)) this.orsIletisi(s); }
  /** Başarı/yanma (orijinal renkler: mavimsi/pembe) orijinaldeki gibi yalnız Information penceresine; sohbete yazılmaz (kullanıcı kararı, 2026-12-06). Retler sistem iletisi (o da Information'a gider). */
  private orsIletisi(s: OrsSonucu): void {
    if (s.kod !== 0 && s.kod !== 1) { this.b.mesaj(s.metin); return; }
    this.orsBilgisi(s.metin, s.kod === 1 ? '#8080ff' : '#ff00ff');
  }
  /** Orijinal örs iletisi (MsgOutput): Information sekmesine verilen renkle. */
  private orsBilgisi(metin: string, renk: string): void { this.bilgiListe?.ekle('bilgi', metin, renk); }
  /** Herkese giden yükseltme duyurusu (WIZ_LOGOSSHOUT): başkasınınki orijinal gibi sohbete; başarı eşyanın ad renginde, yanma kırmızı (Texts_us 30532/30533). Kendi yükseltmemizin duyurusu sohbete düşmez, Information'a yazılır (sunucu bize de yollar). */
  orsDuyurusu(oyuncuAdi: string, esyaNo: number, basarili: boolean): void {
    const e = esyaAdi(esyaBulSunucu(esyaNo)), renk = basarili ? e.renk : '#ff0000', metin = `${oyuncuAdi} has ${basarili ? 'succeeded' : 'failed'} to upgrade ${e.adMetni}.`;
    if (oyuncuAdi === this.b.oyuncu.ad) this.orsBilgisi(metin, renk); else this.sohbetYaz(metin, renk);
  }

  // ---------------------------------------------------------------- satıcı (pazarPenceresi.ts) ve alıcı (alisPazari.ts) pazarı; main.ts aşağıdaki yöntemleri paket geldikçe çağırır
  private pazarNesnesi: PazarSistemi | null = null;
  private alisTezgahi: AlisTezgahi | null = null;
  private alisTezgahiAl(): AlisTezgahi { return (this.alisTezgahi ??= new AlisTezgahi(this.pazarKancalari())); }
  private pazar(): PazarSistemi { return (this.pazarNesnesi ??= new PazarSistemi(this.pazarKancalari())); }
  private pazarKancalari(): PazarKancalari {
    return {
      kok: this.b.kok, istek: () => this.b.pazar, envanter: () => this.b.oyuncu.envanter, altin: () => this.b.oyuncu.altin, esya: esyaBulSunucu,
      ipucu: (e, ev, satin) => this.b.ipucuGoster(e, ev, satin), ipucuGizle: () => this.b.ipucuGizle(), mesaj: (m) => this.b.mesaj(m), yok: () => this.yok(),
      onayla: (soru, evet) => void onayKutusu(document.body, soru, 'Yes', 'No', (e) => { if (e) evet(); }),
      olcek: () => arayuzOlcegi(), altBos: () => this.gorev.boyut[1] * this.gorevOlcegi() + 14,
      hazirlaniyor: () => { for (const a of [...this.acik]) this.ac(a, false); this.genel.kapat('re_el_cmdlist'); this.genel.kapat('re_el_store_select'); this.magazaYeni?.kapat(); this.diyalog?.kapat(); this.degisimPenceresi?.kapat(); this.orsPencere?.kapat(); },
    };
  }
  /** Command > Merchant: "Merchant Menu"; pazar açıkken doğrudan kapatma sorusu. */
  private pazarMenusu(): void {
    if (this.pazarNesnesi?.acik || this.alisTezgahi?.acik) this.pazarKapatmaSorusu();
    else if (!this.pazarMesgul()) void this.genel.ac('re_el_store_select'); // biri hazırlanırken ikincisi açılamaz
  }
  private pazarSorusu: Promise<() => void> | null = null;
  /** Açık pazarda Merchant düğmesi ya da yürüme tuşu: orijinal gibi tek Yes/No sorusu, Yes pazarı kapatır. */
  pazarKapatmaSorusu(): void {
    const satis = !!this.pazarNesnesi?.acik;
    if (this.pazarSorusu || (!satis && !this.alisTezgahi?.acik)) return;
    this.pazarSorusu = onayKutusu(document.body, 'Do you want to quit vendor mode?', 'Yes', 'No', (evet) => {
      this.pazarSorusu = null;
      if (evet) this.b.pazar?.[satis ? 'kapat' : 'alisKapat']();
    });
  }
  /** MERCHANT_OPEN cevabı (1 = tamam, 30 = seviye yetmiyor, eksi = diğer retler). */
  pazarAcSonucu(kod: number): void { this.pazarNesnesi?.acSonucu(kod); }
  pazarKoySonucu(basarili: boolean): void { this.pazarNesnesi?.koySonucu(basarili); }
  pazarCikarSonucu(pazarYuvasi: number | null): void { this.pazarNesnesi?.cikarSonucu(pazarYuvasi); }
  pazarKuruldu(): void {
    this.pazarNesnesi?.kuruldu();
    if (this.pazarNesnesi?.acik) this.b.oyuncu.pazarTabela = { alis: false, premium: false, esyalar: this.pazarNesnesi.tabela };
  }
  /** Satış ya da alış tezgahım kapandı. */
  pazarKapandi(): void { void this.pazarSorusu?.then((kapat) => kapat()); this.pazarSorusu = null; this.pazarNesnesi?.kapandi(); this.alisTezgahi?.kapandi(); this.b.oyuncu.pazarTabela = null; }
  // alış tezgahım
  alisAcSonucu(kod: number): void { this.alisTezgahi?.acSonucu(kod); }
  alisKuruldu(): void {
    this.alisTezgahi?.kuruldu();
    if (this.alisTezgahi?.acik) this.b.oyuncu.pazarTabela = { alis: true, premium: false, esyalar: this.alisTezgahi.tabela };
  }
  alisAldim(yuva: number, satan: string): void { this.alisTezgahi?.alindi(yuva, satan); }
  // başkasının pazarı (tabelaya / satıcıya tıklanınca main.ts liste ister): satış pazarından alırım, alış tezgahına satarım
  private pazarAlis: PazarAlisveris | AlisSatis | null = null;
  private bakisAc(kur: (k: PazarKancalari, bitti: () => void) => PazarAlisveris | AlisSatis): void {
    if (this.pazarMesgul()) return;
    this.pazarAlis?.kapat(false);
    const k = this.pazarKancalari(); k.hazirlaniyor();
    this.npcPencereAcilis = performance.now();
    this.pazarAlis = kur(k, () => { this.pazarAlis = null; });
  }
  /** MERCHANT_ITEM_LIST cevabı: satıcının 12 yuvası. */
  pazarListesi(yuvalar: (PazarMali | null)[]): void { this.bakisAc((k, bitti) => new PazarAlisveris(k, yuvalar, bitti)); }
  /** BUY_LIST cevabı: tezgahın istediği 12 yuva. */
  alisListesi(yuvalar: (AlisIstegi | null)[]): void { this.bakisAc((k, bitti) => new AlisSatis(k, yuvalar, bitti)); }
  alisSattim(yuva: number, kalan: number): void { if (this.pazarAlis instanceof AlisSatis) this.pazarAlis.sattim(yuva, kalan); }
  /** Satıcıya o an başkası bakıyor (MERCHANT_ITEM_LIST, -7). */
  pazarDolu(bakanAd: string): void { this.b.mesaj(`This user is trading with : ${bakanAd}`); }
  /** MERCHANT_ITEM_BUY cevabı; envanter güncellendikten SONRA çağrılmalı. */
  pazarAlSonucu(basarili: boolean, pazarYuvasi: number, kalanAdet: number): void { if (this.pazarAlis instanceof PazarAlisveris) this.pazarAlis.alSonucu(basarili, pazarYuvasi, kalanAdet); }
  /** Baktığım pazar kapandı. Sunucu bakan kaydını kendisi silmez (silinmezse eşya işlemleri reddedilir): yine "bıraktım" gider. */
  pazarBakisKapandi(): void { this.pazarAlis?.kapat(); }
  /** Kendi pazarımdan satış oldu (MERCHANT_ITEM_PURCHASED). */
  pazarSatildi(no: number, alici: string): void { const t = new Date(); this.b.mesaj(`Item Sold : ${t.getHours()}h : ${t.getMinutes()}m Buyer: ${alici} Item: ${esyaBulSunucu(no).ad}`); }
  /** Satış penceresi hazırlanıyor ya da pazar açık: main.ts yürümeyi ve saldırıyı kapatmalı. */
  pazarMesgul(): boolean { return !!this.pazarNesnesi?.mesgul || !!this.alisTezgahi?.mesgul; }
  private async panoAc(): Promise<void> { if (!this.b.partiPanosu) { this.yok(); return; } (await this.panoKur()).ac(); }
  /** Sunucudan parti panosu listesi (liste isteği ya da kayıt/silme cevabından sonra). Pencere kapalıysa açılır (orijinal MsgRecv_RefreshData). */
  partiPanosuGoster(liste: PanoListesi): void {
    if (!this.b.partiPanosu) return;
    void this.panoKur().then((p) => { if (!p.acik) p.goster(); p.veri(liste); });
  }

  // ---------------------------------------------------------------- görev sayfası (re_el_page_quest)
  private gorevSayfa = 0; private gorevSecili = -1;
  private static readonly GOREV_SATIRI = 15;
  private static readonly GOREV_DURUMU: Record<number, string> = { 1: 'In progress', 2: 'Completed', 3: 'Complete it', 4: 'Finished' };
  /** Sayfa tekerleği ve satır seçimi: pencere açıldıkça Quest_Guide adlarıyla (oyuncunun ulusuna göre) gerçek görev durumları listelenir. */
  private gorevSayfasiKur(p: UiPencere): void {
    // `quest_rewards` (seçili görev ayrıntısı, "Reward of Winner") orijinal Quest sekmesinde görünmez; kök de daraltılır ki boş alan haritaya tıklamayı yutmasın
    this.gorevPenceresi = p; this.gorevTamGenislik = p.el.style.width; this.gorevAyrintiGoster(p, false);
    // Type, Zone ve Time sütunları kalktı (kullanıcı isteği; Type/Zone başlıkları dosyada ikisi de "Type"). Boşalan yere görev adı sütunu genişler, Status sağ kenara yaslanır;
    // sığmayan ad "…" ile kısalır (tamamı satırın üzerine gelince çıkar).
    p.gizleDesen(/^txt_quest_(type|zone|time)$/);
    const KAYMA = 180 + 66, kaydir = (e: HTMLElement, alan: 'left' | 'width') => { e.style[alan] = `${parseFloat(e.style[alan]) + KAYMA}px`; }; // 66: dosyada Status ile Time arası; Status eski Time'ın yerine geçer
    for (const y of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) {
      const t = y.textContent?.trim();
      if (t === 'Type' || t === 'Time') y.style.display = 'none'; else if (t === 'Status') kaydir(y, 'left');
    }
    for (const g of p.el.querySelectorAll<HTMLElement>('[data-id^="group_quest_"]')) {
      g.style.width = `${276 + 180}px`; // satır genişliği dosyada 276 ya da (Type/Zone'u da kapsayan satırlarda) 465
      for (const e of g.querySelectorAll<HTMLElement>('[data-id="txt_quest_status"]')) kaydir(e, 'left');
      for (const e of g.querySelectorAll<HTMLElement>('[data-id^="btn_selectquest"], [data-id^="btn_selectquest"] *')) kaydir(e, 'width');
      const ad = g.querySelector<HTMLElement>('[data-id="txt_quest_title"]'), durum = g.querySelector<HTMLElement>('[data-id="txt_quest_status"]');
      if (ad && durum) Object.assign(ad.style, { width: `${parseFloat(durum.style.left) - parseFloat(ad.style.left)}px`, display: 'block', whiteSpace: 'nowrap', textOverflow: 'ellipsis', lineHeight: '18px' }); // satırdan satıra değişen ad genişliği: durum sütununa kadar
    }
    p.el.addEventListener('wheel', (ev) => { ev.preventDefault(); this.gorevSayfa = Math.max(0, this.gorevSayfa + (ev.deltaY > 0 ? 1 : -1)); void this.gorevSayfasiDoldur(p); }, { passive: false });
    for (let i = 0; i < OyunArayuzu.GOREV_SATIRI; i++) p.tikla.set(`btn_selectquest${String(i).padStart(2, '0')}`, () => { this.gorevSecili = i; void this.gorevSayfasiDoldur(p); });
    p.tikla.set('btn_right', () => { this.gorevSayfa++; void this.gorevSayfasiDoldur(p); });
    p.tikla.set('btn_left', () => { this.gorevSayfa = Math.max(0, this.gorevSayfa - 1); void this.gorevSayfasiDoldur(p); });
  }
  private async gorevSayfasiDoldur(p: UiPencere): Promise<void> {
    const v = await diyalogVerisi(), ulus = Math.floor(this.b.oyuncu.sinif / 100), adi = (no: number) => v.rehber[v.gorev[`${ulus}:${no}`]] ?? '';
    const liste = (this.b.gorevler?.() ?? []).filter(([no, d]) => d !== 0 && adi(no)).sort((a, c) => (a[1] === 2 ? 1 : 0) - (c[1] === 2 ? 1 : 0) || a[0] - c[0]);
    const N = OyunArayuzu.GOREV_SATIRI, sayfaSayisi = Math.max(1, Math.ceil(liste.length / N));
    this.gorevSayfa = Math.min(this.gorevSayfa, sayfaSayisi - 1);
    for (let i = 0; i < N; i++) {
      const g = p.bul(`group_quest_${String(i).padStart(2, '0')}`)[0]; if (!g) continue;
      const s = liste[this.gorevSayfa * N + i];
      const yaz = (id: string, t: string) => { const e = g.querySelector<HTMLElement>(`[data-id="${id}"] span`); if (e) e.textContent = t; };
      yaz('txt_quest_title', s ? adi(s[0]) : ''); yaz('txt_quest_status', s ? OyunArayuzu.GOREV_DURUMU[s[1]] ?? String(s[1]) : ''); yaz('txt_quest_time', ''); yaz('txt_quest_type', ''); yaz('txt_quest_zone', '');
      g.style.outline = s && i === this.gorevSecili ? '1px solid #f0d48a' : '';
      p.bul(`btn_selectquest${String(i).padStart(2, '0')}`)[0]?.setAttribute('title', s ? adi(s[0]) : ''); // "…" ile kısalan adın tamamı
    }
    p.metin('text_page', this.gorevSayfa + 1);
    const secili = this.gorevSecili >= 0 ? liste[this.gorevSayfa * N + this.gorevSecili] : undefined;
    this.gorevSeciliNo = secili ? secili[0] : null;
    await this.gorevAyrintiCiz(p, secili ? adi(secili[0]) : '');
  }

  private gorevPenceresi: UiPencere | null = null; private gorevTamGenislik = ''; private gorevSeciliNo: number | null = null;
  private gorevSayaclari = new Map<number, number[]>();
  /** Sunucudan öldürme sayısı (WIZ_QUEST alt 9): görev no, o gruptaki sayı, grup 1–4. Görev sayfasında seçili görevse hemen yazılır. */
  gorevSayaci(gorevNo: number, sayi: number, grup = 1): void {
    const l = this.gorevSayaclari.get(gorevNo) ?? []; l[grup - 1] = sayi; this.gorevSayaclari.set(gorevNo, l);
    if (this.gorevSeciliNo === gorevNo && this.gorevPenceresi) void this.gorevSayfasiDoldur(this.gorevPenceresi);
  }
  /** Ayrıntı paneli (quest_rewards) kapalıyken pencere daraltılır: boş alan haritaya tıklamayı yutmasın. */
  private gorevAyrintiGoster(p: UiPencere, acik: boolean): void {
    const panel = p.bul('quest_rewards')[0]; if (!panel) return;
    p.goster('quest_rewards', acik); p.el.style.width = acik ? this.gorevTamGenislik : panel.style.left;
  }
  /** Seçili görevin av hedefi ve ödülleri; verisi yoksa panel kapalı kalır. */
  private async gorevAyrintiCiz(p: UiPencere, ad: string): Promise<void> {
    const no = this.gorevSeciliNo, a = no === null ? undefined : (await gorevAyrintilari())[String(no)];
    if (no !== this.gorevSeciliNo) return; // bu arada başka satır seçildi
    const oduller = [...(a?.oduller ?? []), ...(a?.exp ? [{ ad: 'Experience Points', adet: a.exp }] : []), ...(a?.np ? [{ ad: 'National Point', adet: a.np }] : []), ...(a?.coin ? [{ ad: 'Coin', adet: a.coin, simge: '/esya/noah.png' }] : [])];
    const hedefler = a?.hedefler ?? [];
    this.gorevAyrintiGoster(p, hedefler.length > 0 || oduller.length > 0);
    p.metin('text_quest_name', ad); p.metin('text_zone', '');
    const sayac = this.gorevSayaclari.get(no ?? -1) ?? [];
    p.goster('Hunt', hedefler.length > 0);
    p.metin('text_hunt_name', hedefler.map((h) => h.adlar[0] ?? '').join(', '));
    p.metin('text_hunt_count', hedefler.map((h) => `${Math.min(sayac[h.grup - 1] ?? 0, h.adet)} / ${h.adet}`).join(' · '));
    for (let i = 0; i < 4; i++) { // pencerede dört ödül satırı var
      const satir = p.bul(`Reward${i + 1}`)[0]; if (!satir) continue;
      const o = oduller[i]; satir.style.display = o ? '' : 'none'; if (!o) continue;
      const yaz = (id: string, t: string) => { const e = satir.querySelector<HTMLElement>(`[data-id="${id}"] span`); if (e) e.textContent = t; };
      yaz('str_name', o.ad); yaz('str_count', o.adet.toLocaleString('en-US'));
      const simge = satir.querySelector<HTMLElement>('[data-id="icon"]'); if (simge && o.simge) Object.assign(simge.style, { backgroundImage: `url(${o.simge})`, backgroundSize: ESYA_SIMGE, backgroundPosition: '0 0' });
    }
  }

  /** Oyun alanına (pencere dışına) tıklanınca: envanter, skill, karakter, mağaza, banka, diyalog ve bütün genel pencereler kapanır. */
  tumPencereleriKapat(): void {
    this.mastermindKapat();
    for (const a of [...this.acik]) this.ac(a, false);
    this.degisimPenceresi?.kapat();
    this.orsPencere?.kapat();
    this.pazarAlis?.kapat();
    if (this.magazaYeni?.acik) this.magazaYeni.kapat();
    if (this.diyalog?.acik) this.diyalog.kapat();
    this.isinlanma?.kapat();
    if (this.pano?.acik) this.pano.kapat();
    this.genel.hepsiniKapat();
  }
  npcPencereleriniKapat(): void {
    if (performance.now() - this.npcPencereAcilis < 400) return;
    this.mastermindKapat();
    this.degisimPenceresi?.kapat();
    this.orsPencere?.kapat();
    this.pazarAlis?.kapat();
    if (this.magazaYeni?.acik) this.magazaYeni.kapat();
    if (this.acik.has('depo')) this.ac('depo', false);
    if (this.diyalog?.acik) this.diyalog.kapat();
    this.isinlanma?.kapat();
  }
  private tamirModuDegistir(ac: boolean): void {
    this.tamirModu = ac; this.sonEnvanterImza = ''; this.b.ipucuGizle();
    document.body.classList.toggle('tamir-modu', ac);
  }
  /** Tamirci NPC diyaloğunda "I want to repair": envanter açılır, imleç çekiç olur; sağ tıkla tamir, Esc/X ile çıkış. */
  tamirBaslat(): void {
    this.npcPencereAcilis = performance.now(); this.diyalogKapat(); this.ac('envanter', true); this.tamirModuDegistir(true);
  }
  tamirModuAcikMi(): boolean { return this.tamirModu; }
  /** Parası yetmiyorsa istek gitmez, orijinal ileti yazılır (ItemRepairMgr.cpp; Texts_us 3801). */
  private tamirIste(k: YuvaKonumu): void {
    const e = k.tur === 'c' ? this.b.oyuncu.envanter[k.i] : this.b.oyuncu.ekipman[k.i];
    if (e && esyaTamirUcreti(e) > this.b.oyuncu.altin) { this.b.mesaj("You don't have enough money for the repair. "); return; }
    this.b.tamirEt?.(k);
  }
  /** Başka bir NPC penceresi/diyaloğu açılınca tamir ekranı kapanır (imleç eski haline döner). */
  private tamirModuKapat(): void { if (!this.tamirModu) return; this.tamirModuDegistir(false); this.ac('envanter', false); }
  /** Mağazayı açar (envanterle birlikte). Sayfalar: satış grubunun sayfaları. */
  magazaAc(npcAdi: string, sayfalar: EsyaTanimi[][]): void {
    this.npcPencereAcilis = performance.now(); this.tamirModuKapat();
    // Mağaza + envanter tek "Store" penceresi (magazaPenceresi.ts).
    this.ac('envanter', false);
    const tamirci = !!this.b.tamirmi?.();
    if (!this.magazaYeni) {
      void MagazaPenceresi.olustur({
        envanter: () => this.b.oyuncu.envanter, altin: () => this.b.oyuncu.altin, ucretsiz: () => this.b.oyuncu.gm && !!this.b.gmDukkani?.(), sekmeSayfalari: (s) => gmDukkaniSayfalari(s), satinAl: (e) => this.b.magazaSatinAl(e), sat: (y, adet) => this.b.magazaSat(y, adet), tamirEt: (k) => this.tamirIste(k),
        ipucu: (e, ev, s, t) => this.b.ipucuGoster(e, ev, s, t), ipucuGizle: () => this.b.ipucuGizle(), mesaj: (m) => this.b.mesaj(m),
        altBos: () => this.gorev.boyut[1] * this.gorevOlcegi() + 14, olcek: () => arayuzOlcegi(), kapandi: () => {},
      }, this.b.kok).then((m) => { this.magazaYeni = m; m.ac(npcAdi, sayfalar, tamirci); });
      return;
    }
    this.magazaYeni.ac(npcAdi, sayfalar, tamirci);
  }
  // ---------------------------------------------------------------- skill çubuğu
  private cubukKur(): void {
    if (!this.sinifBecerileri.length) { this.sekmeBeceriler[0] = [...this.beceriler]; this.sinifBecerileri = [...this.beceriler]; } // sunucusuz (yerel) mod: sınıf bilgisi gelmeden temel Warrior skill'leri
    const c = this.cubuk;
    c.gizleDesen(/^(btn_open|btn_close|img_front2|btn_lock|strpage[0-9])$/); // sayfa numarası görünmez; kilit ve yön düğmeleri aşağıda kendi simgeleriyle kurulur
    // Zemin resmi iki ok plakası çiziyor: ikincisi (kilit satırı) gizlenir, yerine gerçek kilit düğmesi görünür
    for (const e of c.el.querySelectorAll<HTMLElement>('.ui-t4')) if (e.style.top === '349px' && e.style.left === '2px') e.style.display = 'none';
    // Topun yanındaki sayfa numarası karesi (zemin resminin parçası) gizlenir
    for (const e of c.el.querySelectorAll<HTMLElement>('.ui-t4')) { const l = e.style.left, tp = e.style.top; if ((l === '36px' && tp === '13px') || (l === '14px' && tp === '2px') || (l === '33px' && tp === '10px') || (l === '11px' && tp === '1px')) e.style.display = 'none'; }
    for (const id of ['btn_up', 'btn_down']) for (const e of c.bul(id)) for (const dd of e.querySelectorAll<HTMLElement>('.ui-durum')) dd.style.opacity = '0'; // oklar zemin resminde çizili; düğme yalnızca tıklama alanı
    c.tikla.set('btn_up', () => this.cubukSayfaDegistir(-1)); c.tikla.set('btn_down', () => this.cubukSayfaDegistir(1));
    c.el.style.overflow = 'visible'; c.el.style.zIndex = '5'; c.el.style.pointerEvents = 'none';
    try { this.cubukDikey = localStorage.getItem('ke_skillcubugu_yon') !== 'yatay'; } catch { /* kayıt yok */ }
    try { this.cubukKilitli = localStorage.getItem('ke_skillcubugu_kilit') === '1'; } catch { /* kayıt yok */ }
    this.cubukDugmeleriKur();
    // Üstteki top: basılı tutup sürükleyince çubuk taşınır (kilitliyse taşınmaz); çift tıklama yönü (dikey/yatay) değiştirir
    for (const top of c.bul('btn_change')) {
      top.style.touchAction = 'none';
      top.addEventListener('pointerdown', (ev) => {
        if (this.cubukKilitli || ev.button !== 0) return;
        const r = c.el.getBoundingClientRect(); const dx = ev.clientX - r.left, dy = ev.clientY - r.top;
        top.setPointerCapture(ev.pointerId);
        void c.sinirKesinlestir();
        const tasi = (e2: PointerEvent) => { const [nx, ny] = c.ekranIcinde(e2.clientX - dx, e2.clientY - dy); c.el.style.left = `${nx}px`; c.el.style.top = `${ny}px`; }; // görünen çubuk dört kenara tam oturabilir; bırakılan yerde kalır (kenara geri sıçramaz)
        const bitir = () => { top.removeEventListener('pointermove', tasi); top.removeEventListener('pointerup', bitir); try { localStorage.setItem(this.cubukDikey ? 'ke_skillcubugu_konum_dikey' : 'ke_skillcubugu_konum_yatay', JSON.stringify([parseFloat(c.el.style.left), parseFloat(c.el.style.top)])); } catch { /* depolama kapalı */ } };
        top.addEventListener('pointermove', tasi); top.addEventListener('pointerup', bitir);
      });
    }
    for (const top of c.bul('btn_change')) top.addEventListener('contextmenu', (ev) => { ev.preventDefault(); this.cubukSifirla(); }); // sağ tık: konumu varsayılana al
    this.cubukKilitGoster();
    this.cubukYonUygula(); this.cubukSayfaDegistir(0);
    this.cubukYukle();
    for (const alan of this.cubukYuvalari()) {
      const i = this.cubukSira(alan);
      alan.classList.add('ke-cubuk-yuva'); // taşma kesilmez: 5 haneli adet yuvadan geniş (orijinal de kesmez)
      const bek = document.createElement('div');
      Object.assign(bek.style, { position: 'absolute', inset: '0', display: 'none', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }); // bekleme: yuvarlak (saat yönünde) süpürme, sayı yok
      bek.className = 'cubuk-bekleme'; alan.appendChild(bek);
      alan.addEventListener('click', () => this.cubukKullan(i));
      this.skillIpucuBagla(alan, () => this.cubukBeceri[this.cubukSayfa * 8 + i]);
      alan.addEventListener('contextmenu', (e) => { // sağ tık: yuvayı seç (yeşil çerçeve); seçiliyken hızlıca yine sağ tık: kullan
        e.preventDefault();
        const y = this.cubukSayfa * 8 + i, t = performance.now();
        if (this.cubukBeceri[y] == null) return;
        if (this.cubukSecili === y && t - this.cubukSagZamani < 600) { this.cubukSagZamani = 0; this.cubukKullan(i); } else { this.cubukSecili = y; this.cubukSagZamani = t; }
      });
      alan.draggable = false; // sürükleme fare olaylarıyla (skillSurukleKur)
    }
    // Kısayol: sağ tıkla seçili yuva, oyun dünyasında (3B sahne) çift sağ tıkla kullanılır; sağ tuşla kamera döndürme (5 px'ten fazla kayma) sayılmaz.
    let sagX = 0, sagY = 0, sonSag = 0;
    addEventListener('pointerdown', (e) => { if (e.button === 2) { sagX = e.clientX; sagY = e.clientY; } }, true);
    addEventListener('contextmenu', (e) => {
      if (!(e.target instanceof HTMLCanvasElement) || this.cubukSecili < 0) return;
      if (Math.hypot(e.clientX - sagX, e.clientY - sagY) > 5) { sonSag = 0; return; }
      const t = performance.now();
      if (t - sonSag >= 600) { sonSag = t; return; }
      sonSag = 0;
      const no = this.cubukBeceri[this.cubukSecili]; if (no != null) this.b.beceriKullan(no);
    });
    this.skillSurukleKur();
  }
  /**
   * Skill sürükle-bırak (fare olaylarıyla; tarayıcının HTML5 sürüklemesine bağlı değil): skill penceresinden çubuğa koy, çubukta iki yuvayı yer değiştir, çubuktan dışarı bırakınca çubuktan kaldır.
   */
  private skillSurukleKur(): void {
    type Yuva = { k: 'beceri' | 'cubuk'; i: number };
    const p = this.pencereler.beceri;
    yuvaSurukle<Yuva>(this.b.kok, {
      yuvaBul: (hedef) => {
        const el = hedef as HTMLElement | null; if (!el?.closest) return null;
        for (const a of this.cubukYuvalari()) if (a === el || a.contains(el)) return { k: 'cubuk', i: this.cubukSira(a) };
        for (let i = 0; i < this.beceriYuvaSayisi; i++) { const a = p.alan(String(i)); if (a && (a === el || a.contains(el))) return { k: 'beceri', i }; }
        return null;
      },
      kaynakEleman: (k) => {
        if (k.k === 'beceri') return this.beceriler[k.i] ? p.alan(String(k.i)) ?? null : null;
        const no = this.cubukBeceri[this.cubukSayfa * 8 + k.i]; if (no === null || no === undefined) return null;
        return this.cubukYuvalari().find((a) => this.cubukSira(a) === k.i && a.offsetWidth > 0) ?? null; // görünen gruptaki yuva (gizli yatay/dikey kopya 0x0 hayalet verirdi)
      },
      birak: (k, h) => {
        const kaynakNo = k.k === 'beceri' ? this.beceriler[k.i]?.no : this.cubukBeceri[this.cubukSayfa * 8 + k.i];
        if (kaynakNo === null || kaynakNo === undefined) return;
        if (h && h.k === 'cubuk') {
          const hedef = this.cubukSayfa * 8 + h.i;
          if (k.k === 'cubuk') { const ks = this.cubukSayfa * 8 + k.i; if (ks === hedef) return; const t = this.cubukBeceri[hedef]; this.cubukBeceri[hedef] = this.cubukBeceri[ks]; this.cubukBeceri[ks] = t; this.cubukKaydet(); }
          else this.cubugaKoy(kaynakNo, hedef);
        } else if (k.k === 'cubuk') { this.cubukBeceri[this.cubukSayfa * 8 + k.i] = null; this.cubukKaydet(); } // çubuk dışına bırakılan skill çubuktan kalkar
      },
    });
  }
  /** Skill'i çubuğun belirtilen yuvasına koyar; seviyesi yetmiyorsa koymaz. Koyduysa true. */
  private cubugaKoy(no: number, yuva: number): boolean {
    if (this.b.iksir?.(no)) { this.cubukBeceri[yuva] = no; this.cubukKaydet(); return true; } // iksir: seviye/pasif denetimi yok
    const b = this.beceriBul(no); if (!b) return false;
    if (this.pasifMi(no)) { this.b.mesaj(`${b.ad} pasif bir skill; skill çubuğuna konamaz.`); return false; }
    if (!this.beceriAcik(b)) { const agac = (b.sayfa ?? 0) % 10; this.b.mesaj(agac >= 5 && agac <= 8 ? `Required Skill Point : ${b.seviye}` : `Required Level : ${b.seviye}`); return false; }
    this.cubukBeceri[yuva] = no; this.cubukKaydet(); return true;
  }
  /** Skill penceresinde sağ tık: skill, çubukta (bu sayfadan başlayarak) ilk boş yuvaya konur. */
  private hizliKoy(no: number): void {
    const b = this.beceriBul(no); if (!b) return;
    if (this.pasifMi(no)) { this.b.mesaj(`${b.ad} pasif bir skill: kendiliğinden çalışır, skill çubuğuna konmaz.`); return; }
    for (let k = 0; k < 64; k++) { const y = (this.cubukSayfa * 8 + k) % 64; if (this.cubukBeceri[y] === null || this.cubukBeceri[y] === undefined) { this.cubugaKoy(no, y); return; } }
    this.b.mesaj('Skill çubuğu dolu.');
  }
  /** Çantadaki eşyanın çubuğa koyacağı numara: iksir, ya da sınıfın o eşyayı harcayan aynı adlı skill'i (Priest kitapları: Prayer of god's power / Cronos). */
  private esyaBecerisi(e: { no: number; sunucuNo?: number; ad: string }): number | null {
    const no = e.sunucuNo ?? e.no;
    return this.b.iksir?.(no)?.beceri ?? this.sinifBecerileri.find((x) => x.tuketim === no && x.ad === e.ad)?.no ?? null;
  }
  /** Envanterde sağ tık: çubuğa konabilen eşya (iksir, Priest kitabı) açık sayfanın ilk boş yuvasına konur (aynısı birden çok yuvaya konabilir); yer yoksa sessizce hiçbir şey olmaz. Eşya çubuk eşyasıysa true (giyme denenmez). */
  private cubugaEsyaKoy(i: number): boolean {
    const e = this.b.oyuncu.envanter[i], no = e ? this.esyaBecerisi(e) : null; if (no === null) return false;
    for (let k = 0; k < 8; k++) { const y = this.cubukSayfa * 8 + k; if (this.cubukBeceri[y] == null) { this.cubugaKoy(no, y); break; } }
    return true;
  }
  /** Skill'in oyuncu iskeletindeki animasyon numarası (tablo iSelfAnimID1). */
  /** Skill'in client tablosundaki adı (sunucu tablosunda adı boş olan skill'ler için). */
  beceriAdi(no: number): string | undefined { return this.beceriBul(no)?.ad; }
  beceriAnimNo(no: number): number | undefined { return this.beceriBul(no)?.anim; }
  /** Skill'in elde silah şartı sağlanmıyorsa ileti, sağlanıyorsa null (çubukta soluk gösterim ve kullanım engeli). */
  beceriSilahEngeli(no: number): string | null { const e = this.b.oyuncu.ekipman; return silahEngeli(this.beceriBul(no)?.silah, e[6]?.tip ?? 0, e[8]?.tip ?? 0); }
  beceriVurusAnim(no: number): number | undefined { return this.beceriBul(no)?.vurusAnim; }
  beceriKombo(no: number): number[] | undefined { return this.beceriBul(no)?.kombo; }
  /** Skill'in efekt numaraları (fx.tbl): kendinde ve hedefte oynayan. */
  beceriEfekt(no: number): { kendi: number | null; hedef: number | null; ucan: number | null; kendi2: number | null; parcaKendi: number; parcaHedef: number; aksiyonsuz: boolean; okSayisi?: number } { const b = this.beceriBul(no); return { kendi: b?.efektKendi ?? null, hedef: b?.efektHedef ?? null, ucan: b?.efektUcan ?? null, kendi2: b?.efektKendi2 ?? null, parcaKendi: b?.parcaKendi ?? -1, parcaHedef: b?.parcaHedef ?? -1, aksiyonsuz: (b?.anim ?? 0) < 0, okSayisi: b?.okSayisi }; }
  /** Çubuktaki 16 yuva: yatay 10..17, dikey 0..7 (orijinal arayüzde iki ayrı grup). */
  private cubukYuvalari(): HTMLElement[] {
    const yuva = (id: string) => this.cubuk.bul(id).filter((e) => e.classList.contains('ui-t9'));
    return [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [...yuva(String(10 + i)), ...yuva(String(i))]);
  }
  private cubukSira(alan: HTMLElement): number { const n = Number(alan.dataset.id); return n >= 10 ? n - 10 : n; }
  /** Kayıtlı konumu siler, çubuğu varsayılan yerine (dikey: ekranın soluna yapışık) koyar. */
  private cubukSifirla(): void {
    for (const k of ['ke_skillcubugu_konum_dikey', 'ke_skillcubugu_konum_yatay']) { try { localStorage.removeItem(k); } catch { /* depolama kapalı */ } }
    this.gorevYerlestir(); this.b.mesaj('Skill çubuğunun yeri sıfırlandı.');
  }
  private cubukYonUygula(): void {
    this.cubuk.goster('Hotkey_vertical', this.cubukDikey); this.cubuk.goster('Hotkey_Horizontal', !this.cubukDikey);
    this.cubuk.sinirTemizle(); // görünen grup değişti
    this.cubuk.el.style.height = this.cubukDikey ? '402px' : '70px';
  }
  private cubukSayfaDegistir(d: number): void { this.cubukSayfa = (this.cubukSayfa + d + 8) % 8; this.cubuk.metin('strpage0', this.cubukSayfa + 1); this.cubuk.metin('strpage1', this.cubukSayfa + 1); }
  private cubukKilitDugmeleri: HTMLElement[] = [];
  /** Kilit ve yön (dikey/yatay) düğmeleri: oyunun kendi simge sayfasından (knight1.dxt) çizilir; iki çubuk yönünde de görünür. */
  private cubukDugmeleriKur(): void {
    const yap = (x: number, y: number, u: number, hazirla: (e: HTMLElement) => void): HTMLElement => {
      const e = document.createElement('div');
      Object.assign(e.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: '41px', height: '12px', cursor: 'pointer', pointerEvents: 'auto', backgroundImage: `url(/arayuz/doku/${karusMu() ? 'byerotica_knight2' : 'knight1'}.png)`, backgroundSize: '512px 512px', backgroundPosition: `${-u}px -336px`, backgroundRepeat: 'no-repeat' }); // Karus dosyası aynı yerleşimli gri sayfayı kullanır
      hazirla(e); return e;
    };
    const gruplar: [string, number, number, number, number][] = [['Hotkey_vertical', 5, 353, 5, 369], ['Hotkey_Horizontal', 250, 64, 298, 64]];
    for (const [ad, kx, ky, yx, yy] of gruplar) {
      const g = this.cubuk.bul(ad)[0]; if (!g) continue;
      const kilit = yap(kx, ky, 191, (e) => e.addEventListener('click', () => { this.cubukKilitli = !this.cubukKilitli; try { localStorage.setItem('ke_skillcubugu_kilit', this.cubukKilitli ? '1' : '0'); } catch { /* depolama kapalı */ } this.cubukKilitGoster(); }));
      const yon = yap(yx, yy, 236, (e) => {
        e.title = 'Çubuğu dikey / yatay yap';
        // Oyunun kare (pencere) simgesi: knight1.dxt (221,420), üzerine gelince alttaki kare
        Object.assign(e.style, { width: '13px', height: '13px', backgroundPosition: '-221px -420px' });
        e.addEventListener('pointerenter', () => { e.style.backgroundPosition = '-221px -433px'; }); e.addEventListener('pointerleave', () => { e.style.backgroundPosition = '-221px -420px'; });
        e.addEventListener('click', () => { this.cubukDikey = !this.cubukDikey; try { localStorage.setItem('ke_skillcubugu_yon', this.cubukDikey ? 'dikey' : 'yatay'); } catch { /* depolama kapalı */ } this.cubukYonUygula(); this.cubuk.sinirTemizle(); this.gorevYerlestir(); void this.cubuk.sinirKesinles().then((tamam) => { if (tamam) this.gorevYerlestir(); }); });
      });
      g.append(kilit, yon); this.cubukKilitDugmeleri.push(kilit);
    }
  }
  private cubukKilitGoster(): void { for (const e of this.cubukKilitDugmeleri) { e.style.backgroundPositionY = `${-(this.cubukKilitli ? 360 : 336)}px`; e.title = this.cubukKilitli ? 'Kilitli: çubuk taşınamaz (açmak için tıkla)' : 'Kilit açık: çubuğu topundan sürükle (kilitlemek için tıkla)'; } }
  /** Sınıfın skill çubuğu kaydı (Warrior eski kayıt anahtarını kullanmaya devam eder). */
  private cubukEskiAnahtar(): string { return this.cubukSinif === 201 ? 'ke_skillcubugu' : `ke_skillcubugu_${this.cubukSinif}`; }
  /** Çubuk kaydı karakter adına ve sınıfa göre tutulur (aynı sınıftaki başka karakterle karışmaz). */
  private cubukAnahtari(): string { return `${this.cubukEskiAnahtar()}_${this.b.oyuncu.ad}`; }
  private cubukKaydet(): void { try { localStorage.setItem(this.cubukAnahtari(), JSON.stringify(this.cubukBeceri)); } catch { /* depolama kapalı */ } }
  private cubukYukle(): void {
    this.cubukBeceri = new Array(64).fill(null);
    try { const k = JSON.parse(localStorage.getItem(this.cubukAnahtari()) ?? localStorage.getItem(this.cubukEskiAnahtar()) ?? 'null'); /* karaktere özel kayıt yoksa eski sınıf kaydı */ if (Array.isArray(k)) this.cubukBeceri = k.slice(0, 64).map((x) => (typeof x === 'number' ? x : null)); while (this.cubukBeceri.length < 64) this.cubukBeceri.push(null); } catch { /* kayıt yok */ }
    // Kayıttaki skill'ler bu sınıfa ait olmalı; hiçbiri yoksa 1. seviyedeki temel skill'ler sırayla konur
    const gecerli = new Set(this.sinifBecerileri.filter((b) => !this.pasifMi(b.no)).map((b) => b.no)); // pasif skill'ler çubukta durmaz
    this.cubukBeceri = this.cubukBeceri.map((no) => (no !== null && (gecerli.has(no) || this.b.iksir?.(no)) ? no : null)); // iksir numarası (MAGIC) sınıf skill'i değildir ama çubukta kalır
    if (!this.cubukBeceri.some((x) => x !== null)) { const ilk = this.sekmeBeceriler[0].filter((b) => b.seviye <= 1).map((b) => b.no); this.cubukBeceri = [...ilk, ...new Array(64 - ilk.length).fill(null)].slice(0, 64); }
  }
  /** Oyuncunun sınıfı belli olunca (sunucudan ya da yerel): skill listesi ve çubuğu o sınıfa göre yenilenir. Sınıf kodu = ulus × 100 + meslek (105/106 Warrior, 107/108 Rogue, 109/110 Mage, 111/112 Priest). */
  sinifAyarla(sinif: number): void {
    const ulus = Math.floor(sinif / 100), m = sinif % 100, meslek = m <= 4 ? m : m <= 6 ? 1 : m <= 8 ? 2 : m <= 10 ? 3 : 4;
    document.body.classList.toggle('ulus-el', ulus === 2); // fare imleci: El Morad mavi, Karus kırmızı
    ulusKaydet(ulus); // sayfa yenilenince pencereler bu ulusla yüklenir
    const terfili = m >= 5 && m <= 12;
    // Sayfa kodu = sınıf kodu × 10 (201 → 2010 temel, 205 → 2050 novice temel, 206 → 2060 master temel); ağaçlar +5, +6, +7, +8
    const taban = terfili ? sinif * 10 : ulus * 1000 + meslek * 10;
    const sirala = (l: Beceri[]) => l.sort((a, c) => a.seviye - c.seviye || a.no - c.no);
    const temel = sirala(this.tumBeceriler.filter((b) => b.sayfa === taban)); // hepsi (pencere sayfalar): Priest'te 14 temel skill var
    // Kullanıcı kararı: Sprint bütün sınıfların temel skill'i. Büyücü/rahip sayfasında yok → ulusun Warrior Sprint'i (101002/201002; sunucu yaması herkes-sprint.patch)
    if (meslek >= 3) temel.unshift(...this.tumBeceriler.filter((b) => b.no === ulus * 100000 + 1002));
    this.sekmeBeceriler = [
      temel,
      ...(terfili ? [5, 6, 7, 8].map((k) => sirala(this.tumBeceriler.filter((b) => b.sayfa === taban + k))) : [[], [], [], []]),
    // no − 80000 de skill olan satır, asa skill'inin sunucudaki iç eşidir (SKILLPACKET: yavaşlatma paketi); pencerede gösterilmez (basınca "failed").
    ].map((l) => l.filter((b) => !this.tumBeceriler.some((x) => x.no === b.no - 80000)));
    this.sinifBecerileri = this.sekmeBeceriler.flat();
    this.beceriSekme = 0; this.beceriSayfa = 0; this.beceriListesiniYenile();
    this.beceriSekmeleriniKur(sinif);
    this.cubukSinif = sinif; this.seciliBeceri = 0; this.cubukYukle();
  }
  /** Skill'in hasar/etki bilgisi (sunucu tablolarından): yakın dövüş silah hasarının yüzdesi + sabit hasar, okçuluk yüzdesi, büyü hasarı/iyileştirme, alan skill'i hasarı. */
  private beceriHasarYazisi(no: number): string {
    const v = kurallar?.beceri[String(no)]; if (!v) return '';
    if (v.tip1) return `Hasar: silah hasarının %${v.tip1.vurus} kadarı${v.tip1.ekHasar ? ` + ${v.tip1.ekHasar}` : ''}`; // sunucunun değeri: Skill Editor değişikliği ipucuna yansır
    if (v.tip2v) return `Hasar: silah hasarının %${v.tip2v.hasar} kadarı (ok)`;
    if (v.tip3) {
      const t = v.tip3, parca: string[] = [];
      if (t.ilk < 0) parca.push(`Hasar: ${-t.ilk}`); else if (t.ilk > 0) parca.push(`İyileştirme: ${t.ilk}`);
      if (t.sureli < 0) parca.push(`${t.sure} sn boyunca saniyede ${-t.sureli} hasar`); else if (t.sureli > 0) parca.push(`${t.sure} sn boyunca saniyede ${t.sureli} iyileştirme`);
      return parca.join(' + ');
    }
    if (v.tip7) return v.tip7.hasar > 0 ? `Hasar: ${v.tip7.hasar} (alan ${v.tip7.yaricap} m)` : '';
    if (v.tip4) return `Süre: ${v.tip4.sure} sn`;
    return '';
  }
  private beceriSureYazisi(no: number): string {
    const v = kurallar?.beceri[String(no)]; if (!v) return '';
    const p: string[] = []; if (v.hazirlik) p.push(`Hazırlık ${(v.hazirlik / 10).toFixed(1)} sn`); if (v.yenidenKullanim) p.push(`Bekleme ${(v.yenidenKullanim * 0.09).toFixed(1)} sn`); if (v.menzil) p.push(`Menzil ${v.menzil} m`);
    return p.join(' · ');
  }
  /** Seçili sekme ve sayfaya göre penceredeki skill listesi. */
  private beceriListesiniYenile(): void {
    const tum = this.sekmeBeceriler[this.beceriSekme] ?? [];
    this.beceriSayfa = Math.max(0, Math.min(this.beceriSayfa, Math.max(0, Math.ceil(tum.length / this.beceriYuvaSayisi) - 1)));
    this.beceriler = tum.slice(this.beceriSayfa * this.beceriYuvaSayisi, (this.beceriSayfa + 1) * this.beceriYuvaSayisi);
    this.seciliBeceri = 0;
  }
  /** Terfi etmiş sınıfta sekme düğmeleri (Basic / 3 ağaç / Master), ağaç puanları ve + düğmeleri; sınıfa göre doğru düğme ve yazılar. */
  private beceriSekmeleriniKur(sinif: number): void {
    const p = this.pencereler.beceri, m = sinif % 100, terfili = m >= 5 && m <= 12, usta = terfili && m % 2 === 0;
    const grup = [1, 5, 6].includes(m) ? ['blade', 'berserker'] : [2, 7, 8].includes(m) ? ['ranger', 'hunter'] : [3, 9, 10].includes(m) ? ['mage', 'sorcerer'] : ['cleric', 'shaman'];
    p.gizleDesen(/^(btn_(mage|ranger|blade|cleric|reaper)\d|btn_[4-7]$|img_(sorcerer|hunter|berserker|shaman|reaper)_\d|string_[4-7]$)/);
    // "Master" yazısı: puan panelindeki yalnız ustada, sekme düğmesindeki herkeste
    const sekme = p.alan('btn_master');
    for (const e of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) if (e.textContent?.trim() === 'Master') e.style.display = usta || sekme?.contains(e) ? 'flex' : 'none'; // 'flex': yaziCiz'in ortalaması korunur
    // Master sekmesi herkese açık; usta olmayana kilitli pano (beceriCiz). Anahtar: ulus × 100 + meslek.
    this.ustaAnahtari = usta ? null : Math.floor(sinif / 100) * 100 + (grup[0] === 'blade' ? 1 : grup[0] === 'ranger' ? 2 : grup[0] === 'mage' ? 3 : 4);
    const adlar = ['btn_public', `btn_${grup[0]}0`, `btn_${grup[0]}1`, `btn_${grup[0]}2`, 'btn_master'];
    const sekmeRengi = () => { // seçili sekme: El Morad'da yazı pastel gri; Karus'ta düğme basılı, yazı beyaz
      adlar.forEach((id, i) => { if (karusMu()) p.dugmeBasili(id, i === this.beceriSekme); for (const e of p.bul(id)) for (const y of e.querySelectorAll<HTMLElement>('.ui-yazi')) statRengiUygulaRenk(y, i === this.beceriSekme ? sekmeRenkleri().secili : null); });
    };
    this.sekmeRengiUygula = sekmeRengi;
    const sec = (s: number) => { this.beceriSekme = s; this.beceriSayfa = 0; this.beceriListesiniYenile(); this.beceriCiz(); sekmeRengi(); };
    p.tikla.set('btn_public', () => sec(0));
    p.goster('btn_master'); p.tikla.set('btn_master', () => sec(4));
    for (const id of adlar) for (const e of p.bul(id)) e.querySelectorAll<HTMLElement>('.ui-yazi').forEach((y) => { if (/rgb\(69, 224, 252\)|#45e0fc/i.test(y.style.color)) { y.dataset.renk0 = '#f4ecd2'; y.style.color = '#f4ecd2'; } }); // sekme düğmelerinin mavi durum rengi açık krem
    sekmeRengi();
    if (!terfili) return;
    p.goster('btn_reset_skill'); p.tikla.set('btn_reset_skill', () => this.b.skillSifirla?.()); // yalnız terfili sınıfta: ağaç puanı ondan önce verilemez
    // Ağaç puanı paneli (Attack | Defence / Fervor | Master): hücreleri ince çizgiler ayırır (pencere kutusunun koordinatlarıyla; kök sol kenarı çıkarılır)
    const [kokSol, kokUst] = p.kokKutu; p.el.querySelectorAll('.ke-agac-cizgi').forEach((e) => e.remove());
    const K = karusMu(), dy = K ? 2 : 0; // Karus dosyasında satırlar biraz aşağıda, çizgiler gri
    const cizgi = (x: number, y: number, w: number, h: number) => { const e = document.createElement('div'); e.className = 'ke-agac-cizgi'; Object.assign(e.style, { position: 'absolute', left: `${x - kokSol}px`, top: `${y + dy - kokUst}px`, width: `${w}px`, height: `${h}px`, background: K ? 'rgba(153,136,136,.95)' : 'rgba(143,97,40,.95)', boxShadow: '0 0 0 1px rgba(0,0,0,.45)', pointerEvents: 'none', zIndex: '1' }); p.el.appendChild(e); };
    // Üst kenar ve yan kenarlar pencere resminde zaten altın çerçevedir (çift çizgi olmasın): yalnız iç ayırıcılar ve alt kenar eklenir.
    cizgi(4, 122, 355, 1); cizgi(4, 142, 355, 1); // yatay: iki satır arası, panelin altı
    cizgi(181, 103, 1, 39); // dikey: iki sütun arası
    cizgi(3, 103, 1, 39); cizgi(360, 103, 1, 39); // sol ve sağ kenar (resimde yalnız üst kenar çerçevelidir)
    for (let t = 0; t < 3; t++) {
      p.goster(`btn_${grup[0]}${t}`); p.goster(`img_${grup[1]}_${t}`); p.goster(`string_${4 + t}`); p.goster(`btn_${4 + t}`);
      p.tikla.set(`btn_${grup[0]}${t}`, () => sec(t + 1));
      p.tikla.set(`btn_${4 + t}`, () => this.b.skillPuaniVer?.(5 + t));
    }
    sekmeRengi();
    if (usta) { p.goster('string_7'); p.goster('btn_7'); p.tikla.set('btn_7', () => this.b.skillPuaniVer?.(8)); }
  }
  private cubukKullan(i: number): void { const no = this.cubukBeceri[this.cubukSayfa * 8 + i]; if (no !== null && no !== undefined) this.b.beceriKullan(no); }
  private cubukCiz(): void {
    const o = this.b.oyuncu, simdi = performance.now() / 1000;
    for (const alan of this.cubukYuvalari()) {
      const i = this.cubukSira(alan);
      const no = this.cubukBeceri[this.cubukSayfa * 8 + i], b = this.sinifBecerileri.find((x) => x.no === no);
      const ik = !b && no ? this.b.iksir?.(no) ?? null : null;
      // Orijinal DisplayCountStr: harcanan eşyası olan yuvada (iksir, ok, taş…) envanterdeki toplam adet; premium iksirde (tür 255) kalan kullanım hakkı
      const harcanan = ik?.esya ?? b?.tuketim;
      const adet = harcanan ? o.envanter.reduce((t, e) => (e && (e.sunucuNo ?? e.no) === harcanan ? t + (iksirEsya.get(harcanan)?.esyaTuru === 255 ? e.suru ?? 0 : e.adet ?? 1) : t), 0) : null;
      const yok = adet === 0, adetYazi = adet === null ? '' : String(adet);
      if (alan.dataset.adet !== adetYazi) alan.dataset.adet = adetYazi; // yazı sol altta: stil.css .ui-t9[data-adet]
      const silahsiz = !!b && this.beceriSilahEngeli(b.no) !== null;
      const imza = `${no}|${b && this.beceriAcik(b)}|${b ? o.skillPuanlari[(b.sayfa ?? 0) % 10] : 0}|${yok}|${silahsiz}`;
      if (alan.dataset.imza !== imza) {
        alan.dataset.imza = imza;
        alan.style.backgroundImage = b?.simge ? `url(/beceri/${b.simge})` : ik?.simge ? `url(${ik.simge})` : '';
        alan.style.backgroundSize = ik ? ESYA_SIMGE : '100% 100%'; alan.style.backgroundPosition = '0 0'; // eşya simgesi dokusunun yalnız sol-üst kısmı dolu (envanterle aynı ölçek)
        alan.style.opacity = (b && o.seviye < b.seviye) || silahsiz || yok ? '0.45' : '1'; // silah şartı sağlanmıyorsa ya da harcanan eşya çantada kalmadıysa soluk (orijinal UpdateDisableCheck)
        alan.removeAttribute('title');
      }
      alan.style.boxShadow = no && this.cubukSecili === this.cubukSayfa * 8 + i ? 'inset 0 0 0 2px #3dff3d' : '';
      const kalan = no ? o.beklemeSonu(no) - simdi : 0;
      const bek = alan.querySelector<HTMLElement>('.cubuk-bekleme');
      if (bek) {
        const goster = kalan > 0; bek.style.display = goster ? 'flex' : 'none';
        if (goster) { // yeni bekleme başladıysa toplam süre kaydedilir; geçen oran kadar açı açılır (12 yönünden saat yönünde)
          const onceki = Number(bek.dataset.toplam ?? 0), sonKalan = Number(bek.dataset.kalan ?? 0);
          const toplam = kalan > sonKalan + 0.3 || !onceki ? kalan : onceki; bek.dataset.toplam = String(toplam); bek.dataset.kalan = String(kalan);
          const aci = Math.max(0, Math.min(1, 1 - kalan / toplam)) * 360;
          bek.style.background = `conic-gradient(from 0deg, rgba(0,0,0,0) 0deg ${aci}deg, rgba(222,120,120,0.55) ${aci}deg 360deg)`; // pastel kırmızı (kullanıcı isteği)
        } else { bek.dataset.toplam = '0'; bek.dataset.kalan = '0'; }
      }
    }
  }

  // ---------------------------------------------------------------- aktif buff göstergesi (Sprint, Swift, Gain…)
  /**
   * Etkin buff'ların simgeleri (şeffaf, çerçevesiz). Her simgenin üzerinde skill çubuğundaki bekleme animasyonuyla aynı daire vardır, ama SAAT YÖNÜNÜN TERSİNE açılır:
   * geçen süre kadar koyu bir dilim 12 yönünden başlayıp sola doğru büyür; süre bitince simge kaybolur.
   */
  private buffSeridi: HTMLElement | null = null;
  private buffImza = ''; private buffKap: HTMLElement | null = null;
  private buffleriCiz(): void {
    if (!this.buffSeridi) {
      // Dış kap: solda süslü sürükleme tutacağı (sol tıkla tutup istenen yere bırakılır, konum hatırlanır) + simge şeridi.
      const kap = this.buffKap = document.createElement('div');
      // Varsayılan yer: ekranın SAĞ ÜST köşesi. Sürüklenip bırakılırsa konum (sol-üst) hatırlanır; sağ tık varsayılana döndürür.
      let konum: { x: number; y: number } | null = null;
      try { const k = JSON.parse(localStorage.getItem('ke.buffKonum2') ?? 'null') as { x: number; y: number } | null; if (k && Number.isFinite(k.x) && Number.isFinite(k.y)) konum = k; } catch { /* kayıt yok */ }
      Object.assign(kap.style, { position: 'fixed', display: 'none', gap: '3px', alignItems: 'stretch', zIndex: '9', pointerEvents: 'none' });
      if (konum) { kap.style.left = konum.x + 'px'; kap.style.top = konum.y + 'px'; kap.style.right = 'auto'; } else { kap.style.right = '10px'; kap.style.top = '10px'; }
      const tutac = document.createElement('div'); tutac.title = 'Taşımak için sürükle';
      Object.assign(tutac.style, { width: '16px', minHeight: '34px', cursor: 'grab', pointerEvents: 'auto', background: 'linear-gradient(90deg,#222,#555 50%,#222)', boxShadow: '0 1px 3px #000a', position: 'relative' });
      const im = new Image(); im.onload = () => { // oyunun UI dokusundan süslü şerit başı: dikey olarak yinelenir
        const c = document.createElement('canvas'); c.width = 14; c.height = 32; c.getContext('2d')!.drawImage(im, 4, 429, 14, 32, 0, 0, 14, 32);
        Object.assign(tutac.style, { backgroundImage: 'url(' + c.toDataURL('image/png') + ')', backgroundRepeat: 'repeat-y', backgroundPosition: 'center top' });
      }; im.src = '/arayuz/doku/ui_quest.png';
      tutac.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); tutac.setPointerCapture(e.pointerId); tutac.style.cursor = 'grabbing';
        kap.style.left = kap.offsetLeft + 'px'; kap.style.right = 'auto'; // sağa yaslı varsayılan konumdan sol-üst konuma geç
        const dx = e.clientX - kap.offsetLeft, dy = e.clientY - kap.offsetTop;
        const tasi = (ev: PointerEvent) => { kap.style.left = Math.max(0, Math.min(innerWidth - kap.offsetWidth, ev.clientX - dx)) + 'px'; kap.style.top = Math.max(0, Math.min(innerHeight - kap.offsetHeight, ev.clientY - dy)) + 'px'; };
        const birak = () => { tutac.style.cursor = 'grab'; tutac.removeEventListener('pointermove', tasi); tutac.removeEventListener('pointerup', birak);
          try { localStorage.setItem('ke.buffKonum2', JSON.stringify({ x: kap.offsetLeft, y: kap.offsetTop })); } catch { /* depolama kapalı */ } };
        tutac.addEventListener('pointermove', tasi); tutac.addEventListener('pointerup', birak);
      });
      tutac.addEventListener('pointerdown', (e) => e.stopPropagation()); // oyun alanına tıklama geçmesin
      tutac.addEventListener('contextmenu', (e) => { e.preventDefault(); try { localStorage.removeItem('ke.buffKonum2'); } catch { /* depolama kapalı */ } kap.style.left = 'auto'; kap.style.right = '10px'; kap.style.top = '10px'; });
      this.buffSeridi = document.createElement('div');
      Object.assign(this.buffSeridi.style, { display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: `${Math.round(360 * arayuzOlcegi())}px`, pointerEvents: 'none' });
      kap.appendChild(tutac); kap.appendChild(this.buffSeridi); this.b.kok.appendChild(kap);
    }
    const o = this.b.oyuncu, simdi = performance.now() / 1000, liste = o.buflar.filter((x) => x.bitis > simdi && x.sure);
    const imza = liste.map((x) => x.no).join(',');
    if (this.buffKap) this.buffKap.style.display = liste.length ? 'flex' : 'none';
    if (this.buffKap && liste.length && this.buffKap.style.right === 'auto') { // sürüklenmiş konum: ekran küçülünce ya da şerit genişleyince dışarı taşmasın
      this.buffKap.style.left = Math.max(0, Math.min(innerWidth - this.buffKap.offsetWidth, this.buffKap.offsetLeft)) + 'px';
      this.buffKap.style.top = Math.max(0, Math.min(innerHeight - this.buffKap.offsetHeight, this.buffKap.offsetTop)) + 'px';
    }
    const boyut = Math.round(34 * arayuzOlcegi()); // simge boyutu: arayüz ölçeğiyle büyür
    if (imza !== this.buffImza) {
      this.buffImza = imza; this.buffSeridi.replaceChildren();
      for (const x of liste) {
        const b = this.beceriBul(x.no), kutu = document.createElement('div'); kutu.dataset.no = String(x.no);
        const iksirSimge = b ? undefined : this.b.iksir?.(x.no)?.simge; // süreli iyileştirme iksiri: eşyanın simgesi
        Object.assign(kutu.style, { position: 'relative', width: `${boyut}px`, height: `${boyut}px`, opacity: '0.9', borderRadius: '4px', overflow: 'hidden', backgroundImage: b?.simge ? `url(/beceri/${b.simge})` : iksirSimge ? `url(${iksirSimge})` : '', backgroundSize: iksirSimge ? ESYA_SIMGE : '100% 100%', backgroundColor: b?.simge || iksirSimge ? '' : 'rgba(143,214,230,.35)' });
        const kaplama = document.createElement('div'); kaplama.className = 'buff-kaplama';
        Object.assign(kaplama.style, { position: 'absolute', inset: '0', transform: 'scaleX(-1)' }); // aynalı: saat yönünün tersine açılır
        kutu.appendChild(kaplama); this.buffSeridi.appendChild(kutu);
      }
    }
    for (const kutu of Array.from(this.buffSeridi.children) as HTMLElement[]) {
      const x = liste.find((y) => String(y.no) === kutu.dataset.no); if (!x) continue;
      const toplam = x.sure ?? 1, gecen = Math.max(0, Math.min(1, 1 - (x.bitis - simdi) / toplam)) * 360;
      (kutu.firstElementChild as HTMLElement).style.background = `conic-gradient(from 0deg, rgba(0,0,0,0.62) 0deg ${gecen}deg, rgba(0,0,0,0) ${gecen}deg 360deg)`;
    }
  }

  // ---------------------------------------------------------------- skill ipucu (üzerine gelince ad, açıklama, hasar, MP, süreler)
  private skillIpucu: HTMLElement | null = null;
  private skillIpucuBagla(alan: HTMLElement, no: () => number | null | undefined): void {
    alan.addEventListener('mouseenter', (ev) => {
      const n = no(); const b = n ? this.beceriBul(n) : undefined; if (!b) return;
      if (!this.skillIpucu) { this.skillIpucu = document.createElement('div'); this.skillIpucu.className = 'ipucu'; Object.assign(this.skillIpucu.style, { position: 'fixed', color: '#f4ecd2', textAlign: 'center' }); document.body.appendChild(this.skillIpucu); } // eşya ipucunun kutusu
      const satir = (t: string, renk = '#f4ecd2') => (t ? `<div style="color:${renk}">${t.replace(/</g, '&lt;')}</div>` : '');
      const pasif = this.pasifMi(b.no), gerekli = kurallar?.beceri[String(b.no)]?.gerekliEsya;
      this.skillIpucu.innerHTML = satir(b.ad, '#ffe9a8') + satir(b.aciklama, '#d8d0b8') + satir(this.beceriHasarYazisi(b.no), '#ffd98a') + satir(pasif ? 'Pasif skill' : `MP ${kurallar?.beceri[String(b.no)]?.msp ?? b.msp}`) + satir(this.beceriSureYazisi(b.no), '#bfc6cc') + satir(gerekli ? `Gerekli eşya: ${gerekli}` : '', '#ffb454');
      this.skillIpucu.style.display = ''; this.skillIpucuKonumla(ev);
    });
    alan.addEventListener('mousemove', (ev) => this.skillIpucuKonumla(ev));
    alan.addEventListener('mouseleave', () => { if (this.skillIpucu) this.skillIpucu.style.display = 'none'; });
  }
  private skillIpucuKonumla(ev: MouseEvent): void {
    const k = this.skillIpucu; if (!k) return;
    const w = k.offsetWidth, h = k.offsetHeight;
    k.style.left = `${Math.max(4, Math.min(innerWidth - w - 4, ev.clientX + 16))}px`; k.style.top = `${Math.max(4, Math.min(innerHeight - h - 4, ev.clientY + 16))}px`;
  }

  // ---------------------------------------------------------------- sohbet ve bilgi (hasar) pencereleri
  /** Sohbet sekmesi (Normal/Private/Shout/Party/Clan düğmeleri): yazılan mesajın türünü belirler. */
  private sohbetModu = 'normal';
  /** Son özel mesaj yazılan oyuncu: Private sekmesi seçiliyken düz yazı ona gider (orijinal N3_CHAT_PRIVATE). */
  private ozelAd: string | null = null;
  ozelHedefAyarla(ad: string): void { this.ozelAd = ad; }
  private sohbetKur(): void {
    const p = this.sohbet;
    for (const [kimlik, mod] of [['btn_normal', 'normal'], ['btn_private', 'private'], ['btn_shout', 'shout'], ['btn_party_force', 'party'], ['btn_clan', 'clan']] as const) p.tikla.set(kimlik, () => {
      if (kimlik === 'btn_private' && !this.ozelAd) { this.b.mesaj('Özel mesaj için önce bir kez "/ad mesaj" (ya da "@ad mesaj") yaz.'); return; }
      this.sohbetModu = mod; this.sohbetSekmeleriGoster();
    });
    p.tikla.set('btn_union', () => this.yok()); // Ally: klan ittifakı henüz yok (sessiz kalmasın)
    this.sohbetSekmeleriGoster();
    // Shout: mana harcar; ipucu güncel bedeli gösterir (orijinal: sunucu azami mana'nın bir bölümünü düşer, mesaj geniş bir alana yayılır)
    for (const e of p.bul('btn_shout')) e.addEventListener('pointerenter', () => { e.title = `Shout (ya da mesaja ! ile başla): ${shoutManaBedeli(this.b.oyuncu.enCokMana)} MP harcar. Geniş bir alandan duyulur.`; });
    p.tikla.set('btn_off', () => this.katla('sohbet', true)); // katlama düğmesi: pencere küçük sekmeye iner (orijinal el_chat_small)
    p.gizleDesen(/^(btn_check_|text_notice_title)/);
    const sohbetAlani = p.alan('text0');
    if (sohbetAlani) { this.sohbetListe = new MesajListesi(sohbetAlani, p.alan('scroll'), { yaziPx: MESAJ_YAZI_PX, satirPx: 18 }); this.sohbetListe.kanalAc('sohbet'); }
    for (const el of p.el.querySelectorAll<HTMLElement>('.ui-yazi span')) if (el.textContent === 'Knights') el.textContent = 'Clan'; // oyundaki sekme adı
    const e = p.alan('edit0');
    if (e) {
      const g = document.createElement('input');
      g.type = 'text'; g.maxLength = 120; g.spellcheck = false; g.autocomplete = 'off';
      Object.assign(g.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', background: 'transparent', border: '0', outline: '0', color: '#fff', font: '11px Verdana, sans-serif', padding: '0 6px', pointerEvents: 'auto' });
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          const m = g.value.trim(); g.value = '';
          if (m) this.sohbetGonderYazi(m);
          g.blur();
        } else if (ev.key === 'Escape') { g.value = ''; g.blur(); }
        ev.stopPropagation();
      });
      g.addEventListener('keyup', (ev) => ev.stopPropagation());
      g.addEventListener('pointerdown', (ev) => ev.stopPropagation());
      e.appendChild(g); this.sohbetGiris = g;
    }
    // Üst ortada sabit yazı (kullanıcı isteği). Mesaj alanı 21 px aşağıda başladığı için hiçbir satırı örtmez; Verdana'da 500 ince kaldığından hafif kontur
    const sabit = document.createElement('div'); sabit.className = 'sohbet-sabit'; sabit.textContent = 'atakum';
    Object.assign(sabit.style, { position: 'absolute', left: '0', width: '100%', top: '2px', textAlign: 'center', font: '500 13px/17px Verdana, sans-serif', color: '#ffe135', webkitTextStroke: '0.3px', textShadow: '1px 1px 2px #000', pointerEvents: 'none' });
    p.el.appendChild(sabit);
  }

  private static readonly SOHBET_SEKME_KIMLIGI = { normal: 'btn_normal', private: 'btn_private', shout: 'btn_shout', party: 'btn_party_force', clan: 'btn_clan' } as const;
  /** Seçili sohbet sekmesi orijinaldeki gibi "basılı" görünür (UIChat::ChangeChattingMode). */
  private sohbetSekmeleriGoster(): void {
    for (const [mod, id] of Object.entries(OyunArayuzu.SOHBET_SEKME_KIMLIGI)) this.sohbet.dugmeBasili(id, mod === this.sohbetModu);
  }
  /**
   * Yazılan sohbet satırını gönderir. Orijinal ön ekler seçili sekmeyi geçersiz kılar: `!` Shout, `#` parti, `$` klan.
   * Shout mana harcar: yeterli mana yoksa (azami mana / SHOUT_MANA_BOLEN) mesaj gönderilmez ve oyuncuya söylenir.
   */
  private sohbetGonderYazi(ham: string): void {
    const at = /^@(\S+)\s+(.+)$/.exec(ham); // orijinal özel mesaj yazımı: @ad mesaj
    let mod = this.sohbetModu, m = at ? `/private ${at[1]} ${at[2]}` : ham;
    const onEk = ham.length > 1 ? SOHBET_ON_EKLERI[ham[0]] : undefined;
    if (onEk) { mod = onEk; m = ham.slice(1).trim(); }
    if (!m || m === '/') return; // yalnız "/" (PM'den kalan) genel sohbete gitmesin
    if (mod === 'private') { mod = 'normal'; if (m[0] !== '/' && this.ozelAd) m = `/private ${this.ozelAd} ${m}`; } // komutlar (/town vb.) olduğu gibi geçer
    if (mod === 'shout' && m[0] !== '/') {
      const o = this.b.oyuncu;
      if (o.mana < shoutManaBedeli(o.enCokMana)) { this.b.mesaj(`Bağırmak için MP yetmiyor (${shoutManaBedeli(o.enCokMana)} MP gerekiyor).`); return; }
    }
    if (!this.b.sohbetGonder?.(mod, m)) this.sohbetYaz(`[${{ normal: 'Normal', shout: 'Shout', party: 'Party', clan: 'Clan' }[mod] ?? 'Normal'}] ${this.b.oyuncu.ad}: ${m}`, '#ffffff');
  }

  // ---------------------------------------------------------------- katlama (orijinal CUIMessageWnd / CUIChat + *Wnd2)
  /**
   * Katlama düğmesi pencereyi küçük sürümüne (el_chat_small / el_msgoutput_small: yalnız başlık sekmesi) indirir; küçüğün açma düğmesi geri açar.
   * Orijinal (CommandToggleUIChat / ToggleUIMsgWnd): ikisi birbirinin yerine görünür; küçük pencere açık pencerenin sol-alt köşesine oturur.
   */
  private sohbetKucuk!: UiPencere; private bilgiKucuk!: UiPencere;
  private katli = { sohbet: false, bilgi: false };
  private katla(ad: 'sohbet' | 'bilgi', katli: boolean): void {
    const tam = ad === 'sohbet' ? this.sohbet : this.bilgi, kucuk = ad === 'sohbet' ? this.sohbetKucuk : this.bilgiKucuk;
    this.katli[ad] = katli;
    if (katli) this.katliKonumla(tam, kucuk);
    tam.el.style.display = katli ? 'none' : ''; kucuk.el.style.display = katli ? '' : 'none';
    if (katli && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
  }
  private katliKonumla(tam: UiPencere, kucuk: UiPencere): void {
    const o = tam.olcek || 1; kucuk.olcekAyarla(o); kucuk.sinirTemizle();
    const [l, , , b] = tam.sinir(), [kl, , , kb] = kucuk.sinir();
    kucuk.el.style.left = `${(parseFloat(tam.el.style.left) || 0) + l * o - kl * o}px`;
    kucuk.el.style.top = `${(parseFloat(tam.el.style.top) || 0) + b * o - kb * o}px`;
  }
  private katliKonumlariniYenile(): void {
    if (this.katli.sohbet) this.katliKonumla(this.sohbet, this.sohbetKucuk);
    if (this.katli.bilgi) this.katliKonumla(this.bilgi, this.bilgiKucuk);
  }

  private bilgiKur(): void {
    const p = this.bilgi;
    p.tikla.set('btn_off', () => this.katla('bilgi', true)); // katlama düğmesi: pencere küçük "Information" sekmesine iner
    const alan = p.alan('text_message');
    if (alan) {
      const l = this.bilgiListe = new MesajListesi(alan, p.alan('scroll'), { yaziPx: MESAJ_YAZI_PX, satirPx: 15 });
      for (const k of ['bilgi', 'tuccar', 'duyuru']) l.kanalAc(k);
      this.bilgiSekmeleriKur(p, l);
    }
    p.el.style.zIndex = '1'; this.sohbet.el.style.zIndex = '1'; // pencerelerin (z ≥ 11) altında kalsın
  }

  /**
   * Bilgi penceresinin alt sekmeleri: Information (hasar/ganimet/sistem; varsayılan) ve bizim eklediğimiz Merchant Chat (tüccar sohbeti) ile Recent Notices (son duyurular).
   * Seçili sekme "basılı" resimle kalır. Information yazısına ya da seçili sekmeye yeniden basmak Information'a döner.
   */
  private bilgiSekmeleriKur(p: UiPencere, l: MesajListesi): void {
    const sekmeler: [string, string][] = [['btn_Merchant', 'tuccar'], ['btn_notice', 'duyuru']];
    let simdiki = 'bilgi';
    const sec = (k: string) => { simdiki = k; l.sec(k); for (const [id, ad] of sekmeler) p.dugmeBasili(id, ad === k); };
    for (const [id, k] of sekmeler) p.tikla.set(id, () => sec(simdiki === k ? 'bilgi' : k));
    // Information etiketine tıklayınca varsayılan sekmeye dönülür. Üstünde taşıma tutamağı olduğu için tıklama konumundan anlaşılır.
    const etiket = Array.from(p.el.querySelectorAll<HTMLElement>('.ui-yazi')).find((e) => e.textContent === 'Information');
    p.el.addEventListener('click', (e) => {
      const r = etiket?.getBoundingClientRect();
      if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) sec('bilgi');
    });
  }

  /** Sohbet penceresine satır ekler. */
  sohbetYaz(metin: string, renk = '#ffffff'): void { this.sohbetListe?.ekle('sohbet', metin, renk); }
  /** Bilgi (hasar, ganimet, sistem) penceresine satır ekler (Information sekmesi). */
  bilgiMesaji(metin: string, tur: MesajTuru = 'bilgi'): void {
    const renk = { hasar: '#ff3b3b', iyilesme: '#6565ff', saldiri: '#00ffff', beceri: '#ffff00', bilgi: '#ffffff', exp: '#ffff00', odul: '#ffd76b', ganimet: '#9b9bff', ulus: '#a2a0c8', sistem: '#8fd0ff' }[tur]; // odul ve sistem dışındakiler orijinal MsgOutput renkleri
    const uyari = tur === 'bilgi' || tur === 'sistem' || tur === 'ganimet' ? uyariRengi(metin) : null; // öbür türler (ör. beceri: sarı) orijinal rengini korur
    this.bilgiListe?.ekle('bilgi', metin, uyari ?? renk);
  }
  /** Bilgi penceresinin Merchant Chat sekmesine tüccar (özel dükkân) sohbeti ekler. */
  tuccarSohbetiYaz(metin: string, renk = '#ffe9a8'): void { this.bilgiListe?.ekle('tuccar', metin, renk); }
  /** Bilgi penceresinin Recent Notices sekmesine sunucu duyurusu ekler. */
  duyuruYaz(metin: string, renk = '#ffe066'): void { this.bilgiListe?.ekle('duyuru', metin, renk); }

  // ---------------------------------------------------------------- HP çubuğu
  private hpbarKur(): void {
    const p = this.hpbar;
    p.gizleDesen(/^(img_mail|img_Reporter|progress_Rexp|progress_Sexp|progress_HP_slow|progress_HP_drop|progress_HP_lasting|text_level_id|str_exp)/);
    p.metin('text_Nick', 'kingces');
  }

  /** Can çubuğu rengi: zehirliyken mor, hastayken yeşil (sunucu User.cpp SendUserStatusUpdate; dokular progress_HP_drop / _slow). */
  canRengi(renk: 'normal' | 'zehir' | 'hastalik'): void {
    const id = { normal: 'progress_HP', zehir: 'progress_HP_drop', hastalik: 'progress_HP_slow' }[renk];
    this.hpbar.gizleDesen(/^progress_HP(_drop|_slow)?$/);
    this.hpbar.gizleDesen(new RegExp(`^${id}$`), false);
  }

  // ---------------------------------------------------------------- görev çubuğu
  private gorevKur(): void {
    const g = this.gorev;
    g.gizleDesen(/^(base_menu|base_TaskBar|btn_option[12]|btn_uishow|btn_change|btn_close|btn_disband|btn_rank|img_backboard|btn_seed|btn_powerup|btn_question|btn_menu)/);
    g.tikla.set('btn_inventory', () => this.degistir('envanter'));
    g.tikla.set('btn_character', () => this.degistir('durum'));
    g.tikla.set('btn_skill', () => this.degistir('beceri'));
    g.tikla.set('btn_camera', () => this.b.kamera.arkayaDon());
    for (const [id, pencere] of Object.entries(GOREV_PENCERELERI)) g.tikla.set(id, () => { void this.genel.degistir(pencere); });
    // Sağ bölüm (kullanıcı sırası): Trade · Party · Command · Exit, hepsi orijinal yerinde; Party, Invite düğmesinin yazısı değişmiş hâlidir
    for (const el of g.bul('btn_invite')) for (const s of el.querySelectorAll('span')) if (s.textContent?.trim() === 'Invite') s.textContent = 'Party';
    g.tikla.set('btn_invite', () => this.partiDugmesi());
    g.tikla.set('btn_trade', () => (this.b.takas ? this.b.takas.iste() : this.yok()));
    // Her çift aynı yerde durur; durumun simgesi gösterilir (guncelle → simgeleriUygula).
    for (const id of ['btn_stand', 'btn_sit']) g.tikla.set(id, () => this.b.otur());
    for (const id of ['btn_run', 'btn_walk']) g.tikla.set(id, () => this.b.yuruKos());
    this.simgeler = null; this.simgeleriUygula();
  }

  /** Alt çubuktaki Party: partide olmayan seçili oyuncuyu davet eder; hedef yoksa (ya da üye seçiliyse) partideyken parti penceresini açıp kapatır. */
  private partiDugmesi(): void {
    const hedef = this.b.seciliOyuncu?.() ?? null, uyeler = this.b.parti?.().uyeler ?? [];
    if (hedef !== null && !uyeler.some((u) => u.id === hedef)) this.b.partiDavet();
    else if (uyeler.length >= 2) void this.genel.degistir('re_el_party');
    else this.b.mesaj("Partide değilsin. Davet etmek için bir oyuncuya tıklayıp Party'ye bas.");
  }

  private simgeler: string | null = null;
  /** Duruyor/oturuyor ve koşuyor/yürüyor simgelerini gösterir. */
  private simgeleriUygula(): void {
    const d = this.b.durum();
    const imza = `${d.oturuyor}|${d.kosuyor}`;
    if (imza === this.simgeler) return;
    this.simgeler = imza;
    const g = this.gorev;
    g.goster('btn_stand', !d.oturuyor); g.goster('btn_sit', d.oturuyor);
    g.goster('btn_run', d.kosuyor); g.goster('btn_walk', !d.kosuyor);
  }

  // ---------------------------------------------------------------- karakter durumu (U)
  // ---------------------------------------------------------------- Character / Clan / Friends sekmeleri
  /** Pencerenin üstüne (nick satırının üstüne) Character / Clan / Friends sekme şeridi koyar. */
  /**
   * Command penceresi (referans oyunun komut listesi): üstte sohbet komutları, altta eylemler. Tek tık seçer, çift tık çalıştırır.
   * Town → Moradon şehir noktası (305, 342). Greeting/Provoke → oyuncu animasyonu. Exit → çıkış menüsü.
   */
  // Command penceresi durumu: hangi üst satır seçili, hangi bölge (üst/alt liste) etkin, alt liste ve satır öğeleri.
  private cmd = { ust: 0, alt: 0, odak: 'ust' as 'ust' | 'alt', pencere: null as UiPencere | null, ustSatir: [] as HTMLElement[], altSatir: [] as HTMLElement[], altListe: [] as [string, () => void][], cerceve: null as HTMLElement | null, yenile: null as (() => void) | null, cerceveGoster: null as (() => void) | null };
  private takasEngelli = false; private partiEngelli = false;
  /** Gelen parti davetleri engelli mi (Command > Party > Block party). main.ts davet gelince sorar. */
  partiEngelliMi(): boolean { return this.partiEngelli; }
  /** Takas engelli mi, gelen ve giden (Command > Trade > Block Trade). */
  takasEngelliMi(): boolean { return this.takasEngelli; }
  private yok(): void { this.b.mesaj('Bu özellik henüz hazır değil.'); }

  /** Üst sekmeye göre alt menü. Knights ve GM henüz yapılmadı; King (kullanıcı kararıyla olduğu gibi) genel komut listesini gösterir. */
  private komutAltMenusu(ust: string): [string, () => void][] {
    const b = this.b;
    if (ust === 'Trade') return [
      ['Trade', () => (b.takas ? b.takas.iste() : this.yok())],
      ['Block Trade', () => { this.takasEngelli = true; b.mesaj('Has blocked trade requests.'); }],
      ['Allow Trade', () => { this.takasEngelli = false; b.mesaj('Allow all Trade Requests.'); }],
      ['Merchant', () => this.pazarMenusu()],
    ];
    if (ust === 'Party') return [
      ['Party', () => b.partiDavet()],
      ['Quit party', () => { const pt = b.parti?.(); if (!pt || pt.uyeler.length < 2) { b.mesaj('Bir partide değilsin.'); return; } b.partiAyril?.(pt.benimId); }],
      ['Seeking party', () => void this.panoAc()],
      ['Block party', () => { this.partiEngelli = true; b.mesaj('Has blocked party requests.'); }],
      ['Allow party', () => { this.partiEngelli = false; b.mesaj('Allow all Party Requests.'); }],
    ];
    if (ust === 'Clan') return [
      ['Join clan', () => this.klanPenceresi().davet()],
      ['Quit clan', () => this.klanPenceresi().ayril()],
      ['Ban from clan', () => this.klanPenceresi().at(this.b.hedefOyuncu?.()?.ad)], // dünyada seçili oyuncu, yoksa klan listesinde seçili üye
    ];
    if (ust === 'Knights' || ust === 'GM') return [['Yakında', () => this.yok()]];
    return [
      ['PM', () => { this.sohbetKomutu('/'); b.mesaj('Özel mesaj: adı "/" işaretinin hemen ardına yaz, boşluk bırak, mesajını yazıp Enter\'a bas.'); }],
      ['Town', () => b.sehreDon()],
      ['Exit', () => { void this.genel.ac('re_exitmenu'); }],
      ['Greeting', () => b.emote(104)], ['Greeting2', () => b.emote(105)], ['Greeting3', () => b.emote(106)],
      ['Provoke', () => b.emote(107)], ['Provoke2', () => b.emote(108)], ['Provoke3', () => b.emote(109)],
      ['Save', () => { const s = b.kaydet?.(); b.mesaj(s === undefined ? 'Karakterin sunucuda kendiliğinden kaydediliyor.' : s === 'bekle' ? 'You can save every 5 minutes.' : s ? 'Saved character information.' : 'Kaydetmek için sunucuya bağlı olmalısın.'); }],
    ];
  }

  private static readonly KOMUT_UST = ['Private', 'Trade', 'Party', 'Clan', 'Knights', 'King', 'GM'];
  private komutListesi(p: UiPencere): void {
    const UST = OyunArayuzu.KOMUT_UST, c = this.cmd;
    Object.assign(c, { ust: 0, alt: 0, odak: 'ust', pencere: p, ustSatir: [], altSatir: [] });
    const ustKap = p.alan('list_curtailment'), altKap = p.alan('list_content');
    const hazirla = (kap: HTMLElement | undefined) => { if (kap) { kap.replaceChildren(); Object.assign(kap.style, { overflowY: 'auto', overflowX: 'hidden', pointerEvents: 'auto', scrollbarWidth: 'none' }); } };
    hazirla(ustKap); hazirla(altKap);
    const satir = (ad: string, renk: string): HTMLElement => {
      const s = document.createElement('div'); s.textContent = ad;
      Object.assign(s.style, { color: renk, font: '700 12px Verdana, sans-serif', height: '20px', lineHeight: '20px', paddingLeft: '3px', cursor: 'pointer', border: '1px solid transparent', textShadow: '0 1px 2px #000', whiteSpace: 'nowrap', boxSizing: 'border-box' });
      s.addEventListener('pointerdown', (e) => e.stopPropagation()); return s;
    };
    // Sarı çerçeve: etkin bölgeyi (üst liste ya da alt liste) tamamen çevreler; Tab ile öbürüne geçer
    c.cerceve?.remove();
    const cer = c.cerceve = document.createElement('div');
    Object.assign(cer.style, { position: 'absolute', border: '2px solid #f5e800', boxSizing: 'border-box', pointerEvents: 'none', zIndex: '5', borderRadius: '2px', boxShadow: '0 0 4px #f5e80088' });
    p.el.appendChild(cer);
    const vurgula = () => {
      c.ustSatir.forEach((e, i) => { e.style.borderColor = i === c.ust ? '#31e05a' : 'transparent'; });
      c.altSatir.forEach((e, i) => { e.style.borderColor = i === c.alt ? '#31e05a' : 'transparent'; });
      c.altSatir[c.alt]?.scrollIntoView({ block: 'nearest' }); c.ustSatir[c.ust]?.scrollIntoView({ block: 'nearest' });
      const kap = c.odak === 'ust' ? ustKap : altKap; if (!kap) return;
      Object.assign(cer.style, { left: `${(parseFloat(kap.style.left) || 0) - 3}px`, top: `${(parseFloat(kap.style.top) || 0) - 3}px`, width: `${(parseFloat(kap.style.width) || kap.offsetWidth) + 6}px`, height: `${(parseFloat(kap.style.height) || kap.offsetHeight) + 6}px` });
    };
    const altYenile = () => {
      c.altListe = this.komutAltMenusu(UST[c.ust]); c.alt = 0; c.altSatir = [];
      altKap?.replaceChildren();
      c.altListe.forEach(([ad, calistir], i) => {
        const s = satir(ad, '#ffffff');
        s.addEventListener('click', () => { c.alt = i; c.odak = 'alt'; vurgula(); });
        s.addEventListener('dblclick', calistir);
        altKap?.appendChild(s); c.altSatir.push(s);
      });
      vurgula();
    };
    UST.forEach((ad, i) => {
      const s = satir(ad, '#f5e800');
      s.addEventListener('click', () => { c.ust = i; c.odak = 'ust'; altYenile(); });
      s.addEventListener('dblclick', () => this.komutUstCalistir(ad));
      ustKap?.appendChild(s); c.ustSatir.push(s);
    });
    c.yenile = altYenile; c.cerceveGoster = vurgula;
    altYenile();
  }
  /** Üst sekmede Enter / çift tık: alt menüye geçer. King kullanıcı kararıyla olduğu gibi (sohbet satırına ön ek yazar). */
  private komutUstCalistir(ad: string): void {
    if (ad !== 'King') { this.komutTusu('Tab'); return; }
    this.sohbetKomutu('/king ');
  }
  /** Command açıkken klavye: oklar üst/alt listede gezer, Tab bölge değiştirir, Enter çalıştırır. İşlendiyse true. */
  private komutTusu(kod: string): boolean {
    const c = this.cmd;
    if (!c.pencere || !c.yenile || !c.cerceveGoster) return false;
    const UST = OyunArayuzu.KOMUT_UST;
    if (kod === 'Tab') { c.odak = c.odak === 'ust' ? 'alt' : 'ust'; c.cerceveGoster(); return true; }
    if (kod === 'Enter') { if (c.odak === 'alt') c.altListe[c.alt]?.[1](); else this.komutUstCalistir(UST[c.ust]); return true; }
    const yon = kod === 'ArrowUp' || kod === 'ArrowLeft' ? -1 : kod === 'ArrowDown' || kod === 'ArrowRight' ? 1 : 0;
    if (!yon) return false;
    if (c.odak === 'ust') { c.ust = (c.ust + yon + UST.length) % UST.length; c.yenile(); }
    else if (kod === 'ArrowUp' || kod === 'ArrowDown') { c.alt = (c.alt + yon + c.altListe.length) % c.altListe.length; c.cerceveGoster(); }
    else return false;
    return true;
  }
  /** Komut listesinden sohbet girişine ön ek yazar ve odaklar. */
  private sohbetKomutu(onEk: string): void { const g = this.sohbetGiris; if (!g) return; if (this.katli.sohbet) this.katla('sohbet', false); g.value = onEk; g.focus(); }

  /**
   * Character Report / Quest / Clan / Friends sekme düğmeleri: oyunun kendi düğme resimleri (ui_el_myinfo.dxt; normal, basılı, üzerinde) ve sarı yazıyla,
   * orijinal konumda (pencerenin 44. pikselinden başlar, 67×37). Quest ve Clan pencerelerinin dosyasında bu düğmeler hazır gelir (sekmeDugmeleriBagla);
   * Character Report ve Friend dosyalarında yoktur, bu yüzden aynı resimlerle buradan çizilir. `y`: şeridin pencerenin üstüne göre konumu.
   */
  private sekmeSeridi(p: UiPencere, aktif: 'durum' | 'gorev' | 'klan' | 'dost' | 'baslik', y = 44): void {
    const [kokSol] = p.kokKutu;
    const K = karusMu(), renk = sekmeRenkleri(); // sol-üst köşe; parça 67×36, düğme kutusu 67×37 (koordinatlar *_page_quest'ten)
    const UV = K ? { normal: [295, 266], basili: [295, 185], uzerinde: [295, 226] } as const : { normal: [301, 43], basili: [441, 121], uzerinde: [301, 121] } as const;
    const adlar: [typeof aktif, string, number][] = [['durum', 'Character', 4], ['gorev', 'Quest', 75], ['klan', 'Clan', 145], ['dost', 'Friends', 215]];
    for (const [kod, yazi, x] of adlar) {
      const b = document.createElement('div'); b.innerHTML = yazi; b.dataset.sekme = kod;
      Object.assign(b.style, { position: 'absolute', left: `${x - (K ? 2 : 0) - kokSol}px`, top: `${y - (K ? 1 : 0)}px`, width: '67px', height: '37px', zIndex: '3', cursor: 'pointer', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: '12px', font: "bold 10.4px Verdana, 'Segoe UI', sans-serif", color: renk.normal, textShadow: K ? 'none' : '0 1px 1px #0008',
        backgroundImage: `url(/arayuz/doku/${ulusDokusu('ui_el_myinfo')}.png)`, backgroundRepeat: 'no-repeat', backgroundSize: `512px ${512 * 37 / 36}px` });
      const goster = (uv: readonly [number, number]) => { b.style.backgroundPosition = `${-uv[0]}px ${-uv[1] * 37 / 36}px`; };
      const buAktif = kod === aktif;
      goster(buAktif ? UV.basili : UV.normal);
      if (buAktif) b.style.color = renk.secili; // seçili sekme: skill sekmeleriyle aynı renk
      if (!buAktif) {
        // üzerine gelince yazı skill sekmelerindeki gibi
        b.addEventListener('pointerenter', () => { goster(UV.uzerinde); b.style.color = renk.uzerinde; }); b.addEventListener('pointerleave', () => { goster(UV.normal); b.style.color = renk.normal; });
        b.addEventListener('pointerdown', () => goster(UV.basili)); b.addEventListener('pointerup', () => goster(UV.uzerinde));
        b.addEventListener('click', () => { void this.sekmeGit(kod, p); });
      } else b.style.cursor = 'default';
      p.el.appendChild(b);
    }
  }
  /** Quest ve Clan pencerelerinin kendi (orijinal) sekme düğmelerini bağlar: hangi pencerede isek o sekme basılı görünür, ötekiler pencereyi değiştirir. */
  private sekmeDugmeleriBagla(p: UiPencere, aktif: 'gorev' | 'klan'): void {
    const hedefler = { btn_state: 'durum', btn_title: 'gorev', btn_clan: 'klan', btn_friends: 'dost' } as const;
    const SOL = { btn_state: 4, btn_title: 75, btn_clan: 145, btn_friends: 215 } as const; // Quest penceresindeki orijinal konumlar; Clan dosyasında 1-2 piksel farklıdır, sekmeler arası geçişte oynamasın diye eşitlenir
    const [kokSol] = p.kokKutu, K = karusMu(), c = sekmeRenkleri(); // Karus dosyasında sekmeler 2 sola, 1 yukarı
    for (const [id, x] of Object.entries(SOL)) for (const e of p.bul(id)) { e.style.left = `${x - (K ? 2 : 0) - kokSol}px`; e.style.top = K ? '43px' : '44px'; }
    for (const e of p.bul('btn_close')) if (e.parentElement === p.el && e.style.top === '18px') { e.style.left = `${(K ? 4 : 9) - kokSol}px`; if (K) e.style.top = '17px'; } // X: Quest'teki yerde
    // Yazılar: "Character" (tek satır), üzerine gelince krem, seçili sekme gri (skill sekmeleriyle aynı renkler)
    for (const [id, hedef] of Object.entries(hedefler)) for (const e of p.bul(id)) {
      const yazilar = Array.from(e.querySelectorAll<HTMLElement>('.ui-yazi'));
      for (const y of yazilar) { if (y.textContent === 'Report') y.style.display = 'none'; else if (y.textContent === 'Character') Object.assign(y.style, { top: '0px', height: '37px', alignItems: 'center' }); }
      const renk = (c: string) => { for (const y of yazilar) y.style.color = c; };
      if (hedef === aktif) renk(c.secili);
      else { e.addEventListener('pointerenter', () => renk(c.uzerinde)); e.addEventListener('pointerleave', () => renk(c.normal)); }
    }
    for (const [id, hedef] of Object.entries(hedefler)) {
      if (hedef === aktif) { p.tikla.set(id, () => { /* zaten bu sekmedeyiz */ }); p.dugmeBasili(id, true); }
      else p.tikla.set(id, () => { void this.sekmeGit(hedef, p); });
    }
  }
  private static readonly SEKME_PENCERE = { gorev: 're_el_page_quest', klan: 're_el_clan_window', dost: 're_el_page_friend', baslik: 're_title_window' } as const;
  /** Sekme değiştirir: yeni pencere aynı yerde açılır, eskisi kapanır. */
  private async sekmeGit(hedef: 'durum' | 'gorev' | 'klan' | 'dost' | 'baslik', kaynak: UiPencere): Promise<void> {
    const sol = kaynak.el.style.left, ust = kaynak.el.style.top, ol = kaynak.olcek;
    // Sekme geçişi anlıktır: durum penceresinin kayarak açılma/kapanma animasyonu bu sırada kapalıdır (yoksa her dönüşte pencere yeniden açılıyormuş gibi kayar)
    const durumEl = this.pencereler.durum.el; durumEl.classList.add('anlik'); setTimeout(() => durumEl.classList.remove('anlik'), 400);
    let yeni: UiPencere | undefined;
    if (hedef === 'durum') { this.ac('durum', true); yeni = this.pencereler.durum; }
    else { const ad = OyunArayuzu.SEKME_PENCERE[hedef]; if (!(await this.genel.ac(ad))) return; yeni = this.genel.pencere(ad); }
    if (yeni) {
      // Pencere dosyalarının koordinat başlangıcı farklıdır (kök sol kenarı -3, -1, 0): fark kadar kaydırılır; böylece X ve sekmeler ekranda oynamaz.
      yeni.olcekAyarla(ol);
      const [nx, ny] = yeni.ekranIcinde((parseFloat(sol) || 0) + (yeni.kokKutu[0] - kaynak.kokKutu[0]) * ol, parseFloat(ust) || 0);
      yeni.el.style.left = `${nx}px`; yeni.el.style.top = `${ny}px`;
    }
    if (kaynak === this.pencereler.durum) this.ac('durum', false); else this.genel.kapat(kaynak.ad);
  }

  // ---------------------------------------------------------------- dost listesi (re_el_page_friend): liste sunucuda, her karakterin kendi listesi (en çok 24)
  private dostlar: Dost[] = [];
  private dostSecili: string | null = null;
  private dostSayfa = 0;
  private dostCiz: () => void = () => {};
  private dostBekleyen = 0;
  /** Sunucunun dost cevabı (liste, ekleme ve silme sonucu). */
  dostPaketi(p: DostPaketi): void {
    if (p.alt === DOST.DURUM) this.dostlar = p.dostlar;
    else if (p.alt === DOST.EKLE) {
      clearTimeout(this.dostBekleyen);
      if (p.sonuc === 0) { this.dostlar.push(p.dost); this.b.mesaj(`${p.dost.ad} arkadaş listene eklendi.`); }
      else this.b.mesaj(p.sonuc === 2 ? 'There are too many buddies on your buddy list.' : 'Failed to add a buddy.');
    } else if (p.sonuc === 0) this.dostlar = this.dostlar.filter((d) => d.ad !== p.dost.ad);
    else this.b.mesaj(p.sonuc === 2 ? 'Failed to delete a buddy. Invalid buddy name.' : 'Failed to delete a buddy.');
    this.dostCiz();
  }
  private dostBagla(p: UiPencere): void {
    const RENK = { parti: '#ff5a5a', cevrimici: '#5adf5a', cevrimdisi: '#9a9a9a' } as const;
    // Açıklama satırları (Green/Blue/Grey) kullanıcının renk düzenine göre
    for (const el of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) {
      const sp = el.querySelector('span'); const m = sp?.textContent ?? '';
      if (m.startsWith('Green')) el.style.color = RENK.cevrimici;
      else if (m.startsWith('Blue') && sp) {
        sp.textContent = 'Red : In a Party'; el.style.color = RENK.parti;
        // yanındaki nokta simgesi dokuda mavi: aynı satırdaki küçük resim kırmızıya çevrilir (mavi ≈ 210° → kırmızı)
        const y = parseFloat(el.style.top) || 0, x = parseFloat(el.style.left) || 0;
        for (const r of el.parentElement?.querySelectorAll<HTMLElement>(':scope > .ui-t4') ?? []) {
          const ry = parseFloat(r.style.top) || 0, rx = parseFloat(r.style.left) || 0, rh = parseFloat(r.style.height) || 0;
          if (Math.abs(ry + rh / 2 - (y + (parseFloat(el.style.height) || 0) / 2)) < 6 && rx < x && x - rx < 32 && rh <= 20) r.style.filter = 'hue-rotate(150deg) saturate(1.4)';
        }
      }
      else if (m.startsWith('Grey')) el.style.color = RENK.cevrimdisi;
    }
    p.gizleDesen(/^img_choice$/); // orijinal seçim çubuğu seçim yokken de görünüyordu; seçili satır zemin rengiyle gösterilir
    const SATIR = 11;
    const sayfaYazisi = p.alan('string_page'); if (sayfaYazisi) sayfaYazisi.style.top = `${(parseFloat(sayfaYazisi.style.top) || 0) + 13}px`; // sayfa numarası yukarı okun altında kalıyordu: iki ok arasına
    const ciz = this.dostCiz = () => {
      this.dostSayfa = Math.max(0, Math.min(this.dostSayfa, Math.ceil(this.dostlar.length / SATIR) - 1));
      if (!this.dostlar.some((f) => f.ad === this.dostSecili)) this.dostSecili = null;
      p.metin('string_page', this.dostlar.length > SATIR ? this.dostSayfa + 1 : '');
      for (let i = 0; i < SATIR; i++) {
        const satir = p.alan(`base_friend${i}`); if (!satir) continue;
        const f = this.dostlar[this.dostSayfa * SATIR + i];
        satir.style.pointerEvents = 'auto'; satir.style.cursor = f ? 'pointer' : 'default';
        satir.style.background = f && f.ad === this.dostSecili ? '#ffffff22' : '';
        satir.replaceChildren();
        if (f) { const t = document.createElement('span'); t.textContent = f.ad; Object.assign(t.style, { position: 'absolute', left: '6px', top: '1px', font: 'bold 11px Verdana, sans-serif', color: RENK[f.durum === 0 ? 'cevrimdisi' : f.durum === 3 ? 'parti' : 'cevrimici'], textShadow: '0 1px 1px #000' }); satir.appendChild(t); }
        satir.onclick = () => { this.dostSecili = f?.ad ?? null; ciz(); };
      }
    };
    const sayfa = cubukParcalari(p.alan('scrollbar_list'));
    for (const [dugme, yon] of [[sayfa?.yukari, -1], [sayfa?.asagi, 1]] as const) if (dugme) { dugme.style.pointerEvents = 'auto'; dugme.style.cursor = 'pointer'; dugme.addEventListener('click', () => { this.dostSayfa += yon; ciz(); }); }
    const baglantiYok = () => this.b.mesaj('Arkadaş listesi için sunucu bağlantısı gerekiyor.');
    const ekle = (ad: string) => {
      const kucuk = ad.toLowerCase();
      if (!ad) return;
      if (kucuk === this.b.oyuncu.ad.toLowerCase()) { this.b.mesaj('Kendini arkadaş listene ekleyemezsin.'); return; }
      if (this.dostlar.some((f) => f.ad.toLowerCase() === kucuk)) { this.b.mesaj(`${ad} zaten arkadaş listende.`); return; } // sunucu yinelemeyi denetlemez
      if (this.dostlar.length >= DOST_SINIRI) { this.b.mesaj('There are too many buddies on your buddy list.'); return; }
      if (!this.b.dost?.({ tur: 'ekle', ad })) { baglantiYok(); return; }
      clearTimeout(this.dostBekleyen); // sunucu oyunda olmayan ad için hiç cevap vermez
      this.dostBekleyen = window.setTimeout(() => this.b.mesaj(`${ad} oyunda değil: arkadaş eklenemedi.`), 3000);
    };
    p.tikla.set('btn_add', () => { // orijinal: seçili oyuncu eklenir; kimse seçili değilse adı sorulur
      const hedef = this.b.hedefOyuncu?.();
      if (hedef) ekle(hedef.ad);
      else void girdiSor(document.body, { baslik: 'Friends', mesaj: 'Eklenecek arkadaşın adını yaz.', maks: 20, sonuc: (metin) => ekle((metin ?? '').slice(0, 20)) });
    });
    const secili = (is: (ad: string) => void) => () => { if (this.dostSecili) is(this.dostSecili); else this.b.mesaj('You did not select a buddy from your Buddy List.'); };
    p.tikla.set('Btn_Delete', secili((ad) => { if (!this.b.dost?.({ tur: 'sil', ad })) baglantiYok(); }));
    p.tikla.set('btn_refresh', () => { if (!this.b.dost?.({ tur: 'liste' })) baglantiYok(); });
    p.tikla.set('btn_whisper', secili((ad) => { this.katla('sohbet', false); this.sohbetGiris.value = `/${ad} `; this.sohbetGiris.focus(); }));
    p.tikla.set('btn_party', secili((ad) => this.b.partiDavet(ad)));
    ciz();
  }

  private durumKur(): void {
    const p = this.pencereler.durum;
    this.sekmeSeridi(p, 'durum', 44); // orijinal konum: pencere resmi 83. pikselden başlar, düğmeler 44-81 arası
    // Karakter (stat) penceresinin dosyasında üst çerçeve (el süsü, şerit, kapatma düğmesi) yok: Quest/Clan ile aynı resimlerle eklenir (X her sekmede aynı yerde).
    ustCerceveEkle(p, () => this.ac('durum', false));
    this.durumDuzeniReferans(p);
    p.gizleDesen(/^(icon_level_|btn_rebirth_preset|btn_preset|base_perks|Text_HP$|Text_MP$)/); // base_perks: Myko'nun ekstra özellik listesi (şimdilik yok)
    const harca = (ad: 'str' | 'sta' | 'dex' | 'int' | 'cha') => () => {
      if (this.b.statSunucu?.(ad)) return;
      if (this.b.oyuncu.statArtir(ad)) { this.b.statDegisti(); this.durumCiz(); }
    };
    p.tikla.set('btn_str', harca('str')); p.tikla.set('btn_sta', harca('sta'));
    p.tikla.set('btn_Dex', harca('dex')); p.tikla.set('btn_Int', harca('int'));
    p.tikla.set('btn_Magic', harca('cha'));
    p.tikla.set('btn_reset_stat', () => {
      if (this.b.statSunucu?.('reset')) return;
      const iade = this.b.oyuncu.statSifirla();
      this.b.statDegisti(); this.durumCiz();
      this.b.mesaj(iade > 0 ? `Stat puanları sıfırlandı: ${iade} puan geri verildi.` : 'There are no points to reset.');
    });
  }

  private durumCiz(): void {
    const p = this.pencereler.durum, o = this.b.oyuncu;
    p.metin('Text_Id', o.ad); p.metin('Text_Nation', o.ulus === 1 ? 'Karus' : 'El Morad'); p.metin('Text_Class', sinifAdi(o.sinif)); p.metin('Text_Race', IRK_ADLARI[o.irk] ?? 'Human');
    p.metin('Text_Level', o.seviye);
    // Referans düzen: Text_Exp satırı Hit Point, Text_RealmPoint Mana Point, Text_Cash Experience Points, Text_tl_Cash National Point gösterir.
    p.metin('Text_Exp', `${Math.ceil(o.can)} / ${o.enCok}`); p.metin('Text_RealmPoint', `${Math.ceil(o.mana)} / ${o.enCokMana}`);
    p.metin('Text_Cash', `${o.deneyim} / ${o.azamiDeneyimSunucu ?? gerekenDeneyim(o.seviye)}`); p.metin('Text_tl_Cash', o.ulusPuani); // National Point: sunucudaki ulus puanı
    p.metin('Text_AP', o.toplamVurus()); p.metin('Text_GP', o.savunma());
    p.metin('Text_Weight', o.azamiAgirlik > 0 ? `${Math.floor(o.agirlik / 10)} / ${Math.floor(o.azamiAgirlik / 10)}` : `${o.envanter.filter(Boolean).length} / 28`); // sunucu ağırlığı onda birlik birimle gelir
    p.metin('Text_RegistFire', o.direnc.ates); p.metin('Text_RegistIce', o.direnc.buz); p.metin('Text_RegistLightR', o.direnc.simsek); p.metin('Text_RegistMagic', o.direnc.buyu); p.metin('Text_RegistCurse', o.direnc.hastalik); p.metin('Text_RegistPoison', o.direnc.zehir);
    p.metin('Text_BonusPoint', o.bonusPuan);
    // Orijinal biçim (CUIState): "60(+6)"; takı + buff eki eksiyse "60(-3)". Text_MagicAttack = Magic Power (cha).
    for (const [id, s, ek] of [['Text_Strength', 'str', o.statEk[0]], ['Text_Stamina', 'sta', o.statEk[1]], ['Text_Dexterity', 'dex', o.statEk[2]], ['Text_Intelligence', 'int', o.statEk[3]], ['Text_MagicAttack', 'cha', o.statEk[4]]] as const) {
      p.metin(id, ek ? `${o.stat[s]}(${ek > 0 ? '+' : ''}${ek})` : o.stat[s]);
    }
    { // sınıfın baskın statları (etiket ve değer) pastel okyanus mavisi
      const baskin = baskinStatlar(sinifMesleki(o.sinif)) as string[];
      const idler: [string, string[]][] = [['str', ['img_str', 'text_13', 'Text_Strength']], ['sta', ['text_14', 'Text_Stamina']], ['dex', ['img_dex', 'text_15', 'Text_Dexterity']], ['int', ['img_int', 'text_16', 'Text_Intelligence']], ['cha', ['img_map', 'text_17', 'Text_MagicAttack']]]; // cha = Magic Power (MP etiketi ve değeri)
      for (const [s, ids] of idler) for (const id of ids) for (const e of p.bul(id)) statRengiUygula(e, baskin.includes(s));
      p.gizle('img_sta'); // HP adının 1 px kayık mavi alt kopyası (diğer adların kopyaları tam altta kalıp görünmez)
    }
    p.metin('Text_Manner', 0);
    for (const d of ['btn_str', 'btn_sta', 'btn_Dex', 'btn_Int', 'btn_Magic']) p.dugmePasif(d, o.bonusPuan <= 0);
  }

  /**
   * Karakter penceresi, referans oyunun düzenine getirilir (kullanıcının gönderdiği ekran görüntüsü): isim, Level/Job, Nation/Race,
   * Hit Point, Mana Point, Experience Points, National Point, Attack/Defense, Manner, bonus puan, STR/HP, DEX/MP, INT, Resistance.
   * Anti Defence bölümü, Weight, Stat Point yazısı ve Perks yoktur; Reset Stat düğmesi dosyadaki yerinde (bonus puan satırının sağında) durur; direnç bloğu yukarı kayar.
   */
  private durumDuzeniReferans(p: UiPencere): void {
    const dugumler = [...p.el.children].filter((e): e is HTMLElement => e instanceof HTMLElement && e.classList.contains('ui-dugum'));
    const ust = (e: HTMLElement) => parseFloat(e.style.top) || 0;
    const ANTI_BAS = 366, DIRENC_BAS = 449, KAYMA = DIRENC_BAS - ANTI_BAS;
    for (const e of dugumler) {
      const t = ust(e);
      if (e.dataset.id === 'btn_perks') { e.style.display = 'none'; continue; } // Reset Stat kalır (kullanıcı isteği 2026-12-06)
      if (t >= ANTI_BAS && t < DIRENC_BAS - 1) e.style.display = 'none'; // Anti Defence bölümü
      else if (t >= DIRENC_BAS - 1) e.style.top = `${t - KAYMA}px`; // direnç bloğu yukarı
    }
    p.el.style.height = `${parseFloat(p.el.style.height || String(p.boyut[1])) - KAYMA}px`;
    p.gizleDesen(/^(text_10|Text_Weight|text_12)$/);
    // Satır başlıkları: eski Exp / National Point / Knight Cash / TL Balance satırları Hit Point / Mana Point / Experience Points / National Point olur.
    const yaz = (e: HTMLElement | undefined, s: string) => { if (!e) return; const sp = e.querySelector('span'); if (sp) sp.textContent = s; e.style.color = '#ffe98a'; e.style.justifyContent = 'flex-start'; e.style.fontWeight = 'bold'; e.querySelectorAll<HTMLElement>('*').forEach((c) => { c.style.color = '#ffe98a'; }); };
    yaz(p.alan('text_06'), 'Hit Point'); yaz(p.alan('Title_RealmPoint'), 'Mana Point');
    // Karus dosyasında "TL Balance" yazısının adı yok: yazısından bulunur
    const nakit = [p.alan('Title_Cash', 0), p.alan('Title_Cash', 1) ?? dugumler.find((e) => e.textContent?.trim() === 'TL Balance')];
    yaz(nakit[0], 'Experience Points'); yaz(nakit[1], 'National Point');
    for (const id of ['text_06', 'Title_RealmPoint']) { const e = p.alan(id); if (e) e.style.width = '130px'; }
    for (const e of nakit) if (e) e.style.width = '130px';
    for (const id of ['Text_Cash', 'Text_tl_Cash', 'Text_Exp', 'Text_RealmPoint']) for (const c of p.bul(id)) c.querySelectorAll<HTMLElement>('*').forEach((k) => { k.style.color = '#fff'; });
    // Dört satırın değerleri aynı kutuda ve ortalı: (Text_Exp eskiden daha geniş/solda duruyordu)
    for (const id of ['Text_Exp', 'Text_RealmPoint', 'Text_Cash', 'Text_tl_Cash']) { const e = p.alan(id); if (e) { e.style.left = '103px'; e.style.width = '181px'; e.style.justifyContent = 'center'; } }
    for (const id of ['text_06', 'Title_RealmPoint']) { const e = p.alan(id); if (e) e.style.paddingLeft = '6px'; }
    for (const e of nakit) if (e) e.style.paddingLeft = '6px';
    // Weight satırı kalktığı için sol hücredeki boş simge kutusu zemin rengiyle kapatılır
    const dolgu = document.createElement('div');
    Object.assign(dolgu.style, { position: 'absolute', left: '7px', top: '266px', width: '46px', height: '17px', background: 'rgba(16,11,7,0.94)', pointerEvents: 'none', zIndex: '1' });
    p.el.appendChild(dolgu);
    p.yaziYenile(); // yukarıda genişlik/dolgu değişti
  }

  // ---------------------------------------------------------------- skill (K)
  private beceriKur(): void {
    const p = this.pencereler.beceri;
    p.gizleDesen(/^(img_|string_[4-7]$|string_skill_level|btn_(mage|ranger|blade|cleric|reaper|master|[4-7]$|EXbuf|preset|reset_skill))/); // sınıfa özel sekmeler/başlıklar; temel skill sayfasında görünmez
    p.tikla.set('btn_close', () => this.ac('beceri', false));
    p.goster('img_public');
    // Zemin parçalarının ölçüleri pencere dosyasından ulusa göre: Karus'ta parçalar 1 px içeride, bant 1 px aşağıda, yan kenarlar ince.
    const K = karusMu(), z = K
      ? { sol: 1, en: 362, art: 153, ust: 136, alt: 220, bant: 101, kirpUst: '34%', kirpSerit: '96.1%', ic: [4, 358], ustY: 32, altY: 100, cizgi: '#998888' }
      : { sol: 0, en: 363, art: 151, ust: 137, alt: 222, bant: 100, kirpUst: '33.8%', kirpSerit: '96.7%', ic: [6, 357], ustY: 34, altY: 101, cizgi: '#8a6a2a' };
    const parca = (boy: number) => [...p.el.querySelectorAll<HTMLElement>('.ui-t4')].find((e) => e.style.width === `${z.en}px` && e.style.height === `${boy}px` && e.style.left === `${z.sol}px`);
    const [a, b] = z.ic; // zemin parçalarının iç kenarları (parçanın kendi koordinatı)
    // Zemin resmi uzmanlık puanı satırlarını (P kutuları) resmin içine çizer; temel skill sayfasında gerekmez: o bant kesilip düz panelle kapatılır
    const art = parca(z.art);
    if (art) {
      art.style.clipPath = `inset(0 0 ${z.kirpUst} 0)`; // üst parça
      const alt = art.cloneNode(false) as HTMLElement; alt.style.clipPath = `inset(${z.kirpSerit} 0 0 0)`; art.after(alt); // alt şerit
      const dolgu = document.createElement('div');
      Object.assign(dolgu.style, { position: 'absolute', left: `${z.sol + a - 1}px`, top: `${parseFloat(art.style.top) + z.bant}px`, width: `${b - a + 1}px`, height: '46px', background: 'rgba(12,9,6,0.8)', borderTop: `1px solid ${z.cizgi}`, borderBottom: `1px solid ${z.cizgi}`, boxSizing: 'border-box', pointerEvents: 'none' });
      art.after(dolgu);
    }
    p.metin('img_berserker_2', 'Passion'); // pencere dosyasında "Fervor"; sekme adıyla aynı olsun (kullanıcı isteği)
    this.ustaPanosu = ustalikPanosu(p, (el, e) => this.yuvaIpucu(el, e));
    for (let i = 0; i < 8; i++) if (!p.alan(String(i))) { this.beceriYuvaSayisi = i; break; }
    // Boş yuva görünmesin, dolular büyüsün (kullanıcı isteği). Zemin resmi iki parça (üst üste binip 4 sıra çerçeve çiziyor):
    // çerçeveli bölge ikisinden de kesilip düz zeminle doldurulur; oyunun çerçevesi 1,4 kat büyütülüp (stil.css .ke-yuva) yalnız dolu yuvada gösterilir.
    const [ust, alt] = [parca(z.ust), parca(z.alt)];
    if (ust && alt) {
      const [kokSol, kokUst] = p.kokKutu;
      const yer = (el: HTMLElement, x: number, y: number, w: number, h: number) => Object.assign(el.style, { left: `${x - kokSol}px`, top: `${y - kokUst}px`, width: `${w}px`, height: `${h}px` });
      ust.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${a}px ${z.ustY}px, ${b}px ${z.ustY}px, ${b}px 100%, ${a}px 100%, ${a}px ${z.ustY}px)`;
      alt.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${a}px 0, ${b}px 0, ${b}px ${z.altY}px, ${a}px ${z.altY}px, ${a}px 0)`;
      const zemin = document.createElement('div'); zemin.className = 'ke-yuva-zemin'; yer(zemin, z.sol + a, 186, b - a, 204);
      this.beceriCerceveleri = Array.from({ length: this.beceriYuvaSayisi }, (_, i) => {
        const x = i % 2 ? 184 : 14, y = 193 + Math.floor(i / 2) * 68, cerceve = document.createElement('div');
        cerceve.className = 'ke-yuva'; yer(cerceve, x, y, 60.2, 58.8);
        const simge = p.alan(String(i)); if (simge) yer(simge, x + 7, y + 7, 44.8, 44.8);
        for (const ad of p.bul(`string_list_${i}`)) { yer(ad, x + 66, y, 104, 58.8); Object.assign(ad.style, { whiteSpace: 'pre-line', alignItems: 'center', lineHeight: '15px' }); }
        return cerceve;
      });
      alt.after(zemin, ...this.beceriCerceveleri);
    }
    // Fare tekerleği (Mouse3 topu): aşağı çevirince sonraki, yukarı çevirince önceki skill sayfası
    p.el.addEventListener('wheel', (ev) => { ev.preventDefault(); ev.stopPropagation(); const yon = ev.deltaY > 0 ? 1 : ev.deltaY < 0 ? -1 : 0; if (!yon) return; const once = this.beceriSayfa; this.beceriSayfa += yon; this.beceriListesiniYenile(); if (this.beceriSayfa !== once) this.beceriCiz(); }, { passive: false });
    p.tikla.set('btn_right', () => { this.beceriSayfa++; this.beceriListesiniYenile(); this.beceriCiz(); });
    p.tikla.set('btn_left', () => { this.beceriSayfa--; this.beceriListesiniYenile(); this.beceriCiz(); });
    for (let i = 0; i < 8; i++) {
      const alan = p.alan(String(i)); if (!alan) continue;
      alan.draggable = false;
      alan.addEventListener('click', () => { if (this.beceriler[i]) { this.seciliBeceri = i; this.beceriCiz(); } });
      this.skillIpucuBagla(alan, () => this.beceriler[i]?.no);
      alan.addEventListener('contextmenu', (e) => { e.preventDefault(); if (this.beceriler[i]) this.hizliKoy(this.beceriler[i].no); });
      alan.addEventListener('dblclick', () => { if (this.beceriler[i] && !this.pasifMi(this.beceriler[i].no)) this.b.beceriKullan(this.beceriler[i].no); });
    }
    p.metin('string_page', 1);
  }

  private beceriCiz(): void {
    const p = this.pencereler.beceri, o = this.b.oyuncu;
    this.ustaPanosu(this.beceriSekme === 4 ? this.ustaAnahtari : null);
    p.metin('string_skillpoint', o.skillPuanlari[0] ?? 0);
    for (let t = 0; t < 4; t++) p.metin(`string_${4 + t}`, o.skillPuanlari[5 + t] ?? 0);
    const sayfaSayisi = Math.max(1, Math.ceil((this.sekmeBeceriler[this.beceriSekme]?.length ?? 0) / this.beceriYuvaSayisi));
    p.metin('string_page', this.beceriSayfa + 1);
    p.dugmePasif('btn_left', this.beceriSayfa <= 0); p.dugmePasif('btn_right', this.beceriSayfa >= sayfaSayisi - 1);
    for (let i = 0; i < 8; i++) {
      const b = this.beceriler[i];
      p.metin(`string_list_${i}`, b ? `${b.ad}\nLv. ${b.seviye}` : '');
      const alan = p.alan(String(i)); if (!alan) continue;
      for (const e of [alan, this.beceriCerceveleri[i]]) if (e) e.style.display = b ? '' : 'none';
      alan.style.backgroundImage = b?.simge ? `url(/beceri/${b.simge})` : '';
      alan.style.backgroundSize = '100% 100%';
      alan.style.opacity = b && !this.beceriAcik(b) ? '0.4' : '1';
      alan.style.outline = b && i === this.seciliBeceri ? '1px solid #f0d48a' : '';
      alan.removeAttribute('title');
    }
    const s = this.beceriler[this.seciliBeceri];
    p.metin('string_info', s ? s.aciklama : '');
    // Mana sunucunun tablosundan (oyuncu.json): Skill Editor'de değişen değer .tbl'den üretilen listede yok.
    p.metin('string_skill_mp', s ? (this.pasifMi(s.no) ? 'Pasif skill' : `MP ${kurallar?.beceri[String(s.no)]?.msp ?? s.msp}`) : '');
    const agac = (s?.sayfa ?? 0) % 10, agacta = agac >= 5 && agac <= 8;
    p.metin('string_skill_vp', s ? (agacta ? `Required Skill Point : ${s.seviye}` : `Required Level : ${s.seviye}`) : '');
    p.metin('string_skill_point', s ? (this.beceriAcik(s) ? 'Kullanılabilir' : 'Henüz kullanılamaz') : '');
    p.metin('string_skill_item0', s ? this.beceriHasarYazisi(s.no) : ''); p.metin('string_skill_item1', s ? this.beceriSureYazisi(s.no) : ''); p.metin('string_skill_item2', '');
  }

  // ---------------------------------------------------------------- envanter (I)
  private envanterKur(): void {
    const p = this.pencereler.envanter;
    p.tikla.set('btn_close', () => this.ac('envanter', false)); // sağ üstteki çarpı
    p.gizleDesen(/(_bag|string_Bag|btn_bag|PreView|Emblem|Pathos|helmetview|ecli666|TrashLock|^base_(inven_notice|bag|LockImg)$)/);
    // Kostüm paneli (orijinal base_cos): envanterin solundaki okla açılır. Alttaki sihirli çanta henüz yok (örtü resmi kalır).
    p.tikla.set('btn_open_cos', () => this.kostumPaneli(true));
    p.tikla.set('btn_close_cos', () => this.kostumPaneli(false));
    this.kostumPaneli(false);
    // Coin kutusunun solundaki orijinal Coin simgesi (btn_gold, 24×27) görünür kalır; tıklanınca bir şey yapmaz, üzerine gelince "Coin" der.
    for (const e of p.bul('btn_gold')) { e.title = 'Coin'; e.style.cursor = 'default'; }
    for (let i = 28; i <= 39; i++) p.goster(String(i), false);
    this.copKur(p);
    this.envanterSurukleKur(p);
    // Karakter alanı: animasyonlu oyuncu önizlemesi
    const kap = p.bul('area_char')[0];
    if (kap && this.b.oyuncu.modelNo) { this.onizleme = new KarakterOnizleme(kap, this.b.oyuncu.modelNo).envanterKadraji(); void this.onizleme.baslat(); }
  }

  private kostumPaneli(acik: boolean): void { const p = this.pencereler.envanter; p.goster('base_cos', acik); p.goster('btn_open_cos', !acik); }
  /** Kostüm yuvası (kimlik = oyuncu.kostum sırası; aynı numaralı alttaki alanlar sihirli çantanındır). */
  private kostum(i: number): HTMLElement | undefined {
    const alanlar = this.pencereler.envanter.bul('base_cos')[0]?.querySelectorAll<HTMLElement>(`:scope > .ui-t9[data-id="${i}"]`);
    return [...(alanlar ?? [])].find((a) => parseFloat(a.style.top) < 300);
  }
  /** Çantadaki kostüm eşyası sağ tıkla yuvasına takılır (boş uygun yuva, yoksa ilki). Kostüm değilse false. */
  private kostumGiy(i: number): boolean {
    const o = this.b.oyuncu, uygun = KOSTUM_YUVALARI[o.envanter[i]?.yuva ?? -1];
    if (!uygun) return false;
    this.kostumPaneli(true);
    this.b.esyaTasi({ tur: 'c', i }, { tur: 'k', i: uygun.find((y) => !o.kostum[y]) ?? uygun[0] });
    return true;
  }
  private kostumCikar(i: number): void {
    const bos = this.b.oyuncu.envanter.findIndex((e) => !e);
    if (bos < 0) this.b.mesaj('Çantada yer yok.'); else this.b.esyaTasi({ tur: 'k', i }, { tur: 'c', i: bos });
  }

  /**
   * Çöp (Destroy) yuvası: ekipman ızgarasının sağ altındaki kırmızı yuva. Bir eşya (çantadan ya da giyiliden) üstüne sürüklenip bırakılınca
   * oyunun kendi "Destroy" onay penceresi açılır; Yes derse eşya yok edilir.
   */
  private copHedefleri: HTMLElement[] = [];
  private pusEkrani: ReturnType<typeof pusKur> | null = null;
  private copaBirak: (k: YuvaKonumu) => void = () => {};
  /** Silinsin mi diye sorulan eşya (soru açıkken). */
  private silinecek: { k: YuvaKonumu; e: EsyaTanimi } | null = null;
  private silmeCevap: (evet: boolean) => void = () => {};
  /** Envanterde SOL tuşla sürükle-bırak (fare olaylarıyla; tarayıcının HTML5 sürüklemesine bağlı değil): çanta ↔ çanta, çanta ↔ ekipman, çanta ↔ kostüm, çöp yuvası. */
  private envanterSurukleKur(p: UiPencere): void {
    type Hedef = YuvaKonumu | { tur: 'cop' } | { tur: 'cubuk'; i: number } | { tur: 'usta'; i: number };
    yuvaSurukle<Hedef>(p.el, {
      yuvaBul: (h) => {
        const hedef = h as HTMLElement | null; if (!hedef?.closest) return null;
        const usta = this.mastermind?.yuvaBul(hedef); if (usta != null) return { tur: 'usta', i: usta }; // Mastermind yuvası
        if (this.copHedefleri.includes(hedef)) return { tur: 'cop' }; // yalnız yuvanın kendisi (onay kutusunun parçaları silme alanı değil)
        for (const a of this.cubukYuvalari()) if (a === hedef || a.contains(hedef)) return { tur: 'cubuk', i: this.cubukSira(a) }; // iksir çubuğa bırakılır
        const el = hedef.closest('.ui-t9') as HTMLElement | null; if (!el) return null;
        const c = this.canta().indexOf(el); if (c >= 0) return { tur: 'c', i: c };
        for (let id = 0; id < 14; id++) if (this.ekipman(id) === el) return { tur: 'e', i: id };
        for (let id = 0; id < 9; id++) if (this.kostum(id) === el) return { tur: 'k', i: id };
        return null;
      },
      kaynakEleman: (k) => {
        if (k.tur === 'cop' || k.tur === 'cubuk' || k.tur === 'usta' || this.tamirModu) return null; // orijinal: tamir modunda eşya taşınmaz
        if (!this.b.oyuncu.yuvadaki(k)) return null;
        return (k.tur === 'c' ? this.canta()[k.i] : k.tur === 'e' ? this.ekipman(k.i) : this.kostum(k.i)) ?? null;
      },
      birak: (k, h) => {
        if (k.tur === 'cop' || k.tur === 'cubuk' || k.tur === 'usta' || !h) return;
        this.b.ipucuGizle();
        if (h.tur === 'usta') { const neden = k.tur === 'c' ? this.mastermind?.koy(h.i, this.b.oyuncu.envanter, k.i) : 'Yalnız çantadaki eşyalar konur.'; if (neden) this.b.mesaj(neden); return; } // görsel: eşya taşınmaz
        if (h.tur === 'cubuk') { const e = k.tur === 'c' ? this.b.oyuncu.envanter[k.i] : null, no = e ? this.esyaBecerisi(e) : null; if (no !== null) this.cubugaKoy(no, this.cubukSayfa * 8 + h.i); else if (e) this.b.mesaj("Skill çubuğuna yalnız iksirler ve skill'ler konabilir."); return; }
        if (h.tur === 'cop') this.copaBirak(k); else this.b.esyaTasi(k, h);
      },
    });
  }
  private copKur(p: UiPencere): void {
    // Hedef: oyunun kendi kırmızı "destroy" yuvası (area_samma ve altındaki 14 numaralı ekipman alanı).
    // Çantanın da 14 numaralı yuvası var (3. satır, en sol): yalnız kırmızı yuvayla aynı yerde duran alınır.
    const kirmizi = p.bul('area_samma')[0];
    const hedefler = [...p.bul('area_samma'), ...p.bul('14').filter((h) => h.style.left === kirmizi?.style.left && h.style.top === kirmizi.style.top)];
    for (const h of hedefler) h.title = 'Yok etmek için eşyayı buraya sürükle';
    this.copHedefleri = hedefler;
    // Soru kutusu (area_samma'nın parçaları) yalnız eşya bırakılınca görünür. Orijinal (UIInventory.cpp): soru açıkken envanter kilitlenir,
    // eşyanın simgesi kırmızı yuvada durur (envanterCiz).
    const goster = (a: boolean) => { for (const c of Array.from(kirmizi?.children ?? []) as HTMLElement[]) c.style.display = a ? '' : 'none'; };
    goster(false);
    if (kirmizi) kirmizi.style.zIndex = '20';
    const kilit = document.createElement('div'); kilit.className = 'silme-kilidi';
    Object.assign(kilit.style, { position: 'absolute', inset: '0', zIndex: '19', display: 'none', pointerEvents: 'auto' });
    for (const ad of ['pointerdown', 'click', 'contextmenu']) kilit.addEventListener(ad, (e) => { e.preventDefault(); e.stopPropagation(); });
    p.el.appendChild(kilit);
    const ac = (acik: boolean) => { goster(acik); kilit.style.display = acik ? '' : 'none'; this.sonEnvanterImza = ''; };
    this.copaBirak = (k) => {
      const e = this.b.oyuncu.yuvadaki(k); if (!e) return;
      if (k.tur === 'k') { this.b.esyaAt?.(k); return; } // kostüm yuvasından silinmez: oyun "önce çantana al" der, soru açılmaz
      this.silinecek = { k, e }; ac(true);
    };
    this.silmeCevap = (evet) => {
      const s = this.silinecek; if (!s) return;
      this.silinecek = null; ac(false);
      const simdi = this.b.oyuncu.yuvadaki(s.k);
      if (evet && simdi?.no === s.e.no) this.b.esyaAt?.(s.k); // o yuvaya başka bir eşya geldiyse hiçbir şey silinmez
    };
    p.tikla.set('btn_Destroy_ok', () => this.silmeCevap(true));
    p.tikla.set('btn_Destroy_cancel', () => this.silmeCevap(false));
  }

  /** Çanta yuvaları: kutunun alt yarısındaki 28 alan (kimlik 0..27); ekipman alanları üstte. */
  private canta(): HTMLElement[] {
    const p = this.pencereler.envanter;
    return p.tumAlanlar().filter((a) => a.offsetTop >= 340 && !a.closest('[data-id="base_cos"]') && /^\d+$/.test(a.dataset.id ?? '')).sort((a, c) => Number(a.dataset.id) - Number(c.dataset.id)); // base_cos: kozmetik çanta (aynı numaralar)
  }
  /** Ekipman yuvası (sağ üst ızgara; kimlik = Knight Online yuva numarası: 4 göğüs zırhı, 6 sağ el silahı). */
  private ekipman(id: number): HTMLElement | undefined {
    return this.pencereler.envanter.tumAlanlar().find((a) => a.offsetTop < 320 && a.offsetLeft >= 360 && a.dataset.id === String(id));
  }

  private envanterCiz(): void {
    const o = this.b.oyuncu, p = this.pencereler.envanter;
    const s = this.silinecek;
    if (s && o.yuvadaki(s.k)?.no !== s.e.no) this.silmeCevap(false);
    const sorulan = (tur: 'c' | 'e', i: number) => this.silinecek?.k.tur === tur && this.silinecek.k.i === i;
    const imza = `${o.envanter.map((e) => `${e?.no ?? 0}x${e?.adet ?? 1}d${e?.suru ?? ''}`).join(',')}|${o.ekipman.map((e) => `${e?.no ?? 0}d${e?.suru ?? ''}`).join(',')}|${o.kostum.map((e) => e?.no ?? 0).join(',')}|${o.altin}|${this.tamirModu}|${this.silinecek ? `${this.silinecek.k.tur}${this.silinecek.k.i}` : ''}`;
    if (imza === this.sonEnvanterImza) return;
    this.sonEnvanterImza = imza;
    const yuvaCiz = (el: HTMLElement, e: EsyaTanimi | null, konum: YuvaKonumu, sagTik?: () => void) => {
      // tür 255 premium iksirde kalan kullanım hakkı dayanıklılıkta tutulur: karede adet yerine o yazılır
      const hak = e && iksirEsya.get(e.sunucuNo ?? e.no)?.esyaTuru === 255 ? e.suru : undefined;
      el.style.backgroundImage = e ? `url(${e.simge})` : ''; el.dataset.adet = hak ? String(hak) : (e?.adet ?? 1) > 1 ? String(e!.adet) : '';
      el.style.backgroundSize = ESYA_SIMGE; el.style.backgroundPosition = '0 0';
      const tamirli = !!e && konum.tur !== 'k'; // kostüm tamir edilmez
      const tamirUcreti = tamirli && this.tamirModu ? esyaTamirUcreti(e!) : 0;
      this.yuvaIpucu(el, e, tamirUcreti);
      el.onclick = this.tamirModu && tamirli ? () => this.tamirIste(konum) : null;
      // SAĞ tık: giy / çıkar (mağaza açıkken çanta eşyası satılır). SOL tuşla sürükle-bırak: yuvalar arası taşı / yer değiştir.
      el.oncontextmenu = (ev) => { ev.preventDefault(); if (this.tamirModu) { if (tamirli) this.tamirIste(konum); return; } if (sagTik) { this.b.ipucuGizle(); sagTik(); } }; // tamir modunda sağ tık: tamir (giyme/çıkarma değil)
      el.draggable = false; // sürükleme fare olaylarıyla (envanterSurukleKur) yapılır
    };
    // Mağaza açıkken çanta eşyasına tıklamak onu NPC'ye satar; değilse kuşanır
    this.canta().forEach((el, i) => yuvaCiz(el, sorulan('c', i) ? null : o.envanter[i] ?? null, { tur: 'c', i }, o.envanter[i] ? () => (this.magazaYeni?.acik ? this.b.magazaSat(i) : this.kostumGiy(i) || this.cubugaEsyaKoy(i) || this.b.esyaKusan(i)) : undefined));
    for (let i = 0; i < 9; i++) {
      const el = this.kostum(i);
      if (el) yuvaCiz(el, o.kostum[i], { tur: 'k', i }, o.kostum[i] ? () => this.kostumCikar(i) : undefined);
    }
    for (let yuva = 0; yuva < 14; yuva++) { // 14 = Destroy (çöp) yuvası: eşya konmaz
      const el = this.ekipman(yuva);
      if (el) yuvaCiz(el, sorulan('e', yuva) ? null : o.ekipman[yuva], { tur: 'e', i: yuva }, o.ekipman[yuva] ? () => this.b.esyaCikar(yuva) : undefined);
    }
    const kirmizi = p.bul('area_samma')[0];
    if (kirmizi) { kirmizi.style.backgroundImage = this.silinecek ? `url(${this.silinecek.e.simge})` : ''; kirmizi.style.backgroundSize = ESYA_SIMGE; kirmizi.style.backgroundPosition = '0 0'; }
    p.para('text_gold', o.altin.toLocaleString('en-US'));
    p.metin('text_weight', `${o.envanter.filter(Boolean).length} / 28`);
  }

  private yumusak = new Map<string, { cur: number; hedef: number; gec: number }>();
  /** Orijinal CN3UIProgress: yüzde (tam sayı) değişince 0,3 sn bekler, sonra saniyede 100 puan hızla yeni değere akar (UIStateBar.cpp UpdateHP/UpdateMSP, N3UIProgress.cpp Tick). İlk değer anında konur. */
  private yumusakCubuk(id: string, oran: number, dt: number): void {
    const yuzde = Math.floor(Math.max(0, Math.min(1, oran || 0)) * 100);
    let s = this.yumusak.get(id);
    if (!s) { s = { cur: yuzde, hedef: yuzde, gec: 0 }; this.yumusak.set(id, s); }
    else if (s.hedef !== yuzde) { s.hedef = yuzde; s.gec = 0.3; }
    if (s.gec > 0) s.gec = Math.max(0, s.gec - dt);
    else if (Math.trunc(s.cur) !== s.hedef) s.cur = s.cur < s.hedef ? Math.min(s.hedef, s.cur + 100 * dt) : Math.max(s.hedef, s.cur - 100 * dt);
    this.hpbar.ilerleme(id, s.cur / 100);
  }

  // ---------------------------------------------------------------- her kare
  guncelle(dt: number): void {
    const o = this.b.oyuncu, h = this.hpbar;
    if (!this.seritBakildi) { this.seritBakildi = true; void guncellemeSeridi(this.b.kok).then((yer) => { this.seritYeri = yer; yer(this.ustOlcek); }).catch(console.warn); } // guncelle yalnız oyun görünürken çağrılır (giriş ekranı açıkken değil)
    this.simgeleriUygula();
    this.cubukCiz();
    this.buffleriCiz();
    this.fpsSayac += dt;
    if (this.fpsSayac > 0.5) { this.fps = Math.round(1 / Math.max(dt, 1e-4)); this.fpsSayac = 0; h.metin('text_fps', `${this.fps} fps`); }
    h.metin('Text_HP', `${Math.ceil(o.can)}/${o.enCok}`); h.metin('Text_MSP', `${Math.ceil(o.mana)}/${o.enCokMana}`);
    for (const id of ['progress_HP', 'progress_HP_drop', 'progress_HP_slow']) this.yumusakCubuk(id, o.can / o.enCok, dt); // renkli çubuklar da aynı değeri izler (canRengi)
    this.yumusakCubuk('progress_msp', o.mana / o.enCokMana, dt);
    const g = o.azamiDeneyimSunucu ?? gerekenDeneyim(o.seviye);
    h.metin('text_Nick', o.ad);
    h.ilerleme('progress_exp', o.deneyim / g); h.metin('Text_ExpP', `${(Math.floor((o.deneyim / g) * 10000) / 100).toFixed(2)}%`);
    h.metin('text_Level', `Level ${o.seviye}`);
    h.metin('text_cordinate', `${o.konum.x.toFixed(0)}, ${o.konum.y.toFixed(0)}`);
    if (this.minimapCiz && this.genel.acik('re_minimap')) this.minimapCiz();
    if (this.pusEkrani && this.genel.acik('re_powerupstore')) this.pusEkrani.yenile(); // satın alınca bakiye değişir
    if (this.partiPenceresi && this.genel.acik('re_el_party')) {
      this.partiCiz(this.partiPenceresi);
      const dolu = (this.b.parti?.().uyeler.length ?? 0) >= 2;
      if (!dolu && this.partiDolu) this.genel.kapat('re_el_party'); // parti dağılınca / çıkınca pencere kendiliğinden kapanır
      else this.partiDolu = dolu;
    }
    if (this.acik.has('durum')) this.durumCiz();
    if (this.acik.has('beceri')) this.beceriCiz();
    this.hedefCiz(); this.ganimetCiz();
    this.magazaYeni?.ciz();
    this.degisimPenceresi?.ciz();
    this.orsPencere?.ciz();
    this.mastermind?.guncelle(this.b.oyuncu.envanter);
    if (this.acik.has('depo')) this.depoCiz();
    if (this.acik.has('envanter')) {
      // Önizleme, oyuncunun şu anki ırk/cinsiyet modelini gösterir: sunucudan ırk gelip oyun içi model değişince (ya da karakter değişince) önizleme de değişir.
      const mn = this.b.oyuncu.modelNo;
      if (mn) {
        if (!this.onizleme) { const kap = this.pencereler.envanter.bul('area_char')[0]; if (kap) { this.onizleme = new KarakterOnizleme(kap, mn).envanterKadraji(); void this.onizleme.baslat(); } }
        else if (this.onizleme.modelNo !== mn) void this.onizleme.modelDegistir(mn);
      }
      this.envanterCiz(); this.onizleme?.ciz(dt, this.b.oyuncu.ekipman[6]?.no ?? 0, this.b.oyuncu.ekipman[8]?.no ?? 0, giyimEkipmani(this.b.oyuncu.ekipman)); }
  }
}
