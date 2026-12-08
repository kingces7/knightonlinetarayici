// KnightEmpire — tarayıcı istemcisi giriş noktası (tek oyunculu mod).
import { davetGoster, onayKutusu, tamamKutusu } from './arayuz/davetPenceresi';
import { dogusTaslari, tiklananTas, tasCevabi, TAS_MENZILI, TAS_SORUSU, TAS_UZAK, type DogusTasi, type NesneOlayi } from './oyun/dogusTasi';
import { tezgahGuncelle } from './oyun/tezgah';
import * as THREE from 'three';
import { Arazi } from './dunya/arazi';
import { nesneleriYukle, nesneAnimasyonunuIlerlet, type DokuAnimasyonu } from './dunya/nesneler';
import { grafik, grafikDegisince } from './oyun/grafik';
import { Kar } from './dunya/kar';
import { duzenlemeYukle } from './duzenleyici/duzenleme';
import { TakipKamerasi } from './dunya/kamera';
import { animBilgisiYukle, pelerinBilgisiYukle, silahBilgisiYukle } from './dunya/karakter';
import { priestSilahi } from './oyun/silahKurali';
import { KRAL_PELERINLERI, klansizPelerin } from './dunya/pelerinDoku';
import { Hud } from './arayuz/hud';
import { OyunArayuzu } from './arayuz/oyunArayuzu';
import { Canavar, DigerOyuncu, GanimetKutusu, Npc, type NpcTanimi, type YuvaKonumu, Oyuncu, Varlik, acıyaYaklas } from './oyun/varliklar';
import { YuklemeEkrani } from './arayuz/yuklemeEkrani';
import { BOLGE_HARITASI, VARSAYILAN_AYAR, bolgeleriYukle, haritaAyari } from './oyun/haritalar';
import { KAPI_ADLARI, KAPI_DUYURULARI, bolgeAdiGuncelle } from './oyun/kapiAdlari';
import { paraBirimiKur } from './arayuz/paraBirimi';
import { BOLGE_DEGISIMI, bolgeDegisimiIstegi, bolgeIsinlanmasi, kapiSecimiIstegi, nesneOlayiIstegi } from '../../kopru/protokol/isinlanma.ts';
import { type BeceriKurali, canavarTurleri, kurallar, OYUNCU_MODELI, IRK_MODELLERI, modeldenIrk, giyimEkipmani, elSilahiTipi, solSilahTipi, OK_NO, YAY_TURLERI, OYUNCU_SES_MODELI, irkModeli, kurallariYukle, tumEsyalariYukle, esyaBulSunucu, esyaTablo, esyalariYukle, ganimetUret, ganimetYukle, gerekenDeneyim, magazaSayfalari, magazaSimgeleriniOnYukle, magazaKonum, magazaYukle, rastgele, esyaDegeriUygula, satisFiyati, type EsyaTanimi, iksirEsya, iksirBeceri, iksirleriYukle, parsomenler, parsomenKurallariniEkle, type IksirKurali, premiumDurumu } from './oyun/veri';
import * as savas from './oyun/savas';
import { Ses } from './oyun/ses';
import { Gokyuzu } from './dunya/gokyuzu';
import { Su } from './dunya/su';
import { EfektDeneme, type Tanecik } from './dunya/efektDeneme';
import { EfektYoneticisi } from './dunya/efekt';
import { sunucuyaBaglan, IpSiniriHatasi, type SunucuOturumu } from './ag/sunucu';
import { SifirlamaPenceresi } from './arayuz/sifirlamaPenceresi';
import { sifirlamaFiyatIstegi, sifirlamaIstegi } from '../../kopru/protokol/sinif.ts';
import { CIKIS_ANAHTARI, GirisEkrani, SWAP_ANAHTARI, YONETICI_ADI, otomatikGirisVar } from './arayuz/girisEkrani';
import { girisBeklenir } from './oyun/girisMuzigi';
import { duyguDegeri, duyguIstegi } from '../../kopru/protokol/komut.ts';
import { TAKAS_COIN, TAKAS_KOMUTU, takasCevabi, takasEkleIstegi, takasIptalIstegi, takasIstegi, takasOnayIstegi, type TakasPaketi } from '../../kopru/protokol/takas.ts';
import { TakasDurumu, takasUygula } from '../../kopru/protokol/takasDurumu.ts';
import { tarayiciKilidiniKur } from './arayuz/tarayiciKilidi';
import { sunucuVerisiniUygula } from './oyun/sunucuVerisi';
import { SunucuDunyasi } from './oyun/sunucuDunyasi';
import { Otopilot, otopilotAcikMi, type OtopilotKancalari } from './oyun/otopilot';
import { DURUM, DURUM_METNI } from '../../kopru/protokol/duyuru.ts';
import { dostEkleIstegi, dostListesiIstegi, dostSilIstegi } from '../../kopru/protokol/dost.ts';
import { mektupEsyaIstegi, mektupGonderIstegi, mektupListesiIstegi, mektupOkuIstegi, mektupSayisiIstegi, mektupSilIstegi, type MektupPaketi } from '../../kopru/protokol/mektup.ts';
import { alisAcIstegi, alisKapatIstegi, alisKurIstegi, alisListeIstegi, alisSatIstegi, pazarAcIstegi, pazarAlIstegi, pazarBirakIstegi, pazarCikarIstegi, pazarEkleIstegi, pazarKapatIstegi, pazarKurIstegi, pazarMalIstegi, pazarTabelaIstegi, type PazarPaketi } from '../../kopru/protokol/pazar.ts';
import { pusSatinAlIstegi, type PusKategorisi, type PusUrunu } from '../../kopru/protokol/pus.ts';
import { degisimListesiIstegi, degisimUygulaIstegi, GEZGIN_SSID } from '../../kopru/protokol/degisim.ts';
import { orsEfekti, orsMu } from '../../kopru/protokol/yukseltme.ts';
import { orsSistemi } from './oyun/yukseltme';
import { KLAN, KLAN_KURMA_ILETI, KLAN_LIDER, klanAtIstegi, klanAyrilIstegi, klanDavetCevabi, klanDavetIstegi, klanDevretIstegi, klanHataIletisi, klanKurIstegi, klanListesiIstegi, klanYardimciIstegi, type KlanPaketi } from '../../kopru/protokol/klan.ts';
import { adYasakli } from '../../kopru/protokol/olustur.ts';
import { DONUS_ARALIGI, HareketGonderici, donusIstegi } from '../../kopru/protokol/hareket.ts';
import { WIZ } from '../../kopru/protokol/opcode.ts';
import { PaketYazici } from '../../kopru/protokol/ikili.ts';
import { liderDevretIstegi, partiDavetCevabi, partiDavetiIstegi, partidenCikarIstegi, partiyiDagitIstegi, type PartiUyesi } from '../../kopru/protokol/parti.ts';
import { panoCikIstegi, panoKaydolIstegi, panoListeIstegi, panoUyeAraIstegi } from '../../kopru/protokol/partiPanosu.ts';
import { PartiDurumu } from '../../kopru/protokol/partiDurumu.ts';
import { ALTIN_NO as BANKA_ALTIN, BANKA_ISLEMI, SAYFA_YUVASI, bankaAcIstegi, bankaIslemIstegi, type BankaCevabi } from '../../kopru/protokol/banka.ts';
import { STAT_ANAHTARLARI, oturmaIstegi, statArtirmaIstegi } from '../../kopru/protokol/karakter.ts';
import { MAGAZA_HATALARI, MAGAZA_MENZILI, satinAlmaIstegi, satisIstegi, type MagazaCevabi } from '../../kopru/protokol/magaza.ts';
import { SOHBET_TURU, ozelHedefIstegi, sohbetIstegi, type SohbetPaketi } from '../../kopru/protokol/sohbet.ts';
import { skillPuaniIstegi } from '../../kopru/protokol/skillPuani.ts';
import { OldurmeSayaci } from './arayuz/oldurmeSayaci';
import { gorevSecimiIstegi, type GorevPaketi } from '../../kopru/protokol/gorev.ts';
import { diyalogVerisi, uygunGorevler } from './oyun/diyalogVeri';
import { kosulAl, ustaAnahtari, ustaEksigi, ustaMi, ustaSinifEngeli } from './oyun/ustaKosulu';
import { npcOlayiIstegi, secimCevabi, type SecimMesaji } from '../../kopru/protokol/diyalog.ts';
import { ESYA_YONU, esyaSilmeCevabi, esyaSilmeIstegi, esyaTamirIstegi, esyaTasimaIstegi, type TasimaCevabi } from '../../kopru/protokol/envanter.ts';
import { ALTIN_NO, GANIMET_HATALARI, GANIMET_KODU, esyaAlmaIstegi,kutuAcmaIstegi, type AlmaCevabi, type KutuIcerigi } from '../../kopru/protokol/ganimet.ts';
import { BECERI_HATALARI, BECERI_KOMUTU, spSinifi, beceriIstegi, partiHedefi, tip9BitisTuru, type BeceriPaketi, yenidenAtisAraligi } from '../../kopru/protokol/beceri.ts';
import { beceriDusmana, beceriFazi } from '../../kopru/protokol/digerSavas.ts';
import { beceriAnimSec, birakmaEfekti, etkiEfektleri, fazOynat, hazirlikEfekti, komboOynat, sprintMi, UcanEfektler, ucusSuresi, type EfektNolari } from './oyun/beceriGosterim';
import { bildirilenMesafe, hedefCanIstegi, saldiriIstegi, yenidenDogusIstegi } from '../../kopru/protokol/savas.ts';
import { CanavarYoneticisi, type YerlesimKaydi } from './oyun/yerlesim';
import { beceriVurusu, canavarVurusu, oyuncuVurusu, vurusAraligi } from './oyun/savas';

paraBirimiKur(); // "Noah" yok: ekrandaki her yazı Coin olur
const parametre = new URLSearchParams(location.search);
let HARITA = parametre.get('harita') ?? '14th_oldmoradon'; // girişten sonra karakterin bölgesine göre değişebilir (dunyayiKur)
let ayar = VARSAYILAN_AYAR; // basla() içinde bolgeler.json okunduktan sonra haritaAyari(HARITA) ile belirlenir
const SIS = new THREE.Color(0x9fb4c8);
/** Hedefin boyuna göre menzil: büyük canavarın merkezi uzaktadır (orijinal DistanceExceptRadius). */
const menzilDe = (h: { secimYaricapi: number }) => SALDIRI_MENZILI + Math.max(0, h.secimYaricapi - 0.8);
const SALDIRI_MENZILI = 5.0; // sunucu melee için 15 birim + silah menziline izin verir (User.cpp isInAttackRange); client temkinli ama içine girmeden vurur
/** Sürekli saldırıda kovalama eşik payı (m): menzil + KOVALAMA_PAYI aşılınca yürünür, menzil − DURMA_PAYI'nda durulur (titreme önleme, devnotes 26). */
const KOVALAMA_PAYI = 0.6, DURMA_PAYI = 0.8;
/** Saldırı paketinin mesafe alanı: menzil tablodan okunur (eşya listesindeki kopyalarda `menzil` alanı olmayabilir). */
const mesafeBildir = (silah: EsyaTanimi | null) => bildirilenMesafe(silah ? esyaTablo(silah.sunucuNo ?? silah.no)?.menzil : undefined);
let sonSehirDonus = -Infinity; // Town komutunun son kullanım zamanı (ms)
let sonKayitIstegi = -Infinity; // Save komutunun son gönderimi (ms)
const KAYIT_ARASI_MS = 300_000;
/** `/swapadmin`den önce oynanan normal karakter (`/swapchar` buraya döner); sekmeler arası kalıcı. */
const NORMAL_KARAKTER_ANAHTARI = 'ke_normal_karakter';
/** Town komutunun ışınlandığı Moradon şehir noktası (kullanıcı verdi). */
const SEHIR_NOKTASI: [number, number] = [304, 341];
/**
 * Oyuncu koşma hızı (m/sn). Sunucu kaynağı: SpeedHackUser() normal oyuncuda en çok 45, savaşçı/büyücü/rahipte 67 (= 45 × 1,5; Sprint %150 buff) izin verir;
 * hız paketi onda bir metre/sn biriminde olduğundan temel koşu 4,5 m/sn. Yürüme oranı (0,5) orijinalden doğrulanmadı.
 */
const OYUNCU_HIZI = 4.5;
/** Klavyeyle yürürken gidiş yönünün dönebileceği en yüksek hız (rad/sn): yumuşak, geniş kavisler. */
const YURUME_DONUS_HIZI = 3.2;
/** W + A/D basılıyken karakterin sürekli dönüş hızı (rad/sn): tuş basılı kaldıkça 360° dönebilir. */
const DIREKSIYON_HIZI = Math.PI / 3; // orijinal: A/D saniyede 60° (docs/hareket-mekanigi.md)
/** Orijinal yürüme hızı (m/sn); koşma bunun 3 katı. Geri giderken her zaman yürüme hızı. */
const YURUME_HIZI = 1.5;
/** Oturma: saniyede en çok canın / mananın yüzdesi kadar dolar (sonradan ayarlanabilir). */
const OTURMA_CAN_ORANI = 0.04;
const OTURMA_MANA_ORANI = 0.05;
/** Savaştan bu kadar saniye sonra oturulabilir. */
const OTURMA_SAVAS_BEKLEME = 4;

/** Klasik yükleme ekranı (harita açılışı ve haritalar arası geçiş). */
let yukleme: YuklemeEkrani | null = null;
const ADIMLAR: Record<string, number> = { 'Arazi yükleniyor…': 0.1, 'Nesneler yükleniyor…': 0.35, 'Karakterler yükleniyor…': 0.7 };
function durum(metin: string): void {
  const el = document.getElementById('yukleme-durum');
  if (el) el.textContent = metin;
  if (!yukleme) yukleme = new YuklemeEkrani();
  yukleme.ilerle(ADIMLAR[metin] ?? 0.05, metin.replace('…', '...'));
}

/** Harita/karakter geçişinde sayfa, bağlantının kapanışı tamamlanınca yenilenir; bu süre yalnız üst sınırdır (Exit'te sabit bekleme).
 *  Eski oturum sunucuda hâlâ açıksa girisEkrani.ts "already in the game" yanıtında 0,6 sn aralıkla yeniden dener. */
const GECIS_BEKLEME_MS = 500;
/** Sayfayı yeniler; giriş ekranı bu kez kendiliğinden giriş yapmaz (alanlar dolu gelir). */
const girisEkraninaDon = (gecikmeMs: number) => {
  try { sessionStorage.removeItem(SWAP_ANAHTARI); sessionStorage.setItem(CIKIS_ANAHTARI, '1'); } catch { /* depolama kapalı */ }
  setTimeout(() => location.reload(), gecikmeMs);
};
/** Sunucu bağlantısı biz kapatmadan koptu (sunucu yeniden başladı, köprü kapandı…): oyunun mesaj kutusu, OK ile giriş ekranı. */
let kopmaBildirildi = false;
const baglantiKoptu = () => {
  if (kopmaBildirildi) return; kopmaBildirildi = true;
  const ust = document.body.appendChild(document.createElement('div')); // giriş ve karakter oluşturma katmanlarının (9000-9100) üstünde; arkası tıklanamaz
  Object.assign(ust.style, { position: 'fixed', inset: '0', zIndex: '9500', background: 'rgba(0,0,0,.55)', pointerEvents: 'auto' });
  void tamamKutusu(ust, '', 'Disconnected from server', () => girisEkraninaDon(0))
    .catch(() => girisEkraninaDon(0));
};
/** Aynı internet bağlantısından fazla karakter: giriş ekranının üstünde oyunun mesaj kutusu; ileti ekranın durum satırında da kalır. */
function ipSiniriBildir(e: unknown): never {
  if (e instanceof IpSiniriHatasi) {
    const ust = document.body.appendChild(document.createElement('div'));
    Object.assign(ust.style, { position: 'fixed', inset: '0', zIndex: '9500', background: 'rgba(0,0,0,.55)', pointerEvents: 'auto' });
    void tamamKutusu(ust, 'Giriş Reddedildi', e.message, () => ust.remove()).catch(() => ust.remove());
  }
  throw e;
}

function yuklemeyiBitir(): void {
  if (yukleme) { yukleme.ilerle(1, ''); const y = yukleme; yukleme = null; setTimeout(() => y.kapat(), 500); }
}

