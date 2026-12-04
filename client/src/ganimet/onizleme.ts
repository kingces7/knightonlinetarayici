// Seçili canavarın küçük 3B önizlemesi: oyunun model yükleyicisi ve bekleme (nefes) animasyonu, yavaşça döner.
// Tek çizici bütün canavarlar için yeniden kullanılır (tarayıcı sınırlı sayıda WebGL bağlamı açar).
import * as THREE from 'three';
import { animBilgisiYukle, KarakterModeli } from '../dunya/karakter';

const BOY = 220, GORUS = 30, ACI = Math.PI - 0.6; // model -z'ye bakar: π kameraya çevirir, 0,6 rad 3/4 açı

export class CanavarOnizleme {
  readonly kap = Object.assign(document.createElement('div'), { id: 'onizleme' });
  private readonly yazi = document.createElement('div');
  private cizici: THREE.WebGLRenderer | null = null;
  private readonly sahne = new THREE.Scene();
  private readonly kamera = new THREE.PerspectiveCamera(GORUS, 1, 0.05, 1000);
  private model: KarakterModeli | null = null;
  private readonly eksen = new THREE.Group(); // model kendi ortasının etrafında döner
  private istenen: number | undefined | null = null; // null = henüz istenmedi
  private sira = 0;
  private son = performance.now();
  private readonly animBilgisi = animBilgisiYukle(); // model animasyon hızları (oyundaki gibi)

  constructor() {
    this.kap.append(this.yazi);
    this.sahne.add(this.eksen, new THREE.HemisphereLight(0xdfe8ff, 0x6b5a45, 1.8));
    const gunes = new THREE.DirectionalLight(0xfff2dd, 1.8); gunes.position.set(2, 4, 4); this.sahne.add(gunes);
    const kare = (an: number) => {
      requestAnimationFrame(kare);
      const dt = Math.min((an - this.son) / 1000, 0.1); this.son = an;
      if (!this.model || !this.cizici || !this.kap.isConnected) return;
      this.model.guncelle(dt); this.eksen.rotation.y += dt * 0.5;
      this.cizici.render(this.sahne, this.kamera);
    };
    requestAnimationFrame(kare);
  }

  /** no = canavarın model numarası (K_MONSTER.sPid); undefined = sunucu tarafı eski. */
  async goster(no: number | undefined): Promise<void> {
    if (no === this.istenen) return;
    this.istenen = no;
    const sira = ++this.sira;
    this.birak();
    if (no === undefined) { this.yazi.textContent = 'Görüntü için geliştirme sunucusu yeniden başlatılmalı'; return; }
    this.yazi.textContent = 'Yükleniyor…';
    try {
      await this.animBilgisi;
      const model = await KarakterModeli.olustur(`/karakter/${no}.glb`);
      if (sira !== this.sira) return; // bu arada başka canavar seçildi
      if (!this.cizici) {
        this.cizici = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
        this.cizici.setSize(BOY, BOY);
        this.kap.append(this.cizici.domElement);
      }
      model.oynat('bekle');
      this.kadrajla(model);
      this.eksen.rotation.y = ACI; this.eksen.add(model.kok); this.model = model;
      this.cizici.domElement.hidden = false; this.yazi.textContent = ''; this.kap.dataset.model = String(no);
    } catch (e) {
      console.warn('Canavar modeli yüklenemedi', no, e);
      if (sira === this.sira) this.yazi.textContent = 'Bu canavarın 3B modeli yok';
    }
  }

  /** Modeli ortalar ve kamerayı boyuna göre yerleştirir; dönerken taşmasın diye yatayda taban dikdörtgeninin dış çemberi kullanılır. */
  private kadrajla(model: KarakterModeli): void {
    model.guncelle(0); model.kok.updateMatrixWorld(true);
    const kutu = new THREE.Box3();
    model.kok.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) kutu.expandByObject(o, true); });
    if (kutu.isEmpty()) kutu.setFromCenterAndSize(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 2, 1));
    const orta = kutu.getCenter(new THREE.Vector3()), boyut = kutu.getSize(new THREE.Vector3());
    model.kok.position.set(-orta.x, 0, -orta.z);
    const yaricap = Math.hypot(boyut.x, boyut.z) / 2;
    const uzak = (Math.max(boyut.y / 2, yaricap) / Math.tan(THREE.MathUtils.degToRad(GORUS / 2))) * 1.05 + yaricap * 0.5;
    this.kamera.position.set(0, orta.y + uzak * 0.18, uzak); this.kamera.lookAt(0, orta.y, 0);
  }

  /** Eski canavarın ekran kartı belleğini boşaltır (yükleyicinin önbelleği durur; yeniden seçilirse yeniden gönderilir). */
  private birak(): void {
    delete this.kap.dataset.model;
    if (this.cizici) this.cizici.domElement.hidden = true;
    if (!this.model) return;
    this.eksen.remove(this.model.kok);
    this.model.kok.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
      if (m.isSkinnedMesh) m.skeleton.dispose();
      m.geometry.dispose();
      for (const mat of ([] as THREE.Material[]).concat(m.material)) { (mat as THREE.MeshStandardMaterial).map?.dispose(); mat.dispose(); }
    });
    this.model = null;
  }

  /** Tarayıcı testi için: ekran kartındaki geometri ve doku sayısı. */
  bellek(): { geometries: number; textures: number } | null { return this.cizici ? { ...this.cizici.info.memory } : null; }
}
