// Harita düzenleyici çekirdeği (bugger). Arayüz sözleşmesi: arayuz/sozlesme.ts (`DuzenleyiciCekirdegi`, ross ile ortak; ross yalnız onu kullanır):
//   Duzenleyici.ac(kapElemani, 'harita_adi') -> secili {tur,id,ad,konum,donus,olcek,bolge?}, arac, kirli, geriAlinabilir, yinelenebilir, sec(tur,id), aracSec, uygula(kısmi),
//   ekle(ornek), npcKoy(sid), canavarBolgeEkle(sid, bolge), sil, kaydet, geriAl, yinele, kutuphane(), npcTurleri(), canavarTurleri(), npcler(), canavarlar(),
//   ac(olay, fn) -> iptal. Olaylar: secimDegisti, degisti, aracDegisti, kaydedildi, hata (+ `sonHata`).
// Ek (sözleşme dışı): odakla() kamerayı seçiliye götürür, uzayDegistir() dünya/yerel eksen.
// Kimlik: nesne = glb kök düğümünün `extras.id` (sayı ya da "ek_0"; yeni eklenenler "e1"…); NPC "n<sıra>"/"nn1"; canavar bölgesi "b<sıra>"/"bn1" (yerlesim.ts). Arayüze hep yazı verilir.
// Konum: oyun koordinatı (x, y yükseklik, z sunucuyla aynı). Nesne dönmesi: Euler derece (sahne düğümünün 'YXZ' sırası; araç okuyla aynı); NPC dönmesi: donus[1] = yön (derece 0-359).
// Canavar bölgesi arayüzde dikdörtgen (x1,z1,x2,z2) görünür ama sunucu kuralı gereği KAREDİR: merkez + alan (yarı kenar); uygula({bolge}) büyük kenarı alır, kare olarak geri okunur.
// Klavye: araç kısayollarını (1-4, Delete, Ctrl+Z/Y/S, F1, Esc) YALNIZ arayüz (ross) dinler; çekirdek yalnız kamera tuşlarını (W/A/S/D/Q/E, Shift) dinler.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { Arazi } from '../dunya/arazi';
import { animBilgisiYukle } from '../dunya/karakter';
import { isiltiMalzemesi, isiltiMi } from '../dunya/nesneler';
import { UcanKamera } from './ucanKamera';
import { NesneOrnekleri } from './ornekleme';
import { CarpismaGosterimi } from './carpisma';
import { YonHalkasi, boyHesapla, yonDuzelt, yonHesapla } from './yonHalkasi';
import { CIFT_UYARI, SINIR, YerlesimKatmani, adSv, yuvarla, type BolgeDurumu, type BolgeTemel, type NpcDurumu, type NpcTemel, type Oge, type TurAdBoy, type TurBilgisi } from './yerlesim';
import { BOY_SINIRI, adHatasi, canavarTabani, npcTabani, type Taban } from './duzenlemeDenetle';
import { HARITA_ADI, bosDuzenleme, donusCevir, donusumuOku, donusumuYaz, duzenlemeUygula, duzenlemeUyumsuzlugu, duzenlemeYukle, kokOzeti, nesneleriIndeksle, ornekAdi, ornekAdlariniYaz, type HaritaDuzenlemesi, type NesneDonusumu, type NesneKimligi } from './duzenleme';
import type { Arac, CanavarBolgesi, CekirdekOlayi, DuzenleyiciCekirdegi, KutuphaneOgesi, ListeOgesi, OgeTuru, SeciliOge, TurOgesi } from './arayuz/sozlesme';

interface NesneDurumu { donusum: NesneDonusumu; silindi: boolean }
/** Geri al/yinele: her komut kendi ters ve ileri işlevini taşır (nesne, NPC, canavar bölgesi ortak geçmiş). */
interface Komut { geri: () => void; ileri: () => void }

const GECMIS_SINIRI = 500;
/** Haritanın sunucu bölge numarası (ZONE_INFO1098.ZoneNo); çok bölgeli haritalarda belirsiz olduğundan şimdilik yalnız bilinenler yazılır, araç .smd eşleşmesini doğrular. */
const BOLGE_NO: Record<string, number> = { '14th_oldmoradon': 21 };
const RAD = Math.PI / 180;
const yakin = (a: readonly number[], b: readonly number[]) => a.every((x, i) => Math.abs(x - b[i]) < 1e-5);
const esit = (a: NesneDonusumu, b: NesneDonusumu) => yakin(a.konum, b.konum) && yakin(a.donus, b.donus) && yakin(a.olcek, b.olcek);
const ARAC_KIPI = { tasi: 'translate', dondur: 'rotate', olcekle: 'scale' } as const;
const ogeEsit = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

/** BOM'lu da olabilen JSON'u okur; yok/bozuksa null. */
async function jsonOku<T>(url: string): Promise<T | null> {
  try { const r = await fetch(url); if (!r.ok || r.status === 204) return null; return JSON.parse((await r.text()).replace(/^﻿/, '')) as T; } catch { return null; }
}

export class Duzenleyici implements DuzenleyiciCekirdegi {
  arac: Arac = 'tasi';
  sonHata = '';
  bekleyen = { npc: 0, canavar: 0, tur: 0 }; // kayıtlı dosyada sunucuya uygulanmayı bekleyen işlem sayıları
  private dinleyiciler = new Map<CekirdekOlayi, Set<() => void>>();
  private gecmis: Komut[] = []; private ileri: Komut[] = [];
  private seciliTur: OgeTuru | null = null;
  private seciliId: NesneKimligi | null = null; // yalnız seciliTur === 'nesne' iken
  private seciliOge: Oge | null = null; // seciliTur 'npc' | 'canavar' iken
  private silinenler = new Set<NesneKimligi>();
  private kayitliImza = '';
  private suruklemeOncesi: NesneDurumu | null = null;
  private suruklemeOgeOncesi: NpcDurumu | BolgeDurumu | null = null;
  private tikla: { x: number; y: number; oge: { tur: OgeTuru; id: string } | null; son: Komut | undefined } | null = null; // oge: basılan öğe; son: basıştan önceki son komut
  /** Haritadaki öğe sürüklenip silme alanına bırakılırsa silinir; alanı (sol panel) ve görsel geri bildirimi arayüz verir. */
  silmeAlani: DuzenleyiciCekirdegi['silmeAlani'] = null;
  private ekSayac = 0;
  private ozet = '';
  private npcTaban: Taban = { sayi: 0, ozet: '00000000' };
  private canavarTaban: Taban = { sayi: 0, ozet: '00000000' };
  private uygulamaNo = 0;
  /** Okunan/son yazılan dosya sürümü; sunucu diskteki farklıysa kaydı reddeder (başka sekme). */
  private surum = '';
  private kayitSirasi: Promise<unknown> = Promise.resolve();
  private ornekler!: NesneOrnekleri; // çizim: veri ağacı (kok) sahneye eklenmez, örneklenmiş kopyaları çizilir
  private yerlesim!: YerlesimKatmani;
  private carpisma: CarpismaGosterimi | null = null; // seçili nesnenin duvar gösterimi (veri yoksa null)
  private readonly kimlikler = new Map<string, NesneKimligi>(); // arayüzün yazı kimliği → gerçek kimlik
  private readonly isinlayici = new THREE.Raycaster();
  private readonly kutu = new THREE.Box3Helper(new THREE.Box3(), 0xffe46b);
  private onizlemeKopya: THREE.Object3D | null = null; // sürükle-bırak: imlecin altındaki yarı saydam nesne (name = örnek adı)
  private readonly halka = new YonHalkasi(); // NPC / canavar döndürme (nesne döndürme TransformControls ile)
  private yonSurukleme: { o: Oge; once: NpcDurumu | BolgeDurumu; aci0: number; yon0: number } | null = null;
  private boySurukleme: { o: Oge; eski: TurAdBoy; once: TurAdBoy; uzaklik0: number; yaricap: number } | null = null; // canavarda Ölçek aracı
  /** Çoğaltma kipi: haritada her tıklama panodakinin bir kopyasını koyar. */
  cogaltmaAcik = false;

