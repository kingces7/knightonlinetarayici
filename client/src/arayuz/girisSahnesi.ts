// Karakter seçim sahnesi: oyunun kendi 3B odası (taht odası, ChrSelect/ka_* ve el_*; client/scripts/girisSahnesiCevir.ts ile glb'ye çevrilir) ve üç tahtta oturan karakter.
// Orijinal GameProcCharacterSelect.cpp (OPENKO): kamera göz/bakış/FOV, taht konumları ve dönüşleri, ışıklar (ChrSelect/*_light_0/1.n3light + seçili tahtın spot ışığı),
// ◀ ▶ ile kameranın bakış noktası çevresinde dönmesi, boşta oturuş (SELECT_ANIM_DUMMY), fare üstündeyken hazırlanma (PRE_SELECT), seçilince 0,6 sn karışımla
// kalkış (SELECTED) ve yürüyüş boyunca yavaş kararma (FadeOutProcess). Karakterler `araclar/model/giris.ts` ile üretilen /giris/irk<ırk>_<grup>.glb.
// Orijinalde olmayan (kullanıcı isteği): kameranın hafif salınımı; kalkış sırasında ikinci Enter/tık ile atlama (`atla`).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KarakterModeli } from '../dunya/karakter';

type V3 = [number, number, number];
type Tahtlar = [number, number, number, number][];
interface Isik { renk: number; konum: V3; }
/**
 * Orijinal değerler (Direct3D sol-el koordinatları; burada z işareti çevrilmiştir, bu yüzden Y dönüşlerinin işareti de ters).
 * `tahtlar` = ortadaki, soldaki (+x), sağdaki (-x) karakterin konumu ve dönüşü (derece); `sol`/`sag` = yan tahta bakarken kameranın dönme açısı (CheckRotate eşikleri).
 * Işık güçleri: D3D rengi / sabit zayıflatma (ışık uzayı farkı nedeniyle gözle eşlenmiştir); `spot` = seçili tahtın ışığı (konum, hedef), `koni` = Phi, `ic` = en büyük Theta.
 */
export const SAHNE_AYAR = {
  ka: {
    kamera: [0, -0.2, -7.4] as V3, bakis: [0, -0.4, 0] as V3, fov: 55, tahtlar: [[0, -1.16, -2.72, 0], [1.86, -1.16, -2.1, -42], [-1.9, -1.16, -2.1, 42]] as Tahtlar, sol: Math.acos(0.75), sag: Math.acos(0.77),
    ortam: 0.22, isiklar: [{ renk: 0.35, konum: [6, 1, 0] }, { renk: 0.38, konum: [-6, 1, 0] }] as Isik[],
    spot: [[[0, 1.8, -7.4], [0, 0, -3.5]], [[5.87, 2.4, -4.73], [2.32, 0, -2.54]], [[-5.87, 2.4, -4.73], [-2.32, 0, -2.54]]] as [V3, V3][], koni: 0.6, ic: 0.5,
  },
  el: {
    kamera: [0, -0.2, -7.0] as V3, bakis: [0, -0.4, 0] as V3, fov: 55, tahtlar: [[0, -1.2, -2.74, 0], [1.86, -1.2, -2.0, -42], [-1.9, -1.2, -2.0, 46]] as Tahtlar, sol: Math.acos(0.74), sag: Math.acos(0.73),
    ortam: 0.18, isiklar: [{ renk: 0.25, konum: [-2.87, 0.85, -6.83] }, { renk: 0.55, konum: [0, 1, 0] }] as Isik[],
    spot: [[[0, 1.8, -7.0], [0, -0.1, -3.0]], [[5.6, 2.4, -4.68], [2.2, -0.1, -2.36]], [[-5.6, 2.4, -4.68], [-2.4, -0.1, -2.23]]] as [V3, V3][], koni: 0.45, ic: 0.38,
  },
};
const DONUS_HIZI = 1.2; // rad/sn (orijinal RotateLeft/Right)
const KALKIS_KARISIM = 0.6; // sn (orijinal AniCurSet(SELECTED, …, 0.6f))
const KARARMA = 45 / 255; // 1 sn'de kararma payı (orijinal FadeOutProcess: saniyede 45 alfa)
const ISIK_ARTISI = 1.2; // spot ışığının Theta'sı rad/sn büyür (kare başına 0,02 @ 60 kare)
const SPOT_GUCU = 3.5; // seçili tahtın ışığı: D3D köşe ışığını 1'de kırpar (doku en çok kendi parlaklığında); three kırpmaz, 10 dokuyu ağartıp "puslu" yapıyordu (gözle)

