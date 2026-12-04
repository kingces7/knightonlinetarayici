// Karakter seçim sahnesi: oyunun kendi 3B odası (taht odası, ChrSelect/ka_* ve el_*; client/scripts/girisSahnesiCevir.ts ile glb'ye çevrilir) ve üç tahtta oturan karakter.
// Yerleşim ve davranış orijinal GameProcCharacterSelect.cpp'den: kamera göz/bakış/FOV, üç karakter konumu ve dönüşü, ◀ ▶ ile kameranın bakış noktası çevresinde dönmesi (karakterler yerinde kalır),
// seçilen karakterin "selected" animasyonu (tahttan kalkış) ve sonra oyuna giriş. Karakterler `araclar/model/giris.ts` ile üretilen /giris/irk<ırk>.glb (seçim iskeleti + pre_select/selected klipleri).
// Orijinalde olmayanlar (istek): fare tahtın/karakterin üzerine gelince karakter kafasını kameraya çevirir; kamera hafifçe salınır.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KarakterModeli } from '../dunya/karakter';

type V3 = [number, number, number];
/**
 * Orijinal değerler (Direct3D sol-el koordinatları; burada z işareti çevrilmiştir): `kamera`/`bakis` göz ve bakış noktası, `fov` dikey derece (0.96 rad), `tahtlar` = ortadaki, soldaki (+x), sağdaki (-x) karakterin konumu ve dönüşü (derece),
 * `sol`/`sag` = kameranın sola/sağa bakarken bakış noktası çevresinde döneceği açı (orijinal eşikleri: Karus sol dot<0.75, sağ 0.77; El Morad 0.74, 0.73).
 */
export const SAHNE_AYAR = {
  ka: { kamera: [0, 0.9, -6.8] as V3, bakis: [0, -0.8, 0] as V3, fov: 55, tahtlar: [[0, -1.0, -3.5, 0], [1.86, -1.16, -2.1, 42], [-1.9, -1.16, -2.1, -42]] as [number, number, number, number][], sol: Math.acos(0.75), sag: Math.acos(0.77) },
  el: { kamera: [0, 0.3, -7.0] as V3, bakis: [0, -0.4, 0] as V3, fov: 55, tahtlar: [[0, -1.2, -2.74, 0], [1.86, -1.2, -2.0, 42], [-1.9, -1.2, -2.0, -46]] as [number, number, number, number][], sol: Math.acos(0.74), sag: Math.acos(0.73) },
};
/** Yan tahtlara dönerken kameranın ek yüksekliği: tahtın önündeki dikenler/kaideler ayakları örtmesin. */
const YAN_YUKSEKLIK = 0.4;
const DONUS_HIZI = 1.2; // rad/sn (orijinal: RotateLeft/Right, s_fSecPerFrm*1.2)

