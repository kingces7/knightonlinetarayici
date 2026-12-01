// Harita düzenleyici çekirdeği (bugger). Arayüz sözleşmesi: arayuz/sozlesme.ts (`DuzenleyiciCekirdegi`, ross ile ortak; ross yalnız onu kullanır):
//   Duzenleyici.ac(kapElemani, 'harita_adi') -> secili {tur,id,ad,konum,donus,olcek}, arac, kirli, geriAlinabilir, yinelenebilir, sec(tur,id), aracSec, uygula(kısmi),
//   ekle(ornek), sil, kaydet, geriAl, yinele, kutuphane(), npcTurleri()…, ac(olay, fn) -> iptal. Olaylar: secimDegisti, degisti, aracDegisti, kaydedildi, hata (+ `sonHata`).
// Ek (sözleşme dışı): odakla() kamerayı seçiliye götürür, uzayDegistir() dünya/yerel eksen.
// Kimlik: glb kök düğümünün `extras.id` (sayı ya da "ek_0"); yeni eklenenler "e1", "e2"… Arayüze yazı olarak verilir.
// Konum: oyun koordinatı (x, y yükseklik, z sunucuyla aynı). Dönme: Euler derece (sahne düğümünün 'YXZ' sırası; araç okuyla aynı); çekirdek içinde dört-bileşenlidir (duzenleme.ts).
// Klavye kısayollarını YALNIZ arayüz (ross) dinler; çekirdek yalnız kamera tuşlarını (sağ fare tuşu basılıyken W/A/S/D/Q/E) dinler.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { Arazi } from '../dunya/arazi';
import { UcanKamera } from './ucanKamera';
import { NesneOrnekleri } from './ornekleme';
import { HARITA_ADI, bosDuzenleme, donusCevir, donusumuOku, donusumuYaz, duzenlemeUygula, duzenlemeUyumsuzlugu, duzenlemeYukle, kokOzeti, nesneleriIndeksle, ornekAdi, ornekAdlariniYaz, type HaritaDuzenlemesi, type NesneDonusumu, type NesneKimligi } from './duzenleme';
import type { Arac, CanavarBolgesi, CekirdekOlayi, DuzenleyiciCekirdegi, KutuphaneOgesi, ListeOgesi, OgeTuru, SeciliOge, TurOgesi } from './arayuz/sozlesme';

interface NesneDurumu { donusum: NesneDonusumu; silindi: boolean }
interface Komut { id: NesneKimligi; once: NesneDurumu; sonra: NesneDurumu }

const GECMIS_SINIRI = 500;
const RAD = Math.PI / 180;
const yakin = (a: readonly number[], b: readonly number[]) => a.every((x, i) => Math.abs(x - b[i]) < 1e-5);
const esit = (a: NesneDonusumu, b: NesneDonusumu) => yakin(a.konum, b.konum) && yakin(a.donus, b.donus) && yakin(a.olcek, b.olcek);
const ARAC_KIPI = { tasi: 'translate', dondur: 'rotate', olcekle: 'scale' } as const;

export class Duzenleyici implements DuzenleyiciCekirdegi {
  arac: Arac = 'tasi';
  sonHata = '';
  private dinleyiciler = new Map<CekirdekOlayi, Set<() => void>>();
  private gecmis: Komut[] = []; private ileri: Komut[] = [];
  private seciliId: NesneKimligi | null = null;
  private silinenler = new Set<NesneKimligi>();
  private kayitliImza = '';
  private suruklemeOncesi: NesneDurumu | null = null;
  private tikla: { x: number; y: number } | null = null;
  private ekSayac = 0;
  private ozet = '';
  private ornekler!: NesneOrnekleri; // çizim: veri ağacı (kok) sahneye eklenmez, örneklenmiş kopyaları çizilir
  private readonly kimlikler = new Map<string, NesneKimligi>(); // arayüzün yazı kimliği → gerçek kimlik
  private readonly isinlayici = new THREE.Raycaster();
  private readonly kutu = new THREE.Box3Helper(new THREE.Box3(), 0xffe46b);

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
    const orijinal = new Map<NesneKimligi, NesneDonusumu>();
    for (const [id, n] of nesneleriIndeksle(kok)) orijinal.set(id, donusumuOku(n)); // dosya uygulanmadan önceki (özgün) dönüşümler
    const yuklenen = (await duzenlemeYukle(harita)) ?? bosDuzenleme(harita);
    const ozet = kokOzeti(kok), uyumsuz = duzenlemeUyumsuzlugu(kok, yuklenen); // glb ile dosya uyuşmuyorsa dosya uygulanmaz (duzenlemeUygula uyarır)
    const indeks = duzenlemeUygula(kok, yuklenen, true);
    kok.updateMatrixWorld(true);
    const ornekler = new NesneOrnekleri(kok); sahne.add(ornekler.grup);
    kok.traverse((o) => { o.matrixAutoUpdate = false; }); // 7 bin düğümün matrisi her karede yeniden hesaplanmaz; yalnız seçili nesne canlıdır

