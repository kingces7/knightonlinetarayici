// Canavar görüntüleri: seçili canavarın büyük önizlemesi (yüzü kameraya, bekleme "nefes" animasyonu, doğduğu bölgenin arka planı)
// ve listedeki küçük resimler (her model bir kez çizilir, sonuç bellekte kalır; ross'un harita düzenleyicideki yöntemi).
// Oyunun model yükleyicisi kullanılır. Arka planlar: donusturulmus/web/ganimet/bolge/<bölge>.jpg (client/scripts/ganimetArkaplan.mjs).
import * as THREE from 'three';
import { animBilgisiYukle, KarakterModeli, modelBirak } from '../dunya/karakter';

const BOY = 220, GORUS = 30;
const animBilgisi = animBilgisiYukle(); // model animasyon hızları (oyundaki gibi)

/** Işıklı sahne, kamera ve modelin konacağı eksen (model -z'ye bakar: π döndürünce yüzü kameraya gelir). */
function sahneKur() {
  const sahne = new THREE.Scene(), eksen = new THREE.Group(), gunes = new THREE.DirectionalLight(0xfff2dd, 1.8);
  gunes.position.set(2, 4, 4); eksen.rotation.y = Math.PI;
  sahne.add(eksen, new THREE.HemisphereLight(0xdfe8ff, 0x6b5a45, 1.8), gunes);
  return { sahne, eksen, kamera: new THREE.PerspectiveCamera(GORUS, 1, 0.05, 2000) };
}

async function modelYukle(no: number): Promise<KarakterModeli> {
  await animBilgisi;
  const model = await KarakterModeli.olustur(`/karakter/${no}.glb`);
  model.oynat('bekle');
  return model;
}

/** Modeli ortalar ve kamerayı önden görünen en/boyuna göre yerleştirir. */
function kadrajla(model: KarakterModeli, kamera: THREE.PerspectiveCamera, pay: number): void {
  model.guncelle(0); model.kok.updateMatrixWorld(true);
  const kutu = new THREE.Box3();
  model.kok.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) kutu.expandByObject(o, true); });
  if (kutu.isEmpty()) kutu.setFromCenterAndSize(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 2, 1));
  const orta = kutu.getCenter(new THREE.Vector3()), boyut = kutu.getSize(new THREE.Vector3());
  model.kok.position.set(-orta.x, 0, -orta.z);
  const uzak = (Math.max(boyut.x, boyut.y) / 2 / Math.tan(THREE.MathUtils.degToRad(GORUS / 2))) * pay + boyut.z / 2;
  kamera.position.set(0, orta.y + uzak * 0.12, uzak); kamera.lookAt(0, orta.y, 0);
}

/** Ekran kartı belleğini boşaltır (yükleyicinin önbelleği durur; yeniden çizilirse yeniden gönderilir). */
function bosalt(model: KarakterModeli): void {
  model.kok.removeFromParent();
  model.kok.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    if (m.isSkinnedMesh) m.skeleton.dispose();
    m.geometry.dispose();
    for (const mat of ([] as THREE.Material[]).concat(m.material)) { (mat as THREE.MeshStandardMaterial).map?.dispose(); mat.dispose(); }
  });
}

// ---- Büyük önizleme (tek çizici bütün canavarlar için yeniden kullanılır) ----
export class CanavarOnizleme {
  readonly kap = Object.assign(document.createElement('div'), { id: 'onizleme' });
  private readonly yazi = document.createElement('div');
  private cizici: THREE.WebGLRenderer | null = null;
  private readonly s = sahneKur();
  private model: KarakterModeli | null = null;
  private istenen: number | undefined | null = null; // null = henüz istenmedi
  private sira = 0;
  private son = performance.now();
  /** Ekranda görünen aile kartları. Aile aynı modeli paylaşır: ayrıca çizilmez, önizlemenin karesi kopyalanır (tek WebGL bağlamı). */
  private readonly gorunen = new Set<HTMLCanvasElement>();
  private readonly gozcu = new IntersectionObserver((girdiler) => {
    for (const g of girdiler) if (g.isIntersecting) this.gorunen.add(g.target as HTMLCanvasElement); else this.gorunen.delete(g.target as HTMLCanvasElement);
  });