async function basla(): Promise<void> {
  await bolgeleriYukle(); // bölge no → harita eşlemesi (bolgeler.json); sonra bu haritanın ayarı
  ayar = haritaAyari(HARITA);
  const tuval = document.getElementById('oyun') as HTMLCanvasElement;
  const cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: grafik().msaa });
  const cozunurlukAyarla = () => cizici.setPixelRatio(Math.min(devicePixelRatio, 2) * grafik().cozunurluk);
  cozunurlukAyarla();
  const sahne = new THREE.Scene();
  sahne.background = SIS.clone();
  sahne.fog = new THREE.Fog(SIS, 150, 600);
  // Işık şiddeti: eskiden hemi 1,6 + güneş 1,8 yüzeyleri 3 kata kadar aşırı aydınlatıyordu (zemin beyaza yanıyordu). Orijinal D3D ışığı gibi toplam ≈1. Deneme: ?isik=0.8 (çarpan)
  const ISIK = Number(parametre.get('isik') ?? 1);
  const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x6b5a45, 1.9 * ISIK);
  sahne.add(hemi);
  const gunes = new THREE.DirectionalLight(0xfff2dd, 1.5 * ISIK);
  gunes.position.set(40, 80, -30);
  sahne.add(gunes, gunes.target);

  const duzenlemeSozu = duzenlemeYukle(HARITA); // harita düzenlemesi arazi/nesne indirmeleriyle paralel okunur (yoksa 204)
  durum('Arazi yükleniyor…');
  const arazi = await Arazi.yukle(`/harita/${HARITA}`);
  arazi.sisAyarla(SIS, 150, 600);
  sahne.add(arazi.mesh);
  durum('Nesneler yükleniyor…');
  const su = await Su.yukle(`/harita/${HARITA}/su.json`, sahne, (x, z) => arazi.yukseklikAl(x, z)); // nehir, kanal, deniz (yoksa su yok)
  // DENEYSEL: .fxb tahmini efekt denemesi (bkz. efektDeneme.ts başı) — gerçek bir skill'e bağlı değil, yalnızca window.ke.efektDene() ile elle tetiklenir.
  const efektDeneme = await EfektDeneme.yukle('/efekt/dust.json');
  const efektTanecikleri: Tanecik[] = [];
  void GanimetKutusu.modelYukle();
  const halkaDoku = new THREE.TextureLoader().load('/esya/hedef_halka.png'); halkaDoku.colorSpace = THREE.SRGBColorSpace;
  const halka = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halkaDoku, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  halka.visible = false; halka.renderOrder = 2; sahne.add(halka);
  const halkaDuz = halka.geometry, halkaAlan = new THREE.PlaneGeometry(1, 1, 48, 48).rotateX(-Math.PI / 2); // portal / doğuş taşı halkası büyüktür: eğimde toprağa gömülmesin diye köşeleri araziye göre yükseltilir
  let giydirilen: object | null = null;
  let dokuAnimlari: DokuAnimasyonu[] = [];
  let tasKutulari: THREE.Box3[] = [], orsKutulari: THREE.Box3[] = [];
  try { const n = await nesneleriYukle(`/harita/${HARITA}/nesneler.glb`, undefined, await duzenlemeSozu); dokuAnimlari = n.animlar ?? []; tasKutulari = n.tasKutulari ?? []; orsKutulari = n.orsKutulari ?? []; sahne.add(n); } catch (e) { console.warn('Nesneler yüklenemedi', e); }
  // Kış görünümü: karlı sürümün süsleri (düzenlenmez, çarpışmasız) ve kar yağışı
  let kar: Kar | null = null;
  if (arazi.bilgi.kis) {
    try { const s = await nesneleriYukle(`/harita/${HARITA}/susler.glb`); dokuAnimlari = [...dokuAnimlari, ...(s.animlar ?? [])]; sahne.add(s); } catch (e) { console.warn('Süsler yüklenemedi', e); }
    kar = new Kar(`/harita/${HARITA}/kar.png`); sahne.add(kar.nokta);
  }
  // Performans: arazi, su ve harita nesneleri hiç hareket etmez; matrisleri bir kez hesaplanır, kare başı sahne matris dolaşımına girmez
  for (const o of sahne.children) if (['arazi', 'su', 'nesneler'].includes(o.name)) { o.updateMatrixWorld(true); o.traverse((c) => { c.matrixAutoUpdate = false; }); o.matrixWorldAutoUpdate = false; }
  durum('Karakterler yükleniyor…');
  await Promise.all([animBilgisiYukle(), silahBilgisiYukle(), pelerinBilgisiYukle(), esyalariYukle(), kurallariYukle(), magazaYukle(), ganimetYukle(), iksirleriYukle()]);
  parsomenKurallariniEkle();

  const hud = new Hud();
  hud.oyuncuOzeti = () => ({ altin: oyuncu.altin, seviye: oyuncu.seviye, sinif: oyuncu.sinif, irk: oyuncu.modelNo ? modeldenIrk(oyuncu.modelNo) : 12, stat: oyuncu.stat });
  const ses = new Ses();
  await ses.yukle();
  if (ayar.bolge) ses.muzikCal(ayar.bolge);
  const oyuncu = new Oyuncu();
  let sunucuOturumu: SunucuOturumu | null = null;
  let sunucuDunyasi: SunucuDunyasi | null = null;
  let otopilot: Otopilot | null = null; // arka plandaki sekmeyi oynatır (yalnız kullanıcının hesapları)
  let pvpSaldiriyor = false; // R ile seçili oyuncuya sürekli temel saldırı
  let pvpSonCanSn = 0;
  let secilenOyuncu: DigerOyuncu | null = null; // tıklanarak seçilen diğer oyuncu (parti daveti için)
  let secilenUye: number | null = null; // parti penceresinde seçilen üye (görünmese de parti skill'i ona gider)
  const takas = new TakasDurumu();
  let partiDavetiAcik = false; // takas ve parti davet kutuları aynı pencereyi kullanır
  let partiDavetKapat: (() => void) | null = null; // açık parti davet kutusunu cevapsız kapatır (davet eden çıkınca / süre dolunca sunucu PARTY_DELETE yollar)
  /** Parti durumu (üye listesi, lider, partideyim): sunucu WIZ_PARTY paketlerinden; mantık `kopru/protokol/partiDurumu.ts` içinde testlidir. */
  /** Kendi kaydımız (liderin kendisi sunucu listesinde gelmez; parti penceresine bu eklenir). */
  const benKaydi = (): PartiUyesi => ({ id: benimSoketNo, ad: oyuncu.ad, enCokCan: oyuncu.enCok, can: Math.ceil(oyuncu.can), seviye: oyuncu.seviye, sinif: oyuncu.sinif, enCokMana: oyuncu.enCokMana, mana: Math.ceil(oyuncu.mana), ulus: Math.floor(oyuncu.sinif / 100) });
  const parti = new PartiDurumu(() => benimSoketNo, () => benKaydi());
  /** Son skill attığımız düşman oyuncu: o oyuncu birkaç sn içinde ölürse öldürme sayılır (Moradon PK bölgesi olmadığı için sunucu KILLASSIST yollamaz). */
  let sonPvpHedefi: { id: number; t: number } | null = null; let pvpSeri = 0, pvpSonOldurme = -999;
  /** Arayüze verilen parti listesi: lider başta. */
  const partiListesi = (): PartiUyesi[] => parti.liste(benKaydi());
  /** `ad` verilirse (dost listesi) o oyuncu, yoksa seçili oyuncu davet edilir. */
  /** Atma/atama/devirde sunucu cevap yollamaz: üye listesi biraz sonra yeniden istenir. */
  const klanYenile = () => setTimeout(() => { if (klanim) sunucuOturumu?.gonder(WIZ.KLAN, klanListesiIstegi()); }, 700);
  const klanSunucudan = (p: KlanPaketi) => {
    const benim = 'id' in p && p.id === benimSoketNo;
    if (p.tur === 'liste') arayuz?.klanListesiGoster(p.liste);
    else if (p.tur === 'davet') arayuz?.klanDaveti(p.klanAdi, (kabul) => sunucuOturumu?.gonder(WIZ.KLAN, klanDavetCevabi(kabul, p.davetci, p.klanNo)));
    else if (p.tur === 'hata') { if (p.alt !== KLAN.KATIL || p.kod !== 11 || klanim) klanIletisi(klanHataIletisi(p.alt, p.kod)); } // sunucu "declined"ı reddedene de yollar; davet eden klandadır
    else if (p.tur === 'devredildi') klanYenile();
    else if (p.tur === 'pelerin') { if (p.klanNo && p.klanNo === klanim?.no && !KRAL_PELERINLERI.includes(gorunum.pelerinNo)) { gorunum.pelerinNo = p.pelerinNo; gorunum.renk = p.pelerinRengi; klanGiydir(); } }
    else if (p.tur === 'dagitildi' || (p.tur === 'ayrildi' && benim)) { klanim = null; arayuz?.klanDegisti(); klanGiydir(); hud.mesaj('Successfully quitted the clan. ', 'sistem'); }
    else if (p.tur === 'katildi' && benim) { if (klanim?.no !== p.klanNo) hud.mesaj('Successfully joined the clan. ', 'sistem'); klanim = { no: p.klanNo, ad: p.ad, derece: p.derece, gorev: p.gorev }; gorunum.pelerinNo = p.pelerinNo ?? -1; gorunum.renk = p.pelerinRengi ?? 0; arayuz?.klanDegisti(); klanGiydir(); } // sunucu bu paketi iki kez yollar (bölge + doğrudan)
    else if (p.tur === 'katildi' && p.klanNo === klanim?.no) klanYenile(); // klanıma biri katıldı (duyurusunu sunucu klan sohbetine yazar)
    else if (p.tur === 'gorev' && benim) { klanim = p.klanNo === 0 ? null : klanim && { ...klanim, gorev: p.gorev }; arayuz?.klanDegisti(); klanGiydir(); }
  };
  /** Sayı isteğinin cevabıyla "yeni mektup geldi" bildirimi aynı pakettir: beklenen cevap bayrakla ayrılır. */
  let mektupSayisiBekleniyor = false, okunanMektup = 0;
  const mektupGonder = (govde: Uint8Array) => sunucuOturumu?.gonder(WIZ.ALISVERIS_MERKEZI, govde);
  const pazarGonder = (govde: Uint8Array) => sunucuOturumu?.gonder(WIZ.PAZAR, govde);
  /** Satış penceresi hazırlanıyor ya da pazarım açık: yürüme, saldırı, skill/iksir, NPC ve takas kapalı. */
  const pazarda = () => !!arayuz?.pazarMesgul();
  /** Eşya listesine baktığım satıcı (-1: yok). */
  let bakilanPazar = -1;
  const tabela = (esyalar: number[], premium: boolean, alis = false) => ({ alis, premium, esyalar: esyalar.filter(Boolean) });
  /** Power Up Store: sunucunun yolladığı liste ve Cash/TL bakiyesi (pencere buradan okur). */
  const pusVerisi: { kategoriler: PusKategorisi[]; urunler: PusUrunu[]; cash: number; tl: number } = { kategoriler: [], urunler: [], cash: 0, tl: 0 };
  const pazarSunucudan = (p: PazarPaketi) => {
    switch (p.tur) {
      case 'ac': arayuz?.pazarAcSonucu(p.kod); return;
      case 'ekle': arayuz?.pazarKoySonucu(p.basarili); return;
      case 'cikar': arayuz?.pazarCikarSonucu(p.yuva); return;
      case 'kuruldu':
        if (p.kimlik === benimSoketNo) arayuz?.pazarKuruldu();
        else sunucuDunyasi?.pazarTabelasiAyarla(p.kimlik, tabela(p.esyalar, p.premium));
        return;
      case 'kapandi':
        if (p.kimlik === benimSoketNo) { arayuz?.pazarKapandi(); return; }
        sunucuDunyasi?.pazarTabelasiAyarla(p.kimlik, null);
        if (p.kimlik === bakilanPazar) { bakilanPazar = -1; arayuz?.pazarBakisKapandi(); }
        return;
      case 'tabela':
        if (p.kimlik !== benimSoketNo) sunucuDunyasi?.pazarTabelasiAyarla(p.kimlik, tabela(p.esyalar, p.premium, p.durum === 1));
        else if (pazarda()) oyuncu.pazarTabela = tabela(p.esyalar, p.premium, p.durum === 1); // satıştan sonra kendi tabelam
        return;
      case 'liste':
        if (!p.yuvalar) { hud.mesaj('Bu pazar listelenemedi.', 'sistem'); pazarGonder(pazarBirakIstegi()); return; }
        arayuz?.pazarListesi(p.yuvalar); bakilanPazar = p.kimlik; return; // sıra önemli: eski pencere kapanırken birak() bunu sıfırlar
      case 'dolu': arayuz?.pazarDolu(p.bakan); return;
      case 'al': arayuz?.pazarAlSonucu(p.basarili, p.yuva, p.kalan); return;
      case 'satildi': arayuz?.pazarSatildi(p.no, p.alici); return;
      case 'alisAc': arayuz?.alisAcSonucu(p.kod); return;
      case 'alisKuruldu': arayuz?.alisKuruldu(); return;
      case 'alisListe': arayuz?.alisListesi(p.yuvalar); bakilanPazar = p.kimlik; return; // sıra: 'liste' ile aynı
      case 'alisSattim': arayuz?.alisSattim(p.yuva, p.kalan); return;
      case 'alisAldim': arayuz?.alisAldim(p.yuva, p.satici); return;
      case 'alisBakilanKapandi': bakilanPazar = -1; arayuz?.pazarBakisKapandi(); return;
    }
  };
  const PAZAR_BAKMA_MESAFESI = 18; // sunucu: MAX_NPC_RANGE; uzaktan istenirse hiç cevap gelmez
  let sonPazarBak = 0;
  const pazarBak = (o: DigerOyuncu) => {
    if (performance.now() - sonPazarBak < 1000) return; // çift istek: eski pencerenin "bıraktım"ı yenisini de iptal ettirirdi
    if (!sunucuOturumu || oyuncu.olu || pazarda() || takas.asama !== 'yok') return;
    if (oyuncu.konum.distanceTo(o.konum) > PAZAR_BAKMA_MESAFESI) { hud.mesaj('Satıcıya yaklaşmalısın.', 'sistem'); return; }
    arayuz?.pazarBakisKapandi(); // başka bir satıcının listesi açıksa kapanır ("bıraktım" gider; yoksa o satıcı meşgul kalır)
    if (arayuz?.npcPencereAcik()) return;
    sonPazarBak = performance.now(); pazarGonder(o.pazarTabela?.alis ? alisListeIstegi(o.kimlik) : pazarMalIstegi(o.kimlik));
  };
  hud.pazarTik = pazarBak;
  const mektupSunucudan = (p: MektupPaketi) => {
    if (p.tur === 'sayi') { if (mektupSayisiBekleniyor) { mektupSayisiBekleniyor = false; arayuz?.mektupOkunmamis(p.adet); } else arayuz?.mektupGeldi(); }
    else if (p.tur === 'liste') { arayuz?.mektupListesi(p.eski, p.liste); if (!p.eski && p.liste) arayuz?.mektupOkunmamis(p.liste.length); }
    else if (p.tur === 'metin') arayuz?.mektupMetni(p.no ?? okunanMektup, p.metin);
    else if (p.tur === 'gonderildi') arayuz?.mektupGonderildi(p.sonuc);
    else if (p.tur === 'esya') arayuz?.mektupEsyaSonucu(p.sonuc);
    else arayuz?.mektupSilindi(p.nolar);
  };
  /** Orijinal 'O K' kutusu (klan kurma sonuçları ve retler). */
  const klanIletisi = (m: string) => { let kapat: (() => void) | undefined; void tamamKutusu(document.body, '', m, () => kapat?.()).then((k) => { kapat = k; }); };
  const partiDavetEt = (ad?: string) => {
    if (!sunucuOturumu) { hud.mesaj('Parti daveti için sunucu bağlantısı gerekiyor.', 'sistem'); return; }
    if (secilenOyuncu && !digerOyuncular.includes(secilenOyuncu)) secilenOyuncu = null; // ayrılmış oyuncu
    const kime = ad ?? secilenOyuncu?.ad;
    if (!kime) { hud.mesaj("Önce bir oyuncuya tıkla, sonra Party'ye bas.", 'sistem'); return; }
    sunucuOturumu.gonder(WIZ.PARTI, partiDavetiIstegi(kime, parti.partide));
    hud.mesaj(`Sent invitation to join the party to ${kime}.`, 'sistem');
    parti.davetGonderildi();
  };
  const PARTI_GERI = 'ke-parti-geri';
  /** Harita değiştirmeden önceki parti üyeleri: girince sırayla tekrar davet edilir (botlar 1-4 sn içinde cevaplar). */
  const partiyiGeriCagir = (ben: string) => {
    let k: { ad: string; uyeler: string[]; zaman: number } | null = null;
    try { k = JSON.parse(sessionStorage.getItem(PARTI_GERI) ?? 'null'); sessionStorage.removeItem(PARTI_GERI); } catch { return; /* depolama kapalı */ }
    if (!k || k.ad !== ben || Date.now() - k.zaman > 120_000) return;
    const oturum = sunucuOturumu;
    k.uyeler.forEach((ad, i) => setTimeout(() => { if (sunucuOturumu === oturum) partiDavetEt(ad); }, 3000 + i * 6000));
  };
  /** Kendi klanım (giriş bilgisi; kurma, katılma, ayrılma ve görev paketleriyle güncellenir). */
  let klanim: { no: number; ad: string; derece: number; gorev: number } | null = null;
  /** Kendi ırkım, pelerinim ve boya rengi; kolluğun derecesi klanim'den. */
  const gorunum = { irk: 0, pelerinNo: -1, renk: 0 };
  /** Klan değişince kendi pelerinim ve kolluğum; klansız kalınca yalnız kral pelerini kalır. */
  const klanGiydir = () => {
    const m = oyuncu.model; if (!m || !gorunum.irk) return;
    if (!klanim) gorunum.pelerinNo = klansizPelerin(gorunum.pelerinNo);
    void m.pelerinTak(gorunum.irk, gorunum.pelerinNo, gorunum.renk); void m.kollukTak(gorunum.irk, klanim?.derece ?? 0);
  };
  let sonCanIstegi = 0;
  let sonDonus = { t: 0, aci: NaN }; // sunucuya son bildirilen yön (WIZ_ROTATE)
  let sonIstenenHedef: Canavar | null = null; // sunucudan can bilgisi istenen son hedef
  let hareketGonderici: HareketGonderici | null = null; // sunucu bağlıyken oyuncu hareketini bildirir
  oyuncu.kurallariUygula();
  oyuncu.baslangicEsyalariVer();
  Varlik.arazi = arazi;
  const baslangic = new THREE.Vector2(...(ayar.baslangic ?? [arazi.genislik / 2, arazi.genislik / 2]));
  oyuncu.isinla(baslangic.x, baslangic.y, arazi);
  void tumEsyalariYukle(); // tüm eşya tablosu: zırh görünüm kaynakları için
  await oyuncu.modelYukle(Number(parametre.get('model')) || IRK_MODELLERI[12]); // çıplak El Morad erkek + eşyaya göre giyinme
  sahne.add(oyuncu.grup);

  // Canavarlar: başlangıç noktasının çevresine, türüne göre ayrı bölgelere (güvenli şehirlerde yok)
  const canavarlar: Canavar[] = [];
  const digerOyuncular: DigerOyuncu[] = []; // sunucudaki diğer oyuncular (canlı mod)
  const turler = ayar.canavar ? canavarTurleri() : [];
  for (const [i, tur] of turler.entries()) {
    const aci = (i / turler.length) * Math.PI * 2;
    const merkez = new THREE.Vector2(baslangic.x + Math.cos(aci) * (22 + i * 9), baslangic.y + Math.sin(aci) * (22 + i * 9));
    for (let k = 0; k < tur.adet; k++) {
      const c = new Canavar(tur, merkez.x + rastgele(-10, 10), merkez.y + rastgele(-10, 10));
      try { await c.modelYukle(); } catch (e) { console.warn('Canavar modeli yüklenemedi', tur.ad, e); continue; }
      sahne.add(c.grup);
      canavarlar.push(c);
    }
  }
  // Sunucu yerleşimi (K_NPCPOS) varsa canavarlar oradan, yaklaşınca doğurulur; yoksa yukarıdaki eski halka yerleşimi kullanılır.
  let yonetici: CanavarYoneticisi | null = null;
  try {
    const yanit = await fetch(`/harita/${HARITA}/canavar.json`);
    const kayitlar = ((await yanit.json()) as { yerlesim: YerlesimKaydi[] }).yerlesim;
    if (kayitlar?.length) yonetici = new CanavarYoneticisi(kayitlar, sahne, canavarlar, oyuncu);
  } catch { /* bu haritada yerleşim verisi yok */ }
  const kutular: GanimetKutusu[] = [];

  // NPC'ler: sunucu veritabanından dışa aktarılan npc.json (yoksa NPC olmaz)
  const npcler: Npc[] = [];
  const gmNpcler: Npc[] = []; let gmNpcGorunur = false; // GM Market NPC'si (sid 29990): yalnız GM karakterlere görünür; npcleriGuncelle listeye alır/çıkarır
  // npc.json "ek": aynı haritayı kullanan öteki bölgelerin NPC'leri; yalnız o bölgedeyken görünür (npcleriGuncelle)
  const bolgeNpcleri: Npc[] = []; let simdikiBolge = ayar.bolge ?? 0, gosterilenBolge = 0;
  try {
    const yanit = await fetch(`/harita/${HARITA}/npc.json`);
    const veri = (await yanit.json()) as { npc: NpcTanimi[]; ek?: NpcTanimi[] };
    await Promise.all([...veri.npc, ...(veri.ek ?? [])].map(async (t) => {
      const n = new Npc(t);
      try { await n.modelYukle(); } catch (e) { console.warn('NPC modeli yüklenemedi', t.ad, t.model, e); return; }
      if (t.sid === 29990) { gmNpcler.push(n); return; }
      if (t.bolgeler) { bolgeNpcleri.push(n); return; }
      sahne.add(n.grup); npcler.push(n);
    }));
  } catch { /* bu haritada NPC verisi yok */ }
  for (const n of npcler) if (n.tanim.satis > 0 && n.tanim.satis !== 999000) magazaSimgeleriniOnYukle(n.tanim.satis, true); // bu haritadaki satıcıların simgeleri arka planda önceden indirilir (pencere açılınca gecikme olmasın; GM Market ~1000 simge: yalnız tıklanınca)

  // Işınlanma kapıları: sunucu haritasındaki WARP_GATE (tür 5) nesneleri; sağ tıkla kullanılır (yanına gider, kapı listesi açılır).
  const kapilar: { indeks: number; sahip: number; konum: THREE.Vector2; kutu: THREE.Mesh }[] = [];
  const kapiMetinleri = new Map<number, { ad: string; duyuru: string }>(); // kapı no → İngilizce ad/duyuru (sunucu bunları .smd'den Korece gönderir; oyunda Korece yazı görünmez)
  let dogusNoktalari: DogusTasi[] = []; // yeniden doğma taşları (oyun/dogusTasi.ts)
  try {
    const sj = await (await fetch(`/harita/${HARITA}/sunucu.json`)).json() as { kapilar?: { id: number; ad: string; duyuru: string }[]; nesneOlaylari: (NesneOlayi & { sahip: number })[] };
    dogusNoktalari = dogusTaslari(sj.nesneOlaylari, tasKutulari);
    for (const k of sj.kapilar ?? []) kapiMetinleri.set(k.id, { ad: k.ad, duyuru: k.duyuru });
    for (const n of sj.nesneOlaylari) {
      if (n.tur !== 5 || n.durum !== 1) continue;
      const kutu = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 6, 10), new THREE.MeshBasicMaterial({ visible: false }));
      kutu.position.set(n.x, Math.max(n.y, arazi.yukseklikAl(n.x, n.z)) + 3, -n.z); sahne.add(kutu); // yukseklikAl oyun koordinatı alır (sahne z'si = −z)
      kapilar.push({ indeks: n.indeks, sahip: n.sahip, konum: new THREE.Vector2(n.x, n.z), kutu });
    }
  } catch { /* bu haritada kapı verisi yok */ }

  const kamera = new TakipKamerasi(tuval);
  // Skill efektleri (.fxb, OpenKO kaynağındaki parça mantığıyla): skill kullanılınca kendinde ve hedefte oynar
  const efektler = new EfektYoneticisi(sahne, kamera.kamera);
  // Gökyüzü: bölgenin .n3sky gün döngüsü (yoksa sabit renkler). Saat gerçek yerel saat; ?saat=12 ile zorlanır.
  const saatParam = parametre.get('saat');
  const gokyuzu = await Gokyuzu.yukle(`/harita/${HARITA}/gokyuzu.json`, sahne, hemi, gunes, (r) => arazi.sisAyarla(r, 150, (sahne.fog as THREE.Fog).far), saatParam !== null ? Number(saatParam) : null);
  // Orijinal kamera ayarı (Data/DefaultCamera.N3Camera): 55° görüş açısı, yakın 0,7, uzak 512; sis de uzak düzlemde biter.
  try {
    const ka = await (await fetch('/oyun/kamera.json')).json() as { fov: number; yakin: number; uzak: number; goz: number[]; bak: number[] };
    if (ka.uzak > 150) { kamera.ayarUygula(ka); (sahne.fog as THREE.Fog).far = ka.uzak; arazi.sisAyarla(SIS, 150, ka.uzak); }
  } catch { /* dosya yoksa kendi değerlerimiz kalır */ }
  const boyut = () => { cizici.setSize(innerWidth, innerHeight, false); kamera.boyutlandir(innerWidth, innerHeight); };
  addEventListener('resize', boyut); boyut();
  grafikDegisince(() => { cozunurlukAyarla(); boyut(); });

  // Yürüme/koşma ve oturma (görev çubuğu düğmeleri; C = otur, T = yürü/koş)
  let kosuyor = true;
  const oturDegistir = () => {
    if (oyuncu.olu || !oyuncu.model) return;
    const otur = !oyuncu.model.oturuyor;
    if (otur && hareketEdiyor) return; // koşarken/yürürken C (oturma) devre dışı (kullanıcı isteği)
    if (otur && oyuncu.savastanBeri < OTURMA_SAVAS_BEKLEME) { hud.mesaj('Savaş sırasında oturamazsın.', 'sistem'); return; }
    if (otur) { oyuncu.saldiriyor = false; pvpSaldiriyor = false; oyuncu.yuruHedef = null; acilacakKutu = null; oyuncu.yuruAcisi = null; oyuncu.model.oynat('bekle'); } // orijinal CommandSitDown: saldırı durur, hedef seçili kalır
    oyuncu.model.oturPozu(otur);
    sunucuOturumu?.gonder(WIZ.DURUM_DEGISTI, oturmaIstegi(otur)); // sunucu oturma sırasında yenilenmeyi hızlandırır
    hud.mesaj(otur ? 'Oturdun. Can ve mana hızla dolar.' : 'Ayağa kalktın.', 'sistem');
  };
  const kalk = () => { if (oyuncu.model?.oturuyor) { oyuncu.model.oturPozu(false); sunucuOturumu?.gonder(WIZ.DURUM_DEGISTI, oturmaIstegi(false)); } }; // sunucuya da bildirilir (yenilenme hızı oturma durumuna bağlı)
  /** Sersemletme (MAGIC_TYPE4 BuffType 47; orijinal CPlayerMySelf::Stun): sürerken yürünmez, saldırılmaz, skill/iksir ve /town kullanılmaz. Tutup tutmadığını sunucu belirler. */
  const sersem = () => oyuncu.buflar.some((b) => b.bitis > simdiSn() && kurallar?.yavaslatma?.[String(b.no)]?.turu === 47);
  const yuruKosDegistir = () => { kosuyor = !kosuyor; hud.mesaj(kosuyor ? 'Koşuyorsun.' : 'Yürüyorsun.', 'sistem'); };
  /** GM hızlanması: yetkisi GM olan karakter Shift'e basılı tutunca bu kat hızlanır. */
  const GM_SHIFT_HIZI = 5, GM_SHIFT2_HIZI = 7; // Shift: 5 kat; Shift + 2: 7 kat
  const gmCarpan = () => { if (!oyuncu.gm || !(tuslar.has('ShiftLeft') || tuslar.has('ShiftRight'))) return 1; return tuslar.has('Digit2') || tuslar.has('Numpad2') ? GM_SHIFT2_HIZI : GM_SHIFT_HIZI; };
  const hizAl = () => (kosuyor ? OYUNCU_HIZI : YURUME_HIZI) * oyuncu.hizCarpani * gmCarpan(); // hız buff'ı (Sprint) dahil
  const hareketAnimi = () => (kosuyor ? 'kos' : 'yuru');

  const simdiSn = () => performance.now() / 1000;
  /** Skill kullanımı (sunucu MagicInstance): seviye, MP, tekrar kullanım süresi; Type1 hedef ister, Type4 buff kendine uygulanır. */
  let benimSoketNo = 0;
  /** Skill efekt numaraları (Sprint'te altın toplanma yok: kullanıcı kararı). */
  /** Skill adı (sunucu tablosunda boş ya da küçük harfliyse client tablosundaki ad), baş harfi büyük. */
  const buyuAdi = (v: { ad: string }, no: number) => { const s = (arayuz?.beceriAdi(no) || v.ad || 'Skill').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  // Animasyon/efekt kuralları oyun/beceriGosterim.ts'te (Skill Editor önizlemesiyle ortak)
  const animSec = (no: number, silahTip = oyuncu.silah?.tip ?? 0): number | undefined => beceriAnimSec(no, arayuz?.beceriAnimNo(no) ?? parsomenler.get(no)?.anim, silahTip);
  /** Yakın dövüş skill animasyonu: çok vuruşlu skill'lerde orijinaldeki gibi iAct[0..2] art arda oynar (eskiden yalnız ilki oynuyordu). Toplam süreyi döndürür. */
  /**
   * Orijinal MagicSkillMng (MsgSend_MagicProcess, Tick, ProcessCombo, SuccessCast): hareketli skill'ler (iSelfAnimID1 ≥ 0) bütün skill'ler için ORTAK kilit koyar —
   * hazırlık sürerken, hazırlık bitince 0,3 sn (yay 0,1), yakın dövüşte kombo adımı başına 1,2 sn dolmadan başka skill basılamaz (sessizce reddedilir).
   * Bilinçli sapma: orijinaldeki ortak ReCastTime beklemesi (m_fRecastTime, ör. mage büyüsü sonrası 4,3 sn her skill kilitli) uygulanmaz; yalnız skill başına bekleme (sunucu ReCastTime × 90 ms) kalır.
   */
  let beceriKilidi = 0, beceriKilidiNo = 0; // ortak kilit, onu koyan skill'in kendisini tutmaz (onun sınırı kendi beklemesi: sunucunun kabul anı)
  /** Bekleme çubuğu sunucunun kabul anında bitsin: saat çözünürlüğü ve ağ oynaması için pay (sn). */
  const BEKLEME_PAYI = 0.05;
  const KOMBO_ADIMI = 1.2; // ProcessCombo: m_fComboTime > m_fAttackDelta × 1,2 (hız buff'ı yok: m_fAttackDelta = 1)
  const buyucuMu = () => [3, 9, 10].includes(oyuncu.sinif % 100); // mage kolu (sunucu JobGroupCheck: 3 çırak, 9 büyücü, 10 usta)
  const beceriKilitle = (sn: number, no: number) => { beceriKilidi = Math.max(beceriKilidi, simdiSn() + sn); beceriKilidiNo = no; };
  let komboZamanlari: ReturnType<typeof setTimeout>[] = [];
  const komboyuKes = () => { komboZamanlari.forEach(clearTimeout); komboZamanlari = []; };
  const beceriAnimiOynat = (no: number, animNo: number | undefined, zorla = false): number => {
    komboyuKes();
    const kombo = zorla || animNo === arayuz?.beceriAnimNo(no) ? arayuz?.beceriKombo(no) : undefined; // silaha göre değişen (Hoodwink…) tek vuruş; zorla: hazırlıklı skill'in vuruş zinciri
    return komboOynat(animNo, kombo, (an) => oyuncu.model?.beceriOynat(an), (an) => oyuncu.model?.numaraSure(an),
      (is, sn) => void komboZamanlari.push(setTimeout(() => { if (!oyuncu.olu) is(); }, sn * 1000)));
  };
  const efektNo = (no: number): EfektNolari => {
    const p = parsomenler.get(no);
    if (p) return { kendi: p.efektKendi, hedef: p.efektHedef, ucan: null, kendi2: null, parcaKendi: p.parcaKendi, parcaHedef: p.parcaHedef, aksiyonsuz: true };
    return { ...arayuz?.beceriEfekt(no) ?? { kendi: null, hedef: null, ucan: null, kendi2: null, parcaKendi: -1, parcaHedef: -1 }, ...(sprintMi(no, kurallar?.beceri[String(no)]) ? { kendi: null } : {}) };
  };
  const hazirlikEfektiniDurdur = (no: number, kok: THREE.Object3D) => { const id = efektNo(no).kendi; if (id) efektler.durdur(id, kok); };
  /** Alan skill'inin yeri sahne nesnesi olarak (uçan ve patlama efekti için). veri: oyun koordinatı [x, y, z]; sahne z = −oyun z. */
  const alanNesnesi = (veri: number[], yon?: THREE.Object3D | null) => {
    const n = new THREE.Object3D(); n.position.set(veri[0], arazi.yukseklikAl(veri[0], veri[2]), -veri[2]); if (yon) n.quaternion.copy(yon.quaternion); return n;
  };
  /** Sunucu modunda skill: isteği yollar; MP/hasar/buff sonucunu sunucu bildirir (0x18, 0x22, 0x31). Burada yalnız animasyon, ses ve istek vardır. */
  /** Süreli büyü (hazırlık > 0): hazırlanırken hedef/skill; yürümek iptal eder. */
  let buyuHazirlik: { no: number; hedefId: number } | null = null;
  /**
   * Büyü/ok hazırlığını bozar (orijinal MagicSkillMng::FailCast: MAGIC_FAIL + SKILLMAGIC_FAIL_CASTING; iletiyi sunucunun yansıttığı cevap yazar).
   * MAGIC_CANCEL (6) kullanılmaz: sunucuda "bu skill'in aktif buff'ını kaldır" demektir.
   */
  const hazirligiBoz = () => {
    if (!buyuHazirlik) return;
    sunucuOturumu?.gonder(WIZ.BECERI, beceriIstegi(BECERI_KOMUTU.BASARISIZ, buyuHazirlik.no, benimSoketNo, benimSoketNo, [0, 0, 0, -100]));
    oyuncu.beceriBekleme.delete(buyuHazirlik.no); // bozulan büyüyü sunucu saymaz: hemen yeniden denenebilir
    hazirlikEfektiniDurdur(buyuHazirlik.no, oyuncu.grup);
    buyuHazirlik = null; oyuncu.animKilidi = 0; beceriKilidi = 0;
  };
  /**
   * Büyü/ok hazırlığı başlarken karakter durur (orijinal StartSkillMagicAtTargetPacket → CommandMove(MD_STOP)): tıklayarak, E ile ve fareyle yürüme biter,
   * "durdum" paketi büyü isteğinden önce gider. Basılı tutulan W/S hazırlık boyunca yok sayılır (kullanıcı kararı; orijinalde büyüyü bozardı), yeni basış yine bozar.
   */
  const bastirilanTuslar = new Set<string>();
  const yurumeyiDurdur = () => {
    oyuncu.yuruHedef = null; acilacakKutu = null; acilacakNpc = null; otoIleri = false; sol.basili = false; kovalama = false; hareketEdiyor = false;
    bastirilanTuslar.clear(); for (const k of ['KeyW', 'KeyS']) if (tuslar.has(k)) bastirilanTuslar.add(k);
    hareketGonderici?.durdur(oyuncu.konum.x, oyuncu.konum.y, oyuncu.yuksek ?? 0);
  };
  /** Stat/skill sıfırlama ve terfide ayağın altında parlayan efekt: Priest "Superior healing" (sv 45, 111545/211545) hedef efekti 603 (devnotes 31). Yalnız görsel, yalnız kendi ekranımızda. */
  const parlama = () => void efektler.oynat(603, oyuncu.grup, { sure: 1.2 });
  /** Seviye atlama efekti: fx.tbl 30401 karu_levelup, 30402 elmo_levelup (OpenKO'daki 10012/10018 bu client tablosunda başka dosyalar). */
  const seviyeEfekti = (v: { ulus: number; grup: THREE.Object3D }) => void efektler.oynat(v.ulus === 1 ? 30401 : 30402, v.grup);
  const sifirlamaPenceresi = new SifirlamaPenceresi(document.getElementById('arayuz') ?? document.body, {
    giyiliVar: () => oyuncu.ekipman.some(Boolean), mesaj: (m) => hud.mesaj(m, 'sistem'),
    sormadanSifirlar: () => premiumDurumu.tur === 12 || oyuncu.envanter.some((e) => !!e && (e.sunucuNo ?? e.no) === 810512000), // sunucu NPCHandler.cpp ClassChange (RETURNTOKENS)
    fiyatSor: (tur) => sunucuOturumu?.gonder(WIZ.SINIF_DEGISTI, sifirlamaFiyatIstegi(tur)),
    onayla: (tur) => sunucuOturumu?.gonder(WIZ.SINIF_DEGISTI, sifirlamaIstegi(tur)),
  });
  const ucanEfektler = new UcanEfektler(sahne, efektler); // kaynaktan hedefe giden küre
  /** Sunucu modunda skill: isteği yollar; MP/hasar/buff sonucunu sunucu bildirir (0x18, 0x22, 0x31). Hazırlık süresi olan büyülerde sıra 1 (hazırla) → bekle → 2 (uçuş) → 3 (etki). */
  const sunucuBecerisi = (no: number, v: NonNullable<typeof kurallar>['beceri'][string], hedef: Canavar | null, dost: DigerOyuncu | null, merkezNokta?: THREE.Vector2, uyeKimligi?: number) => {
    // Alan skill'leri (moral ≥ 10) ve bütün partiye gidenler (moral 6, orijinal StartSkillMagicAtPosPacket): sunucu hedef kimliğini −1 ister; etki merkezi sData[0], sData[2] konumundadır (hedef varsa hedefin, yoksa kendi konumu)
    const alan = (v.moral ?? 0) >= 10 || v.moral === 6;
    const merkez = hedef ?? oyuncu, alanVeri = alan ? (merkezNokta ? [Math.round(merkezNokta.x), Math.round(arazi.yukseklikAl(merkezNokta.x, merkezNokta.y)), Math.round(merkezNokta.y)] : [Math.round(merkez.konum.x), Math.round(merkez.grup.position.y), Math.round(merkez.konum.y)]) : [];
    const hedefId = alan ? 0xffff : hedef ? hedef.agKimlik : dost ? dost.kimlik : uyeKimligi ?? benimSoketNo;
    const hedefGrup = alan ? alanNesnesi(alanVeri) : hedef ? hedef.grup : dost ? dost.grup : oyuncu.grup; // alan: uçan efekt seçilen yere gider
    const gonder = (komut: number) => { if (komut === BECERI_KOMUTU.ETKI) beklemeKur(simdiSn()); sunucuOturumu?.gonder(WIZ.BECERI, beceriIstegi(komut, no, benimSoketNo, hedefId, alanVeri)); };
    const animNo = animSec(no);
    const asil = hedef ?? dost; // canavar ya da (düşman/dost) oyuncu: yön, okçuluk ve uçan efekt için ortak
    if (dost && (v.moral ?? 0) === 7) sonPvpHedefi = { id: dost.kimlik, t: simdiSn() }; // düşman oyuncuya skill: öldürürsek sayaç artar
    const sure = (v.hazirlik ?? 0) * 0.1;
    // Bekleme: sunucu aynı skill'i ETKİ'den `aralik` sn sonra kabul eder; sıradaki atışta denetlenen paket (UCUS/ETKİ) basıştan `kast` sn sonra gider.
    const aralik = yenidenAtisAraligi(no, v, oyuncu.sinif), kast = v.tip === 2 ? 1.05 : sure;
    const beklemeKur = (etkiSn: number) => { if (aralik > 0) oyuncu.beceriBekleme.set(no, etkiSn + aralik - kast + BEKLEME_PAYI); };
    const tahminiUcus = asil ? ucusSuresi(oyuncu.konum.distanceTo(asil.konum)) : 0;
    // basışta ETKİ'nin tahmini anıyla kurulur; ETKİ gidince kesin değerle düzeltilir
    beklemeKur(simdiSn() + (v.tip === 2 && asil ? 1.05 + tahminiUcus + 0.05 : sure > 0 ? sure + (v.tip === 1 ? 0.35 : efektNo(no).ucan ? tahminiUcus : 0) : 0));
    const yakin = v.tip === 1 || !!arayuz?.beceriVurusAnim(no); // istemci tablosunda yakın dövüş (sunucu türü 3 olsa da: Blade of hate 106725)
    if (sure > 0 || (v.tip === 2 && asil)) yurumeyiDurdur(); // hazırlıklı skill ve okçuluk; anlık skill'ler (Sprint, vuruşlar) yürümeyi kesmez
    // Mage düşman büyüsü (hedefli 7, alan 10) atınca sürekli saldırı (R) kapanır: yoksa hazırlık bitince kovalama kendiliğinden sürer ve karakter hedefe yanaşır (kullanıcı kararı; diğer sınıflarda orijinaldeki gibi sürer).
    if (v.tip === 3 && (v.moral === 7 || v.moral === 10) && buyucuMu()) { oyuncu.saldiriyor = false; pvpSaldiriyor = false; }
    if (asil) { if (hedef) oyuncu.savastanBeri = 0; if (!hareketEdiyor) oyuncu.bak(asil.konum); }
    const adimSayisi = arayuz?.beceriKombo(no)?.length ?? 1;
    const arbalet = [oyuncu.ekipman[8]?.tip, oyuncu.ekipman[6]?.tip].includes(71); // arbalet: orijinal ANI_SHOOT_QUARREL_A/B (28/29), yay 26/27
    if (v.tip === 2 && asil) { // okçuluk: 1 hazırla (yay gerilir) → ≈1,05 sn sonra 2 uçuş (ok harcanır, hasar işlenir) → ok hedefe varınca 3 etki. Sunucu uçuşu 0,31–1,25 sn arasında kabul eder.
      const hazirlik = buyuHazirlik = { no, hedefId };
      const veri = () => [Math.round(asil.konum.x), Math.round(asil.grup.position.y), Math.round(asil.konum.y), 1];
      gonder(BECERI_KOMUTU.HAZIRLAMA);
      if (!hareketEdiyor) { oyuncu.animKilidi = 1.4; oyuncu.model?.beceriOynat(arbalet ? 28 : animNo ?? 26, true); }
      hazirlikEfekti(efektler, efektNo(no), oyuncu, 1.05);
      beceriKilitle(1.05 + 0.1, no); // SuccessCast: m_fDelay = 0,1 (yay)
      setTimeout(() => {
        if (buyuHazirlik !== hazirlik) return; buyuHazirlik = null; if (oyuncu.olu) return; // nesne kimliği: bozulup yeniden başlayan atışta eski zamanlayıcı işlemez; ölse de hazırlık kaydı silinir (yoksa sonraki skill'leri engellerdi)
        if (!hareketEdiyor) oyuncu.animKilidi = Math.max(0.15, oyuncu.model?.beceriOynat(arbalet ? 29 : 27) ?? 0); // orijinal MsgRecv_Flying: bırakma animasyonu ANI_SHOOT_ARROW_B (uçuşta)
        sunucuOturumu?.gonder(WIZ.BECERI, beceriIstegi(BECERI_KOMUTU.UCUS, no, benimSoketNo, hedefId, veri()));
        ucanEfektler.oynat(efektNo(no).ucan, oyuncu.grup, hedefGrup, efektNo(no).okSayisi); birakmaEfekti(efektler, efektNo(no), oyuncu);
        const ucus = ucusSuresi(oyuncu.konum.distanceTo(asil.konum));
        setTimeout(() => { beklemeKur(simdiSn()); sunucuOturumu?.gonder(WIZ.BECERI, beceriIstegi(BECERI_KOMUTU.ETKI, no, benimSoketNo, hedefId, veri())); }, ucus * 1000 + 50);
      }, 1050);
    } else if (sure > 0) { // süreli büyü
      const hazirlik = buyuHazirlik = { no, hedefId };
      gonder(BECERI_KOMUTU.HAZIRLAMA);
      beceriKilitle(sure + (v.tip === 1 ? adimSayisi * KOMBO_ADIMI : buyucuMu() ? 0 : 0.3), no); // hazırlık + (kombo adımları | m_fDelay 0,3; mage'de büyü animasyonu bitince sıradaki skill hemen basılabilir: kullanıcı kararı, sunucu kabul ediyor)
      if (!hareketEdiyor) { if (parsomenler.has(no)) oyuncu.model?.numaraOynat(animNo ?? 0); else oyuncu.model?.beceriOynat(animNo); oyuncu.animKilidi = sure; } // hazırlık hareketi son karede bekler (orijinal m_fCastFreezeTime), hazırlık bitince kesilir (SuccessCast → iSelfAnimID2)
      hazirlikEfekti(efektler, efektNo(no), oyuncu, sure);
      setTimeout(() => {
        if (buyuHazirlik !== hazirlik) return; buyuHazirlik = null; // iptal edildi (yürüdün ya da öldün)
        if (oyuncu.olu) return;
        gonder(BECERI_KOMUTU.UCUS); const ucus = ucanEfektler.oynat(efektNo(no).ucan, oyuncu.grup, hedefGrup);
        // Orijinal (MagicSkillMng): hazırlık süresi olan yakın dövüş skill'inde (Sword dancing, Howling sword…) hazırlık animasyonundan sonra VURUŞ animasyonu (iAct) oynar
        const vurus = v.tip === 1 ? beceriAnimSec(no, arayuz?.beceriVurusAnim(no), oyuncu.silah?.tip ?? 0) : undefined;
        if (vurus && !hareketEdiyor) oyuncu.animKilidi = Math.max(oyuncu.animKilidi, beceriAnimiOynat(no, vurus, true));
        // Orijinal SuccessCast: uçan efekti olmayan büyü hazırlık biter bitmez vurur; uçan efektli olan mermi hedefe varınca. Hazırlıklı yakın dövüş skill'i vuruş animasyonu için bekler.
        const bekleme = v.tip === 1 ? 0.35 : ucus;
        if (bekleme > 0) setTimeout(() => gonder(BECERI_KOMUTU.ETKI), bekleme * 1000); else gonder(BECERI_KOMUTU.ETKI);
      }, sure * 1000);
    } else {
      gonder(BECERI_KOMUTU.ETKI);
      if (yakin && (arayuz?.beceriAnimNo(no) ?? 0) >= 0) beceriKilitle(adimSayisi * KOMBO_ADIMI, no); // orijinal ProcessCombo: kombo adımı başına 1,2 sn
      if (yakin && (hedef || animNo)) oyuncu.animKilidi = beceriAnimiOynat(no, animNo); // duruyorken de koşarken/yürürken de AYNI (tam gövde) skill animasyonu; bitince hareket animasyonuna döner
    }
    if ((v.tip === 1 || v.tip === 7) && (hedef || animNo)) ses.modelSesi(OYUNCU_SES_MODELI, 'saldir');
  };
  // Sunucu ok skill'inde uçuşu (komut 2) bölgeye yaymaz: izleyen, hazırlıktan 1,06 sn sonra bırakma + uçan oku kendisi oynatır. Atan vazgeçerse (BASARISIZ ya da yeni hazırlık) iptal.
  // shortcut: sunucunun yalnız atana bildirdiği uçuş reddi (menzil, zamanlama; ok sayısı atıştan önce denetlenir) izleyende yine ok uçurur; gerekirse sunucu bu reddi bölgeye yaymalı.
  const okBirakmalari = new Map<number, ReturnType<typeof setTimeout>>(); // atan kimliği → bekleyen bırakma
  const okBirakmaIptal = (id: number) => { clearTimeout(okBirakmalari.get(id)); okBirakmalari.delete(id); };
  /**
   * Başka bir oyuncunun skill'i (sunucu bölgeye yayar: 1 hazırlık, 2 uçuş, 3 etki): kullananın skill animasyonu, uçan efekt ve vurulan canavar/oyuncunun darbe animasyonu.
   * Kendisinde/hedefte oynayan efektleri ETKI'de `beceriSunucudan` zaten ekler. Süreli ya da okçuluk skill'inde animasyon hazırlıkta, anlık skill'de etkide oynar (kendi akışımızla aynı).
   */
  const digerBeceriFazi = (o: DigerOyuncu, p: BeceriPaketi) => {
    const v = kurallar?.beceri[String(p.no)]; if (!v) return;
    const benimHedef = p.hedef === benimSoketNo;
    const hedefCanavar = sunucuDunyasi?.canavarlar.get(p.hedef) ?? null, hedefDigeri = sunucuDunyasi?.oyuncular.get(p.hedef) ?? null;
    const hedefKonum = hedefCanavar?.konum ?? hedefDigeri?.konum ?? (benimHedef ? oyuncu.konum : null);
    const hedefGrup = p.hedef === 0xffff && (v.moral ?? 0) >= 10 ? alanNesnesi(p.veri) : hedefCanavar?.grup ?? hedefDigeri?.grup ?? (benimHedef ? oyuncu.grup : null);
    const dusmana = beceriDusmana(v.tip, v.moral ?? 0), faz = beceriFazi(p.komut);
    if (hedefKonum && p.hedef !== p.kullanan && (dusmana || v.tip === 3)) o.bak(hedefKonum);
    if (faz !== 'hazirlik' && faz !== 'ucus' && faz !== 'etki') return;
    const g = { tip: v.tip, hazirlik: v.hazirlik ?? 0, animNo: animSec(p.no, o.silahTipi), tabloAnim: arayuz?.beceriAnimNo(p.no), vurusAnim: beceriAnimSec(p.no, arayuz?.beceriVurusAnim(p.no), o.silahTipi), kombo: arayuz?.beceriKombo(p.no), parsomen: parsomenler.has(p.no), efekt: { ...efektNo(p.no), kendi2: null } }; // iSelfFX2 yalnız atanın ekranında (orijinal SuccessCast)
    const ucan = () => ucanEfektler.oynat(efektNo(p.no).ucan, o.grup, hedefGrup, efektNo(p.no).okSayisi);
    fazOynat(faz, g, o, efektler, ucan);
    if (faz === 'hazirlik') {
      okBirakmaIptal(p.kullanan);
      if (v.tip === 2) okBirakmalari.set(p.kullanan, setTimeout(() => {
        okBirakmalari.delete(p.kullanan);
        if (!o.olu && sunucuDunyasi?.oyuncular.get(p.kullanan) === o) fazOynat('ucus', g, o, efektler, ucan);
      }, 1060));
    }
    if (faz === 'etki' && dusmana && p.hedef !== p.kullanan) { hedefCanavar?.agDarbe(); hedefDigeri?.darbeOynat(); }
  };
  /** Sunucudan gelen skill paketi: başarıda efektler (ve kendi buff'ımız), reddedilirse mesaj. */
  /**
   * İksir (orijinal MagicSkillMng: hareketsiz büyü, tablo iSelfAnimID1 = −1, karakter animasyonu yok): basınca kendi efekti (iSelfFX1) oynar,
   * `hazirlik` (CastTime) sn sonra WIZ_MAGIC_PROCESS ETKİ gider; can/mana ve adet YALNIZ sunucunun cevabıyla değişir (0x17 / 0x18 / 0x3D).
   * Bekleme: orijinaldeki gibi TEK sayaç (m_fRecastTimeNonAction): can/mana fark etmez, dolmadan basılan iksir sessizce reddedilir (kullanıcı kararı).
   * Süre = hazırlık + tablo ReCastTime, en az sunucunun 2,4 sn'si (PLAYER_POTION_REQUEST_INTERVAL; iki ETKİ arası daha kısaysa sunucu reddeder).
   * Can/mana doluyken de içilir ve harcanır (orijinal client engellemez, sunucu harcar).
   */
  // Kullanıcı kararı: iksirin yuvarlak (kendi) efekti her iksirde gövde hizasında, bel ekleminde (0, Hips) oynar; orijinal iSelfPart1 (−1/0/2) kullanılmaz.
  const govdeNoktasi = (v: { model: { kemikBul(i: number): THREE.Object3D | null } | null }) => v.model?.kemikBul(0) ?? null;
  let iksirHazir = 0, iksirSonEtki = 0; // bütün iksirlerde ortak bekleme; son iksirin ETKİ paketinin gidiş anı
  const iksirKullan = (ik: IksirKurali) => {
    // ikinci koşul: hazırlıksız iksir, hazırlıklıdan hemen sonra sunucunun 2,4 sn'sinden erken gitmesin
    if (oyuncu.olu || simdiSn() < iksirHazir || simdiSn() + ik.hazirlik < iksirSonEtki + ik.sunucuBekleme) return;
    if (oyuncu.blinkli) { hud.mesaj('Yanıp sönerken skill kullanamazsın.', 'sistem'); return; } // sunucu UserCanCast: göz kırparken iksir de reddedilir
    const yuva = oyuncu.envanter.findIndex((e) => e && (e.sunucuNo ?? e.no) === ik.esya);
    if (yuva < 0) return; // orijinal CheckValidCondition: çantada yoksa sessizce kullanılmaz
    iksirSonEtki = simdiSn() + ik.hazirlik;
    const hazir = iksirHazir = simdiSn() + Math.max(ik.hazirlik + ik.tabloBekleme, ik.sunucuBekleme);
    hud.mesaj(`Using ${ik.ad}`, 'beceri');
    for (const no of iksirBeceri.keys()) oyuncu.beceriBekleme.set(no, hazir); // çubukta bütün iksirler beklemede görünür
    if (ik.efektKendi) void efektler.oynat(ik.efektKendi, oyuncu.grup, { sure: Math.max(0.3, ik.hazirlik), azamiSure: Math.max(0.3, ik.hazirlik), nokta: govdeNoktasi(oyuncu) });
    const yolla = () => {
      if (oyuncu.olu) return;
      if (sunucuOturumu) { sunucuOturumu.gonder(WIZ.BECERI, beceriIstegi(BECERI_KOMUTU.ETKI, ik.beceri, benimSoketNo, benimSoketNo)); return; }
      // yerel mod (sunucu yok): sunucu kuralının aynısı — mutlak miktar, azamiye kırpılır, bir adet düşer
      if (ik.tur === 'can') oyuncu.can = Math.min(oyuncu.enCok, oyuncu.can + ik.miktar); else oyuncu.mana = Math.min(oyuncu.enCokMana, oyuncu.mana + ik.miktar);
      const e = oyuncu.envanter[yuva]; if (e) { if ((e.adet ?? 1) <= 1) oyuncu.envanter[yuva] = null; else e.adet = (e.adet ?? 1) - 1; }
      if (ik.efektHedef) void efektler.oynat(ik.efektHedef, oyuncu.grup); // iyileşme efekti ayaktan başlar (kullanıcı kararı)
      envanterYenile();
    };
    if (ik.hazirlik > 0) setTimeout(yolla, ik.hazirlik * 1000); else yolla();
  };
  const beceriSunucudan = (p: BeceriPaketi) => {
    const benim = p.kullanan === benimSoketNo;
    const ik = iksirBeceri.get(p.no);
    if (ik) { // iksir: kimsede animasyon yok; onaylanınca hedef efekti (orijinal MsgRecv_Effecting → iTargetFX), başkası içince onda da; ret sessiz (bekleme sürer)
      if (p.komut === BECERI_KOMUTU.ETKI && ik.efektHedef) { const v = benim ? oyuncu : sunucuDunyasi?.oyuncular.get(p.kullanan); if (v) void efektler.oynat(ik.efektHedef, v.grup); }
      if (benim && p.komut === BECERI_KOMUTU.ETKI && ik.sureliMiktar > 0 && ik.sure > 0) { // süreli iyileştirme: buff şeridinde geri sayımlı simge
        oyuncu.buflar = oyuncu.buflar.filter((b) => b.no !== p.no); oyuncu.buflar.push({ no: p.no, ad: ik.ad, bitis: simdiSn() + ik.sure, hiz: 0, ac: 0, sure: ik.sure });
      }
      return;
    }
    const kaynak = benim ? oyuncu.grup : sunucuDunyasi?.oyuncular.get(p.kullanan)?.grup ?? null;
    if (!benim && p.komut !== BECERI_KOMUTU.BASARISIZ) { const dig = sunucuDunyasi?.oyuncular.get(p.kullanan); if (dig) digerBeceriFazi(dig, p); }
    if (p.komut === BECERI_KOMUTU.BASARISIZ) {
      if (!benim && kaynak) hazirlikEfektiniDurdur(p.no, kaynak);
      if (!benim) { okBirakmaIptal(p.kullanan); const dig = sunucuDunyasi?.oyuncular.get(p.kullanan); if (dig?.duyguda) dig.animKilidi = 0; } // bozulan hazırlıkta duruş kilidi kalkar
      if (benim) {
        // Orijinal MsgRecv_Fail bekleme sayacına dokunmaz: anlık (kombo) skill reddedilse de, ıskalayan (-104) her skill'de de bekleme ve kombo kilidi sürer.
        const kural = kurallar?.beceri[String(p.no)];
        const beklemeSurer = p.veri[3] === -104 || (!!kural && !kural.hazirlik && kural.tip !== 2 && p.veri[3] !== -100);
        if (!beklemeSurer) { oyuncu.beceriBekleme.delete(p.no); beceriKilidi = 0; } // shortcut: hazırlıklı büyü/okta eski davranış, çünkü reddedilen hazırlıktan sonra uçuş/etki yine gönderiliyor
        const m = BECERI_HATALARI[p.veri[3]]; if (m) hud.mesaj(m.replace('%s', buyuAdi({ ad: '' }, p.no)), 'hasar');
      }
      return;
    }
    if (p.komut !== BECERI_KOMUTU.ETKI) return;
    if (!benim) sunucuDunyasi?.canavarlar.get(p.kullanan)?.agSaldiriOynat(p.hedef === benimSoketNo ? oyuncu.konum : sunucuDunyasi.oyuncular.get(p.hedef)?.konum, true); // canavar büyüsü (sunucu anlık büyüde yalnız ETKİ yollar)
    const v = kurallar?.beceri[String(p.no)];
    const hedefGrup = p.hedef === benimSoketNo ? oyuncu.grup : sunucuDunyasi?.canavarlar.get(p.hedef)?.grup ?? sunucuDunyasi?.oyuncular.get(p.hedef)?.grup ?? null;
    const hedefV = p.hedef === benimSoketNo ? oyuncu : sunucuDunyasi?.canavarlar.get(p.hedef) ?? sunucuDunyasi?.oyuncular.get(p.hedef);
    const kullanan = benim ? null : sunucuDunyasi?.oyuncular.get(p.kullanan) ?? null;
    const vurusAni = () => (benim ? oyuncu.model : kullanan?.model)?.numaraVurus(animSec(p.no, benim ? undefined : kullanan?.silahTipi) ?? 0) ?? 0;
    etkiEfektleri(efektler, efektNo(p.no), v, kaynak, hedefGrup, hedefV?.model, vurusAni);
    // Alan skill'i (hedef −1, konum veri[0..2]): hedef efekti o noktada (orijinal MsgRecv_Effecting). Yakın dövüşte (Blade of hate / Hell) vuruş karesinde.
    const alanEfekti = p.hedef === 0xffff && (v?.moral ?? 0) >= 10 ? efektNo(p.no).hedef : null;
    if (alanEfekti) {
      const nokta = alanNesnesi(p.veri, kaynak), oynat = () => void efektler.oynat(alanEfekti, nokta, { ...(v?.tip === 1 ? { sure: 0.8 } : {}), zeminKokte: true });
      if (v?.tip === 1) setTimeout(oynat, vurusAni() * 1000); else oynat();
    }
    // Yavaşlatma (Cold wave, Freeze…): ikinci türü 4 olan skill'de hasar paketi de bize gelir; buff paketini süre (veri[3]) ve hız (veri[5]) ayırır. Dirençle tutmazsa sunucu hiç yollamaz.
    const yavas = kurallar?.yavaslatma?.[String(p.no)];
    if (yavas && p.hedef === benimSoketNo && p.veri[3] > 0 && p.veri[5] === yavas.hiz) {
      oyuncu.buflar = oyuncu.buflar.filter((b) => b.no !== p.no);
      oyuncu.buflar.push({ no: p.no, ad: v?.ad || arayuz?.beceriAdi(p.no) || '', bitis: simdiSn() + p.veri[3], hiz: yavas.hiz, ac: 0, sure: p.veri[3] });
      if (yavas.turu === 47) { kalk(); hud.mesaj('Sersemledin!', 'sistem'); }
    } else if (p.hedef === benimSoketNo && v?.tip4) { // buff sunucuda kabul edildi (sunucu her hedefe ayrı yollar: başkasının bana yaptığı da)
      oyuncu.buflar = oyuncu.buflar.filter((b) => b.no !== p.no);
      // Sprint: etkiyi sunucunun "bitti" paketi kaldırır (±0,2 sn kayar); kendi sayacımız erken davranıp basışı reddettirmesin diye 0,5 sn pay.
      const kilit = benim && v.moral === 1 && v.tip4.turu === 6;
      oyuncu.buflar.push({ no: p.no, ad: v.ad || arayuz?.beceriAdi(p.no) || '', bitis: simdiSn() + v.tip4.sure + (kilit ? 0.5 : 0), hiz: v.tip4.turu === 6 ? v.tip4.hiz : 0, ac: v.tip4.ac, saldiriHizi: v.tip4.saldiriHizi, sure: v.tip4.sure, kilit });
    }
    // Stealth / Hide / Cat's, Lupine Eyes: yalnız sağ üstteki simge. Lupine Eyes (4) parti üyesinden de gelir; diğerleri yalnız kendi attığımızda.
    if (p.hedef === benimSoketNo && v?.tip9 && tip9BitisTuru(v.tip9.turu) && (benim || v.tip9.turu === 4)) {
      oyuncu.buflar = oyuncu.buflar.filter((b) => b.no !== p.no);
      oyuncu.buflar.push({ no: p.no, ad: v.ad, bitis: simdiSn() + v.tip9.sure, hiz: 0, ac: 0, sure: v.tip9.sure });
    }
  };
  // ---- Alan skill'i hedefleme (ör. Provoke): skill'e basınca yerde etki alanı halkası imleci izler; sol tık atar, sağ tık / Esc / skill'e tekrar basmak iptal eder.
  type Kural = NonNullable<typeof kurallar>['beceri'][string];
  let alanHedefi: { no: number; v: Kural } | null = null;
  let alanBasildi = false; const alanNoktasi = new THREE.Vector2();
  const alanHalka = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), new THREE.MeshBasicMaterial({ color: 0x8fd6e6, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthTest: false, forceSinglePass: true }));
  alanHalka.rotation.x = -Math.PI / 2; alanHalka.renderOrder = 999; alanHalka.visible = false; sahne.add(alanHalka);
  const alanHedeflemeBasla = (no: number, v: Kural) => {
    if (alanHedefi?.no === no) { alanHedeflemeBitir(); hud.mesaj('Alan seçimi iptal edildi.', 'sistem'); return; }
    alanHedefi = { no, v };
    const yaricap = Math.max(2, Math.min(v.tip7?.yaricap || v.tip3?.yaricap || v.tip4?.yaricap || 10, 40));
    alanHalka.scale.set(yaricap, yaricap, 1); alanHalka.visible = true;
    hud.mesaj(`${arayuz?.beceriAdi(no) ?? v.ad}: kullanmak için sol tıkla, vazgeçmek için sağ tıkla ya da Esc.`, 'sistem');
  };
  const alanHedeflemeBitir = () => { alanHedefi = null; alanHalka.visible = false; };
  const alanYeri = (e: PointerEvent | MouseEvent): THREE.Vector3 | null => {
    isin.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), kamera.kamera);
    return isin.intersectObject(arazi.mesh)[0]?.point ?? null;
  };
  /** Elde yay/arbalet varsa R'nin atacağı "Archery" skill'i (sınıf × 1000 + 3: 102003, 202003, 107003…). Sunucu yayla WIZ_ATTACK'ı reddeder. */
  const okAtisiNo = (): number | null => {
    if (!sunucuOturumu || ![oyuncu.ekipman[8], oyuncu.ekipman[6]].some((e) => YAY_TURLERI.includes(e?.tip ?? 0))) return null;
    const no = oyuncu.sinif * 1000 + 3;
    return kurallar?.beceri[String(no)]?.tip === 2 ? no : null;
  };
  const beceriKullan = (no: number) => {
    if (takas.asama === 'acik' || pazarda()) return; // orijinal: takas penceresi (ve pazar) açıkken kısayollar çalışmaz (sunucu da reddeder)
    if (sersem()) return; // orijinal IsCasting: sersemken skill ve iksir sessizce atılmaz
    const iksir = iksirBeceri.get(no); if (iksir) { iksirKullan(iksir); return; } // çubuktaki iksir (orijinalde de çubuğa iksirin skill'i konur: UIHotKeyDlg dwEffectID1)
    const parsomen = parsomenler.get(no);
    if (parsomen && !oyuncu.envanter.some((e) => e && (e.sunucuNo ?? e.no) === parsomen.esya)) return; // orijinal CheckValidCondition: çantada yoksa sessizce
    const v = kurallar?.beceri[String(no)];
    if (!v && !oyuncu.olu) { hud.mesaj("Bu skill sunucuda henüz yok.", "sistem"); return; } // ör. Magic blade: sunucu veritabanında tanımı yok
    if (!v || oyuncu.olu) return;
    // Beklemedeyken ya da kendisi hazırlanırken basış hiçbir tepki vermez (kullanıcı kararı: ileti, ses, animasyon, sıraya alma yok)
    if (oyuncu.beklemeSonu(no) > simdiSn() || buyuHazirlik?.no === no) return;
    const hizBuyusu = v.tip4?.turu === 6 && v.tip4.hiz > 100; // Sprint, Swift, Light feet, hız parşömeni
    // Orijinal: başka skill hazırlanıyor/kombosu sürüyor/ortak bekleme dolmadı → sessizce reddedilir. Hız skill'leri saldırırken de basılır (kullanıcı kararı).
    if (!hizBuyusu && (beceriKilidi > simdiSn() || (buyuHazirlik && buyuHazirlik.no !== no)) && beceriKilidiNo !== no && (arayuz?.beceriAnimNo(no) ?? 0) >= 0) return; // hazırlık sürerken kilit süresine bakmadan reddeder: mage'de kilit hazırlık bitişiyle aynı an bitiyor, zamanlayıcıdan önce basılan skill ilk atışı iptal ederdi
    if (oyuncu.blinkli) { hud.mesaj('Yanıp sönerken skill kullanamazsın.', 'sistem'); return; } // sunucu: m_bCanUseSkills = false (3 sn)
    const silahIletisi = arayuz?.beceriSilahEngeli(no); if (silahIletisi) { hud.mesaj(silahIletisi, 'beceri'); return; } // sunucuda genel silah denetimi yok
    if (v.seviye > 70) { hud.mesaj('This skill is not available.', 'beceri'); return; } // oyunda skill'ler 70'e kadar
    const agac = (v.sayfa ?? 0) % 10; // terfi ağaçlarında (5–8) gereken, karakter seviyesi değil o ağaca verilen skill puanıdır
    if (agac >= 5 && agac <= 8 ? oyuncu.skillPuanlari[agac] < v.seviye : oyuncu.seviye < v.seviye) { hud.mesaj(agac >= 5 && agac <= 8 ? `Required Skill Point : ${v.seviye}` : `Required Level : ${v.seviye}`, 'beceri'); return; }
    if (oyuncu.mana < v.msp) { hud.mesaj(spSinifi(oyuncu.sinif) ? 'Skill failed - Not enough SP' : 'Skill Failed - Not enough MP', 'beceri'); return; }
    let hedef: Canavar | null = null, dost: DigerOyuncu | null = null, uyeKimligi: number | undefined;
    if (v.tip === 2) { // okçuluk: yay (sol elde) ve ok gerekir
      if (!YAY_TURLERI.includes(oyuncu.ekipman[8]?.tip ?? 0) && !YAY_TURLERI.includes(oyuncu.ekipman[6]?.tip ?? 0)) { hud.mesaj('Skill failed - Improper item', 'beceri'); return; }
      // Sunucu kuralı (CheckExistItem): tek yığında Multiple shot 3, Arrow shower 5 ok; Infinite Arrow (800606000) taşıyana sorulmaz. Eksikse atış hiç başlamasın: reddi izleyenler öğrenemiyor.
      const tasiyor = (esya: number, adet: number) => oyuncu.envanter.some((e) => e && (e.sunucuNo ?? e.no) === esya && (e.adet ?? 1) >= adet);
      if (!tasiyor(OK_NO, efektNo(no).okSayisi ?? 1) && !tasiyor(800606000, 1)) { hud.mesaj('Skill failed - Not enough item', 'beceri'); return; }
      if (!sunucuOturumu) { hud.mesaj(`${v.ad} için sunucu bağlantısı gerekiyor.`, 'sistem'); return; }
    }
    const diger = v.tip === 0 || v.tip > 4; // terfi skill'leri: tür 0, 5–9 (iyileştirme, diriltme, dönüşüm…): hedef türü MORAL'den (7 düşman; 1–4 kendine/dosta), etkiyi sunucu uygular
    if (!sunucuOturumu && v.tip !== 1 && v.tip !== 4) { hud.mesaj(`${v.ad} için sunucu bağlantısı gerekiyor.`, 'sistem'); return; }
    // Düşman alanı (orijinal SKILLMAGIC_TARGET_AREA_ENEMY: Provoke, Fire burst, Torment…): yer tıklanarak seçilir, hedef gerekmez. Yakın dövüş alanı (Blade of hate) kendi çevresine.
    const alanDusman = v.moral === 10 && (diger || v.tip === 3 || v.tip === 4);
    if (alanDusman) { /* hedefsiz */ } else if (v.tip === 1 || v.tip === 2 || ((v.tip === 3 || diger) && v.moral === 7)) { // düşmana (yakın dövüş, okçuluk ya da büyü)
      hedef = oyuncu.hedef && !oyuncu.hedef.olu ? oyuncu.hedef : null;
      if (!hedef && sunucuOturumu && secilenOyuncu && digerOyuncular.includes(secilenOyuncu)) { // PvP: seçili başka oyuncuya düşman skill'i (sunucu düşmanlığı denetler)
        dost = secilenOyuncu;
        const menzilO = v.tip === 1 ? 6 : v.tip === 2 ? 35 : (v.menzil ?? 25);
        if (oyuncu.konum.distanceTo(dost.konum) > menzilO) { hud.mesaj('Skill failed - Too far', 'beceri'); return; }
      } else {
      if (!hedef) { hud.mesaj('No target selected.', 'sistem'); return; }
      const menzil = v.tip === 1 ? menzilDe(hedef) + 0.5 : v.tip === 2 ? 35 : (v.menzil ?? 25);
      if (oyuncu.konum.distanceTo(hedef.konum) > menzil) { hud.mesaj('Skill failed - Too far', 'beceri'); return; }
      }
    } else if (v.tip === 3 || v.tip === 4 || (diger && [1, 2, 3, 4, 6].includes(v.moral ?? 0))) { // kendine ya da dosta (iyileştirme, buff); 6 = bütün parti (hedefsiz)
      if (v.moral === 4) { // parti hedefi: kurallar kopru/protokol/beceri.ts partiHedefi
        const secili = secilenOyuncu && digerOyuncular.includes(secilenOyuncu) ? secilenOyuncu : null;
        const id = partiHedefi(v.tip, benimSoketNo, partiListesi().map((u) => u.id), secili?.kimlik ?? null, secilenUye);
        if (id === null) { hud.mesaj('No target selected.', 'sistem'); return; }
        if (id !== benimSoketNo) {
          const d = digerOyuncular.find((x) => x.kimlik === id) ?? null;
          if (!d) uyeKimligi = id; // görünmeyen üye (uzakta / başka haritada)
          else if (oyuncu.konum.distanceTo(d.konum) <= (v.menzil ?? 25) || partiListesi().some((u) => u.id === id)) dost = d; // üyede menzili sunucu denetler; yabancı uzaktaysa kendine
        }
      } else if ((v.moral ?? 1) !== 1 && v.moral !== 6) { if (secilenOyuncu && digerOyuncular.includes(secilenOyuncu) && oyuncu.konum.distanceTo(secilenOyuncu.konum) <= (v.menzil ?? 25)) dost = secilenOyuncu; }
      if (v.tip === 3 && !sunucuOturumu) { hud.mesaj(`${v.ad} için sunucu bağlantısı gerekiyor.`, 'sistem'); return; }
    } else { hud.mesaj(`${v.ad} henüz kullanılamıyor.`, 'sistem'); return; }
    kalk();
    if (sunucuOturumu && alanDusman && !alanBasildi) { alanHedeflemeBasla(no, v); return; } // alan skill'i: yer seçilir (halka imleci izler), sol tıkla atılır
    // Süreli hız skill'i (Swift) süren hazırlığın (ok germe) yerine geçer: o atış yapılmaz, beklemesi de silinir.
    if (hizBuyusu && v.hazirlik && buyuHazirlik) { komboyuKes(); oyuncu.beceriBekleme.delete(buyuHazirlik.no); hazirlikEfektiniDurdur(buyuHazirlik.no, oyuncu.grup); buyuHazirlik = null; }
    hud.mesaj(`Using ${buyuAdi(v, no)}`, 'beceri'); // orijinal IDS_SKILL_USE (sarı)
    if (sunucuOturumu) { sunucuBecerisi(no, v, hedef, dost, alanBasildi ? alanNoktasi : undefined, uyeKimligi); return; } // sunucu modu: kuralları sunucu uygular (MP, hasar, buff, bekleme)
    // Efekt istisnaları: Sprint'te altın toplanma (Ability_cast) yok, yalnız mavi rüzgâr izi (kullanıcı kararı); Defense tabloya uygun altın efektini kullanır.
    const efektId = { ...arayuz?.beceriEfekt(no) ?? { kendi: null, hedef: null }, ...(sprintMi(no, v) ? { kendi: null } : {}) };
    if (efektId?.kendi) void efektler.oynat(efektId.kendi, oyuncu.grup, { sure: v.tip4 ? 1.2 : 0.6 }); // kullanan kişide efekt
    oyuncu.mana -= v.msp;
    oyuncu.beceriBekleme.set(no, simdiSn() + v.yenidenKullanim * 0.09); // sunucu: ReCastTime × 90 ms
    oyuncu.savastanBeri = v.tip === 1 ? 0 : oyuncu.savastanBeri;
    if (v.tip === 1 && hedef) {
      if (!hareketEdiyor) { oyuncu.bak(hedef.konum); oyuncu.animKilidi = oyuncu.model?.beceriOynat(animSec(no)) || 0.8; } else oyuncu.animKilidi = oyuncu.model?.beceriOynat(animSec(no)) || 0.8; // skill tablosundaki animasyon; yürürken üst gövdede oynar
      ses.modelSesi(OYUNCU_SES_MODELI, 'saldir');
      vurusZamanlayici.push({ kalan: 0.45, hedef, beceri: v, hedefEfekt: efektId?.hedef ?? null });
    } else if (v.tip4) {
      // Buff skill'lerinde (Sprint, Defense…) karakter animasyonu oynatılmaz (kullanıcı isteği); yalnız efekt çıkar.
      oyuncu.buflar = oyuncu.buflar.filter((b) => b.no !== no);
      oyuncu.buflar.push({ no, ad: v.ad, bitis: simdiSn() + v.tip4.sure, hiz: v.tip4.turu === 6 ? v.tip4.hiz : 0, ac: v.tip4.ac, saldiriHizi: v.tip4.saldiriHizi, sure: v.tip4.sure, kilit: v.moral === 1 && v.tip4.turu === 6 });
      if (efektId?.hedef) void efektler.oynat(efektId.hedef, oyuncu.grup, { sure: 1.2 }); // buff'ta hedef efekti de kullanana uygulanır
    }
  };

  let esyaCikar: (p: number) => void = () => {};
  let eliHazirla: (e: EsyaTanimi, p: number) => boolean = () => true;
  // Orijinal arayüz (oyunun kendi UIF pencereleri); yüklenemezse eski basit arayüz kalır.
  let arayuz: OyunArayuzu | null = null;
  // Town: her haritanın kendi şehir noktası (haritalar.ts `sehir`). Sunucuda ışınlanma "durağan" hareket paketiyle bildirilir (test araçlarındaki yöntem).
  const sehreDon = () => {
    // Orijinal sunucu kuralı (CUser::Home): ölüyken, canı azami canın yarısının altındayken (kaçış engeli) ya da 1,2 sn'lik bekleme dolmadan town atılamaz.
    if (oyuncu.olu || sersem()) return;
    if (oyuncu.can < oyuncu.enCok / 2) { hud.mesaj('Caution: HP is less than 50%, does not meet the required amount to be moved to town.', 'sistem'); return; }
    const simdi = performance.now(); if (simdi - sonSehirDonus < 1200) return; sonSehirDonus = simdi;
    const [x, z] = ayar.sehir ?? ayar.baslangic ?? SEHIR_NOKTASI;
    kalk(); oyuncu.hedef = null; oyuncu.saldiriyor = false; oyuncu.yuruHedef = null;
    // Sunucu modu (orijinal paket WIZ_HOME): noktayı ve kuralı sunucu belirler (bağlanma taşı/başlangıç), ışınlama ISINLA paketiyle gelir
    if (sunucuOturumu) { sunucuOturumu.gonder(WIZ.SEHRE_DON, new Uint8Array(0)); return; }
    oyuncu.isinla(x, z, arazi); hud.mesaj('Returning to Town or a designated re-spawn point.', 'sistem');
  };
  // Örs (eşya yükseltme): paketler ve kurallar oyun/yukseltme.ts, pencere arayüzde
  const ors = orsSistemi({
    oyuncu, gonder: (g) => sunucuOturumu?.gonder(WIZ.ESYA_YUKSELT, g),
    engel: () => !sunucuOturumu || oyuncu.olu || pazarda() || takas.asama !== 'yok',
    ac: () => arayuz?.orsAc(), sonuc: (s) => { envanterYenile(); arayuz?.orsSonucu(s); },
  });
  try {
    const a = new OyunArayuzu({
      kok: document.getElementById('arayuz')!, oyuncu, kamera,
      esyaKusan: (i) => hud.esyaKusan(i), esyaAt: (k) => esyaAt(k),
      iksir: (no) => { const ik = iksirBeceri.get(no) ?? iksirEsya.get(no) ?? parsomenler.get(no) ?? [...parsomenler.values()].find((p) => p.esya === no); if (!ik) return null; const t = esyaBulSunucu(ik.esya); return { beceri: ik.beceri, esya: ik.esya, simge: t.simge, ad: t.ad }; },
      bankaIslem: (i) => bankaIslemSunucu(i),
      statSunucu: (ad) => {
        if (!sunucuOturumu) return false;
        if (ad === 'reset') { if (!oyuncu.olu && !pazarda() && takas.asama !== 'acik') sifirlamaPenceresi.sor(1); return true; } // Stat penceresindeki Reset düğmesi: skillSifirla ile aynı yol (fiyat → onay → sıfırlama)
        const no = (STAT_ANAHTARLARI as readonly string[]).indexOf(ad) + 1;
        if (no > 0 && oyuncu.bonusPuan > 0) sunucuOturumu.gonder(WIZ.STAT_DEGISTI, statArtirmaIstegi(no));
        return true;
      }, sohbetGonder: (mod, m) => sohbetGonder(mod, m),
      // spread: arayüz türünde karşılığı henüz olmayan alan derlemeyi bozmaz
      ...{ pus: () => pusVerisi, pusSatinAl: (kimlik: number, adet: number) => sunucuOturumu?.gonder(WIZ.OZEL_XSAFE, pusSatinAlIstegi(kimlik, adet)) },
      esyaTasi: (k, h) => {
        const e = oyuncu.yuvadaki(k);
        if (e && k.tur === 'c' && h.tur === 'e' && oyuncu.uygunYuvalarBen(e).includes(h.i)) { const neden = giyilemezNedeni(e); if (neden) { hud.mesaj(neden, 'sistem'); return; } }
        if (e && k.tur === 'c' && h.tur === 'e' && oyuncu.uygunYuvalarBen(e).includes(h.i) && !eliHazirla(e, h.i)) return; // iki elli silah: öbür el önce boşaltılır
        if (sunucuOturumu) {
          if (!sunucuTasi(k, h) && e) hud.mesaj('Eşyayı oraya taşıyamazsın.', 'sistem'); else envanterYenile();
          return;
        }
        if (!oyuncu.esyaTasi(k, h)) { if (e) hud.mesaj('Eşyayı oraya taşıyamazsın.', 'sistem'); return; }
        envanterYenile();
      },
      ipucuGoster: (e, ev, satin, tamir) => hud.ipucuGoster(e, ev, satin, tamir), tamirEt: (k) => tamirEt(k), tamirmi: () => !!aktifMagaza && aktifMagaza.npc.tanim.tur === 22, gmDukkani: () => aktifMagaza?.grup === 999000, ipucuGizle: () => hud.ipucuGizle(),
      mesaj: (t) => hud.mesaj(t, 'sistem'), statDegisti: () => {},
      partiDavet: (ad) => partiDavetEt(ad),
      klan: {
        bilgi: () => klanim,
        liste: () => sunucuOturumu?.gonder(WIZ.KLAN, klanListesiIstegi()),
        davet: () => {
          const h = secilenOyuncu && digerOyuncular.includes(secilenOyuncu) ? secilenOyuncu : null;
          if (!h) { hud.mesaj('Önce davet edeceğin oyuncuya tıkla.', 'sistem'); return; }
          sunucuOturumu?.gonder(WIZ.KLAN, klanDavetIstegi(h.kimlik)); hud.mesaj(`${h.ad} klana davet edildi.`, 'sistem');
        },
        ayril: () => sunucuOturumu?.gonder(WIZ.KLAN, klanAyrilIstegi()),
        at: (ad) => { sunucuOturumu?.gonder(WIZ.KLAN, klanAtIstegi(ad)); klanYenile(); },
        yardimci: (ad) => { sunucuOturumu?.gonder(WIZ.KLAN, klanYardimciIstegi(ad)); klanYenile(); },
        devret: (ad) => { sunucuOturumu?.gonder(WIZ.KLAN, klanDevretIstegi(ad)); klanYenile(); },
      },
      klanKur: (ad) => { if (!/^[A-Za-z0-9_]+$/.test(ad) || adYasakli(ad)) arayuz?.klanAdiSor(KLAN_KURMA_ILETI[3]); else if (sunucuOturumu) sunucuOturumu.gonder(WIZ.KLAN, klanKurIstegi(ad)); else klanIletisi(KLAN_KURMA_ILETI[6]); },
      ors,
      degisim: { // "Traveller" eşya değişimi (0xF1); pencere degisimPenceresi.ts
        listeIste: () => sunucuOturumu?.gonder(WIZ.DEGISIM, degisimListesiIstegi()),
        uygula: (npcKimligi, kayit) => sunucuOturumu?.gonder(WIZ.DEGISIM, degisimUygulaIstegi(npcKimligi, kayit)),
      },
      pazar: {
        ac: () => pazarGonder(pazarAcIstegi()),
        koy: (canta, yuva, no, adet, fiyat) => sunucuOturumu?.gonder(WIZ.OZEL_XSAFE, pazarEkleIstegi(canta, yuva, no, adet, fiyat)),
        cikar: (yuva) => pazarGonder(pazarCikarIstegi(yuva)),
        kur: (mesaj) => pazarGonder(pazarKurIstegi(mesaj)),
        kapat: () => pazarGonder(pazarKapatIstegi()),
        al: (yuva, no, adet, canta) => pazarGonder(pazarAlIstegi(yuva, no, adet, canta)),
        birak: () => { bakilanPazar = -1; pazarGonder(pazarBirakIstegi()); },
        alisAc: () => pazarGonder(alisAcIstegi()),
        alisKur: (istekler) => pazarGonder(alisKurIstegi(istekler)),
        alisKapat: () => pazarGonder(alisKapatIstegi()),
        alisSat: (canta, yuva, adet) => pazarGonder(alisSatIstegi(canta, yuva, adet)),
      },
      mektup: {
        liste: (eski) => mektupGonder(mektupListesiIstegi(eski)),
        oku: (no) => { okunanMektup = no; mektupGonder(mektupOkuIstegi(no)); },
        esyaAl: (no) => mektupGonder(mektupEsyaIstegi(no)),
        sil: (nolar) => mektupGonder(mektupSilIstegi(nolar)),
        yolla: (alici, konu, metin) => mektupGonder(mektupGonderIstegi(alici, konu, metin)),
      },
      dost: (i) => { if (!sunucuOturumu) return false; sunucuOturumu.gonder(WIZ.DOST, i.tur === 'liste' ? dostListesiIstegi() : i.tur === 'ekle' ? dostEkleIstegi(i.ad) : dostSilIstegi(i.ad)); return true; },
      seciliOyuncu: () => (secilenOyuncu && digerOyuncular.includes(secilenOyuncu) ? secilenOyuncu.kimlik : null),
      sehreDon,
      // Selam/kışkırtma (orijinal): sunucuya gider, herkese (kendimize de) yayılınca oynar; sunucusuz modda doğrudan
      emote: (no) => { if (oyuncu.olu || !oyuncu.model) return; kalk(); oyuncu.yuruHedef = null; if (sunucuOturumu) sunucuOturumu.gonder(WIZ.DURUM_DEGISTI, duyguIstegi(duyguDegeri(no))); else oyuncu.animKilidi = oyuncu.model.numaraOynat(no) || 0; },
      takas: { iste: () => takasIste(), cevap: (kabul) => takasCevap(kabul), ekle: (yuva, adet) => takasEkle(yuva, adet), onayla: () => takasOnayla(), iptal: () => takasIptalEt() },
      kaydet: () => {
        if (!sunucuOturumu) return false;
        if (performance.now() - sonKayitIstegi < KAYIT_ARASI_MS) return 'bekle'; // orijinal client: 5 dakikada bir
        sonKayitIstegi = performance.now(); sunucuOturumu.gonder(WIZ.KAYDET, new Uint8Array(0)); return true;
      },
      // Exit: bağlantı kapanır (sunucu karakteri kaydedip çıkarır), sayfa yeniden açılır; giriş ekranı bu kez kendiliğinden giriş yapmaz
      oyundanCik: () => {
        hud.mesaj('Oyundan çıkılıyor…', 'sistem');
        sunucuOturumu?.kapat(); sunucuOturumu = null; hareketGonderici = null;
        girisEkraninaDon(GECIS_BEKLEME_MS);
      },otur: () => oturDegistir(), yuruKos: () => yuruKosDegistir(), esyaCikar: (p) => esyaCikar(p), beceriKullan: (no) => beceriKullan(no), magazaSatinAl: (e) => magazaSatinAl(e), magazaSat: (i, adet) => magazaSat(i, adet), ganimetAl: (k, s) => hud.ganimetAl(k, s), haritaBilgi: () => ({ ad: HARITA, genislik: arazi.genislik }), npcler: () => npcler.map((n) => ({ ad: n.ad, x: n.konum.x, y: n.konum.y, sid: n.tanim.sid })), canavarlar: () => canavarlar, npcUluslari: () => new Map([...(sunucuDunyasi?.dostNpclar.values() ?? [])].map((d) => [d.protoNo, d.ulus])), kapilar: () => kapilar.map((k) => ({ x: k.konum.x, y: k.konum.y })),
      // Skill penceresindeki "Reset Skill": Kunabarl menüsüyle aynı yol (fiyat → onay → sıfırlama). Ölüyken, pazarda ve takasta kapalı (orijinal sunucu XSafe_Reset gibi).
      skillSifirla: () => { if (sunucuOturumu && !oyuncu.olu && !pazarda() && takas.asama !== 'acik') sifirlamaPenceresi.sor(2); },
      skillPuaniVer: (agac) => {
        const o = oyuncu.skillPuanlari;
        if (!sunucuOturumu) { hud.mesaj('Skill puanı için sunucu bağlantısı gerekiyor.', 'sistem'); return; }
        if (o[0] < 1) { hud.mesaj('No remaining skill point remains.', 'sistem'); return; }
        o[0]--; o[agac]++; // sunucu yalnız reddederse geri alınır
        sunucuOturumu.gonder(WIZ.SKILL_PUANI, skillPuaniIstegi(agac));
      },
      gorevler: () => [...gorevDurumlari.entries()],
      parti: () => ({ uyeler: partiListesi(), benimId: benimSoketNo }),
      oyuncular: () => digerOyuncular, // mini harita noktaları
      hedefOyuncu: () => (secilenOyuncu && digerOyuncular.includes(secilenOyuncu) ? secilenOyuncu : null),
      partiSec: (id) => { secilenUye = id; const d = digerOyuncular.find((x) => x.kimlik === id); if (d) { secilenOyuncu = d; oyuncu.hedef = null; } }, // parti penceresinde üyeye tıklayınca o oyuncu seçilir (buff/iyileştirme ona gider)
      partiAyril: (id) => sunucuOturumu?.gonder(WIZ.PARTI, partidenCikarIstegi(id)),
      partiLider: (id) => sunucuOturumu?.gonder(WIZ.PARTI, liderDevretIstegi(id)),
      partiDagit: () => sunucuOturumu?.gonder(WIZ.PARTI, partiyiDagitIstegi()),
      partiPanosu: { // sunucu her işlemin ardından listeyi yollar (kancalar.partiPanosu)
        iste: (sayfa, filtre) => sunucuOturumu?.gonder(WIZ.PARTI_PANOSU, panoListeIstegi(sayfa, filtre)),
        kaydol: (mesaj) => sunucuOturumu?.gonder(WIZ.PARTI_PANOSU, panoKaydolIstegi(mesaj)),
        araniyor: (siniflar, mesaj) => sunucuOturumu?.gonder(WIZ.PARTI_PANOSU, panoUyeAraIstegi(siniflar, mesaj)),
        cik: () => sunucuOturumu?.gonder(WIZ.PARTI_PANOSU, panoCikIstegi()),
      },
      diyalogSec: (sira) => { if (aktifDiyalog?.lua) sunucuOturumu?.gonder(WIZ.SECIM_MESAJI, secimCevabi(sira, aktifDiyalog.lua)); },
      durum: () => ({ oturuyor: !!oyuncu.model?.oturuyor, kosuyor }),
    });
    await a.baslat(); arayuz = a;
    hud.ganimetKancasi = (k) => a.ganimetGoster(k);
    for (const ad of (parametre.get('ui') ?? '').split(',').filter(Boolean)) void a.genel.ac(ad); // ?ui=re_minimap,re_el_party: pencere önizleme/hata ayıklama
    hud.mesajKancasi = (m, t) => a.bilgiMesaji(m, t);
  } catch (e) { console.warn('Orijinal arayüz yüklenemedi, basit arayüz kullanılacak', e); }

  // ---------------- Olaylar ----------------
  const envanterYenile = () => hud.envanterCiz(oyuncu);
  envanterYenile();
  /**
   * Sunucu modunda eşya taşıma/giyme/çıkarma: yerel kurallarla hemen uygulanır (akıcı), istek sunucuya gider; sunucu reddederse (0x1F "01 00") önceki hal geri yüklenir.
   * Cevaplar sırayla geldiği için bekleyen istekler kuyrukta tutulur.
   */
  const tasimaBekleyen: { env: (EsyaTanimi | null)[]; ekp: (EsyaTanimi | null)[]; kst: (EsyaTanimi | null)[]; geri?: () => void }[] = [];
  /** `eliHazirla` öbür eldeki eşyayı sunucuda gerçekten çıkarır; asıl giyme reddedilirse (ya da yerelde yapılamazsa) o eşya geri giydirilir. */
  let hazirlikGeri: (() => void) | null = null;
  const sunucuTasi = (k: YuvaKonumu, h: YuvaKonumu): boolean => {
    const geri = hazirlikGeri; hazirlikGeri = null;
    const e = oyuncu.yuvadaki(k); if (!e) { geri?.(); return false; }
    const kopya = (l: (EsyaTanimi | null)[]) => l.map((x) => (x ? { ...x } : null));
    const once = { env: kopya(oyuncu.envanter), ekp: kopya(oyuncu.ekipman), kst: kopya(oyuncu.kostum) };
    if (!oyuncu.esyaTasi(k, h)) { geri?.(); return false; }
    tasimaBekleyen.push({ ...once, geri: geri ?? undefined });
    const yon = k.tur === 'k' ? ESYA_YONU.KOSTUMDEN_CANTAYA : h.tur === 'k' ? ESYA_YONU.CANTADAN_KOSTUME
      : k.tur === 'c' ? (h.tur === 'c' ? ESYA_YONU.CANTADAN_CANTAYA : ESYA_YONU.CANTADAN_YUVAYA) : (h.tur === 'c' ? ESYA_YONU.YUVADAN_CANTAYA : ESYA_YONU.YUVADAN_YUVAYA);
    sunucuOturumu?.gonder(WIZ.ESYA_TASI, esyaTasimaIstegi(yon, e.sunucuNo ?? e.no, k.i, h.i));
    return true;
  };
  const tasimaCevabiSunucudan = (c: TasimaCevabi) => {
    const once = c.yenileme ? undefined : tasimaBekleyen.shift(); // yenileme (buff, seviye…) bekleyen taşımayı onaylamaz
    if (!c.basarili) {
      if (once) { oyuncu.envanter.splice(0, oyuncu.envanter.length, ...once.env); oyuncu.ekipman.splice(0, oyuncu.ekipman.length, ...once.ekp); oyuncu.kostum.splice(0, oyuncu.kostum.length, ...once.kst); tasimaBekleyen.length = 0; }
      hud.mesaj('Eşyayı oraya taşıyamazsın.', 'sistem'); envanterYenile(); once?.geri?.(); return;
    }
    if (c.azamiCan) oyuncu.enCok = c.azamiCan; if (c.azamiMana) oyuncu.enCokMana = c.azamiMana;
    oyuncu.sunucuVurus = c.hasar; oyuncu.sunucuSavunma = c.savunma; oyuncu.statEk = c.statEk!; oyuncu.direnc = c.direnc!; oyuncu.azamiAgirlik = c.azamiAgirlik!;
  };
  /** Sohbet (sunucu modu): mesaj sunucuya gider, herkes (kendimiz dahil) sunucudan geri alır. "/ad mesaj" özel mesajdır (alıcı önce sorgulanır, sunucu göndereni yankılamaz). */
  let ozelBekleyen: { ad: string; mesaj: string } | null = null;
  const sohbetGonder = (mod: string, mesaj: string): boolean => {
    if (/^\/town\s*$/i.test(mesaj.trim())) { sehreDon(); return true; }
    if (!sunucuOturumu) return false;
    let swap = /^\/swap\s+(\S+)\s*$/i.exec(mesaj.trim()); // "/swap <karakter>": aynı hesabın başka karakterine geçer (çıkış → yeniden otomatik giriş)
    if (swap?.[1].toLowerCase() === YONETICI_ADI) { hud.mesaj('Yönetici karaktere geçmek için /swapadmin yaz.', 'sistem'); return true; }
    if (/^\/swapadmin\s*$/i.test(mesaj.trim())) swap = ['', YONETICI_ADI] as unknown as RegExpExecArray; // "/swapadmin": yönetici karakteri (hesapta yoksa giriş ekranı oluşturur)
    if (swap?.[1].toLowerCase() === YONETICI_ADI && oyuncu.ad.toLowerCase() !== YONETICI_ADI) { try { localStorage.setItem(NORMAL_KARAKTER_ANAHTARI, oyuncu.ad); } catch { /* depolama kapalı */ } } // /swapchar dönülecek karakteri bilsin
    if (/^\/swapchar\s*$/i.test(mesaj.trim())) { // "/swapchar": "/swapadmin"in tersi; yönetici karakterden en son oynanan normal karaktere döner
      if (oyuncu.ad.toLowerCase() !== YONETICI_ADI) { hud.mesaj('Zaten normal karakterindesin; yönetici karaktere geçmek için /swapadmin yaz.', 'sistem'); return true; }
      let son = ''; try { son = localStorage.getItem(NORMAL_KARAKTER_ANAHTARI) ?? ''; } catch { /* depolama kapalı */ }
      const normaller = sunucuOturumu.karakterler.filter((k) => k.ad && k.ad.toLowerCase() !== YONETICI_ADI);
      const hedef = normaller.find((k) => k.ad.toLowerCase() === son.toLowerCase()) ?? normaller[0];
      if (!hedef) { hud.mesaj('Bu hesapta normal karakter yok.', 'sistem'); return true; }
      swap = ['', hedef.ad] as unknown as RegExpExecArray;
    }
    if (swap) {
      if (swap[1].toLowerCase() === oyuncu.ad.toLowerCase()) { hud.mesaj(`Zaten ${oyuncu.ad} ile oynuyorsun.`, 'sistem'); return true; }
      try { sessionStorage.setItem(SWAP_ANAHTARI, swap[1]); } catch { hud.mesaj('Karakter değiştirilemiyor: tarayıcı depolaması engelli.', 'sistem'); return true; }
      hud.mesaj(`${swap[1]} karakterine geçiliyor… oyun yeniden yüklenecek.`, 'sistem');
      // Hedef karakterin haritası biliniyorsa doğrudan oraya geçilir (yoksa giriş sonrası ikinci bir yenileme gerekir)
      const bolge = sunucuOturumu?.karakterler.find((k) => k.ad.toLowerCase() === swap[1].toLowerCase())?.bolge;
      const harita = (bolge !== undefined && BOLGE_HARITASI[bolge]) || HARITA.toLowerCase();
      setTimeout(() => haritayaGec(harita, GECIS_BEKLEME_MS), 800);
      return true;
    }
    const kmt = /^\/(stats[ıiİI]f[ıiİI]rla|skills[ıiİI]f[ıiİI]rla)\s*$/i.exec(mesaj.trim()); // kendi stat/skill puanlarını ücretsiz sıfırlar (sunucu +statsifirla / +skillsifirla); sonucu sunucunun cevabı günceller (statSifirlandi / skillSifirlandi)
    if (kmt) { sunucuOturumu.gonder(WIZ.SOHBET, sohbetIstegi(SOHBET_TURU.GENEL, /^stat/i.test(kmt[1]) ? '+statsifirla' : '+skillsifirla')); return true; }
    const esyaKmt = /^\/item\s+(\d{6,9})(?:\s+(\d{1,4}))?\s*$/i.exec(mesaj.trim()); // GM: "/item <eşya numarası> [adet]" → sunucu "+item" (her eşya: +N'liler ve unique'ler dahil; unique listesi docs/unique-esyalar.csv)
    if (esyaKmt) { sunucuOturumu.gonder(WIZ.SOHBET, sohbetIstegi(SOHBET_TURU.GENEL, `+item ${esyaKmt[1]}${esyaKmt[2] ? ' ' + esyaKmt[2] : ''}`)); return true; }
    // Command üst satırları sohbete "/private " gibi ön ek yazar: bunlar oyuncu adı değil. "/private ad mesaj" ve "/ad mesaj" fısıltıdır.
    // "/king" bilerek hiç ele alınmaz (kullanıcı kararı: King olduğu gibi kalır).
    const ust = /^\/(private|knights|gm|guardianmonster)(?:\s+|$)(.*)$/i.exec(mesaj.trim());
    if (ust && ust[1].toLowerCase() !== 'private') { hud.mesaj('Bu komut henüz hazır değil.', 'sistem'); return true; }
    const ozel = /^\/(\S+)\s+(.+)$/.exec(ust ? `/${ust[2]}` : mesaj);
    if (ozel) { ozelBekleyen = { ad: ozel[1], mesaj: ozel[2] }; sunucuOturumu.gonder(WIZ.SOHBET_HEDEFI, ozelHedefIstegi(ozel[1])); return true; }
    if (mesaj.trim().startsWith('/') && !/^\/king(\s|$)/i.test(mesaj.trim())) { hud.mesaj('Özel mesaj için: /ad mesaj', 'sistem'); return true; } // eksik komut genel sohbete düşmesin
    const tur = mod === 'shout' ? SOHBET_TURU.BAGIRMA : mod === 'party' ? SOHBET_TURU.PARTI : mod === 'clan' ? SOHBET_TURU.KLAN : SOHBET_TURU.GENEL;
    if (tur === SOHBET_TURU.PARTI && !parti.partide) { hud.mesaj('Bir partide değilsin.', 'sistem'); return true; }
    sunucuOturumu.gonder(WIZ.SOHBET, sohbetIstegi(tur, mesaj)); return true;
  };
  const DUYURU_TURLERI = new Set([7, 8, 11, 17, 24, 25, 26, 27, 28, 29]); // PUBLIC, WAR_SYSTEM, MONUMENT, ANNOUNCEMENT, CLAN/KROWAZ/DEATH/CHAOS duyuruları, ANNOUNCEMENT_WHITE
  let girisSessizSonu = 0; // oyuna girince sohbet penceresi boş kalır (kullanıcı isteği): bu ana kadar yalnız oyuncuların yazdıkları sohbete düşer
  // Orijinal client renkleri (GameProcMain.cpp): 2 özel, 3 parti, 4 force, 5 bağırma, 6 klan, 7-8 genel/savaş duyurusu, 12 GM. 15 (ittifak) o kaynakta yok: beyaz.
  const SOHBET_RENGI: Record<number, string> = { 2: '#80ffff', 3: '#00c0c0', 4: '#00c0c0', 5: '#f86605', 6: '#00ff00', 7: '#ffff00', 8: '#ffff00', 12: '#cd9bff' };
  const sohbetSunucudan = (s: SohbetPaketi) => {
    if (/^Item Upgrade (Succesfully|Failed) :/.test(s.mesaj)) { hud.mesaj(s.mesaj, 'sistem'); return; } // GM'e giden yükseltme oranı satırı (sunucu ItemUpgradeSystem.cpp, PUBLIC sohbet): sohbete değil Information'a (kullanıcı kararı, 2026-12-06)
    if (s.tur === SOHBET_TURU.TICARET) { arayuz?.tuccarSohbetiYaz(s.gonderen ? `${s.gonderen}: ${s.mesaj}` : s.mesaj); return; } // Bilgi penceresi → Merchant Chat sekmesi
    if (DUYURU_TURLERI.has(s.tur)) arayuz?.duyuruYaz(s.gonderen ? `${s.gonderen}: ${s.mesaj}` : s.mesaj); // Recent Notices sekmesine de yazılır (sohbette görünmeye devam eder)
    const ad = { [SOHBET_TURU.GENEL]: 'Normal', [SOHBET_TURU.OZEL]: 'Private', [SOHBET_TURU.PARTI]: 'Party', [SOHBET_TURU.BAGIRMA]: 'Shout', [SOHBET_TURU.KLAN]: 'Clan' }[s.tur as number];
    const renk = SOHBET_RENGI[s.tur] ?? '#ffffff';
    if (performance.now() < girisSessizSonu && (!s.gonderen || DUYURU_TURLERI.has(s.tur))) return;
    arayuz?.sohbetYaz(s.gonderen ? `${ad ? `[${ad}] ` : ''}${s.gonderen}: ${s.mesaj}` : s.mesaj, renk); // adı olmayan türler (GM dâhil) orijinaldeki gibi ön eksiz; ham numara yazılmaz
  };
  const ozelHedefSunucudan = (bulundu: boolean) => {
    const b = ozelBekleyen; ozelBekleyen = null; if (!b) return;
    if (!bulundu) { hud.mesaj('Failed to connect for a private chat', 'sistem'); return; }
    sunucuOturumu?.gonder(WIZ.SOHBET, sohbetIstegi(SOHBET_TURU.OZEL, b.mesaj));
    arayuz?.sohbetYaz(`[To ${b.ad}] ${b.mesaj}`, SOHBET_RENGI[SOHBET_TURU.OZEL]); arayuz?.ozelHedefAyarla(b.ad);
  };
  // ---------------- Takas (kurallar: kopru/protokol/takasDurumu.ts; pencere arayüzde). Envanter ve coin yalnız sunucu "tamam" deyince değişir.
  const TAKAS_MESAFESI = 8; // orijinal: hedef boyu + 5 m
  let takasKarsiGorundu = false; // GM'ler başkasına görünmez: hiç görmediğimiz karşı taraf "kayboldu" sayılmaz
  // Bağlantı koptuysa gonder hata fırlatır: yutulur ki pencere yine kapanabilsin (kopan oyuncunun takasını sunucu kendisi iptal eder)
  const takasGonder = (veri: Uint8Array) => { try { sunucuOturumu?.gonder(WIZ.TAKAS, veri); } catch { /* bağlantı yok */ } };
  const takasKarsisi = () => digerOyuncular.find((d) => d.kimlik === takas.karsi);
  const takasKarsiAdi = () => takasKarsisi()?.ad ?? 'Bir oyuncu';
  const takasBitir = (ileti?: string) => { takas.sifirla(); arayuz?.takasKapat(ileti); };
  const takasIptalEt = (ileti = `Trading with ${takasKarsiAdi()} has been canceled.`) => {
    if (takas.asama === 'yok') return;
    takasGonder(takas.asama === 'davet' ? takasCevabi(false) : takasIptalIstegi());
    takasBitir(ileti);
  };
  const takasIste = () => {
    if (!sunucuOturumu) { hud.mesaj('Takas için sunucuya bağlı olmalısın.', 'sistem'); return; }
    if (arayuz?.takasEngelliMi()) return; // Block Trade istek yollamayı da keser (devnotes 3b); Texts_us'ta bu duruma özel ileti yok
    if (takas.asama !== 'yok') { hud.mesaj('Zaten bir takastasın.', 'sistem'); return; }
    if (pazarda()) { hud.mesaj('Pazar açıkken takas yapılamaz.', 'sistem'); return; }
    if (partiDavetiAcik) { hud.mesaj('Önce parti davetine cevap ver.', 'sistem'); return; }
    const h = secilenOyuncu && digerOyuncular.includes(secilenOyuncu) ? secilenOyuncu : null;
    if (!h) { hud.mesaj('Önce takas yapacağın oyuncuya tıkla.', 'sistem'); return; }
    if (oyuncu.olu || h.olu || oyuncu.konum.distanceTo(h.konum) > TAKAS_MESAFESI) { hud.mesaj('Takas için oyuncuya yaklaşmalısın.', 'sistem'); return; }
    takas.baslat('istek', h.kimlik); takasKarsiGorundu = true;
    takasGonder(takasIstegi(h.kimlik)); arayuz?.takasBekle(h.ad);
  };
  const takasCevap = (kabul: boolean) => {
    if (takas.asama !== 'davet') return;
    takasGonder(takasCevabi(kabul));
    if (!kabul) { takasBitir(); return; }
    takas.baslat('acik'); arayuz?.takasAc(takasKarsiAdi());
  };
  const takasEkle = (yuva: number | 'coin', adet: number) => {
    const sonuc = takas.ekle(yuva, adet, yuva === 'coin' ? oyuncu.altin : oyuncu.envanter[yuva] ?? null);
    if (typeof sonuc === 'string') { hud.mesaj(sonuc, 'sistem'); arayuz?.takasEklendi(false); return; }
    takasGonder(takasEkleIstegi(sonuc.yuva, sonuc.no, sonuc.adet));
  };
  const takasOnayla = () => {
    if (takas.asama !== 'acik' || takas.onayladim) return;
    if (takas.bekleyen) { hud.mesaj('Eklenen eşyanın onayı bekleniyor.', 'sistem'); return; }
    takas.onayladim = true; takasGonder(takasOnayIstegi());
  };
  const takasSunucudan = (p: TakasPaketi) => {
    if (p.komut === TAKAS_KOMUTU.ISTEK) { // engelliyse, meşgulse ya da bir NPC penceresi açıksa hemen ret (cevapsız kalırsa iki taraf kilitlenir)
      // Açık parti daveti kutusu takas kutusunu sessizce reddetmesin: takas reddedilir ve oyuncuya söylenir
      if (partiDavetiAcik) hud.mesaj(`${digerOyuncular.find((d) => d.kimlik === p.isteyen)?.ad ?? 'Bir oyuncu'} takas istedi; parti daveti açıkken reddedildi.`, 'sistem');
      if (!arayuz || arayuz.takasEngelliMi() || pazarda() || partiDavetiAcik || takas.asama !== 'yok' || oyuncu.olu || arayuz.npcPencereAcik()) { takasGonder(takasCevabi(false)); return; }
      takas.baslat('davet', p.isteyen); takasKarsiGorundu = !!takasKarsisi(); arayuz.takasIstegi(takasKarsiAdi()); return;
    }
    if (takas.asama === 'yok') return;
    switch (p.komut) {
      case TAKAS_KOMUTU.CEVAP:
        if (takas.asama !== 'istek') return;
        if (!p.kabul) { takasBitir(`${takasKarsiAdi()} refused the request for a trade.`); return; }
        takas.baslat('acik'); arayuz?.takasAc(takasKarsiAdi()); return;
      case TAKAS_KOMUTU.EKLE:
        takas.eklemeSonucu(p.basarili); if (!p.basarili) hud.mesaj('Bu eşya takasa eklenemedi.', 'sistem'); arayuz?.takasEklendi(p.basarili); return;
      case TAKAS_KOMUTU.KARSI_EKLEDI:
        arayuz?.takasKarsiEkledi(p.no === TAKAS_COIN ? null : { ...esyaBulSunucu(p.no), sunucuNo: p.no, suru: p.dayanim }, p.adet); return;
      case TAKAS_KOMUTU.KARSI_ONAY: arayuz?.takasKarsiOnayladi(); return;
      case TAKAS_KOMUTU.BITTI:
        if (p.basarili) {
          takasUygula(oyuncu.envanter, takas.verilen, p.esyalar, (no, adet, dayanim) => { const t = esyaBulSunucu(no); return { ...t, sunucuNo: no, suru: dayanim, ...(t.sayilabilir ? { adet } : {}) }; });
          oyuncu.altin = p.coin; envanterYenile();
        }
        takas.sifirla(); arayuz?.takasBitti(p.basarili); return; // sonucu pencere yazar; başarısızlıkta sunucu ardından iptal de yollar (yok sayılır)
      case TAKAS_KOMUTU.IPTAL: takasBitir(`Trading with ${takasKarsiAdi()} has been canceled.`); return;
    }
  };
  /** Her karede: ölüm, karşı tarafın ölümü / uzaklaşması / kaybolması takası iptal eder (sunucu mesafeyi denetlemiyor). */
  const takasDenetle = () => {
    if (takas.asama === 'yok') return;
    const d = takasKarsisi(); takasKarsiGorundu ||= !!d;
    if (oyuncu.olu || (d ? d.olu || oyuncu.konum.distanceTo(d.konum) > TAKAS_MESAFESI + 5 : takasKarsiGorundu)) takasIptalEt();
  };
  /** Çöp kutusu: sunucu modunda sunucu onayıyla, yerelde hemen. */
  const silmeBekleyen: { k: YuvaKonumu; e: EsyaTanimi }[] = [];
  const esyaAt = (k: YuvaKonumu) => {
    const e = oyuncu.yuvadaki(k); if (!e) return;
    if (k.tur === 'k') { hud.mesaj('Kostümü yok etmek için önce çantana al.', 'sistem'); envanterYenile(); return; } // sunucu yalnız çanta ve giyiliden siler
    if (sunucuOturumu) { silmeBekleyen.push({ k, e }); sunucuOturumu.gonder(WIZ.ESYA_SIL, esyaSilmeIstegi(k.tur === 'e', k.i, e.sunucuNo ?? e.no)); return; }
    if (k.tur === 'c') oyuncu.envanter[k.i] = null; else oyuncu.ekipman[k.i] = null;
    hud.mesaj(`${e.ad} yok edildi.`, 'sistem'); envanterYenile();
  };
  const silmeSunucudan = (tamam: boolean) => {
    const b = silmeBekleyen.shift(); if (!b) return;
    if (!tamam) { hud.mesaj('Bu eşyayı yok edemezsin.', 'sistem'); return; }
    if (b.k.tur === 'c') oyuncu.envanter[b.k.i] = null; else oyuncu.ekipman[b.k.i] = null;
    hud.mesaj(`${b.e.ad} yok edildi.`, 'sistem'); envanterYenile();
  };
  /** Eşyayı giymek için sınıf/seviye/stat şartı: sağlanmıyorsa nedeni yazar (sunucu aynı şartla reddeder; öbür eldeki eşya boşuna çıkarılmasın diye giymeden ÖNCE sorulur). GM kısıtsızdır. */
  const giyilemezNedeni = (esya: EsyaTanimi): string | null => {
    if (oyuncu.yonetici) return null;
    const e = esyaDegeriUygula(esya), taban = oyuncu.sinif % 100;
    const MESLEK: Record<number, number[]> = { 1: [1, 5, 6], 2: [2, 7, 8], 3: [3, 9, 10], 4: [4, 11, 12], 5: [5, 6], 6: [6], 7: [7, 8], 8: [8], 9: [9, 10], 10: [10], 11: [11, 12], 12: [12] };
    if (e.sinif && e.sinif >= 13 && e.sinif <= 15) return 'You cannot equip this item because of your class.'; // sunucu 13-15'i yalnız Kurian sınıflarına verir
    if (e.sinif && e.sinif <= 12 && !(MESLEK[e.sinif] ?? [e.sinif]).includes(taban) && !priestSilahi(e.sinif, e.tip, oyuncu.sinif)) return 'You cannot equip this item because of your class.';
    if (e.gerekSeviye && oyuncu.seviye < e.gerekSeviye) return 'You cannot equip this item because your level is too low';
    const s = oyuncu.stat, gerek: [number | undefined, number, string][] = [[e.gerekGuc, s.str, 'You cannot equip this item because you don\'t have enough Strength stat points.'], [e.gerekSta, s.sta, 'You cannot equip this item because you don\'t have enough Health stat points.'], [e.gerekCev, s.dex, 'You cannot equip this item because you don\'t have enough Dexterity stat point'], [e.gerekZeka, s.int, 'You cannot equip this item because you don\'t have enough Intelligence stat point'], [e.gerekBuyu, s.cha, 'You cannot equip this item because you don\'t have enough Magic Power stat point']];
    for (const [g, mevcut, ileti] of gerek) if (g && mevcut < g) return ileti;
    return null;
  };
  /** İki elli silah (ya da öbür elde iki elli silah varken tek elli) giyilirken öbür eldeki eşya önce çantaya alınır; çanta doluysa false. */
  eliHazirla = (e: EsyaTanimi, p: number): boolean => {
    if ((p !== 6 && p !== 8) || !oyuncu.elCakismasi(e, p)) return true;
    const diger = p === 6 ? 8 : 6, o = oyuncu.ekipman[diger]; if (!o) return true;
    const f = oyuncu.envanter.indexOf(null); if (f < 0) { hud.mesaj('Your inventory is full.', 'sistem'); return false; }
    if (sunucuOturumu) {
      hazirlikGeri = null;
      if (!sunucuTasi({ tur: 'e', i: diger }, { tur: 'c', i: f })) return false;
      hazirlikGeri = () => { sunucuTasi({ tur: 'c', i: f }, { tur: 'e', i: diger }); envanterYenile(); };
      return true;
    }
    return oyuncu.esyaTasi({ tur: 'e', i: diger }, { tur: 'c', i: f });
  };
  hud.esyaKusan = (i) => {
    const env = oyuncu.envanter[i];
    if (env && (iksirEsya.has(env.sunucuNo ?? env.no) || [...parsomenler.values()].some((p) => p.esya === (env.sunucuNo ?? env.no)))) return; // iksir yalnız skill çubuğundan içilir (envanterde sağ tık işlemez)
    if (sunucuOturumu) { // sunucu modu
      const e = oyuncu.envanter[i]; if (!e) return;
      const p = oyuncu.ekipmanYuvasiBen(e); if (p < 0) { hud.mesaj('Bu eşyayı kuşanamazsın.', 'sistem'); return; }
      const neden = giyilemezNedeni(e); if (neden) { hud.mesaj(neden, 'sistem'); return; }
      if (!eliHazirla(e, p)) return;
      if (sunucuTasi({ tur: 'c', i }, { tur: 'e', i: p })) envanterYenile();
      return;
    }
    { const a = oyuncu.envanter[i]; if (a) { const neden = giyilemezNedeni(a); if (neden) { hud.mesaj(neden, 'sistem'); return; } const p = oyuncu.ekipmanYuvasiBen(a); if (p >= 0 && !eliHazirla(a, a.yuva === 0 && !oyuncu.yonetici ? 6 : p)) return; } }
    if (!oyuncu.esyaKusan(i)) { hud.mesaj('Bu eşyayı kuşanamazsın.', 'sistem'); return; }
    envanterYenile();
  };
  esyaCikar = (p) => {
    if (!oyuncu.ekipman[p]) return;
    if (sunucuOturumu) {
      const f = oyuncu.envanter.indexOf(null); if (f < 0) { hud.mesaj('Your inventory is full.', 'sistem'); return; }
      if (sunucuTasi({ tur: 'e', i: p }, { tur: 'c', i: f })) envanterYenile();
      return;
    }
    if (!oyuncu.esyaCikar(p)) { hud.mesaj('Your inventory is full.', 'sistem'); return; }
    envanterYenile();
  };
  /** Sunucu kutusundan al: istek yollanır; envanter/Coin/kutu ancak sunucunun 0x26 cevabıyla değişir. */
  const sunucuGanimetAl = (k: GanimetKutusu, secim: 'altin' | 'hepsi' | number) => {
    const gonder = (no: number, yuva: number) => sunucuOturumu?.gonder(WIZ.ESYA_AL, esyaAlmaIstegi(k.agTorba, no, yuva));
    if ((secim === 'altin' || secim === 'hepsi') && k.altin > 0 && k.agAltinYuva >= 0) gonder(ALTIN_NO, k.agAltinYuva);
    if (secim === 'hepsi') for (const y of [...k.agYuvalar]) gonder(y.no, y.yuva);
    else if (typeof secim === 'number' && k.agYuvalar[secim]) gonder(k.agYuvalar[secim].no, k.agYuvalar[secim].yuva);
  };
  const kutuBul = (torba: number) => kutular.find((k) => k.agTorba === torba);
  /** Ganimet kutusu canavarın görüntüsünün üstünde değil, yanında belirir (canavar boyutuna göre ~1,6–2,4 m yana; yön torba/kimlik numarasından türetilir, böylece aynı yerde ölenlerin kutuları üst üste binmez). */
  const kutuYani = (x: number, z: number, tohum: number, yaricap = 0.8): [number, number] => {
    const aci = (tohum * 2.399963) % (Math.PI * 2), uzak = 1.6 + yaricap * 0.9;
    return [x + Math.cos(aci) * uzak, z + Math.sin(aci) * uzak];
  };
  const ganimetDustuSunucudan = (torba: number, konum: { x: number; z: number; yaricap: number } | null, canavar: Canavar | null, zarli = false) => {
    const [kx, kz] = kutuYani(konum?.x ?? oyuncu.konum.x, konum?.z ?? oyuncu.konum.y, torba, konum?.yaricap);
    const k = new GanimetKutusu(kx, kz, 0, []);
    k.sahip = canavar; k.agTorba = torba; k.icerikGeldi = false; kutular.push(k); sahne.add(k.grup);
    if (!zarli) sunucuOturumu?.gonder(WIZ.KUTU_AC, kutuAcmaIstegi(torba)); // içerik hemen istenir: kutuya tıklanınca simgeler hazır olsun (zarlı kutuda zar ancak tıklayınca atılsın)
  };
  /** Oyuncu kutuyu açıyor: süre uzar; sunucu da tıklamayı öğrenir (cevapta içerik gelir; zarlı kutuda zar şimdi atılır). */
  const kutuyuAc = (k: GanimetKutusu) => { k.uzat(); if (k.agTorba) sunucuOturumu?.gonder(WIZ.KUTU_AC, kutuAcmaIstegi(k.agTorba, true)); hud.ganimetAc(k); };
  const kutuIcerigiSunucudan = (ic: KutuIcerigi) => {
    const k = kutuBul(ic.torbaNo); if (!k) return;
    if (ic.acildi) k.uzat(); // partide başkası açtıysa bizde de uzar
    k.altin = 0; k.esyalar = []; k.agYuvalar = []; k.agAltinYuva = -1;
    for (const y of ic.yuvalar) {
      if (y.no === ALTIN_NO) { k.altin += y.adet; k.agAltinYuva = y.yuva; continue; }
      const t = esyaBulSunucu(y.no); if (t.simge) new Image().src = t.simge;
      k.esyalar.push(t.sayilabilir ? { ...t, adet: y.adet } : { ...t }); k.agYuvalar.push({ yuva: y.yuva, no: y.no });
    }
    k.altinYuvasi = k.altin > 0; k.icerikGeldi = true;
    k.altinSatiri = k.agAltinYuva; k.yerler = k.agYuvalar.map((y) => y.yuva); // pencere satırı = sunucudaki kutu yuvası (alınan eşya diğerlerini kaydırmaz)
    if (!ic.dolu || k.bos) k.omur = 0;
    if (hud.acikGanimet === k) hud.ganimetAc(k.omur > 0 ? k : null); // pencere içerik gelmeden açıldıysa yenilenir
  };
  const almaCevabiSunucudan = (a: AlmaCevabi) => {
    if (a.torbaNo === undefined) { if (a.kod === GANIMET_KODU.HATA && !oyuncu.envanter.includes(null)) hud.mesaj('You cannot pick up the item because your item inventory is full. ', 'ganimet'); const m = GANIMET_HATALARI[a.kod]; if (m) hud.mesaj(m, 'hasar'); return; } // 4: eşya partide başkasına gitti (kutudan 3 ile düşülür)
    const k = kutuBul(a.torbaNo);
    const bana = a.kod !== GANIMET_KODU.PARTI_BILDIRIM; // 3: partide biri kutudan eşya aldı; bize bir şey gelmez, yalnız kutudan düşülür
    const kazanc = a.altin === undefined ? 0 : a.altin - oyuncu.altin; // orijinal: yazılan miktar yeni toplam − eski (parti payında adet gelmez)
    if (a.altin !== undefined) oyuncu.altin = a.altin;
    if (a.no === ALTIN_NO) { if (kazanc > 0) hud.mesaj(`Picked up ${kazanc} Coins.`, 'ganimet'); if (k) k.altin = 0; }
    else if (a.no !== undefined) {
      if (bana) {
        const t = esyaBulSunucu(a.no);
        if (a.cantaYuvasi !== undefined && a.cantaYuvasi >= 0) oyuncu.envanter[a.cantaYuvasi] = t.sayilabilir ? { ...t, adet: a.adet } : { ...t }; // sunucunun yuvası ve (yığınlıysa) toplam adedi
        hud.mesaj(`Picked up ${t.ad}`, 'ganimet');
      } else hud.mesaj(`${a.alan} got ${esyaBulSunucu(a.no).ad}`, 'ganimet'); // Texts_us 3413
      if (k) { const i = k.agYuvalar.findIndex((y) => y.yuva === a.kutuYuvasi); if (i >= 0) { k.esyalar.splice(i, 1); k.agYuvalar.splice(i, 1); k.yerler.splice(i, 1); } }
    }
    envanterYenile();
    if (!k) return;
    if (!k.icerikGeldi) { sunucuOturumu?.gonder(WIZ.KUTU_AC, kutuAcmaIstegi(k.agTorba)); return; } // içeriği henüz bilinmeyen kutu boş sanılıp silinmesin
    const acik = hud.acikGanimet === k; // partide başkasının alması kapalı pencereyi açmasın, başka kutunun penceresini kapatmasın
    if (k.bos) { k.omur = 0; if (acik) hud.ganimetAc(null); } else if (acik) hud.ganimetAc(k); // omur 0: model bir sonraki karede sahneden kalkar
  };
  hud.ganimetAl = (k, secim) => {
    if (k.agTorba) { sunucuGanimetAl(k, secim); return; } // sunucu modu: alma sunucuda yapılır, sonuç 0x26 ile gelir
    const al = (i: number): boolean => {
      const e = k.esyalar[i];
      if (!oyuncu.esyaEkle(e)) { hud.mesaj('Your inventory is full.', 'sistem'); return false; }
      hud.mesaj(`Picked up ${e.ad}`, 'ganimet'); k.esyalar.splice(i, 1); k.yerler.splice(i, 1); return true;
    };
    if (secim === 'altin' || secim === 'hepsi') {
      if (k.altin > 0) { oyuncu.altin += k.altin; hud.mesaj(`Picked up ${k.altin} Coins.`, 'ganimet'); k.altin = 0; }
    }
    if (secim === 'hepsi') { while (k.esyalar.length && al(0)) { /* hepsini al */ } }
    else if (typeof secim === 'number') al(secim);
    envanterYenile();
    if (k.bos) { k.omur = 0; hud.ganimetAc(null); } else hud.ganimetAc(k);
  };
  /**
   * Ölümde deneyim kaybı (sunucu OnDeathKilledNpc + ExpChange): bölgede ExpLost varsa ve seviye ≥ 6 ise seviyenin en çok deneyiminin 1/20'si gider.
   * Deneyim sıfırın altına inerse seviye düşer: yeni seviyenin tavanı alınır, kalan ondan çıkarılır (sunucudaki hesapla aynı).
   */
  const deneyimKaybet = (kayip: number): void => {
    if (oyuncu.seviye < 6 || kayip <= 0) return;
    if (oyuncu.deneyim - kayip >= 0) { oyuncu.deneyim -= kayip; return; }
    const eski = oyuncu.deneyim;
    oyuncu.seviye--;
    const fark = eski + Math.floor(gerekenDeneyim(oyuncu.seviye) / 20);
    oyuncu.deneyim = gerekenDeneyim(oyuncu.seviye);
    oyuncu.canManaHesapla(true); // seviye değişince can/mana yeniden hesaplanıp dolar
    deneyimKaybet(fark);
  };
  hud.yenidenDog = () => {
    if (sunucuOturumu) { sunucuOturumu.gonder(WIZ.YENIDEN_DOGUS, yenidenDogusIstegi()); return; } // sunucu canı doldurur ve yeni konumu bildirir
    // Sunucu Regene: START_POSITION (bölge 21: 264,302 + 0..3 rastgele), canı tam doldurur (mana değişmez), 5 sn göz kırpma
    oyuncu.isinla(baslangic.x + Math.floor(Math.random() * 4), baslangic.y + Math.floor(Math.random() * 4), arazi); oyuncu.can = oyuncu.enCok;
    oyuncu.hedef = null; oyuncu.yuruHedef = null; oyuncu.buflar = []; kalk(); oyuncu.model?.oynat('bekle');
    oyuncu.blinkBitis = simdiSn() + 3;
  };

  const tuslar = new Set<string>();
  let otoIleri = false; // E ile açılan otomatik ilerleme
  /**
   * Süren vuruş ya da skill animasyonunu HEMEN keser (W/A/S/D ve R; devnotes 27 combo). Yalnız görüntü kesilir: sunucuya gitmiş skill'in etkisi sürer.
   * Hazırlık (cast) sürüyorsa orijinaldeki gibi bozulur (R → Action(PSA_BASIC) → ProcessCasting → FailCast; W/S için ana döngü; A/D dönüşü bozmaz).
   */
  const saldiriAniminiKes = () => {
    const m = oyuncu.model;
    if (!m || oyuncu.olu || m.oturuyor) return;
    hazirligiBoz(); komboyuKes();
    const kesilecek = oyuncu.animKilidi > 0 || m.aktifAd.startsWith('saldir');
    oyuncu.animKilidi = 0;
    if (kesilecek && m.aktifAd !== 'kos' && m.aktifAd !== 'yuru') m.oynat('bekle', true, 0.05); // yürünüyorsa ana döngü hareket animasyonuna geçer
  };
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return; // sohbet yazarken oyun tuşları çalışmasın
    tuslar.add(e.code);
    if (!e.repeat) bastirilanTuslar.delete(e.code); // yeni basış: hazırlığı bilerek bozar
    // W/A/S/D: skill animasyonu yarıda kesilir (kullanıcı isteği). Basılı tutulan tuş değil yeni basış: koşarken atılan skill'in animasyonu oynar.
    if (!e.repeat && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) && oyuncu.animKilidi > 0 && !buyuHazirlik && takas.asama !== 'acik') saldiriAniminiKes();
    if (!e.repeat && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) arayuz?.pazarKapatmaSorusu(); // pazar açık değilse etkisiz
    const skillOynuyor = oyuncu.animKilidi > 0 && !okAtisiNo(); // yayda R her zaman aç/kapa (otomatik ok germe "skill sürüyor" sayılmaz). R: skill animasyonu sürerken saldırıyı kapatmaz, keser ve temel saldırıya geçer
    // Ses aç/kapat: orijinalde tuşu yok (M mini haritaya ayrıldı); Shift+M
    if (!e.repeat && e.code === 'KeyM' && e.shiftKey) { hud.mesaj(ses.sessizDegistir() ? 'Ses kapatıldı.' : 'Ses açıldı.', 'sistem'); return; }
    if (!e.repeat && !(oyuncu.gm && e.shiftKey && e.code === 'Digit2') && arayuz?.tus(e.code)) { // GM: Shift+2 hızlanma kombinasyonudur, 2. skill çubuğu yuvasını kullanmaz
      e.preventDefault(); if (e.code === 'Escape') { /* pencere kapandı */ } return; }
    // Hedef seçimi: Z en yakın canavar, Q ve Tab bir sonraki yakın canavar (yalnızca seçer); R seçili hedefe temel saldırıyı başlatır
    const yakinlar = () => canavarlar.filter((c) => !c.olu && c.konum.distanceTo(oyuncu.konum) < 40).sort((a, b) => a.konum.distanceTo(oyuncu.konum) - b.konum.distanceTo(oyuncu.konum));
    if (!e.repeat && (e.code === 'KeyZ' || e.code === 'KeyQ' || e.code === 'Tab')) {
      e.preventDefault();
      const l = yakinlar();
      const yeni = e.code === 'KeyZ' ? l[0] : (l.find((c) => c !== oyuncu.hedef && (!oyuncu.hedef || c.konum.distanceTo(oyuncu.konum) >= oyuncu.hedef.konum.distanceTo(oyuncu.konum))) ?? l[0]);
      if (yeni && yeni !== oyuncu.hedef) { oyuncu.hedef = yeni; oyuncu.saldiriyor = false; }
      if (e.code === 'KeyZ' && yeni) oyuncu.bak(yeni.konum); // orijinal: en yakın düşmanı seçince ona döner (RotateTo)
    }
    // X: en yakın parti üyesini seçer ve ona döner (orijinal KM_TARGET_NEARST_PARTY → CommandTargetSelect_NearstOurForce)
    if (!e.repeat && e.code === 'KeyX' && !oyuncu.olu) {
      const uyeler = new Set(partiListesi().map((u) => u.id));
      const d = digerOyuncular.filter((x) => uyeler.has(x.kimlik)).sort((a, b) => a.konum.distanceTo(oyuncu.konum) - b.konum.distanceTo(oyuncu.konum))[0];
      if (d) { secilenOyuncu = d; oyuncu.hedef = null; oyuncu.saldiriyor = false; oyuncu.bak(d.konum); }
    }
    // B: yanındaki en yakın NPC'yi seçer (sol tıkla aynı: yalnız hedef halkası; menzil 5 m)
    if (!e.repeat && e.code === 'KeyB' && !oyuncu.olu) {
      const n = npcler.filter((x) => x.konum.distanceTo(oyuncu.konum) < 5).sort((p, q) => p.konum.distanceTo(oyuncu.konum) - q.konum.distanceTo(oyuncu.konum))[0];
      if (n) { e.preventDefault(); secilenNpc = n; oyuncu.hedef = null; oyuncu.saldiriyor = false; } // yürüme sürer
      else hud.mesaj('Yakında NPC yok.', 'sistem');
    }
    if (e.code === 'KeyS') oyuncu.saldiriyor = false; // S: temel saldırıyı durdurur (hedef seçili kalır)
    if (!e.repeat && e.code === 'KeyR' && !oyuncu.hedef && sunucuOturumu && secilenOyuncu && digerOyuncular.includes(secilenOyuncu)) { // PvP: R seçili oyuncuya sürekli saldırıyı aç/kapa
      pvpSaldiriyor = skillOynuyor || !pvpSaldiriyor; saldiriAniminiKes(); return;
    }
    if (!e.repeat && e.code === 'KeyR' && oyuncu.saldiriyor && !skillOynuyor) { oyuncu.saldiriyor = false; saldiriAniminiKes(); } // R: sürekli saldırıyı aç/kapa (orijinal CommandToggleAttackContinous)
    else if (!e.repeat && e.code === 'KeyR') {
      if (!oyuncu.hedef || oyuncu.hedef.olu) { if (skillOynuyor && !buyuHazirlik) saldiriAniminiKes(); else hud.mesaj('No target selected.', 'sistem'); return; } // hedefi oyuncu seçer: R kendiliğinden en yakın canavara agro almaz
      if (oyuncu.hedef && !oyuncu.hedef.olu) { oyuncu.saldiriyor = true; saldiriAniminiKes(); } // orijinalde yürürken de R ile saldırı açılır; yürüme sürer
    }
    if (e.code === 'Escape' && alanHedefi) { alanHedeflemeBitir(); return; }
    if (e.code === 'Escape') { if (!oyuncu.hedef) void arayuz?.genel.degistir('re_exitmenu'); oyuncu.hedef = null; hud.ganimetAc(null); } // seçili hedef yoksa Esc çıkış menüsünü açar
    if (!e.repeat && e.code === 'KeyC') oturDegistir();
    if (!e.repeat && e.code === 'KeyT') yuruKosDegistir();
    if (!e.repeat && e.code === 'KeyE' && !oyuncu.olu) { otoIleri = !otoIleri; if (otoIleri) { oyuncu.yuruHedef = null; oyuncu.saldiriyor = false; } } // E: otomatik ilerleme (orijinal KM_TOGGLE_MOVE_CONTINOUS)
    if (!e.repeat && e.code === 'KeyO') hud.mesaj(hud.nickDegistir() ? 'Oyuncu adları gösteriliyor.' : 'Oyuncu adları gizlendi.', 'sistem'); // O: oyuncu adlarını aç/kapat
    if (e.code === 'Home' || e.code === 'End') e.preventDefault(); // kamera eğimi: Home/End basılı tutulunca (döngüde)
    if (e.code === 'F9') { e.preventDefault(); if (!e.repeat) kamera.gorunumDegistir(); } // kamera görünümü (orijinal KM_CAMERA_CHANGE)
  });
  addEventListener('keyup', (e) => { tuslar.delete(e.code); if (e.code === 'Home' || e.code === 'End') kamera.egimKaydet(); });
  addEventListener('blur', () => tuslar.clear()); // Alt+Tab: pencere odağı gidince keyup gelmez; basılı kalan W/A/S/D/Alt/Shift dönüşte karakteri yürütüyor/kilitliyordu

  const isin = new THREE.Raycaster();
  let acilacakKutu: GanimetKutusu | null = null;
  let acilacakNpc: Npc | null = null;
  /** Sol tık / B ile seçilen NPC (yalnız hedef halkası; dükkân/konuşma sağ tıkla açılır). */
  let secilenNpc: Npc | null = null;
  let secilenKapi: (typeof kapilar)[number] | null = null; // sol tıkla seçilen ışınlanma kapısı (yeşil halka)
  let secilenTas: DogusTasi | null = null; // tıklanan yeniden doğma taşı (yeşil halka)
  let secilenOrs: { grup: { position: THREE.Vector3 }; secimYaricapi: number } | null = null; // tıklanan örs (NPC'deki yeşil halka)
  /** NPC'ye tıklayınca: satış grubu olan tüccar mağaza açar; diğer NPC işlevleri henüz yok. */
  /** Açık mağaza: hangi NPC'nin hangi satış grubu (sunucu alım/satımı bunu ister). */
  let aktifMagaza: { npc: Npc; grup: number } | null = null;
  const magazaBekleyen: { tur: 'al' | 'sat'; e: EsyaTanimi; yuva: number; adet?: number }[] = [];
  /** Yerel NPC'nin sunucudaki kimliği: aynı K_NPC numarası ve en yakın konum (en çok 5 m). */
  const npcSunucuKimligi = (n: Npc): number => {
    let en = 0, mesafe = 5;
    for (const d of sunucuDunyasi?.dostNpclar.values() ?? []) { if (d.protoNo !== n.tanim.sid) continue; const u = Math.hypot(d.x - n.konum.x, d.z - n.konum.y); if (u < mesafe) { mesafe = u; en = d.id; } }
    return en;
  };
  /** Sunucu mağaza işlemi için ortak denetim: açık mağaza + sunucu kimliği + menzil. */
  const magazaHazir = (): { id: number; grup: number } | null => {
    if (!aktifMagaza) return null;
    const id = npcSunucuKimligi(aktifMagaza.npc);
    if (!id) { hud.mesaj('Bu tüccar sunucuda yok.', 'sistem'); return null; }
    if (oyuncu.konum.distanceTo(aktifMagaza.npc.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return null; }
    return { id, grup: aktifMagaza.grup };
  };
  /** Tamir (sunucu ItemRepair): istek yollanır, sonuç 0x3B ile gelir. Eşya yalnızca tamirci NPC'nin (Blacksmith/Armor/Weapon/Sundries) mağazası açıkken tamir edilir. */
  const tamirBekleyen: { k: YuvaKonumu; e: EsyaTanimi }[] = [];
  const tamirEt = (k: YuvaKonumu) => {
    const e = oyuncu.yuvadaki(k); if (!e || k.tur === 'k') return;
    if (!sunucuOturumu) { hud.mesaj('Tamir için sunucu bağlantısı gerekiyor.', 'sistem'); return; }
    const azami = esyaDegeriUygula(e).dayanim ?? 0, simdiki = e.suru ?? azami; // +N eşyanın azami dayanıklılığı tabanınkinden büyüktür
    if (azami <= 1) { hud.mesaj('You cannot repair this item.', 'sistem'); return; }
    if (simdiki >= azami) { hud.mesaj('Bu eşyanın tamire ihtiyacı yok.', 'sistem'); return; }
    const h = magazaHazir(); if (!h) return;
    tamirBekleyen.push({ k, e });
    sunucuOturumu.gonder(WIZ.ESYA_TAMIR, esyaTamirIstegi(k.tur === 'e' ? 1 : 2, k.i, h.id, e.sunucuNo ?? e.no));
  };
  const tamirCevabiSunucudan = (c: { basarili: boolean; altin: number }) => {
    const b = tamirBekleyen.shift(); oyuncu.altin = c.altin;
    if (!c.basarili) { hud.mesaj('Failed repairing the item.', 'sistem'); envanterYenile(); return; }
    if (b) { b.e.suru = esyaDegeriUygula(b.e).dayanim ?? b.e.suru; hud.mesaj(`Durability of ${b.e.ad} has recovered.`, 'sistem'); }
    envanterYenile();
  };
  const magazaSunucudan = (c: MagazaCevabi) => {
    const b = magazaBekleyen.shift();
    if (!c.basarili) { hud.mesaj(MAGAZA_HATALARI[c.hata ?? 1] ?? 'İşlem başarısız oldu.', 'sistem'); return; }
    if (c.altin !== undefined) oyuncu.altin = c.altin;
    if (b?.tur === 'al') {
      const var_ = b.e.sayilabilir ? oyuncu.envanter[b.yuva] : null;
      if (var_) var_.adet = (var_.adet ?? 1) + (b.e.adet ?? 1); else oyuncu.envanter[b.yuva] = { ...b.e, sunucuNo: b.e.sunucuNo ?? b.e.no };
      hud.mesaj(`${b.e.ad} satın aldın: ${(c.fiyat ?? 0).toLocaleString('en-US')} Coin.`, 'odul');
    } else if (b?.tur === 'sat') {
      const kalan = (b.e.adet ?? 1) - (b.adet ?? b.e.adet ?? 1); const yuvadaki = oyuncu.envanter[b.yuva];
      if (kalan > 0 && yuvadaki) yuvadaki.adet = kalan; else oyuncu.envanter[b.yuva] = null; // kısmi satışta kalan yığın yuvada durur
      hud.mesaj(`You sold ${(b.adet ?? 1) > 1 ? `${b.adet} × ` : ''}${b.e.ad} for ${(c.fiyat ?? 0).toLocaleString('en-US')} Coin.`, 'odul');
    }
    envanterYenile();
  };
  // ---- Banka (sunucu modu): açılış cevabı depoyu doldurur; yatır/çek işlemleri sunucu onayıyla uygulanır.
  let aktifBanka: { npc: Npc; id: number } | null = null;
  const bankaBekleyen: (() => void)[] = [];
  const bankaAcSunucu = (n: Npc) => {
    const id = npcSunucuKimligi(n);
    if (!id) { hud.mesaj('Bu banka sunucuda yok.', 'sistem'); return; }
    if (oyuncu.konum.distanceTo(n.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
    aktifBanka = { npc: n, id }; bankaBekleyen.length = 0;
    sunucuOturumu?.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(id)); // sunucu bankayı hedeflenen NPC'ye göre açar
    sunucuOturumu?.gonder(WIZ.BANKA, bankaAcIstegi());
  };
  const bankaIslemSunucu = (i: Parameters<NonNullable<ConstructorParameters<typeof OyunArayuzu>[0]['bankaIslem']>>[0]): boolean => {
    if (!sunucuOturumu) return false;
    if (!aktifBanka) return true;
    const id = aktifBanka.id, o = oyuncu;
    if (i.tur === 'altin-yatir' || i.tur === 'altin-cek') {
      const mevcutAltin = i.tur === 'altin-yatir' ? o.altin : o.depoAltin, miktar = Math.max(0, Math.min(i.miktar ?? mevcutAltin, mevcutAltin)); if (miktar <= 0) return true;
      sunucuOturumu.gonder(WIZ.BANKA, bankaIslemIstegi(i.tur === 'altin-yatir' ? BANKA_ISLEMI.YATIR : BANKA_ISLEMI.CEK, id, BANKA_ALTIN, 0, 0, 0, miktar));
      bankaBekleyen.push(() => { if (i.tur === 'altin-yatir') { o.depoAltin += miktar; o.altin -= miktar; hud.mesaj(`${miktar.toLocaleString('en-US')} Coin yatırıldı.`, 'sistem'); } else { o.altin += miktar; o.depoAltin -= miktar; hud.mesaj(`${miktar.toLocaleString('en-US')} Coin çekildi.`, 'sistem'); } });
    } else if (i.tur === 'banka-ici') { // aynı sayfada banka yuvasından yuvasına (sunucu WAREHOUSE_MOVE: hedef boş olmalı)
      const e = o.depo[i.kaynak]; if (!e || o.depo[i.hedef]) return true;
      sunucuOturumu.gonder(WIZ.BANKA, bankaIslemIstegi(BANKA_ISLEMI.BANKA_ICI_TASI, id, e.sunucuNo ?? e.no, Math.floor(i.kaynak / SAYFA_YUVASI), i.kaynak % SAYFA_YUVASI, i.hedef % SAYFA_YUVASI, e.adet ?? 1));
      bankaBekleyen.push(() => { o.depo[i.hedef] = e; o.depo[i.kaynak] = null; });
    } else if (i.tur === 'canta-ici') { // çanta içinde yuvadan yuvaya (sunucu WAREHOUSE_INVENMOVE)
      const e = o.envanter[i.kaynak]; if (!e || o.envanter[i.hedef]) return true;
      sunucuOturumu.gonder(WIZ.BANKA, bankaIslemIstegi(BANKA_ISLEMI.CANTA_ICI_TASI, id, e.sunucuNo ?? e.no, 0, i.kaynak, i.hedef, e.adet ?? 1));
      bankaBekleyen.push(() => { o.envanter[i.hedef] = e; o.envanter[i.kaynak] = null; });
    } else if (i.tur === 'esya-yatir') {
      const e = o.envanter[i.canta]; if (!e) return true;
      const j = i.hedef ?? o.depo.indexOf(null), n = Math.max(1, Math.min(i.adet ?? e.adet ?? 1, e.adet ?? 1));
      const mevcut = j >= 0 ? o.depo[j] : null, ayni = !!mevcut && !!e.sayilabilir && mevcut.no === e.no; // aynı yığına ekleme
      if (j < 0 || (mevcut && !ayni)) { hud.mesaj('Deponda yer yok.', 'sistem'); return true; }
      sunucuOturumu.gonder(WIZ.BANKA, bankaIslemIstegi(BANKA_ISLEMI.YATIR, id, e.sunucuNo ?? e.no, Math.floor(j / SAYFA_YUVASI), i.canta, j % SAYFA_YUVASI, n));
      bankaBekleyen.push(() => {
        if (mevcut && ayni) mevcut.adet = (mevcut.adet ?? 1) + n; else o.depo[j] = e.sayilabilir ? { ...e, adet: n } : e;
        const kalan = (e.adet ?? 1) - n; o.envanter[i.canta] = kalan > 0 && e.sayilabilir ? { ...e, adet: kalan } : null;
      });
    } else {
      const e = o.depo[i.banka]; if (!e) return true;
      const f = i.hedef ?? o.envanter.indexOf(null), n = Math.max(1, Math.min(i.adet ?? e.adet ?? 1, e.adet ?? 1));
      const mevcut = f >= 0 ? o.envanter[f] : null, ayni = !!mevcut && !!e.sayilabilir && mevcut.no === e.no;
      if (f < 0 || (mevcut && !ayni)) { hud.mesaj('Your inventory is full.', 'sistem'); return true; }
      sunucuOturumu.gonder(WIZ.BANKA, bankaIslemIstegi(BANKA_ISLEMI.CEK, id, e.sunucuNo ?? e.no, Math.floor(i.banka / SAYFA_YUVASI), i.banka % SAYFA_YUVASI, f, n));
      bankaBekleyen.push(() => {
        if (mevcut && ayni) mevcut.adet = (mevcut.adet ?? 1) + n; else o.envanter[f] = e.sayilabilir ? { ...e, adet: n } : e;
        const kalan = (e.adet ?? 1) - n; o.depo[i.banka] = kalan > 0 && e.sayilabilir ? { ...e, adet: kalan } : null;
      });
    }
    return true;
  };
  const bankaSunucudan = (c: BankaCevabi) => {
    if (c.islem === BANKA_ISLEMI.AC) {
      if (!c.basarili || !c.yuvalar) { hud.mesaj('Bankayı burada açamazsın.', 'sistem'); return; }
      oyuncu.depoAltin = c.altin ?? 0;
      oyuncu.depo = c.yuvalar.map((y) => (y ? (() => { const t = esyaBulSunucu(y.no); return t.sayilabilir ? { ...t, adet: y.adet } : { ...t }; })() : null));
      arayuz?.depoAc(); return;
    }
    const uygula = bankaBekleyen.shift();
    if (!c.basarili) { hud.mesaj('Banka işlemi başarısız oldu.', 'sistem'); bankaBekleyen.length = 0; return; }
    uygula?.(); envanterYenile();
  };
  /** [Captain] Kunabarl (sid 18004; kullanıcı kararı): görev vermez, yalnız orijinal Captain hizmetleri (UINPCChangeEvent): skill sıfırlama, skill açtırma (class change), stat sıfırlama. */
  const KUNABARL_SID = 18004, TERFI_UCRETI = 3000;
  const kunabarlMenusu = (n: Npc) => {
    const skillAc = () => {
      if (oyuncu.seviye < 10) { hud.mesaj('I think you need more training', 'sistem'); return; }
      if (oyuncu.sinif % 100 > 4) { hud.mesaj('How are you? We need people like you to work hard for our victory!', 'sistem'); return; }
      if (oyuncu.altin < TERFI_UCRETI) { hud.mesaj(`You need ${TERFI_UCRETI.toLocaleString('en-US')} Coins`, 'sistem'); return; }
      const id = npcSunucuKimligi(n); if (!id) return;
      aktifDiyalog = { npc: n, lua: '' }; sunucuOturumu!.gonder(WIZ.NPC_OLAYI, npcOlayiIstegi(id)); // sunucu betiği (araclar/sunucu/lua) terfi onayını yollar
    };
    arayuz!.diyalogDuz(n.ad, 'Yeteneklerini yeniden düzenleyebilirim. Ne istersin?', [
      { yazi: 'Skill puanlarımı sıfırla.', sec: () => sifirlamaPenceresi.sor(2) },
      { yazi: 'Skill açtırmak istiyorum.', sec: skillAc },
      { yazi: 'Stat puanlarımı sıfırla.', sec: () => sifirlamaPenceresi.sor(1) },
      { yazi: 'Walk away.', sec: () => undefined }]);
  };
  /** Mastermind (sid 29991; kullanıcı kararı): seviye 60 ustalık. Pencere görseldir; şartları sunucu betiği denetleyip eşyaları (2 Gold bar dahil; Coin istenmez) alır. */
  const MASTERMIND_SID = 29991;
  const ustaOl = async (n: Npc) => {
    const kosul = await kosulAl(ustaAnahtari(oyuncu.sinif));
    const engel = ustaSinifEngeli(oyuncu.sinif) ?? (kosul ? ustaEksigi(oyuncu, kosul) : 'Eşya listesi henüz hazır değil.');
    if (engel) { hud.mesaj(engel, 'sistem'); return; }
    if (oyuncu.konum.distanceTo(n.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
    const id = npcSunucuKimligi(n); if (!id) return;
    aktifDiyalog = { npc: n, lua: '' }; sunucuOturumu!.gonder(WIZ.NPC_OLAYI, npcOlayiIstegi(id)); // menü gelince diyalogSunucudan 1. düğmeyi seçer
  };
  const npcEtkilesim = (n: Npc) => {
    if (takas.asama === 'acik' || pazarda()) return; // orijinal: takas sürerken (ve pazarda) NPC penceresi açılmaz
    if (arayuz?.npcPencereAcik()) return; // açık bir NPC penceresi varken yenisi açılmaz
    if (n.tanim.sid === KUNABARL_SID && sunucuOturumu && arayuz) {
      if (oyuncu.konum.distanceTo(n.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
      kunabarlMenusu(n); return;
    }
    if (n.tanim.sid === MASTERMIND_SID && sunucuOturumu && arayuz) {
      if (oyuncu.konum.distanceTo(n.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
      if (ustaMi(oyuncu.sinif)) { hud.mesaj(ustaSinifEngeli(oyuncu.sinif)!, 'sistem'); return; }
      arayuz.mastermindAc(n.ad, () => void ustaOl(n)); return;
    }
    if (n.tanim.sid === GEZGIN_SSID && sunucuOturumu && arayuz) {
      if (oyuncu.konum.distanceTo(n.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
      const id = npcSunucuKimligi(n);
      if (id) arayuz.gezginAc(n.ad, id); else hud.mesaj(`${n.ad}: (bu NPC sunucuda yok)`, 'bilgi');
      return;
    }
    const sayfalar = n.tanim.satis > 0 ? magazaSayfalari(n.tanim.satis) : null;
    if (sayfalar) magazaSimgeleriniOnYukle(n.tanim.satis); // henüz inmediyse hemen (konuşma menüsü okunurken inerler)
    if (sayfalar && arayuz) { // mağazası olan her NPC (Inn Hostess hariç: o ayrı menü): önce orijinal konuşma menüsü (alışveriş / tamir / ayrıl)
      const magazaAc = (tamir: boolean) => { arayuz.diyalogKapat(); aktifMagaza = { npc: n, grup: n.tanim.satis }; if (tamir) { arayuz.tamirBaslat(); return; } arayuz.magazaAc(n.ad, sayfalar); }; // tamir: mağaza açılmaz; envanter açılır, imleç çekiç olur (sağ tıkla tamir)
      const selam = /Accessory/i.test(n.ad) ? 'I have many items. Would you like to take a look at them?' : 'A great blacksmith like me is hard to find. Tell me if you need anything...'; // orijinal UINPCEvent: satıcı 3302, tamirci 3301
      arayuz.diyalogDuz(n.ad, selam, [
        { yazi: 'I want to trade.', sec: () => magazaAc(false) },
        { yazi: 'I want to repair.', sec: () => magazaAc(true) },
        { yazi: 'Walk away.', sec: () => arayuz.diyalogKapat() }]);
      return;
    }
    if (sayfalar && arayuz) { aktifMagaza = { npc: n, grup: n.tanim.satis }; arayuz.magazaAc(n.ad, sayfalar); return; }
    if (n.tanim.tur === 31 && n.tanim.sid !== 19999 && arayuz) { // Inn Hostess: orijinal konuşma menüsü (Clan Bank ayrı, henüz yok)
      arayuz.diyalogDuz(n.ad, 'Hanımızda heyecan verici pek çok şey oluyor. Ne için geldin?', [
        { yazi: 'Access Storage.', sec: () => { arayuz.diyalogKapat(); if (sunucuOturumu) bankaAcSunucu(n); else arayuz.depoAc(); } },
        { yazi: 'Create a Clan', sec: () => { arayuz.diyalogKapat(); arayuz.klanAdiSor(); } },
        { yazi: 'Power Up Store', sec: () => { arayuz.diyalogKapat(); void arayuz.genel.ac('re_powerupstore'); } }]);
      return;
    }
    if (sunucuOturumu) { // diğer NPC'ler: sunucu Lua betiği konuşma menüsünü yollar (WIZ_SELECT_MSG)
      const id = npcSunucuKimligi(n);
      if (!id) { hud.mesaj(`${n.ad}: (bu NPC sunucuda yok)`, 'bilgi'); return; }
      if (oyuncu.konum.distanceTo(n.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
      aktifDiyalog = { npc: n, lua: '' };
      sunucuOturumu.gonder(WIZ.NPC_OLAYI, npcOlayiIstegi(id));
      return;
    }
    hud.mesaj(`${n.ad}: (konuşmak için sunucu bağlantısı gerekiyor)`, 'bilgi');
  };
  let aktifDiyalog: { npc: Npc; lua: string } | null = null;
  /** Sunucudan gelen görev durumları (görev no → durum); NPC'nin hangi görev satırlarını sunacağı buna göre seçilir. */
  const gorevDurumlari = new Map<number, number>();
  const oldurmeSayaci = new OldurmeSayaci(document.getElementById('arayuz') ?? document.body); // PvP öldürme sayacı (üst orta)
  const gorevSunucudan = async (g: GorevPaketi) => {
    if (g.sayaclar) { for (const c of g.sayaclar) arayuz?.gorevSayaci(c.gorev, c.sayi, c.grup); return; } // görev sayfasındaki 'x/10' sayacı
    if (g.durumlar) { if (g.alt === 1) gorevDurumlari.clear(); for (const d of g.durumlar) gorevDurumlari.set(d.gorev, d.durum); return; }
    if (g.alt !== 7 || !aktifDiyalog || g.metinNo === undefined || g.npcSid === undefined) return;
    const v = await diyalogVerisi(), npc = aktifDiyalog.npc;
    const satirlar = uygunGorevler(v, g.npcSid, oyuncu.seviye, oyuncu.sinif, gorevDurumlari);
    arayuz?.diyalogMetinle(npc.ad, g.metinNo, satirlar.map((s) => ({ metinNo: s.menuMetni, sec: () => sunucuOturumu?.gonder(WIZ.GOREV, gorevSecimiIstegi(s.satir)) })));
  };
  const diyalogSunucudan = (m: SecimMesaji) => {
    if (!aktifDiyalog) return;
    aktifDiyalog.lua = m.lua;
    if (aktifDiyalog.npc.tanim.sid === MASTERMIND_SID) { sunucuOturumu?.gonder(WIZ.SECIM_MESAJI, secimCevabi(0, m.lua)); return; } // onay "Wake Up" idi; menü gösterilmez
    arayuz?.diyalogGoster(aktifDiyalog.npc.ad, m.baslik, m.dugmeler);
  };
  /** Mağazaya satış (sunucu NPCHandler.cpp): fiyat = alış fiyatı / 6 (varsayılan kural; coin/külçe tam fiyat: `satisFiyati`). */
  /** Mağazaya satış; `adet` verilirse yığının yalnız o kadarı satılır (varsayılan: tamamı). */
  const magazaSat = (yuva: number, adet?: number) => {
    const e = oyuncu.envanter[yuva]; if (!e) return;
    const toplam = e.adet ?? 1, n = Math.max(1, Math.min(adet ?? toplam, toplam));
    if (sunucuOturumu) { // sunucu modu: fiyatı ve satışı sunucu belirler
      const h = magazaHazir(); if (!h) return;
      magazaBekleyen.push({ tur: 'sat', e, yuva, adet: n });
      sunucuOturumu.gonder(WIZ.ESYA_ALIM_SATIM, satisIstegi(h.grup, h.id, [{ no: e.sunucuNo ?? e.no, yuva, adet: n }]));
      return;
    }
    const fiyat = satisFiyati(e) * n;
    if (fiyat <= 0) { hud.mesaj('This item cannot be sold.', 'sistem'); return; }
    if (n < toplam) e.adet = toplam - n; else oyuncu.envanter[yuva] = null; // yığının kalanı yuvada durur
    oyuncu.altin += fiyat;
    hud.mesaj(`You sold ${n > 1 ? `${n} × ` : ''}${e.ad} for ${fiyat.toLocaleString('en-US')} Coin.`, 'odul');
  };
  /** Mağazadan satın alma: sunucu mantığı gibi Coin yetmiyorsa ya da çanta doluysa olmaz. */
  const magazaSatinAl = (e: EsyaTanimi) => {
    if (sunucuOturumu) { // sunucu modu: Coin, ağırlık ve yer kontrolü sunucuda
      const h = magazaHazir(); if (!h) return;
      const yuva = e.sayilabilir ? oyuncu.envanter.findIndex((x) => x && x.no === e.no && x.sunucuNo === (e.sunucuNo ?? x.sunucuNo)) : -1;
      const hedef = yuva >= 0 ? yuva : oyuncu.envanter.indexOf(null);
      if (hedef < 0) { hud.mesaj('Your inventory is full.', 'sistem'); return; }
      const k = e.sunucuNo && h.grup === 999000 ? { sayfa: 0, sira: 0 } : magazaKonum(h.grup, e.no); if (!k) return; // GM dükkanı (GM Market) +N/unique çeşitleri tabloda yok: sunucu GM için tam numarayı kabul eder (yama gm-dukkani-tum-esya)
      magazaBekleyen.push({ tur: 'al', e, yuva: hedef });
      sunucuOturumu.gonder(WIZ.ESYA_ALIM_SATIM, satinAlmaIstegi(h.grup, h.id, [{ no: e.sunucuNo ?? e.no, yuva: hedef, adet: e.adet ?? 1, sayfa: k.sayfa, sira: k.sira }]));
      return;
    }
    if (oyuncu.altin < e.fiyat) { hud.mesaj("You don't have enough Coins.", 'sistem'); return; }
    if (!oyuncu.esyaEkle(e)) { hud.mesaj('Your inventory is full.', 'sistem'); return; }
    oyuncu.altin -= e.fiyat;
    hud.mesaj(`${e.ad} satın aldın: ${e.fiyat.toLocaleString('en-US')} Coin.`, 'odul');
  };
  // Oyun imleci: tıklayınca ikinci resim, canavarın üstünde kılıç resmi (stil.css .imlec-*)
  addEventListener('pointerdown', (e) => { if (e.button === 2) document.body.classList.add('kamera-donuyor'); });
  addEventListener('pointerup', (e) => { if (e.button === 2) document.body.classList.remove('kamera-donuyor'); });
  addEventListener('blur', () => document.body.classList.remove('kamera-donuyor'));
  addEventListener('pointerdown', () => document.body.classList.add('imlec-basili'));
  addEventListener('pointerup', () => document.body.classList.remove('imlec-basili'));
  tuval.addEventListener('pointermove', (e) => {
    isin.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), kamera.kamera);
    document.body.classList.remove('imlec-saldir'); // canavarın üstünde kılıç imleci yok: saldırı tamamen oyuncunun kararı
  });
  tuval.addEventListener('pointerleave', () => document.body.classList.remove('imlec-saldir'));
  const sol = { basili: false, x: 0, y: 0 };
  let fareSolBasili = false;
  addEventListener('pointerdown', (e) => { if (e.button === 0) fareSolBasili = true; });
  addEventListener('pointerup', (e) => { if (e.button === 0) fareSolBasili = false; });
  /** Fare altındaki ganimet kutusu: kutunun kendisi YA DA kutuyu bırakan ölü canavar (gövdesi hâlâ görünüyorsa). */
  const tiklananGanimetKutusu = (): GanimetKutusu | null => {
    const kv = isin.intersectObjects(kutular.map((k) => k.secimKutusu))[0];
    if (kv) return kutular.find((x) => x.secimKutusu === kv.object) ?? null;
    const olu = canavarlar.filter((c) => c.olu && c.grup.visible && kutular.some((k) => k.sahip === c));
    const cv = isin.intersectObjects(olu.map((c) => c.secimKutusu))[0];
    if (!cv) return null;
    const c = olu.find((x) => x.secimKutusu === cv.object); return kutular.find((k) => k.sahip === c) ?? null;
  };
  /** Kutu menzil içindeyse (sunucu yağma menzili ~7 m) karakter KIPIRDAMADAN açılır; yalnız uzaktaysa menzile girecek kadar yürür. */
  const KUTU_MENZIL = 6;
  const kutuyaGit = (k: GanimetKutusu) => {
    oyuncu.hedef = null;
    if (oyuncu.konum.distanceTo(k.konum) <= KUTU_MENZIL) { acilacakKutu = null; oyuncu.yuruHedef = null; kutuyuAc(k); return; }
    acilacakKutu = k; oyuncu.yuruHedef = k.konum.clone();
  };
  // Sağ tık (sürüklemeden, kısa): kutuyu / ölü canavarı açar; sürüklenirse kamera döner, hiçbir şey açılmaz.
  const sag = { x: 0, y: 0, t: 0 };
  // ---- Işınlanma: kapıya gidip kullanma, kapı listesi, bölge değişimi (harita yeniden yüklenir)
  let acilacakKapi: { k: (typeof kapilar)[number]; hedef: THREE.Vector2 } | null = null;
  let sonKapiIndeksi = 0;
  const KAPI_MENZILI = 6; // sunucu MAX_OBJECT_RANGE = 10 m
  const kapiKullan = (k: (typeof kapilar)[number]) => { sonKapiIndeksi = k.indeks; sunucuOturumu?.gonder(WIZ.NESNE_OLAYI, nesneOlayiIstegi(k.indeks)); };
  const kapiyaGit = (k: (typeof kapilar)[number]) => {
    if (!sunucuOturumu) { hud.mesaj('Kapı için sunucu bağlantısı gerekiyor.', 'sistem'); return; }
    if (arayuz?.npcPencereAcik()) return; // NPC penceresi açıkken kapı da açılmaz
    oyuncu.hedef = null; acilacakKutu = null; acilacakNpc = null; secilenNpc = null; secilenKapi = k; // sağ tık da seçer: yeşil halka
    if (oyuncu.konum.distanceTo(k.konum) <= KAPI_MENZILI) { oyuncu.yuruHedef = null; kapiKullan(k); return; }
    const hedef = k.konum.clone(); oyuncu.yuruHedef = hedef; acilacakKapi = { k, hedef };
  };
  let tasSorusu: Promise<() => void> | null = null;
  const tasaTikla = (t: DogusTasi) => {
    if (!sunucuOturumu) { hud.mesaj('Yeniden doğma noktası için sunucu bağlantısı gerekiyor.', 'sistem'); return; }
    if (arayuz?.npcPencereAcik()) return;
    oyuncu.hedef = null; secilenNpc = null; secilenKapi = null; secilenTas = t; // portaldaki gibi: yeşil halka (uzaktan tıklayınca da, nereye girileceği görünsün)
    if (oyuncu.konum.distanceTo(t.konum) > TAS_MENZILI) { hud.mesaj(TAS_UZAK, 'sistem'); return; }
    void tasSorusu?.then((kapat) => kapat()); // ikinci tıklama üst üste kutu açmaz
    tasSorusu = onayKutusu(document.body, TAS_SORUSU, 'Yes', 'No', (evet) => { if (evet) sunucuOturumu?.gonder(WIZ.NESNE_OLAYI, nesneOlayiIstegi(t.indeks)); });
  };
  // Örs (Magic Anvil): sunucu NPC'si görünmez, görünen örs haritanın nesnesi; tıklama alanı NPC'nin konumunda. NPC daha öndeyse o tıklanır.
  const tiklananOrs = (npcUzakligi = Infinity) => [...(sunucuDunyasi?.dostNpclar.values() ?? [])].find((d) => {
    if (!orsMu(d.protoNo)) return false;
    const p = new THREE.Vector3(d.x, arazi.yukseklikAl(d.x, d.z) + 1, -d.z);
    return isin.ray.distanceSqToPoint(p) < 2.25 && isin.ray.origin.distanceTo(p) < npcUzakligi;
  });
  // Örse tıklayınca NPC gibi seçilir. Yarıçap 0,9: halka örsün 1,3 m'lik kare tabanının dışında kalır.
  /** Örsün GÖRÜNEN modelinin ortası (sunucu NPC noktası modelden ~1 m kayık olabilir; yoksa NPC noktası). Seçim halkası ve yükseltme ışığı buraya konur. */
  const orsMerkezi = (o: { x: number; z: number }): { x: number; z: number } => {
    const m = orsKutulari.map((k) => k.getCenter(new THREE.Vector3())).find((p) => Math.hypot(p.x - o.x, p.z + o.z) < 3);
    return m ? { x: m.x, z: -m.z } : o;
  };
  const orsSec = (o: { x: number; z: number }) => {
    const { x, z } = orsMerkezi(o);
    secilenOrs = { grup: { position: new THREE.Vector3(x, arazi.yukseklikAl(x, z), -z) }, secimYaricapi: 0.9 };
    secilenNpc = null; secilenOyuncu = null; secilenKapi = null; secilenTas = null; oyuncu.hedef = null;
  };
  const yalnizAscii = (m: string | undefined, yedek = ''): string => (m && !/[^\x20-\x7E]/.test(m) ? m : yedek); // Korece ya da bozuk yazı oyunda gösterilmez
  const kapiListesiGoster = (kapilarSunucu: { no: number; ad: string; duyuru?: string; bolge: number; ucret: number }[]) => {
    const indeks = sonKapiIndeksi;
    // Orijinal "Zone List" penceresi (re_el_warp): bölge adları, seçilince duyuru, Confirm/Cancel
    arayuz?.isinlanmaListesi(kapilarSunucu.map((g) => ({
      ad: bolgeAdiGuncelle(yalnizAscii(KAPI_ADLARI[g.no] ?? kapiMetinleri.get(g.no)?.ad ?? g.ad, `Zone ${g.bolge}`)), duyuru: KAPI_DUYURULARI[g.no] ?? bolgeAdiGuncelle(yalnizAscii(kapiMetinleri.get(g.no)?.duyuru ?? g.duyuru)), ucret: g.ucret,
      pasif: !BOLGE_HARITASI[g.bolge], // haritası henüz dönüştürülmemiş bölgeler gri
      sec: () => { sunucuOturumu?.gonder(WIZ.ISINLANMA_LISTESI, kapiSecimiIstegi(indeks, g.no)); },
    })));
  };
  const ISINLANMA_HATALARI: Record<number, string> = { 0: 'Bu kapıyı şu an kullanamazsın.', 3: 'You cannot enter during the Castle Siege War.', 4: 'You cannot enter during the Lunar War.', 5: 'You cannot enter when you have 0 national points.', 255: 'Bu kapıyı kullanamazsın.' };
  let ayniBolgeGecisi = false; // aynı haritadaki geçitte sunucu 1'den (oldu) hemen sonra 255 de yollar: ZoneChange false döner
  let bekleyenBolge: { harita: string } | null = null;
  /** `karakter` verilirse (girişte karakter başka bölgedeyse) yeni sayfa o karakterle girer; verilmezse `/swap` hedefi korunur, yoksa mevcut karakter. */
  const haritayaGec = (harita: string, gecikmeMs: number, karakter?: string) => {
    const q = new URLSearchParams(location.search); q.set('harita', harita);
    hud.mesaj('Harita yükleniyor…', 'sistem');
    if (!yukleme) yukleme = new YuklemeEkrani(); yukleme.ilerle(0.04, 'In teleporting. Please wait'); // klasik yükleme ekranı hemen açılır; yeni sayfa kendi yüklemesini gösterir
    if (sunucuOturumu) { try { if (karakter) sessionStorage.setItem(SWAP_ANAHTARI, karakter); else if (!sessionStorage.getItem(SWAP_ANAHTARI)) sessionStorage.setItem(SWAP_ANAHTARI, oyuncu.ad); } catch { /* depolama kapalı: seçim ekranı açılır */ } } // yeni sayfa aynı karakterle doğrudan girer (karakter seçim ekranı çıkmaz)
    // yeniden bağlanınca sunucu partiden düşürür: lidersek üyelerin adı saklanır (sunucu yalnız botlu partiyi geçişte korur)
    const geri = sunucuOturumu && !karakter ? parti.geriCagrilacaklar(benKaydi()) : [];
    if (geri.length) try { sessionStorage.setItem(PARTI_GERI, JSON.stringify({ ad: oyuncu.ad, uyeler: geri, zaman: Date.now() })); } catch { /* depolama kapalı: parti elle kurulur */ }
    const kapandi = sunucuOturumu?.kapat(); sunucuOturumu = null; hareketGonderici = null;
    void Promise.race([kapandi, new Promise((r) => setTimeout(r, gecikmeMs))]).then(() => { location.search = `?${q.toString()}`; });
  };

  tuval.addEventListener('pointerdown', (e) => { if (e.button === 2) { sag.x = e.clientX; sag.y = e.clientY; sag.t = performance.now(); } });
  tuval.addEventListener('pointerup', (e) => {
    if (e.button !== 2 || oyuncu.olu || performance.now() - sag.t > 350 || Math.hypot(e.clientX - sag.x, e.clientY - sag.y) > 6) return;
    isin.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), kamera.kamera);
    const k = tiklananGanimetKutusu(); if (k) { kutuyaGit(k); return; }
    const kapiVurus = isin.intersectObjects(kapilar.map((x) => x.kutu))[0]; // ışınlanma kapısı
    if (kapiVurus) { const k = kapilar.find((x) => x.kutu === kapiVurus.object)!; kapiyaGit(k); return; }
    const saticiVurus = isin.intersectObjects(digerOyuncular.filter((d) => d.pazarTabela).map((d) => d.secimKutusu))[0];
    if (saticiVurus) { const s = digerOyuncular.find((d) => d.secimKutusu === saticiVurus.object); if (s) pazarBak(s); return; }
    // Sağ tık NPC'ye: yanına gider ve dükkânını/konuşmasını açar (sol tık yalnızca seçer)
    const npcVurus = isin.intersectObjects(npcler.map((x) => x.secimKutusu))[0];
    const orsu = tiklananOrs(npcVurus?.distance);
    if (orsu) { // sunucu menzili 10 m; cevap WIZ_ITEM_UPGRADE ile pencereyi açar
      if (arayuz?.npcPencereAcik() && !arayuz.orsAcik()) return; // örs penceresi açıkken örse yeniden sağ tık: sunucu yine pencereyi açar, seçim penceresi yeniden gelir (shortcut: yükseltme sürerken de açılır; sonuç yine Information'a yazılır)
      orsSec(orsu);
      if (Math.hypot(oyuncu.konum.x - orsu.x, oyuncu.konum.y - orsu.z) > KAPI_MENZILI) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
      oyuncu.yuruHedef = null; sunucuOturumu?.gonder(WIZ.NESNE_OLAYI, nesneOlayiIstegi(orsu.protoNo, orsu.id)); return;
    }
    if (npcVurus) {
      if (arayuz?.npcPencereAcik()) return; // bir NPC penceresi (mağaza, diyalog, banka, Zone List) açıkken başka NPC açılmaz: tıklama yok sayılır
      const n = npcler.find((x) => x.secimKutusu === npcVurus.object)!;
      secilenNpc = n; oyuncu.hedef = null; acilacakKutu = null; acilacakNpc = null;
      // Orijinal client (OnMouseRBtnPress): uzaktaki NPC'ye otomatik yürünmez, "çok uzak" uyarısı verilir; eskiden yürüyüş karakteri canavarlı bölgelerden geçirip öldürüyordu
      if (oyuncu.konum.distanceTo(n.konum) > MAGAZA_MENZILI - 0.5) { hud.mesaj('You are too far away from the NPC.', 'sistem'); return; }
      oyuncu.yuruHedef = null; npcEtkilesim(n);
    } else { const t = tiklananTas(dogusNoktalari, isin.ray); if (t) tasaTikla(t); }
  });
  // Oyun alanına (pencere dışına) sol tıklayınca açık bütün pencereler kapanır
  tuval.addEventListener('pointerdown', (e) => { if (e.button === 0) arayuz?.tumPencereleriKapat(); });
  tuval.addEventListener('pointermove', (e) => { if (!alanHedefi) return; const n = alanYeri(e); if (n) alanHalka.position.set(n.x, n.y + 0.06, n.z); });
  tuval.addEventListener('pointerdown', (e) => {
    if (!alanHedefi) return;
    e.stopImmediatePropagation(); // alan seçerken tıklama yürüme/seçme yapmaz
    if (e.button === 2) { alanHedeflemeBitir(); return; }
    if (e.button !== 0) return;
    const n = alanYeri(e); if (!n) return;
    const { no, v } = alanHedefi;
    const mesafe = oyuncu.konum.distanceTo(new THREE.Vector2(n.x, -n.z));
    if (mesafe > Math.min(v.menzil ?? 30, 60)) { hud.mesaj('Skill failed - Too far', 'beceri'); return; }
    alanNoktasi.set(n.x, -n.z); alanHedeflemeBitir(); alanBasildi = true; try { beceriKullan(no); } finally { alanBasildi = false; }
  }, true);
  tuval.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || oyuncu.olu) return;
    kalk(); // orijinal OnMouseLBtnPress: sahneye her sol tık ayağa kaldırır
    isin.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), kamera.kamera);
    const npcVurus = isin.intersectObjects(npcler.map((n) => n.secimKutusu))[0];
    const kapiSecim = isin.intersectObjects(kapilar.map((x) => x.kutu))[0];
    if (kapiSecim && (!npcVurus || kapiSecim.distance < npcVurus.distance)) { secilenKapi = kapilar.find((x) => x.kutu === kapiSecim.object) ?? null; secilenNpc = null; oyuncu.hedef = null; return; } // portala sol tık: yalnız seçer (yeşil halka); sağ tık kullanır
    secilenKapi = null;
    secilenTas = tiklananTas(dogusNoktalari, isin.ray); // sol tık yalnız halkayı gösterir; yürüme/hedef davranışı değişmez
    const orsu = tiklananOrs(Math.min(npcVurus?.distance ?? Infinity, isin.intersectObjects(digerOyuncular.map((d) => d.secimKutusu))[0]?.distance ?? Infinity)); // öndeki oyuncu/NPC örse tercih edilir
    if (orsu) { orsSec(orsu); oyuncu.saldiriyor = false; return; } // sol tık yalnız seçer (NPC gibi); pencereyi sağ tık açar
    if (npcVurus) {
      const n = npcler.find((x) => x.secimKutusu === npcVurus.object)!;
      // Sol tık NPC'ye yalnızca onu seçer (hedef halkası); alışveriş/konuşma SAĞ tıkla açılır.
      // Kullanıcı kararı: hedef seçmek yürümeyi/koşuyu kesmez (orijinal, tıklayarak yürürken seçince durur; burada bilerek ayrılıyoruz).
      secilenNpc = n; oyuncu.hedef = null; oyuncu.saldiriyor = false;
      return;
    }
    const tiklananKutu = tiklananGanimetKutusu();
    if (tiklananKutu) { kutuyaGit(tiklananKutu); return; }
    const canavarVurus = isin.intersectObjects(canavarlar.filter((c) => !c.olu).map((c) => c.secimKutusu))[0];
    if (canavarVurus) {
      // Sol tık yalnızca hedef seçer: karakter saldırmaz, kovalamaz. Saldırı R tuşu veya skill ile elle başlatılır.
      const yeniHedef = canavarlar.find((c) => c.secimKutusu === canavarVurus.object) ?? null;
      if (yeniHedef !== oyuncu.hedef) { oyuncu.saldiriyor = false; hud.ganimetAc(null); }
      oyuncu.hedef = yeniHedef;
      // Kısa tık yalnız seçer (karakter dönmez/yürümez). Tuş 0,3 sn'den uzun basılı kalırsa imlece doğru yürüme başlar.
      const tikZamani = performance.now(); sol.x = e.clientX; sol.y = e.clientY;
      const bekle = setTimeout(() => { if (fareSolBasili && performance.now() - tikZamani >= 280) { sol.basili = true; } }, 300);
      addEventListener('pointerup', () => clearTimeout(bekle), { once: true });
      return;
    }
    const oyuncuVurus = isin.intersectObjects(digerOyuncular.map((d) => d.secimKutusu))[0];
    if (oyuncuVurus) {
      secilenOyuncu = digerOyuncular.find((d) => d.secimKutusu === oyuncuVurus.object) ?? null;
      if (secilenOyuncu) hud.mesaj(`Seçilen oyuncu: ${secilenOyuncu.ad} (Lv ${secilenOyuncu.seviye}).`, 'sistem');
      oyuncu.hedef = null; // yürüme sürer
      return;
    }
    const zemin = isin.intersectObject(arazi.mesh)[0];
    if (zemin) { secilenOyuncu = null; secilenNpc = null; secilenOrs = null; oyuncu.yuruHedef = new THREE.Vector2(zemin.point.x, -zemin.point.z); oyuncu.hedef = null; acilacakKutu = null; acilacakNpc = null; sol.basili = true; sol.x = e.clientX; sol.y = e.clientY; }
  });
  // Sol tuş basılı tutulup sürüklenince karakter imlecin gösterdiği yöne yürür (her karede yeniden hedeflenir) ve oraya döner
  addEventListener('pointermove', (e) => { if (sol.basili && !(e.buttons & 2)) { sol.x = e.clientX; sol.y = e.clientY; } }); // sağ tuş basılıyken imleç konumu dondurulur (orijinalde imleç geri alınır)
  addEventListener('pointerup', (e) => { if (e.button === 0) sol.basili = false; });
  addEventListener('blur', () => { sol.basili = false; });

  // ---------------- Oyun kuralları ----------------
  const deneyimKazan = (miktar: number) => {
    oyuncu.deneyim += miktar;
    hud.mesaj(`Earned ${miktar} Experience Points`, 'exp'); // orijinal: exp satırı sarı (0xffffff00)
    while (oyuncu.deneyim >= gerekenDeneyim(oyuncu.seviye)) {
      oyuncu.deneyim -= gerekenDeneyim(oyuncu.seviye);
      oyuncu.seviye++;
      oyuncu.bonusPuan += oyuncu.seviye > 60 ? 5 : 3; // sunucu: 60. seviyeye kadar 3, sonrası 5 statü puanı (U penceresinde harcanır)
      oyuncu.canManaHesapla(true); // sunucu: seviye atlayınca can ve mana tamamen dolar
      seviyeEfekti(oyuncu);
      envanterYenile();
    }
  };

  let saldiriBildirildi = false;
  const vurusZamanlayici: { kalan: number; hedef: Canavar; beceri?: BeceriKurali; hedefEfekt?: number | null }[] = [];
  let sonVurusAni = 0; // son R darbe paketinin gideceği an
  const oyuncuGuncelle = (dt: number) => {
    oyuncu.model?.guncelle(dt);
    oyuncu.savastanBeri += dt;
    oyuncu.animKilidi = Math.max(0, oyuncu.animKilidi - dt);
    ses.dinleyici.copy(oyuncu.konum);
    // Elde taşınan silah/kalkan modeli (ekipman değişince yenilenir)
    oyuncu.blinkUygula(); // giriş koruması: orijinaldeki alfa titreşimi
    oyuncu.model?.giyimAyarla(giyimEkipmani(oyuncu.ekipman), modeldenIrk(oyuncu.modelNo));
    oyuncu.model?.silahAyarla(elSilahiTipi(oyuncu.ekipman), solSilahTipi(oyuncu.ekipman), oyuncu.ekipman[6]?.agirlik ?? 0);
    if (oyuncu.model) { oyuncu.model.hareketCarpani = oyuncu.hizCarpani; oyuncu.model.saldiriCarpani = oyuncu.saldiriCarpani; }
    if (oyuncu.model) oyuncu.model.savasDurusu = (!!oyuncu.hedef && !oyuncu.hedef.olu) || (!!secilenOyuncu && secilenOyuncu.ulus !== oyuncu.ulus && !secilenOyuncu.olu); // orijinal: hedef başka ulustansa (canavar ya da oyuncu)
    void oyuncu.model?.plugTak('sag', oyuncu.ekipman[6]?.no ?? 0);
    void oyuncu.model?.plugTak('sol', oyuncu.ekipman[8]?.no ?? 0);
    const sersemde = sersem();
    if (sersemde) { oyuncu.saldiriyor = false; pvpSaldiriyor = false; } // iletiden önce: sersemken "Beginning attack" yazılmasın
    // Orijinal CommandEnableAttackContinous: sürekli saldırı hangi yoldan açılır ya da kapanırsa kapansın tek ileti (R, hedef değişimi/ölümü, ölüm…)
    const saldirida = !oyuncu.olu && (pvpSaldiriyor || (oyuncu.saldiriyor && !!oyuncu.hedef && !oyuncu.hedef.olu));
    if (saldirida !== saldiriBildirildi) { saldiriBildirildi = saldirida; hud.mesaj(saldirida ? `Beginning attack on ${pvpSaldiriyor ? secilenOyuncu?.ad : oyuncu.hedef?.tur.ad}` : 'Stop Attack', 'saldiri'); if (saldirida && oyuncu.hedef && !okAtisiNo() && oyuncu.konum.distanceTo(oyuncu.hedef.konum) > menzilDe(oyuncu.hedef)) hud.mesaj("Could not attack because you're facing the wrong direction or the target is too far. ", 'beceri'); }
    if (oyuncu.olu) return;
    const oncekiKonum = oyuncu.konum.clone();
    oyuncu.buflar = oyuncu.buflar.filter((x) => x.bitis > simdiSn());
    // Yenilenme (savaş dışında hızlı)
    const oturuyor = !!oyuncu.model?.oturuyor;
    const yenilenme = oyuncu.savastanBeri > 6 ? 8 : 0.6;
    if (!sunucuOturumu) { // sunucu modunda can/mana sunucudan gelir (0x17, 0x18)
    oyuncu.can = Math.min(oyuncu.enCok, oyuncu.can + yenilenme * dt + (oturuyor ? oyuncu.enCok * OTURMA_CAN_ORANI * dt : 0));
    oyuncu.mana = Math.min(oyuncu.enCokMana, oyuncu.mana + 3 * dt + (oturuyor ? oyuncu.enCokMana * OTURMA_MANA_ORANI * dt : 0));
    }

    // Klavye (Knight Online gibi): A/D karakteri döndürür (basılı kaldıkça 360° sürekli), W karakterin baktığı yöne ilerler, S geri gider.
    // Kamera karakterle birlikte döner ve ilerlerken yavaşça karakterin arkasına geçer.
    let ikiTus = false;
    if (sol.basili && !oyuncu.olu) {
      isin.setFromCamera(new THREE.Vector2((sol.x / innerWidth) * 2 - 1, -(sol.y / innerHeight) * 2 + 1), kamera.kamera);
      const z = isin.intersectObject(arazi.mesh)[0];
      if (kamera.suruklenirken) { // sol + sağ tuş birlikte: karakter baktığı yönde düz ilerler (yön kameradan değil, kullanıcıdan gelir: A/D ile çevrilir)
        oyuncu.yuruHedef = null; acilacakKutu = null; acilacakNpc = null; ikiTus = true;
      } else if (z) { oyuncu.yuruHedef = new THREE.Vector2(z.point.x, -z.point.z); acilacakKutu = null; acilacakNpc = null; } // seçili canavar/otomatik saldırı korunur (yürürken Z/R/skill kullanılabilir)
    }
    const takasta = takas.asama === 'acik' || pazarda(); // orijinal: takas penceresi (ve pazar) açıkken yürünmez ve saldırılmaz
    if (pazarda() && (oyuncu.yuruHedef || ikiTus || otoIleri)) arayuz?.pazarKapatmaSorusu(); // fareyle / E ile yürüme denemesi de sorar (orijinal her yürüme komutunda sorar)
    if (takasta || sersemde) { otoIleri = false; oyuncu.yuruHedef = null; oyuncu.saldiriyor = false; }
    const donusHam = takasta ? 0 : (tuslar.has('KeyA') ? 1 : 0) - (tuslar.has('KeyD') ? 1 : 0);
    // Sol + sağ tuş birlikteyken karakter kamerayla BİRLİKTE döner (WoW gibi): A/D kamerayı çevirir, karakter her kare kameranın baktığı yöne bakar.
    if (ikiTus && donusHam !== 0) kamera.aciEkle(donusHam * DIREKSIYON_HIZI * dt);
    const donus = ikiTus ? 0 : donusHam;
    // Orijinal: Home/End basılıyken kamera eğimi saniyede 45° değişir (Home = aşağı bakış)
    const egimTus = (tuslar.has('Home') ? 1 : 0) - (tuslar.has('End') ? 1 : 0);
    if (egimTus !== 0) kamera.egimKaydir(egimTus * 45 * dt);
    if (otoIleri && (tuslar.has('KeyW') || tuslar.has('KeyS') || oyuncu.yuruHedef || oyuncu.olu || oyuncu.model?.oturuyor)) otoIleri = false;
    const basili = (k: string) => tuslar.has(k) && !(buyuHazirlik && bastirilanTuslar.has(k)); // büyü başlarken basılı olan tuş, hazırlık bitene dek yürütmez
    const tusYonu = (basili('KeyW') ? 1 : 0) - (basili('KeyS') ? 1 : 0); // W ileri, S geri (eskiden Math.max(0, …) geri yönü siliyordu)
    const ilerigeri = takasta || sersemde ? 0 : ikiTus || otoIleri ? Math.max(1, tusYonu) : tusYonu;
    if (oyuncu.hedef?.olu) oyuncu.hedef = null;
    if (!oyuncu.hedef) oyuncu.saldiriyor = false;
    oyuncu.saldiriSayaci = Math.max(0, oyuncu.saldiriSayaci - dt); // (eskiden yalnızca saldırı dalında düşüyordu: hedef ölünce saldırı duruşunda takılıyordu)
    oyuncu.yuruAcisi = null;
    // Oturuyorken yeni bir hareket/saldırı isteği gelirse ayağa kalkılır
    if (oyuncu.model?.oturuyor && (donus !== 0 || ilerigeri !== 0 || oyuncu.saldiriyor || pvpSaldiriyor || oyuncu.yuruHedef)) kalk();
    // Yürümeye başlayınca ya da başka canavara geçilince açık ganimet kutusu kapanır
    if (hud.kutuAcik && (donus !== 0 || ilerigeri !== 0 || (oyuncu.yuruHedef && !acilacakKutu))) hud.ganimetAc(null);
    if (donus !== 0) {
      const dh = donus * DIREKSIYON_HIZI * dt;
      const h = oyuncu.bakisAcisi + dh;
      oyuncu.bak(new THREE.Vector2(oyuncu.konum.x + Math.cos(h), oyuncu.konum.y + Math.sin(h)));
    }

    // Sol + sağ tuş: kameranın o karedeki dönüşü kadar karakter de döner (aynı yönde ve aynı derecede, yumuşak). Başlangıçta yön sıçraması olmaz:
    // karakter mevcut yönünde kalır, yalnızca kameranın değişimi eklenir. (Kamera açısı artınca karakter yönü de aynı miktarda artar.)
    const dAci = Math.atan2(Math.sin(kamera.aci - oncekiKameraAci), Math.cos(kamera.aci - oncekiKameraAci));
    oncekiKameraAci = kamera.aci;
    // Sol + sağ tuş birlikte: karakter kameranın dönüşüyle AYNI anda ve aynı derecede döner. Yalnız sağ tuşla bakarken (duruyorsan) karakter SABİT kalır, yalnız kamera döner.
    // Sırt/birinci/ön görünümde (F9) kamera karakterin yönüne bağlıdır: sağ tuşla sürüklemek de karakteri döndürür (orijinal RotAdd)
    if ((ikiTus || kamera.gorunum !== 'ucuncu') && dAci !== 0) {
      const h = oyuncu.bakisAcisi + dAci;
      oyuncu.bak(new THREE.Vector2(oyuncu.konum.x + Math.cos(h), oyuncu.konum.y + Math.sin(h))); oyuncu.yon = oyuncu.hedefYon;
    }
    /** Hedef menzildeyse ve silah aralığı dolduysa vurur. Yürürken de vurulur (orijinal: IsAttackableTarget); yürürken saldırı animasyonu oynatılmaz. */
    const okNo = okAtisiNo();
    const saldirTik = (h: Canavar, hareketli: boolean) => {
      if (okNo) return; // yayda yakın vuruş yok (aşağıdaki ok dalı)
      // Orijinal (PlayerMySelf::Tick): skill adımı sürerken (m_iSkillStep > 0) sürekli saldırı bekler, adım bitince kendiliğinden devam eder.
      if (oyuncu.saldiriSayaci > 0 || oyuncu.animKilidi > 0) return;
      oyuncu.saldiriSayaci = vurusAraligi(oyuncu.silah, oyuncu.saldiriCarpani); // silahın gecikmesi (eşya tablosu) / saldırı hızı büyüsü
      oyuncu.savastanBeri = 0;
      let animSure = 0;
      // Süren vuruş klibi yarıda kesilip baştan başlatılmaz (orijinal PSA_ATTACK döngüsü; devnotes 26): klip bitince saldiriAnimDongusu yenisini başlatır.
      if (!hareketli) { if (!oyuncu.model?.saldiriKlibiSuruyor()) animSure = saldiriAnimiBaslat(); }
      else oyuncu.model?.ustSaldiri(); // orijinal: hareket ederken saldırı ANI_ATTACK_WITH_WEAPON_WHEN_MOVE (yalnız üst gövde)
      ses.modelSesi(OYUNCU_SES_MODELI, 'saldir');
      // Orijinal: darbe, silahın hareket izi hedefe değdiği anda (saldırı animasyonunun ortalarında) işler; sabit 0,45 sn yerine klibin ≈%55'i.
      // darbe anı değişse de (klip yeni başladıysa ≤0,8, sürerken 0,45) iki R paketi 0,95 sn'den sık gitmez: sunucu erken geleni sessizce yok sayar
      const kalan = Math.max(animSure > 0 ? Math.max(0.2, Math.min(0.8, animSure * 0.55)) : 0.45, sonVurusAni + 0.95 - simdiSn());
      sonVurusAni = simdiSn() + kalan;
      vurusZamanlayici.push({ kalan, hedef: h });
    };
    /** Rastgele A0/A1 vuruş klibini başlatır (orijinal JudgeAnimationAttack: breath + 1 + rand()%2); süresini döndürür. */
    const saldiriAnimiBaslat = (): number => oyuncu.model?.oynat(Math.random() < 0.5 ? 'saldir0' : 'saldir1', false, 0.08) ?? 0;
    /**
     * Orijinal PlayerBase::TickAnimation: sürekli saldırıda (PSA_ATTACK, döngülü) vuruş klibi SONUNA KADAR oynar, bitince yenisi başlar;
     * vuruşlar arasında bekleme duruşuna dönülmez. (Eskiden aralığın son 0,4 sn'sinde 'bekle'ye geçiliyordu: 2,2 sn'lik B vuruşları %45'te kesiliyordu.)
     * Yalnız bir vuruş klibi zaten başlamışsa sürer; ilk vuruşu saldirTik başlatır.
     */
    const saldiriAnimDongusu = () => { if (oyuncu.animKilidi <= 0 && oyuncu.model?.aktifAd.startsWith('saldir') && !oyuncu.model.saldiriKlibiSuruyor()) saldiriAnimiBaslat(); };
    if (buyuHazirlik || (!(oyuncu.hedef && oyuncu.saldiriyor) && !pvpSaldiriyor)) kovalama = false; // büyü hazırlanırken otomatik saldırı da kovalamaz
    const pvpHedef = secilenOyuncu && digerOyuncular.includes(secilenOyuncu) ? secilenOyuncu : null;
    if (!pvpHedef || oyuncu.olu || oyuncu.hedef) pvpSaldiriyor = false;
    // Yürürken vuruş: menzil + hedef önde olmalı (orijinal IsAttackableTarget: bakış · hedef yönü > 0,7); dururken karakter zaten hedefe döner.
    const menzilde = !!oyuncu.hedef && oyuncu.saldiriyor && oyuncu.konum.distanceTo(oyuncu.hedef.konum) <= menzilDe(oyuncu.hedef)
      && (oyuncu.hedef.konum.x - oyuncu.konum.x) * Math.cos(oyuncu.bakisAcisi) + (oyuncu.hedef.konum.y - oyuncu.konum.y) * Math.sin(oyuncu.bakisAcisi) > 0.7 * oyuncu.konum.distanceTo(oyuncu.hedef.konum);
    hareketEdiyor = ilerigeri !== 0 || !!oyuncu.yuruHedef;
    if (hareketEdiyor && arayuz?.npcPencereAcik()) arayuz.npcPencereleriniKapat(); // NPC mağazası/bankası açıkken hareket edince kapanır
    if (buyuHazirlik && hareketEdiyor) hazirligiBoz();
    if (ilerigeri !== 0) {
      oyuncu.yuruHedef = null; acilacakKutu = null; acilacakNpc = null;
      const h = oyuncu.bakisAcisi;
      const yon = new THREE.Vector2(Math.cos(h), Math.sin(h));
      if (ilerigeri > 0) oyuncu.ilerle(yon, hizAl() * dt); else oyuncu.geriGit(yon.multiplyScalar(-1), YURUME_HIZI * oyuncu.hizCarpani * dt);
      if (oyuncu.animKilidi <= 0) oyuncu.model?.oynat(ilerigeri < 0 && oyuncu.model.var('geri') ? 'geri' : hareketAnimi()); // S: geri yürüme animasyonu
      if (menzilde && oyuncu.hedef) saldirTik(oyuncu.hedef, true);
    } else if (donus !== 0 && !oyuncu.hedef) {
      oyuncu.yuruHedef = null; acilacakKutu = null; acilacakNpc = null;
      oyuncu.model?.oynat('bekle');
    } else if (oyuncu.yuruHedef) {
      if (oyuncu.yuru(oyuncu.yuruHedef, hizAl() * dt, acilacakKutu ? KUTU_MENZIL - 1 : acilacakNpc ? 2.5 : 0)) {
        oyuncu.yuruHedef = null;
        if (acilacakKutu && kutular.includes(acilacakKutu)) kutuyuAc(acilacakKutu);
        acilacakKutu = null;
        if (acilacakNpc) { const n = acilacakNpc; acilacakNpc = null; npcEtkilesim(n); }
        oyuncu.model?.oynat('bekle');
      } else { if (oyuncu.animKilidi <= 0) oyuncu.model?.oynat(hareketAnimi()); if (menzilde && oyuncu.hedef) saldirTik(oyuncu.hedef, true); }
    } else if (okNo && ((pvpHedef && pvpSaldiriyor && !oyuncu.hedef) || (oyuncu.hedef && oyuncu.saldiriyor))) {
      // Yayda R (orijinal PlayerMySelf::Tick): hedefe yürünmez; Archery skill'i hazırlık + 0,15 sn'de bir denenir, menzil/ok hatası her denemede yazılır.
      // Yalnız dururken buraya gelinir: orijinalde basılı yürüme tuşu hazırlığı zaten her seferinde bozar.
      kovalama = false;
      if (!(oyuncu.hedef ?? pvpHedef)!.olu && oyuncu.saldiriSayaci <= 0 && !buyuHazirlik && beceriKilidi <= simdiSn()) {
        oyuncu.saldiriSayaci = ((kurallar!.beceri[String(okNo)].hazirlik ?? 0) * 0.1 + 0.15) / oyuncu.saldiriCarpani; // orijinal: yayda da m_fAttackDelta'ya bölünür
        beceriKullan(okNo);
      }
      if (oyuncu.animKilidi <= 0) oyuncu.model?.oynat('bekle');
    } else if (pvpHedef && pvpSaldiriyor && !oyuncu.hedef) { // PvP temel saldırı: menzile yürü, bak, vur (isabet/hasarı sunucu belirler)
      const menzil = SALDIRI_MENZILI + 0.3, d = oyuncu.konum.distanceTo(pvpHedef.konum);
      if (!kovalama && !buyuHazirlik && d > menzil + KOVALAMA_PAYI) kovalama = true; // eşik payı: menzil sınırında koş↔bekle titremesin (devnotes 26)
      if (kovalama) {
        if (oyuncu.yuru(pvpHedef.konum, hizAl() * dt, menzil - DURMA_PAYI)) kovalama = false;
        if (oyuncu.animKilidi <= 0) oyuncu.model?.oynat(hareketAnimi());
        hareketEdiyor = true;
      } else {
        oyuncu.bak(pvpHedef.konum);
        if (oyuncu.saldiriSayaci <= 0 && oyuncu.animKilidi <= 0 && !pvpHedef.olu) {
          oyuncu.saldiriSayaci = vurusAraligi(oyuncu.silah, oyuncu.saldiriCarpani); oyuncu.savastanBeri = 0;
          if (!oyuncu.model?.saldiriKlibiSuruyor()) saldiriAnimiBaslat();
          ses.modelSesi(OYUNCU_SES_MODELI, 'saldir');
          const id = pvpHedef.kimlik; setTimeout(() => { sunucuOturumu?.gonder(WIZ.SALDIRI, saldiriIstegi(id, (oyuncu.silah?.gecikme ?? 100) + 10, mesafeBildir(oyuncu.silah))); sunucuOturumu?.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(id)); }, 350);
        }
        saldiriAnimDongusu();
      }
    } else if (oyuncu.hedef && oyuncu.saldiriyor) {
      const h = oyuncu.hedef, d = oyuncu.konum.distanceTo(h.konum), menzil = menzilDe(h);
      // Eşik payı (devnotes 26): hedef menzil sınırında hareket ederken her karede "dışarıda → koş / içeride → bekle" kararı titreme yapıyordu.
      // Menzil + KOVALAMA_PAYI aşılınca kovalamaya başlanır, menzil − DURMA_PAYI'na girince durulur; arada vurmaya devam edilir.
      if (!kovalama && !buyuHazirlik && d > menzil + KOVALAMA_PAYI) kovalama = true;
      if (kovalama) { // menzil dışı: hedefe yürü (hareket eden canavarı da izler); menzildeyse yürürken vurur (orijinal: üst gövde)
        if (oyuncu.yuru(h.konum, hizAl() * dt, menzil - DURMA_PAYI)) kovalama = false;
        if (oyuncu.animKilidi <= 0) oyuncu.model?.oynat(hareketAnimi());
        if (d <= menzil) saldirTik(h, true);
        hareketEdiyor = true;
      } else {
        oyuncu.bak(h.konum);
        saldirTik(h, false);
        saldiriAnimDongusu(); // vuruş klibi bitince yenisi (orijinal PSA_ATTACK döngüsü); arada 'bekle'ye geçilmez
      }
    } else if (oyuncu.animKilidi > 0) {
      /* skill animasyonu oynuyor */
    } else if (oyuncu.saldiriSayaci <= 0.4 || !oyuncu.model?.aktifAd.startsWith('saldir')) {
      oyuncu.model?.oynat('bekle');
    }
    oyuncu.konum.x = THREE.MathUtils.clamp(oyuncu.konum.x, oyuncu.kenarPayi, arazi.genislik - oyuncu.kenarPayi);
    oyuncu.konum.y = THREE.MathUtils.clamp(oyuncu.konum.y, oyuncu.kenarPayi, arazi.genislik - oyuncu.kenarPayi);
    // Adım sesi: koşarken 2 m'de, yürürken 1 m'de bir (adım uzunluğu henüz orijinalden doğrulanmadı)
    adimMesafe += oyuncu.konum.distanceTo(oncekiKonum);
    if (adimMesafe >= (kosuyor ? 2 : 1)) { adimMesafe = 0; ses.adim(kosuyor); }
  };
  let adimMesafe = 0;
  let hareketEdiyor = false; // bu karede yürünüyor mu (skill animasyonu yürümeyi bölmesin)
  /** Sürekli saldırıda hedefe yürüme sürüyor mu (eşik payı için; devnotes 26). */
  let kovalama = false;
  let oncekiKameraAci = kamera.aci;

  const canavarlariGuncelle = (dt: number) => {
    for (let i = vurusZamanlayici.length - 1; i >= 0; i--) {
      const v = vurusZamanlayici[i];
      v.kalan -= dt;
      if (v.kalan > 0) continue;
      vurusZamanlayici.splice(i, 1);
      if (v.hedef.olu || oyuncu.olu) continue;
      if (v.hedefEfekt) void efektler.oynat(v.hedefEfekt, v.hedef.grup, { sure: 0.15, azamiSure: 0.25 }); // vuruş efekti hedefte
      if (v.hedef.agModu) { // sunucu canavarı: isabeti ve hasarı sunucu belirler, biz yalnızca saldırı isteriz
        if (sunucuOturumu && !v.beceri) { sunucuOturumu.gonder(WIZ.SALDIRI, saldiriIstegi(v.hedef.agKimlik, (oyuncu.silah?.gecikme ?? 100) + 10, mesafeBildir(oyuncu.silah))); sunucuOturumu.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(v.hedef.agKimlik)); } // vuruştan hemen sonra hedefin canı istenir: can çubuğu güncellensin
        continue;
      }
      let hasar: number;
      if (v.beceri?.tip1) { // skill vuruşu ıskalamaz (sunucu)
        hasar = beceriVurusu(oyuncu.savasVeri, v.hedef.tur, v.beceri.tip1);
        v.hedef.hasarAl(hasar);
        ses.modelSesi(v.hedef.tur.model, v.hedef.olu ? 'olum' : 'darbe', v.hedef.konum);
        hud.mesaj(`${v.hedef.tur.ad} received ${hasar} damage`, 'bilgi');
      } else {
        const vurus = oyuncuVurusu(oyuncu.savasVeri, v.hedef.tur); // sunucu formülü (savas.ts)
        if (vurus.sonuc === 'iska') { hud.mesaj(`${v.hedef.tur.ad} Missed.`, 'bilgi'); continue; }
        hasar = vurus.hasar;
        v.hedef.hasarAl(hasar);
        ses.modelSesi(v.hedef.tur.model, v.hedef.olu ? 'olum' : 'darbe', v.hedef.konum);
        hud.mesaj(`${v.hedef.tur.ad} received ${hasar} damage`, 'bilgi');
      }
      if (v.hedef.olu) {
        deneyimKazan(v.hedef.tur.exp); // sunucu iExp (tek başına: tamamı, seviye çarpanı 1)
      }
    }
    for (const c of canavarlar) {
      const saldirdi = c.guncelle(dt, oyuncu);
      const vurus = saldirdi ? canavarVurusu(c.tur, oyuncu.savasVeri) : null; // sunucu formülü (savas.ts)
      if (saldirdi) ses.modelSesi(c.tur.model, 'saldir', c.konum);
      if (vurus && vurus.hasar > 0) {
        const net = oyuncu.hasarAl(vurus.hasar);
        ses.modelSesi(OYUNCU_SES_MODELI, oyuncu.olu ? 'olum' : 'darbe');
        kalk(); // hasar alınca ayağa kalkılır
        hud.mesaj(`${net} HP Damage`, 'hasar');
        if (oyuncu.olu) {
          hud.mesaj(`You've been killed by ${c.tur.ad}`, 'hasar'); oyuncu.hedef = null;
          if (ayar.deneyimKaybi && oyuncu.seviye >= 6) { const kayip = Math.floor(gerekenDeneyim(oyuncu.seviye) / 20); deneyimKaybet(kayip); hud.mesaj(`Lost ${kayip} Experience Points`, 'exp'); }
        }
        // canavar vurunca otomatik saldırı başlamaz (kullanıcı isteği)
      }
      if (c.olu) {
        if (!c.agModu && !c.ganimetBirakildi && c.oluSuresi > 0.3) { // sunucu canavarının ganimeti sunucudan gelir (sonraki adım)
          c.ganimetBirakildi = true;
          const g = ganimetUret(c.tur);
          for (const e of g.esyalar) if (e.simge) new Image().src = e.simge; // simgeler kutu açılmadan önce yüklensin (açılınca anında görünsün)
          const [kx, kz] = kutuYani(c.konum.x, c.konum.y, c.tur.sid + Math.floor(c.konum.x * 7), c.secimYaricapi);
          const k = new GanimetKutusu(kx, kz, g.altin, g.esyalar); k.sahip = c;
          kutular.push(k); sahne.add(k.grup);
        }
        if (c.oluSuresi > 5) c.grup.visible = false;
        if (!c.agModu && c.oluSuresi > c.dogusSure) c.yenidenDog(); // sunucu RegTime (sunucu canavarı yeniden doğunca sunucu bildirir)
      }
      c.sahneyeYerlestir(arazi);
    }
    canavarlariAyir(dt);
    for (let i = kutular.length - 1; i >= 0; i--) {
      const k = kutular[i];
      k.guncelle(dt, arazi);
      if (k.omur <= 0) { if (hud.acikGanimet === k) hud.ganimetAc(null); sahne.remove(k.grup); k.bellekSalla(); kutular.splice(i, 1); } // süresi dolan kutunun açık penceresi de kapanır
    }
  };

  const npcleriGuncelle = (dt: number) => {
    if (oyuncu.gm !== gmNpcGorunur) {
      gmNpcGorunur = oyuncu.gm;
      for (const n of gmNpcler) { if (gmNpcGorunur) { sahne.add(n.grup); npcler.push(n); } else { sahne.remove(n.grup); const i = npcler.indexOf(n); if (i >= 0) npcler.splice(i, 1); } }
    }
    if (simdikiBolge !== gosterilenBolge) {
      gosterilenBolge = simdikiBolge;
      for (const n of bolgeNpcleri) {
        const i = npcler.indexOf(n); if (i >= 0) { sahne.remove(n.grup); npcler.splice(i, 1); }
        if (n.tanim.bolgeler!.includes(simdikiBolge)) { sahne.add(n.grup); npcler.push(n); }
      }
    }
    for (const n of npcler) { n.model?.guncelle(dt); n.sahneyeYerlestir(arazi); } };

  /**
   * Canavarlar birbirinin içine girmesin: yakın çiftler yumuşakça ayrılır (yalnız görüntü konumu; sunucu kuralları değişmez).
   * Çarpışma yarıçapı modelin gövde boyutundan (secimYaricapi × 0,7, en az 0,5 m); kare başına itme hızı sınırlıdır, titreme olmasın.
   */
  const canavarlariAyir = (dt: number) => {
    // Sunucu canavarlarının konumunu SUNUCU belirler (orijinalde canavarlar birbirini itmez); itersek sunucu konumuna geri yürürken sürekli çekişirler. Yalnız yerel (çevrimdışı) canavarlar ayrılır.
    const canli = canavarlar.filter((c) => !c.olu && c.grup.visible && !c.agModu);
    for (let i = 0; i < canli.length; i++) for (let j = i + 1; j < canli.length; j++) {
      const a = canli[i], b = canli[j];
      const dx = b.konum.x - a.konum.x, dy = b.konum.y - a.konum.y;
      const r = Math.max(0.5, a.secimYaricapi * 0.7) + Math.max(0.5, b.secimYaricapi * 0.7);
      if (Math.abs(dx) > r || Math.abs(dy) > r) continue;
      const d = Math.hypot(dx, dy); if (d >= r) continue;
      const nx = d > 0.001 ? dx / d : Math.cos(i * 2.4), ny = d > 0.001 ? dy / d : Math.sin(i * 2.4);
      const it = Math.min((r - d) / 2, 2.5 * dt); // her biri yarım örtüşme kadar, saniyede en çok 2,5 m
      a.konum.x -= nx * it; a.konum.y -= ny * it; b.konum.x += nx * it; b.konum.y += ny * it;
    }
  };
  const izdusumP = new THREE.Vector3(), izdusumB = new THREE.Vector3(); // performans (bold): her çağrıda yeni Vector3 üretilmez (çöp toplayıcı baskısı)
  const izdusumSonuc = { x: 0, y: 0, gorunur: false }; // tekrar kullanılır: çağıran sonucu hemen kullanır, saklamaz
  const izdusumYok = { x: 0, y: 0, gorunur: false }; // ekran dışı varlık: etiketi zaten görünmez (görüş küresi etiketi de içerir) — konum hesabı ve DOM yazımı atlanır (bold)
  const AD_PAYI = 0.15; // ad etiketi ile başın tepesi arasındaki boşluk (m)
  const izdusum = (c: Canavar | Npc | Oyuncu | DigerOyuncu) => {
    if (c.model?.ekranDisi) return izdusumYok;
    const p = izdusumP.copy(c.grup.position);
    // Oyuncu adları baş kemiğinin hizasına oturur: model grubun orijininden yana kaydığında (yakın zumda) ad karakterin soluna/sağına kaymasın.
    if ((c instanceof Oyuncu || c instanceof DigerOyuncu) && c.model) { const b = izdusumB; if (c.model.basKonumu(b)) { p.x = b.x; p.z = b.z; } }
    // Oyuncu ve NPC adı: başın tepesinin hemen üstünde, sabit payla (kullanıcı isteği; model kutusu/silah/animasyon saymaz). Canavar adı orijinaldeki gibi en yüksek kemiğin %10 üstünde (PlayerBase::Render). İkisi de yoksa model kutusu.
    const m = c.model, tepe = c instanceof Canavar ? null : m?.basTepesi() ?? null;
    if (tepe !== null && m) {
      let y = tepe * m.kok.scale.y;
      if (m.oturuyor && (c instanceof Oyuncu || c instanceof DigerOyuncu) && m.basKonumu(izdusumB)) y = Math.min(y, izdusumB.y - c.grup.position.y + 0.3); // otururken başla birlikte iner
      p.y += y + AD_PAYI;
    } else {
      const kemik = c instanceof Canavar ? m?.kemikTepesi() ?? null : null;
      if (kemik !== null && m) p.y += kemik * m.kok.scale.y * 1.1;
      else p.y += c instanceof Oyuncu || c instanceof DigerOyuncu ? 2.1 : Math.max(c.boy, c.etiketY) + 0.1;
    }
    const ekran = p.project(kamera.kamera); // kamera matrisi etiketlerden önce kare başı bir kez güncellenir (oyunAdimi)
    const r = izdusumSonuc; r.x = (ekran.x * 0.5 + 0.5) * innerWidth; r.y = (-ekran.y * 0.5 + 0.5) * innerHeight; r.gorunur = ekran.z < 1 && c.konum.distanceTo(oyuncu.konum) < (c instanceof Npc ? 60 : 45);
    return r;
  };

  const saat = new THREE.Clock();
  // Performans (bold): ekran dışındaki canavar/NPC'lerin animasyonu seyrekleşir ve kemik matrisleri hesaplanmaz; görünür olanlar çizimden önce tam güncellenir.
  const gorusAlani = new THREE.Frustum(), gorusMatrisi = new THREE.Matrix4(), gorusKuresi = new THREE.Sphere();
  const ekranDisiniAyarla = (liste: readonly (Canavar | Npc | DigerOyuncu)[], matrisDondur = true) => { // matrisDondur=false (oyuncular): ölçümde kazancı yok, ekran dışındaki oyuncunun bağlı efekti bayat konumda kalabilir
    for (const c of liste) {
      const m = c.model; if (!m) continue;
      gorusKuresi.center.copy(c.grup.position); gorusKuresi.center.y += c.boy / 2; gorusKuresi.radius = Math.max(c.boy, c.secimYaricapi * 2) + 2;
      const gorunur = gorusAlani.intersectsSphere(gorusKuresi);
      m.kok.visible = gorunur; // ekran dışı model çizim listesine hiç girmez: iskeletli mesh'ler frustumCulled=false olduğundan 100 karakterin hepsi (çizim çağrısı + iskelet dokusu yüklemesi) her karede çiziliyordu
      if (gorunur) { if (m.ekranDisi) { m.yakala(); c.sahneyeYerlestir(arazi); } c.grup.matrixWorldAutoUpdate = true; } else { m.ekranDisi = true; if (matrisDondur) c.grup.matrixWorldAutoUpdate = false; }
    }
  };
  document.getElementById('yukleniyor')?.remove();
  if (document.body.dataset.girisAcik !== '1') yuklemeyiBitir(); // girişten sonra kuruluyorsa ekran oyuna girilene kadar kalır
  /** Oyun adımı: mantık + ağ + sahne güncellemesi. `ciz` false ise (pencere arkada, tarayıcı çizim karesi vermiyor) yalnız çizim atlanır. */
  const oyunAdimi = (dt: number, ciz: boolean) => {
    if (document.body.dataset.girisAcik === '1') return; // giriş/taht salonu katmanı oyun kanvasını tamamen örter (bold): arkadaki oyun sahnesi çizilmez ve güncellenmez
    oyuncuGuncelle(dt);
    takasDenetle();
    // Orijinal (PACKET_INTERVAL_REQUEST_TARGET_HP = 2 sn): seçili sunucu canavarının canı 2 sn'de bir yeniden istenir.
    if (sunucuOturumu && oyuncu.hedef?.agModu && simdiSn() - sonCanIstegi > 2) { sonCanIstegi = simdiSn(); sunucuOturumu.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(oyuncu.hedef.agKimlik)); }
    if (sunucuOturumu && oyuncu.hedef?.agModu && oyuncu.hedef !== sonIstenenHedef) { sonIstenenHedef = oyuncu.hedef; sunucuOturumu.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(oyuncu.hedef.agKimlik)); }
    if (hareketGonderici && !oyuncu.olu) hareketGonderici.guncelle(oyuncu.konum.x, oyuncu.konum.y, oyuncu.yuksek ?? 0, dt);
    if (sunucuOturumu && !oyuncu.olu && !hareketGonderici?.hareketli && simdiSn() - sonDonus.t >= DONUS_ARALIGI && oyuncu.bakisAcisi !== sonDonus.aci) { sonDonus = { t: simdiSn(), aci: oyuncu.bakisAcisi }; sunucuOturumu.gonder(WIZ.DONUS, donusIstegi(sonDonus.aci)); } // dururken dönüş: diğer oyuncular görsün
    yonetici?.guncelle(dt);
    canavarlariGuncelle(dt);
    npcleriGuncelle(dt);
    sunucuDunyasi?.gizlilikGuncelle();
    for (const d of digerOyuncular) { d.guncelle(dt); d.sahneyeYerlestir(arazi); tezgahGuncelle(d); }
    oyuncu.sahneyeYerlestir(arazi); tezgahGuncelle(oyuncu);
    gokyuzu?.guncelle(kamera.kamera.position);
    nesneAnimasyonunuIlerlet(dokuAnimlari, performance.now() / 1000);
    su?.guncelle(performance.now() / 1000);
    kar?.guncelle(dt, kamera.kamera.position);
    efektDeneme?.guncelle(efektTanecikleri, dt, sahne);
    efektler.guncelle(dt);
    ucanEfektler.guncelle(dt);
    if (kamera.gorunum !== 'ucuncu') { kamera.arkayaKilitle(oyuncu.bakisAcisi); oncekiKameraAci = kamera.aci; }
    kamera.guncelle(oyuncu.grup.position, (x, z) => arazi.yukseklikAl(x, -z), dt,
      arazi.carpisma ? (a, b) => arazi.carpisma!.dogruKesisimi(a.x, a.y, -a.z, b.x, b.y, -b.z) : undefined, oyuncu.model?.kemikTepesi() ?? 1.8); // sahne z'si = −z (KO dünyası)
    if (secilenOyuncu && !digerOyuncular.includes(secilenOyuncu)) { secilenOyuncu = null; pvpSaldiriyor = false; }
    if (sunucuOturumu && secilenOyuncu && !oyuncu.hedef && simdiSn() - pvpSonCanSn > 1) { pvpSonCanSn = simdiSn(); sunucuOturumu.gonder(WIZ.HEDEF_CAN, hedefCanIstegi(secilenOyuncu.kimlik)); } // seçili oyuncunun canı saniyede bir istenir
    if (acilacakKapi) { // kapıya yürürken menzile girince kapı kullanılır; başka bir yere gidilirse iptal
      if (oyuncu.yuruHedef !== acilacakKapi.hedef) acilacakKapi = null;
      else if (oyuncu.konum.distanceTo(acilacakKapi.k.konum) <= KAPI_MENZILI) { const k = acilacakKapi.k; acilacakKapi = null; oyuncu.yuruHedef = null; kapiKullan(k); }
    }
    hud.guncelle(oyuncu, oyuncu.hedef, !oyuncu.hedef && secilenOyuncu ? secilenOyuncu : null);
    arayuz?.guncelle(dt);
    kamera.kamera.updateMatrixWorld(); // etiketler bu karenin kamera konumuna göre hesaplanır (gecikme/kayma olmasın)
    hud.etiketGuncelle(canavarlar, izdusum, oyuncu.hedef);
    hud.npcEtiketGuncelle(npcler, izdusum, oyuncu.ulus);
    oyuncu.partide = parti.uyeSayisi >= 2; // ad rengi: partideyken kendimizin ve parti üyelerinin adı sarı (kullanıcı kararı)
    const partiUyeleri = oyuncu.partide ? partiListesi() : []; // lider BAŞTA (PartiDurumu.liste): adının başına "P" simgesi gelir, liderlik değişince bir sonraki karede güncellenir
    hud.digerEtiketGuncelle(digerOyuncular, izdusum, new Set(partiUyeleri.map((u) => u.id)), oyuncu.ulus, partiUyeleri[0]?.id ?? null);
    hud.oyuncuEtiketGuncelle(oyuncu.ad, izdusum(oyuncu), oyuncu.partide, oyuncu, klanim, partiUyeleri[0]?.id === benimSoketNo);
    // Hedef (agro) halkası: oyunun kendi yeşil halka resmi (Misc/target_symbol_plane), seçili canavarın ayağında
    if (oyuncu.hedef) secilenNpc = null; // canavar hedefi seçilince NPC seçimi kalkar
    if (secilenNpc && secilenNpc.konum.distanceTo(oyuncu.konum) > 40) secilenNpc = null;
    if (secilenKapi && (oyuncu.hedef || secilenNpc || oyuncu.konum.distanceTo(secilenKapi.konum) > 60)) secilenKapi = null;
    if (secilenTas && (oyuncu.hedef || secilenNpc || secilenKapi || oyuncu.konum.distanceTo(secilenTas.konum) > 60)) secilenTas = null;
    if (secilenOrs && (oyuncu.hedef || secilenNpc || secilenOyuncu || secilenKapi || secilenTas || Math.hypot(oyuncu.konum.x - secilenOrs.grup.position.x, oyuncu.konum.y + secilenOrs.grup.position.z) > 40)) secilenOrs = null;
    // Portal / doğuş taşı: canavar halkasının aynısı, dış kenarı TAM etkileşim sınırında (içindeysen çalışır). Doku kenara kadar dolu: ölçek = 2 × yarıçap.
    const alan = secilenKapi ? { x: secilenKapi.konum.x, y: secilenKapi.kutu.position.y - 3, z: -secilenKapi.konum.y, r: KAPI_MENZILI }
      : secilenTas ? { x: secilenTas.konum.x, y: Math.max(secilenTas.kutu.min.y, arazi.yukseklikAl(secilenTas.konum.x, secilenTas.konum.y)), z: -secilenTas.konum.y, r: TAS_MENZILI } : null;
    const th: { grup: { position: THREE.Vector3 }; secimYaricapi: number } | null = alan ? null : oyuncu.hedef && !oyuncu.hedef.olu ? oyuncu.hedef : (secilenOyuncu && digerOyuncular.includes(secilenOyuncu) ? secilenOyuncu : secilenNpc ?? secilenOrs); // seçili oyuncunun (PvP) ayağında da yeşil halka
    halka.visible = !!(alan || th);
    halka.geometry = alan ? halkaAlan : halkaDuz;
    if (alan) {
      const cap = alan.r * 2;
      halka.position.set(alan.x, alan.y + 0.06, alan.z); halka.scale.set(cap, 1, cap);
      if (giydirilen !== (secilenKapi ?? secilenTas)) {
        giydirilen = secilenKapi ?? secilenTas;
        const p = halkaAlan.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, arazi.yukseklikAl(alan.x + p.getX(i) * cap, -(alan.z + p.getZ(i) * cap)) - alan.y)); // yalnız yükseltir: platformdaki halka düz kalır
        p.needsUpdate = true; halkaAlan.computeBoundingSphere();
      }
    } else if (th) { halka.position.set(th.grup.position.x, th.grup.position.y + 0.06, th.grup.position.z); halka.scale.setScalar(Math.max(1.2, th.secimYaricapi * 2.6)); }
    if (!ciz) return;
    kamera.kamera.updateMatrixWorld(); gorusAlani.setFromProjectionMatrix(gorusMatrisi.multiplyMatrices(kamera.kamera.projectionMatrix, kamera.kamera.matrixWorldInverse));
    ekranDisiniAyarla(canavarlar); ekranDisiniAyarla(npcler); ekranDisiniAyarla(digerOyuncular, false);
    cizici.render(sahne, kamera.kamera);
  };
  let sonKareMs = performance.now();
  cizici.setAnimationLoop(() => { sonKareMs = performance.now(); oyunAdimi(Math.min(saat.getDelta(), 0.1), true); });
  // Alt+Tab / örtülen pencere: tarayıcı requestAnimationFrame'i durdurur; oyun (hareket, ağ, canavarlar, süreler) arkada akmaya devam etsin diye
  // Worker zamanlayıcısı (ana iş parçacığı zamanlayıcıları gibi ~1 sn'ye kısılmaz) çizim karesi gelmiyorsa yalnız mantık adımı çalıştırır.
  // Geri dönüşte birikmiş süre tek dev adımda değil, ≤0,1 sn'lik adımlarla işlenir (en çok 2 sn; fazlası atılır).
  const arkaPlanAdimi = () => {
    if (performance.now() - sonKareMs < 250) return; // çizim karesi geliyor: normal döngü işler
    let gecen = Math.min(saat.getDelta(), 2);
    while (gecen > 1e-3) { const d = Math.min(gecen, 0.1); gecen -= d; try { oyunAdimi(d, false); } catch (e) { console.error(e); break; } }
  };
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)'], { type: 'text/javascript' }))); w.onmessage = arkaPlanAdimi; }
  catch { setInterval(arkaPlanAdimi, 100); } // Worker kurulamazsa (kısıtlı ortam) ana iş parçacığı zamanlayıcısı
  /** Otopilot (oyun/otopilot.ts) devri: sekme durumunu verir, geri alırken konum ve çantayı yazar. */
  const otopilotKancalari = (yeniGonderici: () => HareketGonderici): OtopilotKancalari => ({
    anlik: () => {
      if (pazarda() || takas.asama !== 'yok' || document.body.dataset.girisAcik === '1') return null;
      const yigin = (e: EsyaTanimi | null) => (e ? { no: e.sunucuNo ?? e.no, adet: e.adet ?? 1 } : null);
      const giyili = oyuncu.ekipman.slice(0, 14);
      return {
        x: oyuncu.konum.x, z: oyuncu.konum.y, can: oyuncu.can, canMax: oyuncu.enCok, mana: oyuncu.mana, manaMax: oyuncu.enCokMana, seviye: oyuncu.seviye, altin: oyuncu.altin, sinif: oyuncu.sinif, olu: oyuncu.olu,
        canta: oyuncu.envanter.map(yigin), ustunde: giyili.map(yigin), dayanim: giyili.map((e) => e?.suru ?? 0xffff), skill: [...oyuncu.skillPuanlari],
        parti: parti.uyeSayisi >= 2 ? partiListesi() : [], partiKapali: !!arayuz?.partiEngelliMi(),
      };
    },
    birak: () => {
      kalk(); hareketGonderici?.durdur(oyuncu.konum.x, oyuncu.konum.y, oyuncu.yuksek ?? 0);
      oyuncu.hedef = null; oyuncu.saldiriyor = false; oyuncu.yuruHedef = null; acilacakKapi = null; secilenOyuncu = null; pvpSaldiriyor = false;
    },
    uygula: (d) => {
      oyuncu.isinla(d.x, d.z, arazi); oyuncu.yuruHedef = null; oyuncu.altin = d.altin;
      let degisti = false;
      d.canta.forEach((y, i) => { // otopilotun aldığı iksirler sekmeye yalnız buradan gelir
        const e = oyuncu.envanter[i];
        if (!y) { if (e) { oyuncu.envanter[i] = null; degisti = true; } return; }
        if (e && (e.sunucuNo ?? e.no) === y.no) { if (e.adet !== undefined && e.adet !== y.adet) { e.adet = y.adet; degisti = true; } return; }
        const t = esyaBulSunucu(y.no);
        oyuncu.envanter[i] = t.sayilabilir ? { ...t, adet: y.adet } : { ...t, suru: esyaDegeriUygula(t).dayanim }; degisti = true;
      });
      d.dayanim.forEach((v, i) => { const e = oyuncu.ekipman[i]; if (e?.suru !== undefined && v !== 0xffff && e.suru !== v) { e.suru = v; degisti = true; } });
      if (degisti) envanterYenile();
    },
    geriAlindi: () => { oyuncu.yuruHedef = null; hareketGonderici = yeniGonderici(); },
    mesaj: (m) => hud.mesaj(m, 'sistem'),
  });
  (window as unknown as { ke: unknown }).ke = { dostNpclar: () => [...(sunucuDunyasi?.dostNpclar.values() ?? [])], cizici, kapilar, kapiyaGit, partiUyeleri: () => partiListesi(), oldurmeSayaci, efektler, gorevDurumlari, secilenAyarla: (d: DigerOyuncu | null) => { secilenOyuncu = d; }, npcler, sahne, kamera, oyuncu, canavarlar, digerOyuncular, kutular, arazi, hud, savas, yonetici, ses, npcTikla: npcEtkilesim, arayuz: () => arayuz, deneyimKaybet, ganimetUret,
    // DENEYSEL: .fxb tahmini efekt denemesi, oyuncunun önünde oynatır. Gerçek bir skill'e bağlı değildir (bkz. dunya/efektDeneme.ts).
    efektDene: () => { if (!efektDeneme) return; const k = oyuncu.grup.position.clone(); k.y += 0.3; efektTanecikleri.push(...efektDeneme.oynat(sahne, k)); },
    /** Geliştirme: karakteri (x, z)'ye ışınlar ve sunucuya "durağan" konum paketiyle bildirir (Town ile aynı yöntem). */
    sunucuIsinla: (x: number, z: number) => { oyuncu.isinla(x, z, arazi); if (sunucuOturumu) { const p = (v: number) => Math.round(v * 10); const y = p(arazi.yukseklikAl(x, z)); sunucuOturumu.gonder(WIZ.HAREKET, new PaketYazici().u16(p(x)).u16(p(z)).u16(y).i16(0).u8(0).u16(p(x)).u16(p(z)).u16(y).baytlar()); } },
    efektSayisi: () => efektTanecikleri.length, beceriKullan: (no: number) => beceriKullan(no),
    /**
     * Sunucu modu (Aşama 4, deneysel): köprü + Myko sunucusu çalışırken konsoldan `await ke.sunucuyaBaglan(hesap, sifre)`.
     * Giriş sunucusundan geçip karakteri seçer, oyuna girer ve gelen karakter verisini (seviye, statlar, can/mana, altın, eşyalar, konum) oyuncuya uygular.
     */
    sunucuyaBaglan: async (hesap: string, sifre: string, kopru?: string, karakter?: string, secici?: Parameters<typeof sunucuyaBaglan>[4], hazirOturum?: SunucuOturumu) => {
      await tumEsyalariYukle(); // sunucu her eşyayı verebilir: tüm eşya tablosu
      sunucuDunyasi?.tumunuKaldir(); sunucuOturumu?.kapat(); hareketGonderici = null; parti.temizle(); // yeni oturum: eski parti bilgisi geçersiz
      const s = hazirOturum ?? await sunucuyaBaglan(hesap, sifre, kopru, karakter, secici, baglantiKoptu).catch(ipSiniriBildir); // hazirOturum: dünya girişten sonra kurulduysa bağlantı zaten açık
      sunucuOturumu = s;
      const hedefHarita = BOLGE_HARITASI[s.bolge]; // karakter başka bir bölgedeyse (ör. Luferson) o haritaya geçilir; kayıtlı giriş yeniden girer
      if (hedefHarita && hedefHarita !== HARITA.toLowerCase() && (!navigator.webdriver || parametre.has('bolgeYonlendir'))) {
        haritayaGec(hedefHarita, GECIS_BEKLEME_MS, s.benim.ad); // oyuncu.ad henüz güncellenmedi (varsayılan "kingces"): seçilen karakterin adı verilir
        return { ad: s.benim.ad, seviye: s.benim.seviye, altin: s.benim.altin, can: s.benim.can, bolge: s.bolge, yonlendirildi: hedefHarita } as never;
      }
      simdikiBolge = s.bolge;
      const ozet = sunucuVerisiniUygula(oyuncu, s.benim, arazi, s.bolge, HARITA);
      (window as unknown as { ke: Record<string, unknown> }).ke.benimBilgi = s.benim; // geliştirme: giriş paketindeki ham karakter bilgisi
      oyuncu.ad = s.benim.ad; hud.adAyarla(s.benim.ad);
      klanim = s.benim.klan ? { no: s.benim.klanNo, ad: s.benim.klan.ad, derece: s.benim.klan.derece, gorev: s.benim.fame } : null; arayuz?.klanDegisti();
      arayuz?.sinifAyarla(oyuncu.sinif); // sınıfa göre skill listesi ve çubuğu
      await oyuncu.modelDegistir(irkModeli(s.benim.irk)).catch((e) => console.warn('Irk modeli yüklenemedi', s.benim.irk, e)); // kadın/barbar/Karus görünümü
      Object.assign(gorunum, { irk: s.benim.irk, pelerinNo: s.benim.pelerinNo, renk: s.benim.pelerinRengi }); klanGiydir(); // klan pelerini ve kolluğu; kral pelerini (ör. 99 beyaz, admin)
      // Canlı dünya: yerel (tek oyunculu) canavarlar kaldırılır; canavarlar artık sunucudan gelir.
      yonetici = null;
      for (const c of canavarlar) { sahne.remove(c.grup); c.bellekSalla(); hud.etiketKaldir(c); }
      canavarlar.length = 0; oyuncu.hedef = null; oyuncu.saldiriyor = false;
      benimSoketNo = s.benim.soketNo;
      arayuz?.canRengi('normal'); // önceki oturumun zehir/hastalık rengi kalmasın
      sunucuDunyasi = new SunucuDunyasi(sahne, canavarlar, digerOyuncular, hud, s.benim.soketNo, oyuncu, {
        gonder: (op, govde) => sunucuOturumu?.gonder(op, govde),
        canavarSaldirdi: (c) => ses.modelSesi(c.tur.model, 'saldir', c.konum),
        dostGoruntu: (d) => npcler.filter((n) => n.tanim.sid === d.protoNo).sort((p, q) => Math.hypot(p.konum.x - d.x, p.konum.y - d.z) - Math.hypot(q.konum.x - d.x, q.konum.y - d.z))[0],
        canavarVuruldu: (c) => ses.modelSesi(c.tur.model, 'darbe', c.konum),
        oyuncuVuruldu: () => {
          kalk(); ses.modelSesi(OYUNCU_SES_MODELI, oyuncu.olu ? 'olum' : 'darbe');
          if (oyuncu.olu) { oyuncu.hedef = null; oyuncu.saldiriyor = false; oyuncu.model?.oynatRastgele('olum', 3, false, 0.1); } else if (!(oyuncu.hedef && oyuncu.saldiriyor) && oyuncu.animKilidi <= 0) oyuncu.model?.darbeOynat(true); // orijinal durum tablosu: saldırı/skill sürerken darbe animasyonu yok
        },
        seviyeAtlandi: () => envanterYenile(),
        seviyeEfekti,
        beceri: (p) => beceriSunucudan(p),
        beceriEfekti: (id, no) => {
          const v = id === benimSoketNo ? oyuncu : sunucuDunyasi?.oyuncular.get(id), e = efektNo(no);
          if (v && e.hedef) void efektler.oynat(e.hedef, v.grup, { zeminKokte: true, nokta: e.parcaHedef >= 0 ? v.model?.kemikBul(e.parcaHedef) : null });
        },
        buffBitti: (tur) => { oyuncu.buflar = oyuncu.buflar.filter((b) => { const v = kurallar?.beceri[String(b.no)]; return (kurallar?.yavaslatma?.[String(b.no)]?.turu ?? v?.tip4?.turu ?? tip9BitisTuru(v?.tip9?.turu ?? 0)) !== tur; }); },
        skillPuaniReddedildi: (agac, puan) => { const o = oyuncu.skillPuanlari; o[0] += Math.max(0, o[agac] - puan); o[agac] = puan; hud.mesaj('Oraya skill puanı ekleyemezsin.', 'sistem'); },
        sinifDegisti: (s) => { arayuz?.mastermindKapat(); arayuz?.sinifAyarla(s); envanterYenile(); hud.mesaj('Tebrikler! Terfi ettin.', 'odul'); parlama(); },
        skillSifirlandi: (sonuc, fiyat) => {
          sifirlamaPenceresi.kapat();
          if (sonuc === 1) { hud.mesaj('Skill puanların sıfırlandı.', 'odul'); parlama(); }
          else hud.mesaj(sonuc === 2 ? 'There are no points to reset.' : fiyat ? `You need ${fiyat.toLocaleString('en-US')} Coins` : 'Skill sıfırlama yapılamadı (seviye ya da Coin yetersiz).', 'sistem');
        },
        statSifirlandi: (sonuc, fiyat) => {
          sifirlamaPenceresi.kapat();
          if (sonuc === 1) { hud.mesaj('Stat puanların sıfırlandı.', 'odul'); parlama(); }
          else hud.mesaj(sonuc === 4 ? 'You cannot change your stat while there are items equipped on you.' : sonuc === 2 ? 'There are no points to reset.' : fiyat ? `You need ${fiyat.toLocaleString('en-US')} Coins` : 'Stat sıfırlama yapılamadı (seviye ya da Coin yetersiz).', 'sistem');
        },
        sifirlamaPenceresi: () => sifirlamaPenceresi.ac(),
        sifirlamaFiyati: (f) => sifirlamaPenceresi.fiyat(f),
        // Duyurular Recent Notices sekmesine; klan/etkinlik başlıkları sohbete de (girişteki ilk saniyelerde değil: GM List vb. sohbeti doldurmasın)
        duyuru: (satirlar, sohbette) => { for (const s of satirlar) { arayuz?.duyuruYaz(s); if (sohbette && performance.now() >= girisSessizSonu) arayuz?.sohbetYaz(s, '#ffe066'); } },
        bolgeUyarisi: (m) => hud.mesaj(m, 'sistem'),
        etkinlik: (ad, sn) => hud.mesaj(`${ad} etkinliği başlıyor${sn ? ` (kayıt süresi ${Math.ceil(sn / 60)} dk)` : ''}. Tarayıcıdan henüz katılınamıyor.`, 'sistem'),
        durumDegisti: (durum, basladi, aktif) => {
          const m = DURUM_METNI[durum]; if (m) hud.mesaj(m[basladi ? 0 : 1], 'sistem');
          arayuz?.canRengi(aktif.has(DURUM.ZEHIR) ? 'zehir' : aktif.has(DURUM.HASTALIK) ? 'hastalik' : 'normal');
        },
        oyuncuOldu: (id) => { if (sonPvpHedefi?.id === id && simdiSn() - sonPvpHedefi.t < 5) { sonPvpHedefi = null; pvpSeri = simdiSn() - pvpSonOldurme < 30 ? pvpSeri + 1 : 1; pvpSonOldurme = simdiSn(); oldurmeSayaci.ekle(pvpSeri); } },
        oldurme: (o) => { if (o.tur !== 1) return; if (o.alt === 1) oldurmeSayaci.ekle(o.sayi ?? 1, o.ad); else if (o.alt === 2) oldurmeSayaci.sifirla(); },
        diyalog: diyalogSunucudan, gorev: (g) => { void gorevSunucudan(g); }, ganimetDustu: ganimetDustuSunucudan, tasimaCevabi: tasimaCevabiSunucudan, dayanim: (yuva, d) => { const e = yuva < 14 ? oyuncu.ekipman[yuva] : oyuncu.envanter[yuva - 14]; if (e) { if (yuva < 14 && d === 0 && e.suru !== 0) hud.mesaj(`The durability on ${e.ad} is all gone. `, 'hasar'); e.suru = d; envanterYenile(); } }, tamirCevabi: tamirCevabiSunucudan, esyaAdedi: (l) => { for (const g of l) { const e = oyuncu.envanter[g.yuva]; if (g.yeni && g.no && g.adet > 0) hud.mesaj(`You've received the ${esyaBulSunucu(g.no).ad} item. `, 'beceri'); if (!g.no && !g.adet) { if (e) oyuncu.envanter[g.yuva] = null; } else if (e && (e.sunucuNo ?? e.no) === g.no) { if (g.adet <= 0) oyuncu.envanter[g.yuva] = null; else e.adet = g.adet; } else if (g.yeni && g.adet > 0 && g.yuva < oyuncu.envanter.length) { const t = esyaBulSunucu(g.no); oyuncu.envanter[g.yuva] = { ...t, sunucuNo: g.no, suru: g.dayanim, ...(t.sayilabilir ? { adet: g.adet } : {}) }; } } envanterYenile(); }, esyaSilindi: silmeSunucudan, magaza: magazaSunucudan, banka: bankaSunucudan, sohbet: sohbetSunucudan, ozelHedef: ozelHedefSunucudan, kutuIcerigi: kutuIcerigiSunucudan, almaCevabi: almaCevabiSunucudan,
        takas: takasSunucudan,
        dost: (p) => arayuz?.dostPaketi(p),
        mektup: mektupSunucudan,
        pazar: pazarSunucudan,
        degisim: (d) => { if (d.tur === 'liste') arayuz?.degisimListesi(d.kayitlar); else arayuz?.degisimSonucu(d.sonuc, d.no); }, // sunucu çanta paketlerini sonuçtan önce yollar
        pazarYenile: (idler) => { for (const id of idler) pazarGonder(pazarTabelaIstegi(id)); },
        partiPanosu: (l) => arayuz?.partiPanosuGoster(l),
        klan: klanSunucudan,
        pus: (p) => { Object.assign(pusVerisi, p); },
        klanKuruldu: (p) => {
          if (p.kod === 3) { arayuz?.klanAdiSor(KLAN_KURMA_ILETI[3]); return; } // ad kullanılıyor: yeniden sorulur (orijinal)
          if (p.kod === 1) { oyuncu.altin = p.altin!; klanim = { no: p.klanNo!, ad: p.ad!, derece: p.derece!, gorev: KLAN_LIDER }; arayuz?.klanDegisti(); klanGiydir(); }
          klanIletisi(KLAN_KURMA_ILETI[p.kod] ?? KLAN_KURMA_ILETI[6]);
        },
        parti: (p) => {
          const o = parti.uygula(p);
          if (o.olay === 'hata') hud.mesaj(o.metin, 'sistem');
          else if (o.olay === 'katildi') hud.mesaj(`${o.ad} has joined the party.`, 'sistem');
          else if (o.olay === 'ayrildi') hud.mesaj(o.ben ? 'You have left the party.' : `${o.ad} has left the party.`, 'sistem');
          else if (o.olay === 'dagildi') hud.mesaj('The party has been disbanded.', 'sistem');
          else if (o.olay === 'liderDegisti') hud.mesaj(`${o.ad} is Party Leader`, 'sistem');
          if (p.tur === 'dagildi' && partiDavetiAcik && !parti.partide) { partiDavetKapat?.(); partiDavetKapat = null; partiDavetiAcik = false; hud.mesaj('Parti daveti iptal edildi.', 'sistem'); } // bekleyen davet geçersiz oldu: kutu Accept'e basılmadan kapanır
          if (p.tur === 'uye' && parti.uyeSayisi >= 2 && arayuz && !arayuz.genel.acik('re_el_party')) void arayuz.genel.ac('re_el_party'); // parti kurulunca pencere iki tarafta da (lider dahil) kendiliğinden açılır
          if (p.tur === 'davet' && !otopilot?.etkin) { // otopilot sürerken davete o cevap verir
            // Biri bizi partiye çağırıyor: kabul/ret sunucuya bildirilir
            const cevapla = (kabul: boolean) => { sunucuOturumu?.gonder(WIZ.PARTI, partiDavetCevabi(kabul)); hud.mesaj(kabul ? `${p.ad} adlı oyuncunun parti davetini kabul ettin.` : 'The invitation to the party has been declined.', 'sistem'); };
            if (parti.partide) sunucuOturumu?.gonder(WIZ.PARTI, partiDavetCevabi(false)); // partideyken davet hiç görünmez (kullanıcı kararı): sessizce reddedilir
            else if (arayuz?.partiEngelliMi()) cevapla(false); // Command > Party > Block party: davetler otomatik reddedilir
            else if (takas.asama !== 'yok') { cevapla(false); hud.mesaj(`${p.ad} parti daveti gönderdi; takas sürerken reddedildi.`, 'sistem'); }
            else { void davetGoster(document.body, { baslik: '', mesaj: `${p.ad} has invited you to join the party. Will you join?`, sonuc: (k) => { partiDavetiAcik = false; partiDavetKapat = null; cevapla(k); } }).then((kapat) => { partiDavetKapat = kapat; }); partiDavetiAcik = true; } // bayrak çağrıdan SONRA: davetGoster eski kutuyu kapatırken onun sonuc() bayrağı indirir // oyunun kendi mesaj kutusu (Accept / Decline; Enter / Esc; süre sınırı yok)
          }
        },
        isinlanma: (p) => {
          if (p.tur === 'liste') { ayniBolgeGecisi = false; kapiListesiGoster(p.kapilar); }
          else if (p.kod === 1) ayniBolgeGecisi = true;
          else if (p.kod === 255 && ayniBolgeGecisi) ayniBolgeGecisi = false;
          else if (p.kod === 2) hud.mesaj(`You need to be at least level ${p.enDusukSeviye ?? '?'}.`, 'sistem');
          else hud.mesaj(ISINLANMA_HATALARI[p.kod] ?? 'Bu kapıyı kullanamazsın.', 'sistem');
        },
        nesneOlayi: (govde) => {
          const e = orsEfekti(govde); // bölgedeki herkese gelir: yükseltme efekti örsün üstünde
          if (!e) { hud.mesaj(govde[0] === 8 ? 'You are too far away from the NPC.' : tasCevabi(govde) ?? 'Bu kapıyı kullanamazsın.', 'sistem'); return; }
          const d = sunucuDunyasi?.dostNpclar.get(e.npcId); if (!d) return;
          const m = orsMerkezi(d), nokta = new THREE.Object3D(); nokta.position.set(m.x, arazi.yukseklikAl(m.x, m.z), -m.z); // ışık örsün görünen modelinin ortasında döner
          void efektler.oynat(e.basarili ? 10101 : 10100, nokta);
        },
        ors: (p) => ors.paket(p),
        orsDuyurusu: (d) => { if (performance.now() >= girisSessizSonu) arayuz?.orsDuyurusu(d.ad, d.no, d.basarili); },
        bolgeDegisimi: (govde) => {
          const alt = govde[0];
          if (alt === BOLGE_DEGISIMI.ISINLANMA) {
            const b = bolgeIsinlanmasi(govde), harita = b ? BOLGE_HARITASI[b.bolge] : undefined;
            if (!b || !harita) { hud.mesaj('Bu bölge tarayıcı sürümünde henüz yok.', 'sistem'); return; }
            if (harita === HARITA.toLowerCase()) { simdikiBolge = b.bolge; oyuncu.isinla(b.x, b.z, arazi); return; } // aynı harita (ör. Luna Valley girişi): yalnız konum ve bölge değişir
            bekleyenBolge = { harita }; sunucuOturumu?.gonder(WIZ.BOLGE_DEGISIMI, bolgeDegisimiIstegi(BOLGE_DEGISIMI.YUKLENIYOR));
          } else if (alt === BOLGE_DEGISIMI.YUKLENDI && bekleyenBolge) {
            const h = bekleyenBolge.harita; bekleyenBolge = null;
            sunucuOturumu?.gonder(WIZ.BOLGE_DEGISIMI, bolgeDegisimiIstegi(BOLGE_DEGISIMI.YUKLENDI));
            haritayaGec(h, GECIS_BEKLEME_MS);
          }
        },
        isinlandi: (x, z) => { takasIptalEt(); oyuncu.isinla(x, z, arazi);oyuncu.yuruHedef = null; oyuncu.saldiriyor = false; kalk(); oyuncu.model?.oynat('bekle'); }, // orijinal WIZ_WARP → InitPlayerPosition (kaldır, temel duruş)
        yenidenDogdu: (x, z) => { oyuncu.isinla(x, z, arazi); oyuncu.hedef = null; oyuncu.yuruHedef = null; oyuncu.buflar = []; kalk(); oyuncu.model?.oynat('bekle'); },
      });
      const dunya = sunucuDunyasi;
      girisSessizSonu = performance.now() + 5000; // biriken giriş paketleri akisaGec içinde işlenir: süre ondan önce başlar
      // Hareket bildirimi. Sunucu hız sınırı (User.cpp SpeedHackUser): haydut 9,0 m/sn, savaşçı/büyücü/rahip 6,7; sınır yalnız hız buff'ında (Sprint) dolar. GM: sınır yok.
      const yeniGonderici = () => new HareketGonderici((govde) => s.gonder(WIZ.HAREKET, govde), oyuncu.gm ? 400 : [2, 7, 8].includes(oyuncu.sinif % 100) ? 90 : 67);
      otopilot = otopilotAcikMi(hesap) && s.benim.ad.toLowerCase() !== YONETICI_ADI ? new Otopilot(s, otopilotKancalari(yeniGonderici)) : null; // "admin" karakteri otomatik oynamaz (kullanıcı isteği 2026-12-08)
      s.akisaGec((p) => { otopilot?.paket(p); dunya.paketIsle(p); });
      mektupSayisiBekleniyor = true; mektupGonder(mektupSayisiIstegi()); // okunmamış mektup varsa zarf simgesi
      partiyiGeriCagir(s.benim.ad);
      hareketGonderici = yeniGonderici();
      if (ozet.esyaEslesmeyen.length) hud.mesaj(`${ozet.esyaEslesmeyen.length} eşya henüz client eşya listesinde yok.`, 'sistem');
      return { ad: s.benim.ad, seviye: s.benim.seviye, altin: s.benim.altin, can: s.benim.can, bolge: s.bolge, ...ozet };
    },
    sunucudanAyril: () => { klanim = null; hareketGonderici = null; sunucuDunyasi?.tumunuKaldir(); sunucuDunyasi = null; sunucuOturumu?.kapat(); sunucuOturumu = null; },
    /** Hata ayıklama: sunucu dünyasındaki canavar sayısı ve gelen paket sayaçları. */
    sunucuDurumu: () => sunucuDunyasi ? { canavar: sunucuDunyasi.canavarlar.size, oyuncu: sunucuDunyasi.oyuncular.size, sayac: { ...sunucuDunyasi.sayac }, bilinmeyenTurler: [...sunucuDunyasi.bilinmeyenTurler] } : null };
}