/** Tahttaki karakter: ırk (model) ve giydiği eşyaların görünüm kaynakları (yuva → kaynak; 0 = çıplak). */
export interface TahtaKarakteri { irk: number; grup: string; kaynaklar: Record<string, number> }
/** Sınıf numarasından seçim modeli sınıf grubu (orijinal AddChr: savaşçı/hırsız/büyücü/rahip gruplarının joint dosyaları farklıdır): w 1,5,6; r 2,7,8; m 3,9,10; p 4,11,12 (sınıf no % 100). */
export const sinifGrubu = (sinif: number): string => { const k = sinif % 100; return [2, 7, 8].includes(k) ? 'r' : [3, 9, 10].includes(k) ? 'm' : [4, 11, 12].includes(k) ? 'p' : 'w'; };
interface Tahta { kok: THREE.Group; kutu: THREE.Mesh; model: KarakterModeli | null; irk: number; anahtar: string; imza: string; bakis: number; hazirlaniyor: boolean; yukleme: number; bekliyor: boolean; son: TahtaKarakteri | null; }

export class GirisSahnesi {
  readonly tuval = document.createElement('canvas');
  private cizici: THREE.WebGLRenderer;
  private sahne = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  private ayar: (typeof SAHNE_AYAR)['ka'];
  private ulus: 'ka' | 'el';
  readonly oda = new THREE.Group();
  private tahtlar: Tahta[] = [];
  private kare = 0;
  private aci = 0; private hedefAci = 0; // kameranın bakış noktası çevresindeki dönüşü (rad)
  private secili = 0;
  private fareTahta = -1;
  private kalkis: { slot: number; sure: number; gecen: number; bitti: () => void } | null = null;
  private t = 0;
  private cozuldu = false;
  private ray = new THREE.Raycaster();
  private onceki = -1; // tahta geçişinde kamera dönerken önceki karakter görünür kalır
  private isik = new THREE.SpotLight(0xfff4e0, 0, 6, 0.3, 1, 0);