  private constructor(
    readonly harita: string, private kap: HTMLElement, private cizici: THREE.WebGLRenderer, private sahne: THREE.Scene, private kamera: THREE.PerspectiveCamera,
    private arazi: Arazi, private ucan: UcanKamera, private tc: TransformControls, private kok: THREE.Object3D, private indeks: Map<NesneKimligi, THREE.Object3D>,
    private orijinal: Map<NesneKimligi, NesneDonusumu>, private eklenenler: Set<string>, private yuklenen: HaritaDuzenlemesi,
  ) {
    for (const id of indeks.keys()) this.kimlikler.set(String(id), id);
    for (const id of eklenenler) { const s = /^e(\d+)$/.exec(id); if (s) this.ekSayac = Math.max(this.ekSayac, Number(s[1])); }
  }

  static async ac(kap: HTMLElement, harita: string): Promise<Duzenleyici> {
    if (!HARITA_ADI.test(harita)) throw new Error(`Geçersiz harita adı: ${harita}`);
    const cizici = new THREE.WebGLRenderer({ antialias: true });
    cizici.setPixelRatio(Math.min(devicePixelRatio, 2)); cizici.setSize(kap.clientWidth, kap.clientHeight);
    kap.appendChild(cizici.domElement);
    const sahne = new THREE.Scene(); sahne.background = new THREE.Color(0x9fb8d8);
    sahne.add(new THREE.HemisphereLight(0xdfe8ff, 0x6b5a45, 1.9)); // oyundakiyle aynı ışık
    const gunes = new THREE.DirectionalLight(0xfff2dd, 1.5); gunes.position.set(40, 80, -30); sahne.add(gunes, gunes.target);
    const kamera = new THREE.PerspectiveCamera(60, kap.clientWidth / kap.clientHeight, 0.5, 3000);

    const arazi = await Arazi.yukle(`/harita/${harita}`); // oyunun kendi arazi yükleyicisi
    arazi.sisAyarla(new THREE.Color(0x9fb8d8), 1500, 3000);
    sahne.add(arazi.mesh);

    const gltf = await new GLTFLoader().loadAsync(`/harita/${harita}/nesneler.glb`);
    const kok = gltf.scene; ornekAdlariniYaz(gltf);
    Duzenleyici.malzemeleriCevir(kok, `/harita/${harita}`);
    if (arazi.bilgi.kis) { // kış süsleri oyunda göründüğü gibi çizilir; seçilemez, kaydedilmez
      try { const sus = (await new GLTFLoader().loadAsync(`/harita/${harita}/susler.glb`)).scene; Duzenleyici.malzemeleriCevir(sus, `/harita/${harita}`); sahne.add(sus); } catch (e) { console.warn('Süsler yüklenemedi', e); }
    }
    const orijinal = new Map<NesneKimligi, NesneDonusumu>();
    for (const [id, n] of nesneleriIndeksle(kok)) orijinal.set(id, donusumuOku(n)); // dosya uygulanmadan önceki (özgün) dönüşümler
    let surum = '';
    const yuklenen = (await duzenlemeYukle(harita, (s) => { surum = s; })) ?? bosDuzenleme(harita);
    const ozet = kokOzeti(kok), uyumsuz = duzenlemeUyumsuzlugu(kok, yuklenen); // glb ile dosya uyuşmuyorsa dosya uygulanmaz (duzenlemeUygula uyarır)
    const indeks = duzenlemeUygula(kok, yuklenen, true);
    kok.updateMatrixWorld(true);
    const ornekler = new NesneOrnekleri(kok); sahne.add(ornekler.grup);
    kok.traverse((o) => { o.matrixAutoUpdate = false; }); // 7 bin düğümün matrisi her karede yeniden hesaplanmaz; yalnız seçili nesne canlıdır

    // NPC ve canavar bölgeleri: haritanın özgün kayıtları + tür listeleri (fast'in npc-turleri.json'u; canavar türleri geri dönüş verisinden)
    const [npcDosyasi, canavarDosyasi, npcTurDosyasi, canavarTurDosyasi, kurallar] = await Promise.all([
      jsonOku<{ npc: (NpcTemel & { ad: string; tur?: number; seviye?: number })[] }>(`/harita/${harita}/npc.json`),
      jsonOku<{ yerlesim: BolgeTemel[] }>(`/harita/${harita}/canavar.json`),
      jsonOku<TurBilgisi[]>('/__duzenleyici-veri/npc-turleri.json'),
      jsonOku<TurBilgisi[]>('/__duzenleyici-veri/canavar-turleri.json'),
      jsonOku<{ canavar: TurBilgisi[] }>('/oyun/oyuncu.json'),
      animBilgisiYukle(), // model animasyon hızları (oyundaki gibi)
    ]);
    const npcler = npcDosyasi?.npc ?? [], bolgeler = canavarDosyasi?.yerlesim ?? [];
    const npcTurleri = npcTurDosyasi ?? [...new Map(npcler.map((n): [number, TurBilgisi] => [n.sid, { sid: n.sid, ad: n.ad ?? '', model: n.model, seviye: n.seviye }])).values()]; // geri dönüş: yalnız bu haritadaki NPC'ler
    // Canavarın modeli ve boyutu oyunun kullandığı kayıttan (oyuncu.json); orada yoksa tür dosyasındaki (0 = modelsiz: işaret)
    const kural = new Map((kurallar?.canavar ?? []).map((t) => [t.sid, t]));
    const canavarTurleri = (canavarTurDosyasi ?? kurallar?.canavar ?? []).map((t): TurBilgisi => ({ sid: t.sid, ad: t.ad, seviye: t.seviye, yer: t.yer, adet: t.adet, model: kural.get(t.sid)?.model ?? t.model, boyut: kural.get(t.sid)?.boyut ?? t.boyut }));
    const yerlesim = new YerlesimKatmani(arazi, npcTurleri, canavarTurleri);
    yerlesim.yukle(npcler, bolgeler); sahne.add(yerlesim.grup);
    const carpisma = await CarpismaGosterimi.yukle(harita); if (carpisma) sahne.add(carpisma.grup, carpisma.sahipsizGrup);
    const yerlesimUyarilari = yerlesim.dosyadanUygula(yuklenen.npc, yuklenen.canavar, yuklenen.turler);

    const ucan = new UcanKamera(kamera, cizici.domElement);
    const tc = new TransformControls(kamera, cizici.domElement);
    sahne.add(tc.getHelper());
    const d = new Duzenleyici(harita, kap, cizici, sahne, kamera, arazi, ucan, tc, kok, indeks, orijinal, new Set(yuklenen.nesneler.eklendi.map((e) => e.yeniId)), yuklenen);
    d.ozet = ozet; d.ornekler = ornekler; d.yerlesim = yerlesim; d.carpisma = carpisma;
    d.npcTaban = npcTabani(npcler as unknown as Record<string, unknown>[]); d.canavarTaban = canavarTabani(bolgeler as unknown as Record<string, unknown>[]); d.uygulamaNo = yuklenen.uygulamaNo ?? 0; // editörün gördüğü veri: kayıtta taban olarak yazılır
    d.bekleyen = { npc: yuklenen.npc.length, canavar: yuklenen.canavar.length, tur: yuklenen.turler?.length ?? 0 };
    d.surum = surum;
    ucan.hedefUzakligi = (ekran) => { d.isinlayici.setFromCamera(ekran, kamera); return d.isinlayici.intersectObject(arazi.mesh, true)[0]?.distance ?? null; };
    d.silinenler = new Set(uyumsuz ? [] : yuklenen.nesneler.silindi.filter((id) => indeks.has(id)));
    const uyarilar = [...(uyumsuz ? [`Kayıtlı nesne düzenlemesi uygulanmadı: ${uyumsuz}.`] : []), ...yerlesimUyarilari];
    if (uyumsuz) d.eklenenler.clear();
    if (uyarilar.length) setTimeout(() => d.hata(`${uyarilar.join(' ')} Kaydedersen eski dosya .bak olarak saklanır.`), 300);
    d.kayitliImza = JSON.stringify(d.duzenlemeUret());
    sahne.add(d.kutu, d.halka.grup); d.kutu.visible = false;
    tc.setMode('translate');

    const url = new URLSearchParams(location.search);
    const x = Number(url.get('x') ?? arazi.genislik / 2), z = Number(url.get('z') ?? arazi.genislik / 2), y = arazi.yukseklikAl(x, z);
    ucan.bak(new THREE.Vector3(x, y + 45, -z + 55), new THREE.Vector3(x, y, -z));
    d.baglantilar();
    d.dongu();
    return d;
  }