let dunya: Promise<void> | null = null;
/** Oyun dünyasını (harita, modeller, oyun döngüsü) bir kez kurar. Girişten sonra çağrılırsa karakterin bölgesindeki harita yüklenir; adres de güncellenir (F5 ve harita geçişi aynı haritayı görsün). */
function dunyayiKur(bolge?: number): Promise<void> {
  return dunya ??= (async () => {
    if (bolge !== undefined) {
      await bolgeleriYukle();
      const harita = BOLGE_HARITASI[bolge];
      if (harita && harita !== HARITA.toLowerCase() && (!navigator.webdriver || parametre.has('bolgeYonlendir'))) {
        HARITA = harita; const q = new URLSearchParams(location.search); q.set('harita', harita); history.replaceState(null, '', `?${q}`);
      }
    }
    await basla();
    await tumEsyalariYukle(); // oyuna girmeden hazır olsun: gelen paketler bekletilmesin
  })();
}
const yuklemeHatasi = (e: unknown): void => { durum('Error: ' + (e as Error).message); console.error(e); };

// Giriş ekranı (hesap/şifre → karakter seçimi). Otomatik tarayıcılarda (testler) kapalıdır; ?giris=1 zorla açar, ?giris=0 kapatır.
async function girisEkraniAc(): Promise<void> {
  const secimVerisi = dunya ? null : Promise.all([kurallariYukle(), animBilgisiYukle()]); // karakter seçme/oluşturma ekranlarının dünyadan önce gerek duyduğu veri
  type Ke = { sunucuyaBaglan: (h: string, s: string, k?: string, c?: string, sec?: Parameters<typeof sunucuyaBaglan>[4], hazir?: SunucuOturumu) => Promise<unknown> };
  const ekran = new GirisEkrani({
    kok: document.getElementById('arayuz')!,
    baglan: async (hesap, sifre, sec) => {
      const secici: Parameters<typeof sunucuyaBaglan>[4] = async (yuvalar, araclar) => { await secimVerisi; return sec(yuvalar.map((y) => ({ ad: y.ad, seviye: y.seviye, sinif: y.sinif })), araclar); };
      // Dünya henüz yoksa önce karakter seçilir, sonra o karakterin haritası yüklenir, en son oyuna girilir (orijinal client'ın sırası).
      const ertelendi = !dunya;
      // dünya kurulamazsa hata yazılı yükleme ekranı ekranda kalır (yukleme = null: aşağıda kapatılmaz)
      const hazirla = (bolge: number) => dunyayiKur(bolge).catch((e: unknown) => { yuklemeHatasi(e); yukleme = null; throw e; });
      try {
        const oturum = ertelendi ? await sunucuyaBaglan(hesap, sifre, undefined, undefined, secici, baglantiKoptu, hazirla).catch(ipSiniriBildir) : undefined;
        await dunya;
        await (window as unknown as { ke: Ke }).ke.sunucuyaBaglan(hesap, sifre, undefined, undefined, secici, oturum);
      } finally { if (ertelendi) yuklemeyiBitir(); }
    },
  });
  await ekran.ac();
}

async function ac(): Promise<void> {
  const giris = girisBeklenir();
  if (!giris || otomatikGirisVar()) await dunyayiKur(); // testler ve kendiliğinden giriş (F5, /swap, portal): harita adresten, önce dünya
  else document.getElementById('yukleniyor')?.remove(); // giriş penceresi hemen: dünya karakter seçilince kurulur
  if (giris) await girisEkraniAc();
}

tarayiciKilidiniKur();
ac().catch(yuklemeHatasi);
