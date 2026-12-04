// Orijinal giriş ekranı sahnesi (GameProcLogIn.cpp): siyah zemin, ay ve baltalı canavar; giriş penceresinin ARKASINDA durur.
// Canavarın tek döngüsü bgm_login ile aynı uzunluktadır (bakınır, kükrer). Veriler: araclar/model/intro.ts -> /giris/intro/.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { girisMuzigiAni, girisMuzigiBaslat } from '../oyun/girisMuzigi';

type V3 = [number, number, number];
interface SahneVerisi {
  kamera: { goz: V3; hedef: V3; aci: number; yakin: number; uzak: number };
  ay: { x: number; y: number; en: number; boy: number };
  isiklar: { konum: V3; renk: V3; zayiflama: V3; acik: boolean }[];
  balta: { eklem: number };
  ses: { giris: string; secim: string };
}
const KOK = '/giris/intro';
const GENISLIK = 1024, YUKSEKLIK = 768;

export class GirisCanavari {
  readonly el = document.createElement('div');
  /** Karakter seçim ekranının parçası (orijinal: bgm_el_battle). */
  readonly secimMuzigi: string;
  private cizici = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  private sahne = new THREE.Scene();
  private kamera: THREE.PerspectiveCamera;
  private karistirici: THREE.AnimationMixer;
  private sure: number;
  private zaman = 0; private onceki = 0; private kare = 0;
  private girisMuzigi: string;

  /** Sahne dönüştürülmemişse (ya da yüklenemezse) null. */
  static async yukle(): Promise<GirisCanavari | null> {
    try {
      const v = (await (await fetch(`${KOK}/sahne.json`)).json()) as SahneVerisi;
      const y = new GLTFLoader();
      const [canavar, balta] = await Promise.all([y.loadAsync(`${KOK}/canavar.glb`), y.loadAsync(`${KOK}/balta.glb`)]);
      return new GirisCanavari(v, canavar, balta);
    } catch (e) { console.warn('Giriş sahnesi yüklenemedi (araclar: node model/intro.ts)', e); return null; }
  }

  private constructor(v: SahneVerisi, canavar: GLTF, balta: GLTF) {
    this.girisMuzigi = `${KOK}/${v.ses.giris}`; this.secimMuzigi = `${KOK}/${v.ses.secim}`;
    Object.assign(this.el.style, { position: 'absolute', left: '0', top: '0', width: `${GENISLIK}px`, height: `${YUKSEKLIK}px`, background: '#000', overflow: 'hidden', pointerEvents: 'none' });
    const ay = document.createElement('img'); ay.src = `${KOK}/ay.png`; ay.alt = '';
    Object.assign(ay.style, { position: 'absolute', left: `${v.ay.x}px`, top: `${v.ay.y}px`, width: `${v.ay.en}px`, height: `${v.ay.boy}px` });
    // Direct3D 9 gibi: doku ve ışık gama dönüşümü olmadan hesaplanır
    this.cizici.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.cizici.setPixelRatio(Math.min(2, devicePixelRatio * Math.max(1, Math.min(innerWidth / GENISLIK, innerHeight / YUKSEKLIK))));
    this.cizici.setSize(GENISLIK, YUKSEKLIK);
    Object.assign(this.cizici.domElement.style, { position: 'absolute', left: '0', top: '0' });
    this.el.append(ay, this.cizici.domElement);

    let kemik: THREE.Bone | undefined;
    canavar.scene.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) kemik ??= m.skeleton.bones[v.balta.eklem]; });
    kemik?.add(balta.scene);
    canavar.scene.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const e = m.material as THREE.MeshStandardMaterial;
      if (e.map) e.map.colorSpace = THREE.NoColorSpace;
      const yeni = new THREE.MeshLambertMaterial({ map: e.map, side: e.side, alphaTest: e.alphaTest, transparent: e.transparent });
      // D3D9 sabit işlev hattı: köşe ışığı 1'de kırpılır, sonra dokuyla çarpılır (sıcak ışık 2 kat güçlüdür)
      yeni.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb);'); };
      m.material = yeni; m.frustumCulled = false;
    });
    this.sahne.add(canavar.scene);
    // D3D nokta ışığı, yalnız sabit zayıflama: parlaklık = renk / att0 (π: three'nin Lambert bölmesini geri alır)
    for (const l of v.isiklar) {
      if (!l.acik) continue;
      const isik = new THREE.PointLight(new THREE.Color().setRGB(...l.renk), Math.PI / l.zayiflama[0], 0, 0);
      isik.position.set(...l.konum); this.sahne.add(isik);
    }
    this.kamera = new THREE.PerspectiveCamera(v.kamera.aci, GENISLIK / YUKSEKLIK, v.kamera.yakin, v.kamera.uzak);
    this.kamera.position.set(...v.kamera.goz); this.kamera.lookAt(...v.kamera.hedef);
    this.karistirici = new THREE.AnimationMixer(canavar.scene);
    this.sure = canavar.animations[0].duration;
    this.karistirici.clipAction(canavar.animations[0]).play();
    (globalThis as { keCanavar?: GirisCanavari }).keCanavar = this; // sınama kancası
  }

  /** Yalnız seçim müziğinin yolu (sahne indirilmeden): F5 otomatik girişte doğrudan seçim ekranı açılabilir. */
  static async secimMuzigiYolu(): Promise<string | undefined> {
    try { return `${KOK}/${((await (await fetch(`${KOK}/sahne.json`)).json()) as SahneVerisi).ses.secim}`; } catch { return undefined; }
  }

  /** Sahneyi gösterir, müziğini çalar. */
  baslat(): void {
    this.el.style.display = '';
    void girisMuzigiBaslat(this.girisMuzigi);
    if (!this.kare) { this.onceki = performance.now(); this.kare = requestAnimationFrame(this.ciz); }
  }
  durdur(): void { cancelAnimationFrame(this.kare); this.kare = 0; this.el.style.display = 'none'; }
  kapat(): void {
    this.durdur(); this.cizici.dispose(); this.cizici.forceContextLoss(); this.el.remove();
    const g = globalThis as { keCanavar?: GirisCanavari }; if (g.keCanavar === this) delete g.keCanavar; // kapanan sahne bellekte tutulmasın
  }

  private ciz = (an: number): void => {
    this.kare = requestAnimationFrame(this.ciz);
    // Müzik çalıyorsa animasyon ona bağlıdır (kükreme sesle aynı anda); tarayıcı sesi henüz engelliyorsa kendi saatiyle döner.
    this.zaman = girisMuzigiAni() ?? this.zaman + Math.max(0, Math.min(0.1, (an - this.onceki) / 1000));
    this.onceki = an;
    this.karistirici.setTime(this.zaman % this.sure);
    this.cizici.render(this.sahne, this.kamera);
  };
}