  constructor() {
    this.kap.append(this.yazi);
    const kare = (an: number) => {
      requestAnimationFrame(kare);
      if (an - this.son < 30) return; // ~30 kare yeter; ekran kartı boşa çalışmasın
      const dt = Math.min((an - this.son) / 1000, 0.1); this.son = an;
      if (!this.model || !this.cizici || !this.kap.isConnected) return;
      this.model.guncelle(dt);
      this.cizici.render(this.s.sahne, this.s.kamera);
      for (const k of this.gorunen) { // render ile aynı görevde: çizim tamponu henüz silinmedi
        const c = k.getContext('2d')!;
        c.clearRect(0, 0, k.width, k.height);
        c.drawImage(this.cizici.domElement, 0, 0, k.width, k.height);
      }
    };
    requestAnimationFrame(kare);
  }

  /** Seçili canavarla aynı modeli gösterecek kart tuvalleri (önceki liste bırakılır). */
  kartlariAyarla(kartlar: HTMLCanvasElement[]): void {
    this.gozcu.disconnect();
    this.gorunen.clear();
    for (const k of kartlar) this.gozcu.observe(k);
  }

  /** no = model numarası (K_MONSTER.sPid; undefined = sunucu tarafı eski), bolge = en çok doğduğu bölge (0 = sahada yok). */
  async goster(no: number | undefined, bolge = 0): Promise<void> {
    this.kap.style.backgroundImage = bolge ? `url(/ganimet/bolge/${bolge}.jpg)` : '';
    this.kap.dataset.bolge = String(bolge);
    if (no === this.istenen) return;
    this.istenen = no;
    const sira = ++this.sira;
    delete this.kap.dataset.model;
    if (this.cizici) this.cizici.domElement.hidden = true;
    if (this.model) { bosalt(this.model); this.model = null; }
    if (no === undefined) { this.yazi.textContent = 'Görüntü için geliştirme sunucusu yeniden başlatılmalı'; return; }
    this.yazi.textContent = 'Yükleniyor…';
    try {
      const model = await modelYukle(no);
      if (sira !== this.sira) return; // bu arada başka canavar seçildi
      if (!this.cizici) {
        this.cizici = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
        this.cizici.setSize(BOY, BOY);
        this.kap.append(this.cizici.domElement);
      }
      kadrajla(model, this.s.kamera, 1.12);
      this.s.eksen.add(model.kok); this.model = model;
      this.cizici.domElement.hidden = false; this.yazi.textContent = ''; this.kap.dataset.model = String(no);
    } catch (e) {
      console.warn('Canavar modeli yüklenemedi', no, e);
      if (sira === this.sira) this.yazi.textContent = 'Bu canavarın 3B modeli yok';
    }
  }

  /** Tarayıcı testi için: ekran kartındaki geometri ve doku sayısı. */
  bellek(): { geometries: number; textures: number } | null { return this.cizici ? { ...this.cizici.info.memory } : null; }
}

// ---- Liste küçük resimleri ----
const resimler = new Map<number, Promise<string>>(); // model no → data URL ('' = çizilemedi); yalnız açık sayfanınkiler
let resimci: (ReturnType<typeof sahneKur> & { cizici: THREE.WebGLRenderer }) | null = null;
let kuyruk: Promise<unknown> = Promise.resolve();

async function resimCiz(no: number): Promise<string> {
  try {
    const model = await modelYukle(no);
    if (!resimci) {
      const cizici = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      cizici.setSize(128, 128);
      resimci = { cizici, ...sahneKur() };
    }
    kadrajla(model, resimci.kamera, 1.05);
    resimci.eksen.add(model.kok);
    resimci.cizici.render(resimci.sahne, resimci.kamera);
    const url = resimci.cizici.domElement.toDataURL('image/png');
    bosalt(model);
    return url;
  } catch { return ''; }
}

/** Modelin küçük resmi; her model bir kez, sırayla çizilir. */
export function kucukResim(no: number): Promise<string> {
  let p = resimler.get(no);
  if (!p) {
    p = kuyruk.then(() => (resimler.get(no) === p ? resimCiz(no) : '')); // sırası gelmeden sayfa değiştiyse çizilmez
    kuyruk = p;
    resimler.set(no, p);
  }
  return p;
}

/** Yalnız bu modellerin (listenin açık sayfası) resmi ve dosyası bellekte kalır. */
export function resimleriSinirla(modeller: ReadonlySet<number>): void {
  for (const no of resimler.keys()) if (!modeller.has(no)) { resimler.delete(no); modelBirak(`/karakter/${no}.glb`); }
}
