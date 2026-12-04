// Envanter penceresindeki karakter alanı (area_char): oyuncu modelinin animasyonlu (bekleme) önizlemesi.
// Ayrı küçük bir WebGL çizicisi kullanır; yalnızca envanter açıkken çizilir. Sürükleyerek döndürülebilir.
import * as THREE from 'three';
import { KarakterModeli } from '../dunya/karakter';
import { elSilahiTipi, modeldenIrk, solSilahTipi } from '../oyun/veri';

export class KarakterOnizleme {
  private cizici: THREE.WebGLRenderer;
  private sahne = new THREE.Scene();
  private kamera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  private model: KarakterModeli | null = null;
  private donus = Math.PI; // model -z'ye baktığı için kameraya çevrilir
  private surukleniyor = false;
  private envanter = false;
  private readonly oran: number;

  // varsayılan boy: kabın (envanterde UIF `area_char` kutusunun) boyu
  constructor(private kap: HTMLElement, public modelNo: number, genislik = parseFloat(kap.style.width) || 170, yukseklik = parseFloat(kap.style.height) || 257) {
    this.oran = genislik / yukseklik;
    this.cizici = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.cizici.setSize(genislik, yukseklik);
    this.cizici.setClearColor(0x000000, 0);
    const tuval = this.cizici.domElement;
    Object.assign(tuval.style, { position: 'absolute', left: '0', top: '0', width: `${genislik}px`, height: `${yukseklik}px`, cursor: 'grab' });
    kap.appendChild(tuval);
    this.kamera = new THREE.PerspectiveCamera(30, genislik / yukseklik, 0.1, 50);
    this.kamera.position.set(0, 1.05, 4.3);
    this.kamera.lookAt(0, 0.95, 0);
    this.sahne.add(new THREE.HemisphereLight(0xdfe8ff, 0x6b5a45, 1.8));
    const gunes = new THREE.DirectionalLight(0xfff2dd, 1.8); gunes.position.set(2, 4, 4); this.sahne.add(gunes);
    let sonX = 0;
    tuval.addEventListener('pointerdown', (e) => { this.surukleniyor = true; sonX = e.clientX; tuval.setPointerCapture(e.pointerId); tuval.style.cursor = 'grabbing'; });
    tuval.addEventListener('pointermove', (e) => { if (this.surukleniyor) { this.donus += (e.clientX - sonX) * 0.012; sonX = e.clientX; } });
    const birak = () => { this.surukleniyor = false; tuval.style.cursor = 'grab'; };
    tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak);
  }

  private yuruSure = 0; private yuruGecen = 0; private yuruBitti: (() => void) | null = null;
  /** Karakter kameraya doğru yürür (seçim ekranında Start): yürüme animasyonu + ileri hareket; bitince çözülür. */
  yuruBaslat(sureMs = 1700): Promise<void> {
    this.donus = Math.PI; this.model?.oynat('yuru', true, 0.15);
    this.yuruSure = sureMs / 1000; this.yuruGecen = 0;
    return new Promise((coz) => { this.yuruBitti = coz; });
  }

  /** Envanter kadrajı (orijinal PlayerBase::RenderChrInRect): düz (ortografik) kamera, görünen yükseklik = karakter boyu + 20 cm, 10 m önden 2 m yukarıdan, model 18° dönük. Kutudan taşan silah kırpılır. */
  envanterKadraji(): this {
    this.envanter = true; this.donus = Math.PI - THREE.MathUtils.degToRad(18);
    this.kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
    return this;
  }
  /** Görünen alanı yüklenen modelin boyuna göre ayarlar (silah/pelerin boya sayılmaz). */
  private boyaGoreAyarla(): void {
    const k = this.kamera; if (!this.model || !(k instanceof THREE.OrthographicCamera)) return;
    this.model.guncelle(0); this.model.kok.updateMatrixWorld(true);
    const kutu = new THREE.Box3();
    this.model.kok.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh && o.visible) kutu.expandByObject(o, true); });
    const h = (kutu.isEmpty() ? 1.9 : kutu.max.y) + 0.2, w = h * this.oran;
    k.left = -w / 2; k.right = w / 2; k.top = h / 2; k.bottom = -h / 2; k.updateProjectionMatrix();
    k.position.set(0, h / 2 + 2, 10); k.lookAt(0, h / 2, 0);
  }

  /** Kamerayı geri çeker/yükseltir (uzun modeller, ör. Karus ırkları, sığsın diye). */
  kameraAyarla(uzaklik: number, bakisY: number): void { this.kamera.position.set(0, bakisY + 0.1, uzaklik); this.kamera.lookAt(0, bakisY, 0); }

  /** Önizlenen modeli değiştirir (karakter oluşturma ekranında ırk seçilince). */
  async modelDegistir(modelNo: number): Promise<void> {
    if (this.model) { this.sahne.remove(this.model.kok); this.model = null; }
    this.modelNo = modelNo; await this.baslat();
  }
  /** Modeli verilen açı (rad) kadar döndürür (oluşturma ekranındaki ok düğmeleri). */
  donusEkle(rad: number): void { this.donus += rad; }
  /** Çizici kaynaklarını bırakır ve tuvali kaldırır. */
  kapat(): void { this.cizici.dispose(); this.cizici.domElement.remove(); }

  async baslat(): Promise<void> {
    try {
      this.model = await KarakterModeli.olustur(`/karakter/${this.modelNo}.glb`);
      this.model.oynat('bekle');
      this.sahne.add(this.model.kok);
      if (this.envanter) this.boyaGoreAyarla();
    } catch (e) { console.warn('Karakter önizlemesi yüklenemedi', e); }
  }

  /** Her kare (envanter açıkken) çağrılır; silah/kalkan numaraları verilirse ele takılır. */
  ciz(dt: number, silah = 0, kalkan = 0, ekipman: ({ no: number } | null)[] = []): void {
    if (!this.model) return;
    this.model.giyimAyarla(ekipman, modeldenIrk(this.modelNo));
    this.model.silahAyarla(elSilahiTipi(ekipman as { tip?: number }[]), solSilahTipi(ekipman as { tip?: number }[]), (ekipman[6] as { agirlik?: number } | null)?.agirlik ?? 0);
    void this.model.plugTak('sag', silah); void this.model.plugTak('sol', kalkan);
    this.model.guncelle(dt);
    if (this.yuruSure > 0) { // kameraya doğru yürüyüş
      this.yuruGecen += dt; const o = Math.min(1, this.yuruGecen / this.yuruSure);
      this.model.kok.position.z = o * 1.7;
      if (o >= 1) { this.yuruSure = 0; this.yuruBitti?.(); this.yuruBitti = null; }
    }
    this.model.kok.rotation.y = this.donus;
    this.cizici.render(this.sahne, this.kamera);
  }
}