/** Tahttaki karakter: ırk (model) ve giydiği eşyaların görünüm kaynakları (yuva → kaynak; 0 = çıplak). */
export interface TahtaKarakteri { irk: number; grup: string; kaynaklar: Record<string, number> }
/** Sınıf numarasından seçim modeli sınıf grubu (orijinal AddChr: savaşçı/hırsız/büyücü/rahip gruplarının joint dosyaları farklıdır): w 1,5,6; r 2,7,8; m 3,9,10; p 4,11,12 (sınıf no % 100). */
export const sinifGrubu = (sinif: number): string => { const k = sinif % 100; return [2, 7, 8].includes(k) ? 'r' : [3, 9, 10].includes(k) ? 'm' : [4, 11, 12].includes(k) ? 'p' : 'w'; };
interface Tahta { kok: THREE.Group; kutu: THREE.Mesh; model: KarakterModeli | null; irk: number; anahtar: string; imza: string; bakis: number; taban: Map<THREE.Object3D, THREE.Quaternion> | null; yukleme: number; bekliyor: boolean; son: TahtaKarakteri | null; }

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
  private isik = new THREE.SpotLight(0xffe6bf, 0, 0, 0.26, 0.85, 1.2);

  constructor(ulus: 'ka' | 'el') {
    this.ulus = ulus; this.ayar = SAHNE_AYAR[ulus];
    this.cizici = new THREE.WebGLRenderer({ canvas: this.tuval, antialias: true });
    this.cizici.setClearColor(0x000000, 1);
    this.sahne.background = new THREE.Color(0x000000);
    this.sahne.fog = new THREE.Fog(0x050505, 14, 40);
    this.sahne.add(new THREE.HemisphereLight(0x9aa4b4, 0x2a2420, 0.85));
    const ana = new THREE.DirectionalLight(0xffe2b8, 1.15); ana.position.set(0, 6, 8); this.sahne.add(ana);
    this.sahne.add(this.oda);
    this.isik.visible = false; this.sahne.add(this.isik, this.isik.target); // fare karakterin üstüne gelince yanan ışık
    this.kamera.fov = this.ayar.fov;
    for (const [x, y, z, derece] of this.ayar.tahtlar) {
      const kok = new THREE.Group(); kok.position.set(x, y, z); kok.rotation.y = THREE.MathUtils.degToRad(derece); // model -z'ye bakar (kamera -z tarafında)
      const kutu = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.3, 1.8), new THREE.MeshBasicMaterial({ visible: false })); kutu.position.set(0, 0.95, 0); kok.add(kutu); // fare için tahta + karakter bölgesi (görünmez)
      this.sahne.add(kok); this.tahtlar.push({ kok, kutu, model: null, irk: 0, anahtar: '', imza: '', bakis: 0, taban: null, yukleme: 0, bekliyor: false, son: null });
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
    t.irk = irk; t.anahtar = anahtar; t.imza = imza; t.taban = null; const sira = ++t.yukleme; t.bekliyor = true;
    if (t.model) { t.kok.remove(t.model.kok); t.model = null; }
    if (!g) return;
    let m: KarakterModeli;
    try { m = await KarakterModeli.olustur(`/giris/irk${irk}_${g.grup}.glb`); } catch (e) { if (t.yukleme === sira) t.bekliyor = false; console.warn('Seçim modeli yüklenemedi', irk, e); return; }
    if (t.yukleme !== sira) return; // bu arada başka karakter kondu
    t.bekliyor = false;
    t.kok.add(m.kok); t.model = m; this.keskinlestir(m.kok);
    m.giyimUygula(irk, (t.son ?? g).kaynaklar); // oyundaki kıyafetler
    m.oynat('sec_bekle', true, 0); m.guncelle(0.001); // oturma pozu: sabit (animasyon yok); poz bir kez uygulanır
    t.taban = new Map(); for (const ad of POZ_KEMIKLERI) { const k = m.kok.getObjectByName(ad); if (k) t.taban.set(k, k.quaternion.clone()); }
  }

  /** Seçili tahta geçer (kamera bakış noktası çevresinde döner). 0 orta, 1 sol, 2 sağ. */
  tahtaGit(i: number): void {
    if (this.kalkis) return;
    if (i !== this.secili) this.onceki = this.secili;
    this.secili = i; this.hedefAci = i === 1 ? -this.ayar.sol : i === 2 ? this.ayar.sag : 0;
  }
  get seciliTahta(): number { return this.secili; }

  /** Seçili karakter tahttan kalkar ("selected" animasyonu); bitince çözülür. Boş tahtta hemen çözülür. */
  kalkVeGir(): Promise<void> {
    const m = this.tahtlar[this.secili]?.model; if (!m || this.kalkis) return Promise.resolve();
    const sure = Math.min(m.oynat('sec_kalk', false, 0.35), 4.5);
    return new Promise((coz) => { this.kalkis = { slot: this.secili, sure: Math.max(1.2, sure), gecen: 0, bitti: coz }; });
  }

  /** Fare konumu (tuvale göre 0-1): hangi tahtın üstünde (yoksa -1); o tahtın karakteri kafasını kameraya çevirir. */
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
    // 16:9'dan geniş pencerede dikey görüş açısı sabit (yanlar daha çok görünür); dar pencerede yatay açı 16:9'unkine eşit tutulur (sahne kırpılmaz)
    this.kamera.aspect = w / h;
    const dar = w / h < 16 / 9, yatay = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.ayar.fov) / 2) * (16 / 9));
    this.kamera.fov = dar ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(yatay / 2) / (w / h))) : this.ayar.fov;
    this.kamera.updateProjectionMatrix();
  }

  /** Kameranın (salınımsız) konumu: göz noktasının bakış noktası çevresinde `aci` kadar döndürülmüşü. */
  private kameraKonumu(aci: number): THREE.Vector3 {
    const [bx, , bz] = this.ayar.bakis, [gx, gy, gz] = this.ayar.kamera, dx = gx - bx, dz = gz - bz;
    return new THREE.Vector3(bx + dx * Math.cos(aci) + dz * Math.sin(aci), gy + YAN_YUKSEKLIK * Math.min(1, Math.abs(aci) / 0.72), bz - dx * Math.sin(aci) + dz * Math.cos(aci));
  }

  private kameraKur(): void {
    const [bx, by, bz] = this.ayar.bakis, [gx, gy, gz] = this.ayar.kamera;
    const dx = gx - bx, dz = gz - bz, c = Math.cos(this.aci), s = Math.sin(this.aci);
    // hafif salınım (orijinalde yok; "fotoğraf gibi" durmasın)
    const sx = Math.sin(this.t * 0.35) * 0.05, sy = Math.sin(this.t * 0.27 + 1) * 0.03;
    this.kamera.position.set(bx + dx * c + dz * s + sx, gy + YAN_YUKSEKLIK * Math.min(1, Math.abs(this.aci) / 0.72) + sy, bz - dx * s + dz * c);
    this.kamera.lookAt(bx + sx * 0.4, by, bz);
  }

  /**
   * Fare karakterin üstündeyken (bakis 0-1) sade bir "hazırlanma" hareketi: gövde hafifçe öne eğilir, baş ve boyun kaldırılıp kameraya çevrilir.
   * Oturma pozu sabittir (animasyon yok): kemiklerin taban dönüşleri saklanır, her karede taban + ek dönüş yazılır.
   */
  private bakisUygula(t: Tahta): void {
    const m = t.model; if (!m || !t.taban) return;
    const e = t.bakis, dunya = new THREE.Vector3();
    const bas = m.kok.getObjectByName('Head'); if (!bas) return;
    bas.getWorldPosition(dunya);
    const yerel = t.kok.worldToLocal(this.kamera.position.clone().setY(dunya.y));
    const yaw = THREE.MathUtils.clamp(Math.atan2(-yerel.x, -yerel.z), -0.6, 0.6);
    const x = new THREE.Vector3(1, 0, 0), y = new THREE.Vector3(0, 1, 0);
    const ek: Record<string, THREE.Quaternion> = {
      Chest: new THREE.Quaternion().setFromAxisAngle(x, GOVDE_EGIL * e),
      Neck: new THREE.Quaternion().setFromAxisAngle(x, BAS_KALDIR * 0.4 * e).multiply(new THREE.Quaternion().setFromAxisAngle(y, yaw * e * 0.4)),
      Head: new THREE.Quaternion().setFromAxisAngle(x, BAS_KALDIR * e).multiply(new THREE.Quaternion().setFromAxisAngle(y, yaw * e * 0.6)),
    };
    for (const [k, q0] of t.taban) k.quaternion.copy(q0).multiply(ek[k.name] ?? new THREE.Quaternion());
  }

  /** Ekran gizlenince çizim döngüsü durur (gizli sahne GPU harcamasın); `baslat` yeniden sürdürür. */
  durdur(): void { cancelAnimationFrame(this.kare); this.kare = 0; }

  baslat(): void {
    if (this.kare) return;
    let son = performance.now();
    const dongu = () => {
      const simdi = performance.now(), dt = Math.min(0.1, (simdi - son) / 1000); son = simdi; this.t += dt;
      const fark = this.hedefAci - this.aci;
      if (Math.abs(fark) > 1e-3) this.aci += Math.sign(fark) * Math.min(Math.abs(fark), DONUS_HIZI * dt); else this.aci = this.hedefAci;
      this.kameraKur();
      const donuyor = Math.abs(this.hedefAci - this.aci) > 1e-3; if (!donuyor) this.onceki = -1;
      this.tahtlar.forEach((t, i) => {
        t.kok.visible = i === this.secili || i === this.onceki; // yalnız seçili tahttaki karakter görünür (geçişte önceki, kamera dönerken)
        if (i === this.secili && !this.kalkis) { // karakter, kameranın varacağı yere (ekrana) bakacak şekilde oturur
          const ka = this.kameraKonumu(this.hedefAci), p = t.kok.position, hedefYaw = Math.atan2(-(ka.x - p.x), -(ka.z - p.z));
          let d = hedefYaw - t.kok.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); t.kok.rotation.y += d * Math.min(1, dt * 4);
        }
        const hedef = this.kalkis ? 0 : this.fareTahta === i ? 1 : 0; // boş tahtta da ışık yanar
        t.bakis += (hedef - t.bakis) * Math.min(1, dt * 4);
        if (this.kalkis?.slot === i) t.model?.guncelle(dt); // yalnız kalkış animasyonu oynar; oturan karakter sabit
        else this.bakisUygula(t);
      });
      // fare karakterin üstündeyken karaktere ışık vurur
      const sec = this.tahtlar[this.secili];
      if (sec) {
        const p = sec.kok.position; this.isik.position.set(p.x + 1.2, p.y + 3.2, p.z - 3.2); this.isik.target.position.set(p.x, p.y + 1.0, p.z);
        this.isik.intensity = ISIK_GUCU * (this.kalkis ? 0 : sec.bakis); this.isik.visible = this.isik.intensity > 0.01;
      }
      if (this.kalkis) {
        const k = this.kalkis; k.gecen += dt;
        const kalan = k.sure - k.gecen, solma = Math.min(1, Math.max(0, kalan / 0.9)); // son 0.9 sn kararma (orijinal FadeOutProcess)
        this.tuval.style.opacity = String(0.1 + 0.9 * solma);
        if (kalan <= 0) { this.kalkis = null; this.cozuldu = true; k.bitti(); }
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
/** Oturan karakterin sabit kalan kemikleri (hover hareketi bunlara ek dönüş yazar). */
const POZ_KEMIKLERI = ['Chest', 'Neck', 'Head'];
const GOVDE_EGIL = 0.12; // rad: hover'da gövdenin öne eğilmesi (yön gözle doğrulanır)
const ISIK_GUCU = 30; // hover ışığı (spot, candela)
/** Kafa kaldırma açısı (rad, baş kemiğinin yerel X ekseni; yön deneme ile doğrulanır). */
const BAS_KALDIR = -0.5;