    const ucan = new UcanKamera(kamera, cizici.domElement);
    const tc = new TransformControls(kamera, cizici.domElement);
    sahne.add(tc.getHelper());
    const d = new Duzenleyici(harita, kap, cizici, sahne, kamera, arazi, ucan, tc, kok, indeks, orijinal, new Set(yuklenen.nesneler.eklendi.map((e) => e.yeniId)), yuklenen);
    d.ozet = ozet; d.ornekler = ornekler;
    d.silinenler = new Set(uyumsuz ? [] : yuklenen.nesneler.silindi.filter((id) => indeks.has(id)));
    if (uyumsuz) { d.eklenenler.clear(); setTimeout(() => d.hata(`Kayıtlı düzenleme uygulanmadı: ${uyumsuz}. Kaydedersen eski dosya .bak olarak saklanır.`), 300); }
    d.kayitliImza = JSON.stringify(d.duzenlemeUret());
    sahne.add(d.kutu); d.kutu.visible = false;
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
          yeni = new THREE.MeshLambertMaterial({ map: t, transparent: std.transparent, alphaTest: std.alphaTest, side: THREE.DoubleSide, depthWrite: false });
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
    if (this.seciliId === null) return null;
    const n = this.indeks.get(this.seciliId); if (!n) return null;
    const d = donusumuOku(n), e = new THREE.Euler().setFromQuaternion(n.quaternion, 'YXZ');
    return { tur: 'nesne', id: String(this.seciliId), ad: ornekAdi(n), konum: d.konum, donus: [e.x / RAD, e.y / RAD, e.z / RAD], olcek: d.olcek };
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
    if (d.silindi && this.seciliId === id) this.secimiKaldir();
    this.kutuGuncelle();
    this.yay('degisti');
  }
  private komutEkle(k: Komut): void {
    if (esit(k.once.donusum, k.sonra.donusum) && k.once.silindi === k.sonra.silindi) return;
    this.gecmis.push(k); if (this.gecmis.length > GECMIS_SINIRI) this.gecmis.shift();
    this.ileri.length = 0;
  }

  /** Kaydedilecek düzenleme: özgün hâlinden farklı olan nesneler (değişen/silinen/eklenen); NPC/canavar bölümü olduğu gibi korunur. */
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
    return { surum: 1, harita: this.harita, kokSayisi: this.orijinal.size, kokOzeti: this.ozet, nesneler: { degisti, silindi, eklendi }, npc: this.yuklenen.npc, canavar: this.yuklenen.canavar };
  }

  // ---------------------------------------------------------------- seçim ve araç
  /** Araç oku (TransformControls) yalnız seçili nesneye ve araç 'sec' değilse bağlıdır; bağlı nesne canlı matris kullanır. */
  private gizmoAyarla(): void {
    this.tc.detach();
    for (const n of this.kok.children) if (n.matrixAutoUpdate) { n.matrixAutoUpdate = false; n.updateMatrix(); }
    const n = this.seciliId === null ? undefined : this.indeks.get(this.seciliId);
    if (n && this.arac !== 'sec') { n.matrixAutoUpdate = true; this.tc.setMode(ARAC_KIPI[this.arac]); this.tc.attach(n); }
  }
  private secimiKaldir(): void { this.seciliId = null; this.gizmoAyarla(); this.kutuGuncelle(); this.yay('secimDegisti'); }

  sec(tur: OgeTuru, id: string): void {
    if (tur !== 'nesne') return; // NPC ve canavar bölgeleri Adım 3'te
    const g = this.kimlikler.get(id), n = g === undefined ? undefined : this.indeks.get(g);
    if (g === undefined || !n || this.silinenler.has(g) || g === this.seciliId) return;
    this.seciliId = g; this.gizmoAyarla(); this.kutuGuncelle(); this.yay('secimDegisti');
  }
  aracSec(arac: Arac): void { this.arac = arac; this.gizmoAyarla(); this.yay('aracDegisti'); }
  uzayDegistir(): void { this.tc.setSpace(this.tc.space === 'world' ? 'local' : 'world'); }

  // ---------------------------------------------------------------- düzenleme komutları
  uygula(degisiklik: Partial<Pick<SeciliOge, 'konum' | 'donus' | 'olcek' | 'bolge'>>): void {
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
    this.komutEkle({ id, once, sonra: this.durumOku(id) });
  }

  sil(): void {
    const id = this.seciliId; if (id === null) return;
    const once = this.durumOku(id);
    this.durumYaz(id, { donusum: once.donusum, silindi: true });
    this.komutEkle({ id, once, sonra: this.durumOku(id) });
  }

  /** Kütüphaneden yeni nesne: kamera ortasında baktığı zemin noktasına, aynı adlı bir nesnenin kopyası olarak konur ve seçilir. */
  ekle(ornek: string): void {
    const sablon = [...this.indeks.values()].find((n) => ornekAdi(n) === ornek);
    if (!sablon) { this.hata(`Bu haritada "${ornek}" örneği yok.`); return; }
    const id = `e${++this.ekSayac}`;
    const k = sablon.clone(true); k.userData = { ...sablon.userData, id };
    k.traverse((o) => { o.matrixAutoUpdate = false; });
    const nokta = this.bakilanNokta() ?? [this.kamera.position.x, -this.kamera.position.z];
    donusumuYaz(k, { konum: [nokta[0], this.arazi.yukseklikAl(nokta[0], nokta[1]), nokta[1]], donus: [0, 0, 0, 1], olcek: [sablon.scale.x, sablon.scale.y, sablon.scale.z] });
    k.visible = false; this.kok.add(k); this.ornekler.ekle(); this.indeks.set(id, k); this.kimlikler.set(id, id); this.eklenenler.add(id); this.silinenler.add(id);
    const once = this.durumOku(id);
    this.durumYaz(id, { donusum: once.donusum, silindi: false });
    this.komutEkle({ id, once, sonra: this.durumOku(id) });
    this.sec('nesne', id);
  }

  geriAl(): void { const k = this.gecmis.pop(); if (!k) return; this.durumYaz(k.id, k.once); this.ileri.push(k); }
  yinele(): void { const k = this.ileri.pop(); if (!k) return; this.durumYaz(k.id, k.sonra); this.gecmis.push(k); }

  async kaydet(): Promise<void> {
    const d = this.duzenlemeUret();
    try {
      const r = await fetch(`/__duzenleme/${this.harita}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      if (!r.ok) throw new Error(`Sunucu reddetti (${r.status}): ${await r.text()}`);
    } catch (e) {
      const m = `Kaydedilemedi: ${(e as Error).message}`; this.hata(m); throw new Error(m);
    }
    this.kayitliImza = JSON.stringify(d);
    this.yay('kaydedildi');
  }

  odakla(): void {
    const n = this.seciliId === null ? undefined : this.indeks.get(this.seciliId);
    if (n) this.ucan.odakla(new THREE.Box3().setFromObject(n));
  }

  // ---------------------------------------------------------------- listeler
  /** Bu haritadaki farklı nesne modelleri (ad). shortcut: yalnız yüklü haritanın nesneleri; başka haritaların modelleri fast'in kutuphaneler.json'undan (Adım 2) eklenebilir. */
  kutuphane(): KutuphaneOgesi[] { return [...new Set([...this.indeks.values()].map(ornekAdi))].sort().map((ornek) => ({ ornek })); }
  npcTurleri(): TurOgesi[] { return []; }
  canavarTurleri(): TurOgesi[] { return []; }
  npcler(): ListeOgesi[] { return []; }
  canavarlar(): ListeOgesi[] { return []; }
  npcKoy(_sid: number): void { this.hata('NPC yerleştirme henüz yok (Adım 3).'); }
  canavarBolgeEkle(_sid: number, _bolge: CanavarBolgesi): void { this.hata('Canavar bölgesi henüz yok (Adım 3).'); }

  /** Çizim yükü (performans ölçümü): son karedeki çizim çağrısı ve üçgen sayısı. */
  cizimIstatistigi(): { cagri: number; ucgen: number } { return { cagri: this.cizici.info.render.calls, ucgen: this.cizici.info.render.triangles }; }

  /** Kamera ortasındaki zemin noktası (oyun x, z); zemine bakmıyorsa null. */
  bakilanNokta(): [number, number] | null {
    this.isinlayici.setFromCamera(new THREE.Vector2(0, 0), this.kamera);
    const h = this.isinlayici.intersectObject(this.arazi.mesh, true)[0];
    return h ? [h.point.x, -h.point.z] : null;
  }

  // ---------------------------------------------------------------- girdi ve çizim
  private kutuGuncelle(): void {
    const n = this.seciliId === null ? undefined : this.indeks.get(this.seciliId);
    this.kutu.visible = !!n;
    if (n) { n.updateWorldMatrix(true, true); this.kutu.box.setFromObject(n); }
  }

  /** Işınla tıklanan nesnenin kök düğümünü bulur (silinmişler atlanır). */
  private nesneBul(ex: number, ey: number): NesneKimligi | null {
    const r = this.cizici.domElement.getBoundingClientRect();
    this.isinlayici.setFromCamera(new THREE.Vector2(((ex - r.left) / r.width) * 2 - 1, -((ey - r.top) / r.height) * 2 + 1), this.kamera);
    for (const h of this.isinlayici.intersectObject(this.ornekler.grup, true)) {
      const n = this.ornekler.sahip(h.object, h.instanceId);
      if (!n || !n.visible) continue; // silinmiş nesne
      for (const [id, x] of this.indeks) if (x === n) return id; // shortcut: doğrusal arama; tıklama başına bir kez, 3 bin düğümde ihmal edilebilir
    }
    return null;
  }

  private baglantilar(): void {
    const dom = this.cizici.domElement;
    this.tc.addEventListener('dragging-changed', (e) => { this.ucan.etkin = !e.value; });
    this.tc.addEventListener('mouseDown', () => { if (this.seciliId !== null) this.suruklemeOncesi = this.durumOku(this.seciliId); });
    this.tc.addEventListener('objectChange', () => {
      const n = this.seciliId === null ? undefined : this.indeks.get(this.seciliId);
      if (n) { n.updateMatrix(); this.ornekler.guncelle(n); } // araç yalnız konum/dönme/ölçek yazar; örnek matrisleri buradan
      this.kutuGuncelle(); this.yay('degisti');
    });
    this.tc.addEventListener('mouseUp', () => {
      if (this.seciliId === null || !this.suruklemeOncesi) return;
      this.komutEkle({ id: this.seciliId, once: this.suruklemeOncesi, sonra: this.durumOku(this.seciliId) }); this.suruklemeOncesi = null;
    });
    dom.addEventListener('pointerdown', (e) => { this.tikla = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
    dom.addEventListener('pointerup', (e) => {
      const t = this.tikla; this.tikla = null;
      if (!t || e.button !== 0 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 4) return; // sürükleme tıklama sayılmaz
      if (this.tc.dragging || this.tc.axis) return; // araç oklarına basış seçimi değiştirmez
      const id = this.nesneBul(e.clientX, e.clientY);
      if (id === null) { if (this.seciliId !== null) this.secimiKaldir(); } else this.sec('nesne', String(id));
    });
    new ResizeObserver(() => { this.cizici.setSize(this.kap.clientWidth, this.kap.clientHeight); this.kamera.aspect = this.kap.clientWidth / this.kap.clientHeight; this.kamera.updateProjectionMatrix(); }).observe(this.kap);
  }

  private dongu(): void {
    const saat = new THREE.Clock();
    const kare = () => {
      requestAnimationFrame(kare);
      this.ucan.guncelle(Math.min(saat.getDelta(), 0.1));
      this.cizici.render(this.sahne, this.kamera);
    };
    kare();
  }
}