  /** glb'nin PBR malzemelerini oyundakiyle aynı Lambert'e çevirir (görünüm oyunla aynı, çizim ucuz). */
  private static malzemeleriCevir(kok: THREE.Object3D, klasor: string): void {
    const onbellek = new Map<THREE.Material, THREE.Material>();
    const yukleyici = new THREE.TextureLoader();
    kok.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const std = m.material as THREE.MeshStandardMaterial;
      const anim = (m.userData as { anim?: { kareler: string[] } }).anim;
      let yeni = anim ? undefined : onbellek.get(std);
      if (!yeni) {
        if (anim) {
          const t = yukleyici.load(`${klasor}/anim/${anim.kareler[0]}.png`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
          yeni = isiltiMi(anim) ? isiltiMalzemesi(t) : new THREE.MeshLambertMaterial({ map: t, transparent: std.transparent, alphaTest: std.alphaTest, side: THREE.DoubleSide, depthWrite: false });
        } else {
          if (std.map) std.map.anisotropy = 8;
          yeni = new THREE.MeshLambertMaterial({ map: std.map ?? null, transparent: std.transparent, alphaTest: std.alphaTest, side: std.side, depthWrite: !std.transparent });
          onbellek.set(std, yeni);
        }
      }
      m.material = yeni;
    });
  }

  // ---------------------------------------------------------------- olaylar ve durum
  ac(olay: CekirdekOlayi, islev: () => void): () => void {
    let k = this.dinleyiciler.get(olay); if (!k) this.dinleyiciler.set(olay, k = new Set());
    k.add(islev); return () => { k!.delete(islev); };
  }
  private yay(olay: CekirdekOlayi): void { for (const f of this.dinleyiciler.get(olay) ?? []) f(); }
  private hata(m: string): void { this.sonHata = m; this.yay('hata'); }

  get secili(): SeciliOge | null {
    if (this.seciliTur === 'nesne' && this.seciliId !== null) {
      const n = this.indeks.get(this.seciliId); if (!n) return null;
      const d = donusumuOku(n), e = new THREE.Euler().setFromQuaternion(n.quaternion, 'YXZ');
      return { tur: 'nesne', id: String(this.seciliId), ad: ornekAdi(n), konum: d.konum, donus: [e.x / RAD, e.y / RAD, e.z / RAD], olcek: d.olcek, ...(this.carpisma ? { duvar: this.carpisma.duvar, duvarYuz: { ...this.carpisma.yuzSayisi } } : {}) };
    }
    const o = this.seciliOge; if (!o) return null;
    const y = this.arazi.yukseklikAl(o.x, o.z), t = this.yerlesim.turDurumu(o);
    const turBilgi = { sid: o.sid, ad: o.ad, ...(o.tur === 'canavar' ? { boyut: o.boyut } : {}), ...this.yerlesim.turEtkisi(o), degisti: t.ad !== t.eski.ad || t.boyut !== t.eski.boyut };
    if (o.tur === 'npc') return { tur: 'npc', id: o.id, ad: o.ad, konum: [o.x, y, o.z], donus: [0, o.yon, 0], olcek: [1, 1, 1], turBilgi };
    return { turBilgi, tur: 'canavar', id: o.id, ad: `${adSv(o)} (bölge)`, konum: [o.x, y, o.z], donus: [0, o.yon, 0], olcek: [1, 1, 1], bolge: { x1: o.x - o.alan, z1: o.z - o.alan, x2: o.x + o.alan, z2: o.z + o.alan, adet: o.adet, dogma: o.dogus } };
  }
  get geriAlinabilir(): boolean { return this.gecmis.length > 0; }
  get yinelenebilir(): boolean { return this.ileri.length > 0; }
  get kirli(): boolean { return JSON.stringify(this.duzenlemeUret()) !== this.kayitliImza; }

  private durumOku(id: NesneKimligi): NesneDurumu { return { donusum: donusumuOku(this.indeks.get(id)!), silindi: this.silinenler.has(id) }; }
  private durumYaz(id: NesneKimligi, d: NesneDurumu): void {
    const n = this.indeks.get(id)!;
    donusumuYaz(n, d.donusum);
    n.visible = !d.silindi;
    if (d.silindi) this.silinenler.add(id); else this.silinenler.delete(id);
    n.updateWorldMatrix(true, true); this.ornekler.guncelle(n);
    if (d.silindi && this.seciliTur === 'nesne' && this.seciliId === id) this.secimiKaldir();
    this.kutuGuncelle();
    this.yay('degisti');
  }
  private ogeYaz(o: Oge, d: NpcDurumu | BolgeDurumu): void {
    this.yerlesim.durumYaz(o, d);
    if (d.silindi && this.seciliOge === o) this.secimiKaldir();
    else if (this.seciliOge === o) this.gizmoAyarla(); // grup dönüşümü sıfırlandı: araç yeniden bağlanır
    this.kutuGuncelle();
    this.yay('degisti');
  }
  private komutEkle(geri: () => void, ileri: () => void): void {
    this.gecmis.push({ geri, ileri }); if (this.gecmis.length > GECMIS_SINIRI) this.gecmis.shift();
    this.ileri.length = 0;
    this.yay('degisti'); // durum yazılırken geçmiş henüz boştu: "Geri al" düğmesi şimdi açılır
  }
  private nesneKomutu(id: NesneKimligi, once: NesneDurumu, sonra: NesneDurumu): void {
    if (esit(once.donusum, sonra.donusum) && once.silindi === sonra.silindi) return;
    this.komutEkle(() => this.durumYaz(id, once), () => this.durumYaz(id, sonra));
  }
  private ogeKomutu(o: Oge, once: NpcDurumu | BolgeDurumu, sonra: NpcDurumu | BolgeDurumu): void {
    if (ogeEsit(once, sonra)) return;
    this.komutEkle(() => this.ogeYaz(o, once), () => this.ogeYaz(o, sonra));
  }

  /** Kaydedilecek düzenleme: özgün hâlinden farklı olan nesneler (değişen/silinen/eklenen) ve NPC/canavar kayıtları. */
  private duzenlemeUret(): HaritaDuzenlemesi {
    const degisti: HaritaDuzenlemesi['nesneler']['degisti'] = [], eklendi: HaritaDuzenlemesi['nesneler']['eklendi'] = [];
    for (const [id, n] of this.indeks) {
      if (this.silinenler.has(id)) continue;
      const g = donusumuOku(n);
      if (typeof id === 'string' && this.eklenenler.has(id)) { eklendi.push({ yeniId: id, ornek: ornekAdi(n), ...g }); continue; }
      const o = this.orijinal.get(id);
      if (o && !esit(o, g)) degisti.push({ id, ...g });
    }
    const silindi = [...this.silinenler].filter((id) => !(typeof id === 'string' && this.eklenenler.has(id)));
    const { npc, canavar, turler } = this.yerlesim.kayitlar();
    return { surum: 1, harita: this.harita, kokSayisi: this.orijinal.size, kokOzeti: this.ozet, nesneler: { degisti, silindi, eklendi }, npc, canavar, ...(turler.length ? { turler } : {}), npcTaban: this.npcTaban, canavarTaban: this.canavarTaban, uygulamaNo: this.uygulamaNo, ...(BOLGE_NO[this.harita] !== undefined ? { bolge: BOLGE_NO[this.harita] } : {}) };
  }

  // ---------------------------------------------------------------- seçim ve araç
  /** Araç oku (TransformControls) yalnız seçili öğeye ve araç 'sec' değilse bağlıdır. Nesnede üç eksen (taşı/döndür/ölçek); NPC/bölgede zemin düzlemi (taşı), halka (döndür; canavarda ölçek = boy), bölge genişliği (5G). */
  private gizmoAyarla(): void {
    this.tc.detach(); this.tc.showX = this.tc.showY = this.tc.showZ = true;
    for (const n of this.kok.children) if (n.matrixAutoUpdate) { n.matrixAutoUpdate = false; n.updateMatrix(); }
    this.halka.grup.visible = false;
    if (this.arac === 'sec' || this.cogaltmaAcik) return;
    if (this.seciliTur === 'nesne' && this.seciliId !== null) {
      if (this.arac === 'yayilma') return;
      const n = this.indeks.get(this.seciliId);
      if (n) { n.matrixAutoUpdate = true; this.tc.setMode(ARAC_KIPI[this.arac]); this.tc.attach(n); }
      return;
    }
    const o = this.seciliOge; if (!o) return;
    if (this.arac === 'tasi') { this.tc.setMode('translate'); this.tc.showY = false; this.tc.attach(o.isaret); }
    else if (this.arac === 'dondur' || (this.arac === 'olcekle' && o.tur === 'canavar')) { this.halka.yerlestir(o.isaret.position, o.yon, this.kamera); this.halka.ibreGoster(this.arac === 'dondur'); this.halka.grup.visible = true; }
    else if (this.arac === 'yayilma' && o.tur === 'canavar') { this.tc.setMode('scale'); this.tc.showY = false; this.tc.attach(o.isaret); }
  }
  private secimiKaldir(): void { this.halkaBitir(); this.seciliTur = null; this.seciliId = null; this.seciliOge = null; this.gizmoAyarla(); this.carpismaSec(); this.kutuGuncelle(); this.yay('secimDegisti'); }
  /** Seçili nesnenin çarpışma duvarını (varsa) gösterir; nesne seçili değilse temizler. */
  private carpismaSec(): void {
    if (!this.carpisma) return;
    const id = this.seciliTur === 'nesne' ? this.seciliId : null;
    if (typeof id === 'string' && this.eklenenler.has(id)) { this.carpisma.secSablon(ornekAdi(this.indeks.get(id)!)); return; }
    const ozgun = this.seciliTur === 'nesne' && this.seciliId !== null ? this.orijinal.get(this.seciliId) : undefined;
    if (!ozgun) { this.carpisma.sec(null); return; }
    const t = new THREE.Object3D(); donusumuYaz(t, ozgun); // özgün dönüşüm → sahne matrisi
    this.carpisma.sec(this.seciliId, t.matrix);
  }
  /** Hiçbir nesneye ait olmayan duvarları gri gösterir/gizler (veri yoksa etkisiz). */
  sahipsizGoster(acik: boolean): void { this.carpisma?.sahipsizGoster(acik); this.yay('degisti'); }
  get sahipsizAcik(): boolean { return this.carpisma?.sahipsizAcik ?? false; }
  get sahipsizYuz(): { s: number; o: number } { return this.carpisma?.sahipsizYuz ?? { s: 0, o: 0 }; }

  sec(tur: OgeTuru, id: string): void {
    this.halkaBitir();
    if (tur === 'nesne') {
      const g = this.kimlikler.get(id), n = g === undefined ? undefined : this.indeks.get(g);
      if (g === undefined || !n || this.silinenler.has(g) || (this.seciliTur === 'nesne' && g === this.seciliId)) return;
      this.seciliTur = 'nesne'; this.seciliId = g; this.seciliOge = null;
    } else {
      const o = this.yerlesim.bul(tur, id);
      if (!o || o.silindi || o === this.seciliOge) return;
      this.seciliTur = tur; this.seciliId = null; this.seciliOge = o;
    }
    this.gizmoAyarla(); this.carpismaSec(); this.kutuGuncelle(); this.yay('secimDegisti');
  }
  aracSec(arac: Arac): void { this.halkaBitir(); this.cogaltmaAcik = false; this.arac = arac; this.gizmoAyarla(); this.yay('aracDegisti'); }
  uzayDegistir(): void { this.tc.setSpace(this.tc.space === 'world' ? 'local' : 'world'); }

  // ---------------------------------------------------------------- düzenleme komutları
  uygula(degisiklik: Partial<Pick<SeciliOge, 'konum' | 'donus' | 'olcek' | 'bolge'>>): void {
    if (this.seciliTur === 'nesne') return this.nesneUygula(degisiklik);
    const o = this.seciliOge; if (!o) return;
    const once = this.yerlesim.durumOku(o);
    let sonra: NpcDurumu | BolgeDurumu;
    if (o.tur === 'npc') {
      const n = once as NpcDurumu, k = degisiklik.konum, y = degisiklik.donus?.[1];
      sonra = { x: k ? yuvarla(k[0]) : n.x, z: k ? yuvarla(k[2]) : n.z, yon: y === undefined ? n.yon : yonDuzelt(y), silindi: false };
      if (this.yerlesim.disardaMi(sonra.x, sonra.z)) { this.hata(`Konum harita dışında: x ve z 0 ile ${Math.floor(this.arazi.genislik)} arasında olmalı.`); this.yay('degisti'); return; }
    } else {
      const b = once as BolgeDurumu, k = degisiklik.konum, r = degisiklik.bolge, y = degisiklik.donus?.[1];
      let x = k ? yuvarla(k[0]) : b.x, z = k ? yuvarla(k[2]) : b.z, alan = b.alan;
      if (r) { x = yuvarla((r.x1 + r.x2) / 2); z = yuvarla((r.z1 + r.z2) / 2); alan = Math.max(Math.abs(r.x2 - r.x1), Math.abs(r.z2 - r.z1)) / 2; } // sunucu bölgesi kare: büyük kenar alınır
      sonra = { x, z, alan: yuvarla(alan), adet: r ? yuvarla(r.adet) : b.adet, dogus: r ? yuvarla(r.dogma) : b.dogus, yon: y === undefined ? b.yon : yonDuzelt(y), silindi: false };
      const alanTamam = (sonra.alan >= SINIR.alan[0] && sonra.alan <= SINIR.alan[1]) || (sonra.alan === 0 && o.eski?.alan === 0); // alan 0: yalnız mevcut sabit noktalı (patron) bölge değişmeden kalırsa
      if (!(alanTamam && sonra.adet >= SINIR.adet[0] && sonra.adet <= SINIR.adet[1] && sonra.dogus >= SINIR.dogus[0] && sonra.dogus <= SINIR.dogus[1])) { this.hata(`Bölge geçersiz: alan ${SINIR.alan[0]}-${SINIR.alan[1]}, adet ${SINIR.adet[0]}-${SINIR.adet[1]}, doğma ${SINIR.dogus[0]}-${SINIR.dogus[1]} sn olmalı.`); this.yay('degisti'); return; }
      if (this.yerlesim.disardaMi(sonra.x, sonra.z)) { this.hata(`Konum harita dışında: x ve z 0 ile ${Math.floor(this.arazi.genislik)} arasında olmalı.`); this.yay('degisti'); return; }
    }
    if (![...Object.values(sonra)].every((v) => typeof v === 'boolean' || Number.isFinite(v))) { this.hata('Geçersiz sayı.'); this.yay('degisti'); return; }
    this.ogeYaz(o, sonra); this.ogeKomutu(o, once, sonra);
  }

  private nesneUygula(degisiklik: Partial<Pick<SeciliOge, 'konum' | 'donus' | 'olcek'>>): void {
    const id = this.seciliId; if (id === null) return;
    const once = this.durumOku(id);
    let donus = once.donusum.donus;
    if (degisiklik.donus) { // Euler derece → sahne dört-bileşeni → dosya dört-bileşeni
      const [ex, ey, ez] = degisiklik.donus;
      donus = donusCevir(new THREE.Quaternion().setFromEuler(new THREE.Euler(ex * RAD, ey * RAD, ez * RAD, 'YXZ')));
    }
    const yeni: NesneDonusumu = { konum: degisiklik.konum ?? once.donusum.konum, donus, olcek: degisiklik.olcek ?? once.donusum.olcek };
    if (![...yeni.konum, ...yeni.donus, ...yeni.olcek].every(Number.isFinite) || yeni.olcek.some((s) => Math.abs(s) < 1e-6)) { this.hata('Geçersiz sayı: ölçek sıfır olamaz.'); this.yay('degisti'); return; }
    this.durumYaz(id, { donusum: yeni, silindi: once.silindi });
    this.nesneKomutu(id, once, this.durumOku(id));
  }

  sil(): void {
    this.halkaBitir();
    if (this.seciliTur === 'nesne') {
      const id = this.seciliId; if (id === null) return;
      const once = this.durumOku(id);
      this.durumYaz(id, { donusum: once.donusum, silindi: true });
      this.nesneKomutu(id, once, this.durumOku(id));
      return;
    }
    const o = this.seciliOge; if (!o) return;
    const once = this.yerlesim.durumOku(o), sonra = { ...once, silindi: true };
    this.ogeYaz(o, sonra); this.ogeKomutu(o, once, sonra);
  }

  // ---------------------------------------------------------------- tür: ad ve boy (K_NPC / K_MONSTER; bütün haritalar)
  /** Seçili NPC/canavarın TÜRÜNÜN adını ya da (canavarda) boyunu değiştirir; tek geri alınabilir adım. */
  turDegistir(d: { ad?: string; boyut?: number }): void {
    const o = this.seciliOge; if (!o) return;
    const { eski, ad, boyut } = this.yerlesim.turDurumu(o), yeni = { ad: d.ad ?? ad, boyut: o.tur === 'canavar' ? d.boyut ?? boyut : boyut };
    if (yeni.ad === ad && yeni.boyut === boyut) return;
    if (this.yerlesim.turEtkisi(o).cift) { this.hata(CIFT_UYARI); this.yay('degisti'); return; }
    const neden = yeni.ad !== eski.ad && yeni.ad !== ad ? adHatasi(yeni.ad) : yeni.boyut !== boyut && !(Number.isInteger(yeni.boyut) && yeni.boyut >= BOY_SINIRI[0] && yeni.boyut <= BOY_SINIRI[1]) ? `Boy ${BOY_SINIRI[0]} ile ${BOY_SINIRI[1]} arasında tam sayı olmalı (100 = normal).` : null;
    if (neden) { this.hata(neden); this.yay('degisti'); return; }
    this.turKomutu(o, eski, { ad, boyut }, yeni);
  }
  private turKomutu(o: Oge, eski: TurAdBoy, once: TurAdBoy, sonra: TurAdBoy): void {
    const yaz = (d: TurAdBoy) => { this.yerlesim.turYaz(o.tur, o.sid, eski, d); this.kutuGuncelle(); this.yay('degisti'); };
    yaz(sonra);
    if (!ogeEsit(once, sonra)) this.komutEkle(() => yaz(once), () => yaz(sonra));
  }

  // ---------------------------------------------------------------- kopyala / yapıştır (ross): yapıştırma mevcut ekle yollarından geçer, geri al/yinele aynen çalışır
  private pano: { tur: 'nesne'; ad: string; donus: NesneDonusumu['donus']; olcek: NesneDonusumu['olcek'] } | { tur: 'npc'; ad: string; sid: number; yon: number } | { tur: 'canavar'; ad: string; sid: number; alan: number; adet: number; dogus: number; yon: number } | null = null;
  /** Seçili öğeyi panoya alır; adını döndürür (seçim yoksa null). */
  kopyala(): string | null {
    if (this.seciliTur === 'nesne' && this.seciliId !== null) {
      const n = this.indeks.get(this.seciliId); if (!n) return null;
      const d = donusumuOku(n); this.pano = { tur: 'nesne', ad: ornekAdi(n), donus: [...d.donus] as NesneDonusumu['donus'], olcek: [...d.olcek] as NesneDonusumu['olcek'] };
    } else {
      const o = this.seciliOge; if (!o) return null;
      this.pano = o.tur === 'npc' ? { tur: 'npc', ad: o.ad, sid: o.sid, yon: o.yon } : { tur: 'canavar', ad: o.ad, sid: o.sid, alan: o.alan, adet: o.adet, dogus: o.dogus, yon: o.yon };
    }
    return this.pano.ad;
  }
  /** Panodakinin yeni kopyasını verilen zemin noktasına (yoksa kameranın baktığı yere) koyar: aynı dönüş/ölçek (NPC yönü, bölge boyutu). Pano boşsa false. */
  yapistir(yer?: [number, number]): boolean {
    const p = this.pano; if (!p) return false;
    const [x, z] = yer ?? this.bakilanNokta() ?? [this.kamera.position.x, -this.kamera.position.z];
    if (p.tur === 'nesne') this.ekle(p.ad, [x, z], p);
    else if (p.tur === 'npc') this.npcKoy(p.sid, [x, z], p.yon);
    else { const a = p.alan || 10; this.canavarBolgeEkle(p.sid, { x1: x - a, z1: z - a, x2: x + a, z2: z + a, adet: p.adet, dogma: p.dogus }, p.yon); }
    return true;
  }

  /** Çoğalt: seçili öğe panoya alınır ve haritada her tıklama bir kopyasını koyar; adını döndürür. Açıkken çağrılırsa kapatır. */
  cogalt(): string | null {
    if (this.cogaltmaAcik) { this.cogaltmaBitir(); return null; }
    this.halkaBitir();
    const ad = this.kopyala(); if (!ad) return null;
    this.cogaltmaAcik = true; this.gizmoAyarla(); this.yay('aracDegisti');
    return ad;
  }
  cogaltmaBitir(): void { if (!this.cogaltmaAcik) return; this.cogaltmaAcik = false; this.gizmoAyarla(); this.yay('aracDegisti'); }

  /** Kütüphaneden yeni nesne: verilen noktaya (yoksa kamera ortasında baktığı zemin noktasına), aynı adlı bir nesnenin kopyası olarak konur ve seçilir. `bicim`: yapıştırmada kopyalanan dönüş ve ölçek. */
  ekle(ornek: string, yer?: [number, number], bicim?: Pick<NesneDonusumu, 'donus' | 'olcek'>): void {
    const sablon = [...this.indeks.values()].find((n) => ornekAdi(n) === ornek && n.children.length);
    if (!sablon) { this.hata(`Bu haritada "${ornek}" örneği yok.`); return; }
    const id = `e${++this.ekSayac}`;
    const k = sablon.clone(true); k.userData = { ...sablon.userData, id };
    k.traverse((o) => { o.matrixAutoUpdate = false; });
    const nokta = yer ?? this.bakilanNokta() ?? [this.kamera.position.x, -this.kamera.position.z];
    donusumuYaz(k, { konum: [nokta[0], this.arazi.yukseklikAl(nokta[0], nokta[1]), nokta[1]], donus: bicim?.donus ?? [0, 0, 0, 1], olcek: bicim?.olcek ?? [sablon.scale.x, sablon.scale.y, sablon.scale.z] });
    k.visible = false; this.kok.add(k); this.ornekler.ekle(); this.indeks.set(id, k); this.kimlikler.set(id, id); this.eklenenler.add(id); this.silinenler.add(id);
    const once = this.durumOku(id);
    this.durumYaz(id, { donusum: once.donusum, silindi: false });
    this.nesneKomutu(id, once, this.durumOku(id));
    this.sec('nesne', id);
  }

  /** NPC türünü verilen noktaya, yoksa kamera ortasında baktığı zemin noktasına (tam sayı koordinat) koyar ve seçer. */
  npcKoy(sid: number, yer?: [number, number], yon = 0): void {
    const tur = this.yerlesim.npcTuru(sid);
    if (!tur) { this.hata(`Bilinmeyen NPC türü: ${sid}`); return; }
    const nokta = yer ?? this.bakilanNokta() ?? [this.kamera.position.x, -this.kamera.position.z];
    const o = this.yerlesim.npcOlustur(sid, tur.ad, this.yerlesim.haritaIci(yuvarla(nokta[0])), this.yerlesim.haritaIci(yuvarla(nokta[1])), yon, true);
    const once = this.yerlesim.durumOku(o), sonra = { ...once, silindi: false };
    this.ogeYaz(o, sonra); this.ogeKomutu(o, once, sonra);
    this.sec('npc', o.id);
  }

  /** Yeni canavar bölgesi: arayüzün verdiği dikdörtgenden kare (merkez + büyük kenarın yarısı); alan çok küçükse 10 m. Seçilir. */
  canavarBolgeEkle(sid: number, bolge: CanavarBolgesi, yon = 0): void {
    if (!this.yerlesim.canavarTuru(sid)) { this.hata(`Bilinmeyen canavar türü: ${sid}`); return; }
    const alan = Math.max(Math.abs(bolge.x2 - bolge.x1), Math.abs(bolge.z2 - bolge.z1)) / 2;
    const merkez: [number, number] = bolge.x1 === bolge.x2 && bolge.z1 === bolge.z2 ? (this.bakilanNokta() ?? [this.kamera.position.x, -this.kamera.position.z]) : [(bolge.x1 + bolge.x2) / 2, (bolge.z1 + bolge.z2) / 2];
    const a = yuvarla(alan) >= 1 ? yuvarla(alan) : 10;
    if (!(bolge.adet >= SINIR.adet[0] && bolge.adet <= SINIR.adet[1] && bolge.dogma >= SINIR.dogus[0] && a <= SINIR.alan[1])) { this.hata(`Bölge geçersiz: adet ${SINIR.adet[0]}-${SINIR.adet[1]}, doğma en az ${SINIR.dogus[0]} sn, alan en çok ${SINIR.alan[1]} olmalı.`); return; }
    const o = this.yerlesim.bolgeOlustur(sid, this.yerlesim.haritaIci(yuvarla(merkez[0])), this.yerlesim.haritaIci(yuvarla(merkez[1])), a, yuvarla(bolge.adet), yuvarla(bolge.dogma), true, undefined, yon);
    const once = this.yerlesim.durumOku(o), sonra = { ...once, silindi: false };
    this.ogeYaz(o, sonra); this.ogeKomutu(o, once, sonra);
    this.sec('canavar', o.id);
  }

  geriAl(): void { this.halkaBitir(); const k = this.gecmis.pop(); if (!k) return; k.geri(); this.ileri.push(k); }
  yinele(): void { this.halkaBitir(); const k = this.ileri.pop(); if (!k) return; k.ileri(); this.gecmis.push(k); }

  /** Kayıtlar sırayla gider: art arda Ctrl+S ikinci isteği eski sürümle yollamasın. */
  kaydet(): Promise<void> {
    const is = this.kayitSirasi.then(() => this.kaydetSimdi());
    this.kayitSirasi = is.catch(() => undefined);
    return is;
  }

  private async kaydetSimdi(): Promise<void> {
    const d = this.duzenlemeUret();
    let bayat = false;
    try {
      const r = await fetch(`/__duzenleme/${this.harita}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Surum': this.surum }, body: JSON.stringify(d) });
      if (!r.ok) throw new Error(`Sunucu reddetti (${r.status}): ${await r.text()}`);
      const y = (await r.json().catch(() => null)) as { bayat?: boolean; surum?: string } | null;
      bayat = !!y?.bayat; this.surum = y?.surum ?? this.surum;
    } catch (e) {
      const m = `Kaydedilemedi: ${(e as Error).message}`; this.hata(m); throw new Error(m); // kayitliImza değişmez: "kaydedilmemiş" durumu sürer
    }
    this.kayitliImza = JSON.stringify(d);
    if (!bayat) this.bekleyen = { npc: d.npc.length, canavar: d.canavar.length, tur: d.turler?.length ?? 0 }; // bayat: NPC/canavar bölümü yazılmadı
    this.yay('kaydedildi');
    if (bayat) this.hata('Nesneler kaydedildi, ancak NPC/canavar kayıtları başka bir sekmede ya da araçla değişmiş: dosyadaki NPC/canavar bölümü korundu, sizin NPC/canavar değişiklikleriniz yazılmadı. Sayfayı yenileyin.');
  }

  odakla(): void {
    const n = this.seciliTur === 'nesne' && this.seciliId !== null ? this.indeks.get(this.seciliId) : undefined;
    if (n) this.ucan.odakla(new THREE.Box3().setFromObject(n));
    else if (this.seciliOge) this.ucan.odakla(this.yerlesim.kutu(this.seciliOge, new THREE.Box3()));
  }

  /** Kamera uçuş hızı (m/sn; arayüzün kaydırıcısı). */
  get kameraHizi(): number { return this.ucan.hiz; }
  kameraHiziAyarla(hiz: number): void { if (Number.isFinite(hiz)) this.ucan.hiz = THREE.MathUtils.clamp(hiz, 5, 200); }

  // ---------------------------------------------------------------- küçük resimler (ross): her model bir kez, ayrı küçük bir çizicide; sonuç bellekte kalır
  private resimler = new Map<string, string>(); // örnek adı → data URL ('' = çizilemedi)
  private resimCizici: { cizici: THREE.WebGLRenderer; sahne: THREE.Scene; kamera: THREE.PerspectiveCamera } | null = null;
  onizlemeUrl(ornek: string): string | undefined {
    let url = this.resimler.get(ornek);
    if (url === undefined) { url = this.resimCiz(ornek); this.resimler.set(ornek, url); }
    return url || undefined;
  }
  private resimCiz(ornek: string): string {
    const sablon = [...this.indeks.values()].find((n) => ornekAdi(n) === ornek && n.children.length); if (!sablon) return '';
    if (!this.resimCizici) {
      const cizici = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); cizici.setSize(160, 160); cizici.setClearColor(0x6d7686);
      const sahne = new THREE.Scene(), gunes = new THREE.DirectionalLight(0xfff2dd, 1.6); gunes.position.set(1, 2, 1.5);
      sahne.add(new THREE.HemisphereLight(0xdfe8ff, 0x6b5a45, 2.2), gunes);
      this.resimCizici = { cizici, sahne, kamera: new THREE.PerspectiveCamera(35, 1, 0.05, 5000) };
    }
    const { cizici, sahne, kamera } = this.resimCizici;
    const k = sablon.clone(true); k.position.set(0, 0, 0); k.quaternion.identity(); k.visible = true;
    k.traverse((o) => { o.matrixAutoUpdate = true; }); sahne.add(k); k.updateMatrixWorld(true);
    const kutu = new THREE.Box3().setFromObject(k);
    let url = '';
    if (!kutu.isEmpty()) {
      const merkez = kutu.getCenter(new THREE.Vector3()), r = Math.max(kutu.getSize(new THREE.Vector3()).length() / 2, 0.1);
      kamera.position.copy(merkez).addScaledVector(new THREE.Vector3(1, 0.6, 1).normalize(), (r / Math.sin((kamera.fov * RAD) / 2)) * 0.92);
      kamera.lookAt(merkez); cizici.render(sahne, kamera); url = cizici.domElement.toDataURL('image/png');
    }
    sahne.remove(k); // geometri ve malzemeler haritayla ortak: atılmaz
    return url;
  }

  // ---------------------------------------------------------------- listeler
  /** Bu haritadaki farklı nesne modelleri (ad). shortcut: yalnız yüklü haritanın nesneleri; başka haritaların modelleri fast'in kutuphaneler.json'undan eklenebilir. */
  kutuphane(): KutuphaneOgesi[] { return [...new Set([...this.indeks.values()].filter((n) => n.children.length).map(ornekAdi))].sort().map((ornek) => ({ ornek })); }
  npcTurleri(): TurOgesi[] { return this.yerlesim.npcTurleri.map((t) => ({ sid: t.sid, ad: t.ad, seviye: t.seviye })); }
  canavarTurleri(): TurOgesi[] { return this.yerlesim.canavarTurleri.map((t) => ({ sid: t.sid, ad: t.ad, seviye: t.seviye })); }
  npcler(): ListeOgesi[] { return this.yerlesim.npcler.filter((o) => !o.silindi).map((o) => ({ id: o.id, ad: o.ad, ayrinti: `sid ${o.sid}` })); }
  canavarlar(): ListeOgesi[] { return this.yerlesim.bolgeler.filter((o) => !o.silindi).map((o) => ({ id: o.id, ad: `${o.ad} ×${o.adet}`, ayrinti: o.seviye === undefined ? `sid ${o.sid}` : `sid ${o.sid} · Sv ${o.seviye}` })); }

  /** Çizim yükü (performans ölçümü): son karedeki çizim çağrısı ve üçgen sayısı. */
  cizimIstatistigi(): { cagri: number; ucgen: number } { return { cagri: this.cizici.info.render.calls, ucgen: this.cizici.info.render.triangles }; }

  /** Kamera ortasındaki zemin noktası (oyun x, z); zemine bakmıyorsa null. */
  bakilanNokta(): [number, number] | null { return this.zeminIsini(new THREE.Vector2(0, 0)); }

  /** Ekran noktasının (clientX, clientY) altındaki zemin (oyun x, z); zemine denk gelmiyorsa null. */
  zeminNoktasi(ex: number, ey: number): [number, number] | null {
    const r = this.cizici.domElement.getBoundingClientRect();
    return this.zeminIsini(new THREE.Vector2(((ex - r.left) / r.width) * 2 - 1, -((ey - r.top) / r.height) * 2 + 1));
  }

  private zeminIsini(ekran: THREE.Vector2): [number, number] | null {
    this.isinlayici.setFromCamera(ekran, this.kamera);
    const h = this.isinlayici.intersectObject(this.arazi.mesh, true)[0];
    return h ? [h.point.x, -h.point.z] : null;
  }

  /** Sürükle-bırak önizlemesi: nesnenin yarı saydam kopyası zemin noktasında durur. `yer` null: gizli; `ornek` null: kaldırılır. Düzenlemeye/geçmişe girmez. */
  onizle(ornek: string | null, yer: [number, number] | null = null): void {
    let k = this.onizlemeKopya;
    if (k && k.name !== ornek) { k.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); }); this.sahne.remove(k); k = this.onizlemeKopya = null; }
    if (!ornek) return;
    if (!k) {
      const sablon = [...this.indeks.values()].find((n) => ornekAdi(n) === ornek && n.children.length); if (!sablon) return;
      k = this.onizlemeKopya = sablon.clone(true); k.name = ornek;
      k.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const y = (m.material as THREE.Material).clone(); y.transparent = true; y.opacity = 0.55; y.depthWrite = false; y.side = THREE.DoubleSide; m.material = y; });
      this.sahne.add(k);
    }
    k.visible = !!yer;
    if (yer) donusumuYaz(k, { konum: [yer[0], this.arazi.yukseklikAl(yer[0], yer[1]), yer[1]], donus: [0, 0, 0, 1], olcek: [k.scale.x, k.scale.y, k.scale.z] });
  }

  // ---------------------------------------------------------------- girdi ve çizim
  private kutuGuncelle(): void {
    const n = this.seciliTur === 'nesne' && this.seciliId !== null ? this.indeks.get(this.seciliId) : undefined;
    this.kutu.visible = !!(n ?? this.seciliOge);
    if (n) { n.updateWorldMatrix(true, true); this.kutu.box.setFromObject(n); n.updateMatrix(); this.carpisma?.guncelle(n.matrix); } // duvar nesneyle birlikte hareket eder
    else if (this.seciliOge) this.yerlesim.kutu(this.seciliOge, this.kutu.box);
  }

  private isinAyarla(ex: number, ey: number): void {
    const r = this.cizici.domElement.getBoundingClientRect();
    this.isinlayici.setFromCamera(new THREE.Vector2(((ex - r.left) / r.width) * 2 - 1, -((ey - r.top) / r.height) * 2 + 1), this.kamera);
  }

  /** Halka sürüklemesi (döndürme ya da boy): halkaya ya da seçili öğenin kendisine basılırsa başlar. */
  private halkaBaslat(e: PointerEvent): boolean {
    const o = this.seciliOge; if (!o || !this.halka.grup.visible) return false;
    this.isinAyarla(e.clientX, e.clientY);
    if (!this.halka.isabet(this.isinlayici) && !this.isinlayici.intersectObject(o.isaret, true).length) return false; // yalnız seçili öğe sınanır: öndeki nesne engellemez
    const n = this.halka.nokta(this.isinlayici); if (!n) return false;
    if (this.arac === 'olcekle' && this.yerlesim.turEtkisi(o).cift) { this.hata(CIFT_UYARI); return true; }
    if (this.arac === 'olcekle') { const { eski, ad, boyut } = this.yerlesim.turDurumu(o); this.boySurukleme = { o, eski, once: { ad, boyut }, uzaklik0: n.uzaklik, yaricap: this.halka.yaricap }; }
    else this.yonSurukleme = { o, once: this.yerlesim.durumOku(o), aci0: n.aci, yon0: o.yon };
    this.cizici.domElement.setPointerCapture(e.pointerId); this.cizici.domElement.style.cursor = 'grabbing';
    return true;
  }
  /** Süren döndürmeyi / boyutlandırmayı tek bir geri alınabilir adım olarak bitirir. */
  private halkaBitir(): void {
    const b = this.boySurukleme;
    if (b) { this.boySurukleme = null; this.cizici.domElement.style.cursor = ''; this.turKomutu(b.o, b.eski, b.once, { ad: b.o.ad, boyut: b.o.boyut }); return; }
    const s = this.yonSurukleme; if (!s) return;
    this.yonSurukleme = null; this.cizici.domElement.style.cursor = '';
    const sonra = this.yerlesim.durumOku(s.o);
    this.ogeYaz(s.o, sonra); this.ogeKomutu(s.o, s.once, sonra);
  }

  /** Işınla tıklanan öğeyi bulur: nesne (örnekli çizim), NPC işareti ya da canavar bölgesi; en yakın isabet kazanır. Silinmişler atlanır. */
  private tikBul(ex: number, ey: number): { tur: OgeTuru; id: string } | null {
    this.isinAyarla(ex, ey);
    let en: { mesafe: number; tur: OgeTuru; id: string } | null = null;
    for (const h of this.isinlayici.intersectObject(this.ornekler.grup, true)) {
      const n = this.ornekler.sahip(h.object, h.instanceId);
      if (!n || !n.visible) continue; // silinmiş nesne
      for (const [id, x] of this.indeks) if (x === n) { en = { mesafe: h.distance, tur: 'nesne', id: String(id) }; break; } // shortcut: doğrusal arama; tıklama başına bir kez, 3 bin düğümde ihmal edilebilir
      if (en) break;
    }
    for (const h of this.isinlayici.intersectObject(this.yerlesim.grup, true)) {
      const o = this.yerlesim.ogeBul(h.object); if (!o) continue;
      if (!en || h.distance < en.mesafe) en = { mesafe: h.distance, tur: o.tur, id: o.id };
      break;
    }
    return en ? { tur: en.tur, id: en.id } : null;
  }

  private baglantilar(): void {
    const dom = this.cizici.domElement;
    this.tc.addEventListener('dragging-changed', (e) => { this.ucan.etkin = !e.value; });
    this.tc.addEventListener('mouseDown', () => {
      if (this.seciliTur === 'nesne' && this.seciliId !== null) this.suruklemeOncesi = this.durumOku(this.seciliId);
      else if (this.seciliOge) this.suruklemeOgeOncesi = this.yerlesim.durumOku(this.seciliOge);
    });
    this.tc.addEventListener('objectChange', () => {
      if (this.seciliTur === 'nesne' && this.seciliId !== null) {
        const n = this.indeks.get(this.seciliId);
        if (n) { n.updateMatrix(); this.ornekler.guncelle(n); } // araç yalnız konum/dönme/ölçek yazar; örnek matrisleri buradan
      } else if (this.seciliOge) { // canlı değerler (yuvarlamasız) panele akar; kalıcı durum fare bırakılınca yazılır
        const g = this.yerlesim.gruptan(this.seciliOge, false); Object.assign(this.seciliOge, { x: g.x, z: g.z }, 'yon' in g ? { yon: g.yon } : {});
      }
      this.kutuGuncelle(); this.yay('degisti');
    });
    this.tc.addEventListener('mouseUp', () => {
      if (this.seciliTur === 'nesne' && this.seciliId !== null && this.suruklemeOncesi) {
        this.nesneKomutu(this.seciliId, this.suruklemeOncesi, this.durumOku(this.seciliId)); this.suruklemeOncesi = null;
      } else if (this.seciliOge && this.suruklemeOgeOncesi) {
        const o = this.seciliOge, once = this.suruklemeOgeOncesi; this.suruklemeOgeOncesi = null;
        const ham = this.yerlesim.gruptan(o, false), sonra = this.yerlesim.gruptan(o, true);
        this.ogeYaz(o, sonra); this.ogeKomutu(o, once, sonra); // zemine oturur, tam sayıya yuvarlanır, harita kenarına kenetlenir, grup ölçeği sıfırlanır
        if (this.yerlesim.disardaMi(ham.x, ham.z)) this.hata(`Harita sınırı aşıldı: konum kenara kenetlendi (x ve z 0 ile ${Math.floor(this.arazi.genislik)} arasında olmalı).`);
      }
    });
    const surukleme = (e: PointerEvent) => !!this.tikla && Math.hypot(e.clientX - this.tikla.x, e.clientY - this.tikla.y) > 4;
    const birak = () => { this.tikla = null; this.silmeAlani?.durum(false, false); };
    dom.addEventListener('pointerdown', (e) => { // TransformControls bu basışta fareyi tuvale kilitler: bırakma sol panelin üstünde de buraya gelir
      if (e.button !== 0) { this.tikla = null; return; }
      if (this.halkaBaslat(e)) { this.tikla = null; return; }
      const s = this.secili; // araç okuna basıldıysa sürüklenen seçili öğedir
      this.tikla = { x: e.clientX, y: e.clientY, oge: this.cogaltmaAcik ? null : this.tc.axis && s ? { tur: s.tur, id: s.id } : this.tikBul(e.clientX, e.clientY), son: this.gecmis.at(-1) };
    });
    dom.addEventListener('pointermove', (e) => {
      const y = this.yonSurukleme, b = this.boySurukleme;
      if (y || b) {
        if (!(e.buttons & 1)) { this.halkaBitir(); return; }
        this.isinAyarla(e.clientX, e.clientY);
        const n = this.halka.nokta(this.isinlayici); if (!n) return;
        if (y) this.yerlesim.yonYaz(y.o, yonHesapla(y.yon0, y.aci0, n.aci, e.shiftKey));
        else if (b) this.yerlesim.turYaz(b.o.tur, b.o.sid, b.eski, { ad: b.once.ad, boyut: boyHesapla(b.once.boyut, b.uzaklik0, n.uzaklik, b.yaricap, e.shiftKey) }, false);
        this.kutuGuncelle(); this.yay('degisti');
        return;
      }
      if (this.halka.grup.visible && !e.buttons) { this.isinAyarla(e.clientX, e.clientY); dom.style.cursor = this.halka.isabet(this.isinlayici) ? 'grab' : ''; }
      else if (!e.buttons && dom.style.cursor) dom.style.cursor = '';
      if (!(e.buttons & 1) && (this.tikla || this.tc.dragging)) { this.tc.pointerUp(null); birak(); return; } // sol tuş pencere dışında bırakılmış: sürükleme olduğu yerde biter
      if (this.tikla?.oge && surukleme(e)) this.silmeAlani?.durum(true, this.silmeAlani.icinde(e.clientX, e.clientY));
    });
    dom.addEventListener('pointercancel', () => { this.halkaBitir(); birak(); });
    dom.addEventListener('pointerup', (e) => {
      if (this.yonSurukleme || this.boySurukleme) { if (e.button === 0) this.halkaBitir(); return; }
      const t = this.tikla, suruklendi = surukleme(e); birak();
      if (!t || e.button !== 0) return;
      if (suruklendi) { // sürükleme tıklama sayılmaz; silme alanına bırakılan öğe silinir
        if (t.oge && this.silmeAlani?.icinde(e.clientX, e.clientY)) {
          if (this.gecmis.at(-1) !== t.son) this.geriAl(); // araç okuyla sürüklendiyse önce o taşıma geri alınır: tek "geri al" eski yerine getirir
          this.sec(t.oge.tur, t.oge.id); this.sil();
        }
        return;
      }
      if (this.cogaltmaAcik) { const yer = this.zeminNoktasi(e.clientX, e.clientY); if (yer) this.yapistir(yer); return; }
      if (this.tc.dragging || this.tc.axis) return; // araç oklarına basış seçimi değiştirmez
      const s = this.tikBul(e.clientX, e.clientY);
      if (!s) { if (this.seciliTur !== null) this.secimiKaldir(); } else this.sec(s.tur, s.id);
    });
    new ResizeObserver(() => { this.cizici.setSize(this.kap.clientWidth, this.kap.clientHeight); this.kamera.aspect = this.kap.clientWidth / this.kap.clientHeight; this.kamera.updateProjectionMatrix(); }).observe(this.kap);
  }

  private dongu(): void {
    const saat = new THREE.Clock();
    const kare = () => {
      requestAnimationFrame(kare);
      if (!this.kap.clientWidth) return; // editör çatısında gizli sekme (kap 0 genişlikte): çizme
      const dt = Math.min(saat.getDelta(), 0.1);
      this.ucan.guncelle(dt);
      this.yerlesim.kare(dt, this.kamera);
      if (this.halka.grup.visible && this.seciliOge) this.halka.yerlestir(this.seciliOge.isaret.position, this.seciliOge.yon, this.kamera);
      this.cizici.render(this.sahne, this.kamera);
    };
    kare();
  }
}