  constructor(ulus: 'ka' | 'el') {
    this.ulus = ulus; this.ayar = SAHNE_AYAR[ulus];
    this.cizici = new THREE.WebGLRenderer({ canvas: this.tuval, antialias: true });
    this.cizici.setClearColor(0x000000, 1);
    this.sahne.background = new THREE.Color(0x000000);
    this.sahne.add(new THREE.AmbientLight(0xffffff, this.ayar.ortam));
    for (const i of this.ayar.isiklar) { const n = new THREE.PointLight(0xffffff, i.renk * Math.PI, 0, 0); n.position.set(...i.konum); this.sahne.add(n); }
    this.sahne.add(this.oda);
    this.isik.angle = this.ayar.koni / 2; this.sahne.add(this.isik, this.isik.target);
    this.kamera.fov = this.ayar.fov;
    for (const [x, y, z, derece] of this.ayar.tahtlar) {
      const kok = new THREE.Group(); kok.position.set(x, y, z); kok.rotation.y = THREE.MathUtils.degToRad(derece); // model -z'ye bakar (kamera -z tarafında)
      const kutu = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.3, 1.8), new THREE.MeshBasicMaterial({ visible: false })); kutu.position.set(0, 0.95, 0); kok.add(kutu); // fare için tahta + karakter bölgesi (görünmez)
      this.sahne.add(kok); this.tahtlar.push({ kok, kutu, model: null, irk: 0, anahtar: '', imza: '', bakis: 0, hazirlaniyor: false, yukleme: 0, bekliyor: false, son: null });
    }
    this.kameraKur();
    (globalThis as { keSahne?: GirisSahnesi }).keSahne = this; // sınama/hata ayıklama kancası
  }

  async yukle(): Promise<void> {
    const gltf = await new GLTFLoader().loadAsync(`/giris/${this.ulus}.glb`);
    this.oda.add(gltf.scene); this.keskinlestir(gltf.scene);
  }

  /** Dokular eğik bakışta da net kalsın (eğik filtreleme). */
  private keskinlestir(kok: THREE.Object3D): void {
    const en = this.cizici.capabilities.getMaxAnisotropy();
    kok.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.map && m.map.anisotropy < en) { m.map.anisotropy = en; m.map.needsUpdate = true; } });
  }

  /** Tahtlardaki karakterler: [orta, sol, sağ] (boş tahtta null). Yalnız değişenler yeniden yüklenir/giydirilir. */
  tahtlariAyarla(girdiler: (TahtaKarakteri | null)[]): void {
    girdiler.slice(0, 3).forEach((g, i) => void this.tahtaKoy(i, g));
  }
  private async tahtaKoy(i: number, g: TahtaKarakteri | null): Promise<void> {
    const t = this.tahtlar[i]; if (!t) return;
    const irk = g?.irk ?? 0, anahtar = g ? `${g.irk}_${g.grup}` : '', imza = g ? JSON.stringify(g.kaynaklar) : '';
    if (t.anahtar === anahtar && t.imza === imza) return;
    t.son = g; // en son istenen giysi (model henüz yükleniyorsa yüklenince bu uygulanır)
    if (t.anahtar === anahtar && (t.model || t.bekliyor)) { t.imza = imza; t.model?.giyimUygula(irk, g!.kaynaklar); return; } // aynı karakter: yalnız giysi (yükleme sürüyorsa ikinci model YÜKLENMEZ: eskiden iki model üst üste biniyor, biri hayalet gibi kalıyordu)
    t.irk = irk; t.anahtar = anahtar; t.imza = imza; t.hazirlaniyor = false; const sira = ++t.yukleme; t.bekliyor = true;
    if (t.model) { t.kok.remove(t.model.kok); t.model = null; }
    if (!g) return;
    let m: KarakterModeli;
    try { m = await KarakterModeli.olustur(`/giris/irk${irk}_${g.grup}.glb`); } catch (e) { if (t.yukleme === sira) t.bekliyor = false; console.warn('Seçim modeli yüklenemedi', irk, e); return; }
    if (t.yukleme !== sira) return; // bu arada başka karakter kondu
    t.bekliyor = false;
    t.kok.add(m.kok); t.model = m; this.keskinlestir(m.kok);
    m.giyimUygula(irk, (t.son ?? g).kaynaklar); // oyundaki kıyafetler
    m.oynat('sec_bos', false, 0); m.guncelle(0.001); // tahtta boşta oturuş (orijinal SELECT_ANIM_DUMMY)
  }

  /** Seçili tahta geçer (kamera bakış noktası çevresinde döner). 0 orta, 1 sol, 2 sağ. */
  tahtaGit(i: number): void {
    if (this.kalkis) return;
    if (i !== this.secili) this.onceki = this.secili;
    this.secili = i; this.hedefAci = i === 1 ? -this.ayar.sol : i === 2 ? this.ayar.sag : 0;
  }
  get seciliTahta(): number { return this.secili; }
  get kalkiyor(): boolean { return !!this.kalkis; }

  /** Seçili karakter tahttan kalkar ("selected" animasyonu); bitince (ya da `atla` ile) çözülür. Boş tahtta hemen çözülür. */
  kalkVeGir(): Promise<void> {
    const m = this.tahtlar[this.secili]?.model; if (!m || this.kalkis) return Promise.resolve();
    const sure = m.oynat('sec_kalk', false, KALKIS_KARISIM) || 1.2;
    return new Promise((coz) => { this.kalkis = { slot: this.secili, sure, gecen: 0, bitti: coz }; });
  }
  /** Kalkış animasyonunu bırakıp hemen geçer. */
  atla(): void {
    const k = this.kalkis; if (!k) return;
    this.kalkis = null; this.cozuldu = true; this.tuval.style.opacity = '0'; k.bitti();
  }

  /** Fare konumu (tuvale göre 0-1): hangi tahtın üstünde (yoksa -1); o tahtın karakteri hazırlanır, üstüne ışık vurur. */
  fareHareket(x: number, y: number): number { this.fareTahta = this.tahtBul(x, y); return this.fareTahta; }
  fareAyrildi(): void { this.fareTahta = -1; }
  tahtBul(x: number, y: number): number {
    this.kamera.updateMatrixWorld(true); this.sahne.updateMatrixWorld(true);
    this.ray.setFromCamera(new THREE.Vector2(x * 2 - 1, -(y * 2 - 1)), this.kamera);
    const vurus = this.ray.intersectObjects(this.tahtlar.filter((t) => t.kok.visible).map((t) => t.kutu), false)[0];
    return vurus ? this.tahtlar.findIndex((t) => t.kutu === vurus.object) : -1;
  }

  /** `olcek`: tuvalin ekranda kaplayacağı büyüklüğün 1280×720'ye oranı (büyük ekranda bulanık/pikselli görünmesin diye çizim çözünürlüğü buna göre artar). */
  boyutla(w: number, h: number, olcek = 1): void {
    this.cizici.setPixelRatio(Math.min(3, Math.max(1, olcek * devicePixelRatio))); this.cizici.setSize(w, h, false);
    // Orijinal 4:3, dikey görüş açısı sabit: geniş pencerede yanlar daha çok görünür; 4:3'ten dar pencerede yatay açı korunur (sahne kırpılmaz)
    this.kamera.aspect = w / h;
    const yatay = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.ayar.fov) / 2) * (4 / 3));
    this.kamera.fov = w / h < 4 / 3 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(yatay / 2) / (w / h))) : this.ayar.fov;
    this.kamera.updateProjectionMatrix();
  }

  private kameraKur(): void {
    const [bx, by, bz] = this.ayar.bakis, [gx, gy, gz] = this.ayar.kamera;
    const dx = gx - bx, dz = gz - bz, c = Math.cos(this.aci), s = Math.sin(this.aci);
    // hafif salınım (orijinalde yok; "fotoğraf gibi" durmasın)
    const sx = Math.sin(this.t * 0.35) * 0.03, sy = Math.sin(this.t * 0.27 + 1) * 0.02;
    this.kamera.position.set(bx + dx * c + dz * s + sx, gy + sy, bz - dx * s + dz * c);
    this.kamera.lookAt(bx + sx * 0.4, by, bz);
  }

  /** Ekran gizlenince çizim döngüsü durur (gizli sahne GPU harcamasın); `baslat` yeniden sürdürür. */
  durdur(): void {
    cancelAnimationFrame(this.kare); this.kare = 0;
    // Yarım ya da bitmiş kalkış unutulur (Exit, oyuna giriş hatası): karakter yeniden oturur, salon aydınlanır. Yarım kalanın sözü bilerek çözülmez (oyuna girilmez).
    this.kalkis = null; this.tuval.style.opacity = '';
    for (const t of this.tahtlar) if (t.model?.aktifAd === 'sec_kalk') { t.model.oynat('sec_bos', false, 0); t.model.guncelle(0.001); }
  }

  baslat(): void {
    if (this.kare) return;
    let son = performance.now();
    const dongu = () => {
      const simdi = performance.now(), dt = Math.min(0.05, (simdi - son) / 1000); son = simdi; this.t += dt; // takılan karede animasyon sıçramasın
      const fark = this.hedefAci - this.aci;
      if (Math.abs(fark) > 1e-3) this.aci += Math.sign(fark) * Math.min(Math.abs(fark), DONUS_HIZI * dt); else this.aci = this.hedefAci;
      this.kameraKur();
      if (Math.abs(this.hedefAci - this.aci) <= 1e-3) this.onceki = -1;
      this.tahtlar.forEach((t, i) => {
        t.kok.visible = i === this.secili || i === this.onceki; // yalnız seçili tahttaki karakter görünür (geçişte önceki, kamera dönerken)
        const uzerinde = !this.kalkis && this.fareTahta === i;
        t.bakis = THREE.MathUtils.clamp(t.bakis + ((uzerinde || this.kalkis?.slot === i ? 1 : -1) * ISIK_ARTISI * dt) / this.ayar.ic, 0, 1);
        if (t.model && !this.kalkis && t.hazirlaniyor !== uzerinde) { t.hazirlaniyor = uzerinde; t.model.oynat(uzerinde ? 'sec_bekle' : 'sec_bos', false, 0.3); } // orijinal: ikisi de BİR KEZ oynar, son karede donar (AniCurSet bOnceAndFreeze)
        if (t.kok.visible) t.model?.guncelle(dt);
      });
      // seçili tahtın spot ışığı: fare üstündeyken (ve kalkarken) Theta büyüdükçe belirir
      const sec = this.tahtlar[this.secili], [konum, hedef] = this.ayar.spot[this.secili];
      this.isik.position.set(...konum); this.isik.target.position.set(...hedef);
      this.isik.penumbra = 1 - (sec.bakis * this.ayar.ic) / this.ayar.koni; this.isik.intensity = SPOT_GUCU * sec.bakis; // görünürlük değiştirilmez: ışık sayısı değişince gölgelendiriciler yeniden derlenir (kalkışta 50 ms takılma)
      if (this.kalkis) {
        const k = this.kalkis; k.gecen += dt;
        this.tuval.style.opacity = String(Math.max(0, 1 - k.gecen * KARARMA));
        if (k.gecen >= k.sure) { this.kalkis = null; this.cozuldu = true; k.bitti(); }
      }
      this.cizici.render(this.sahne, this.kamera);
      this.kare = requestAnimationFrame(dongu);
    };
    this.kare = requestAnimationFrame(dongu);
  }

  kapat(): void { this.durdur(); this.cizici.dispose(); this.tuval.remove(); }
  /** Sınama kancası: sahnenin son durumu. */
  durum(): { secili: number; aci: number; kalkis: boolean; bakis: number[]; irkler: number[]; klipler: string[]; cozuldu: boolean } {
    return { secili: this.secili, aci: this.aci, kalkis: !!this.kalkis, bakis: this.tahtlar.map((t) => t.bakis), irkler: this.tahtlar.map((t) => t.irk), klipler: this.tahtlar.map((t) => t.model?.aktifAd ?? ''), cozuldu: this.cozuldu };
  }
}
