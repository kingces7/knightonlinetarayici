// Düzenleyici için serbest uçan kamera: SAĞ FARE TUŞU BASILIYKEN fareyi sürükle = bakış, W/S ileri-geri, A/D yan, Q/E aşağı-yukarı, Shift hızlanır; tekerlek = hız.
import * as THREE from 'three';

export class UcanKamera {
  /** false iken (ör. araç sürüklenirken) kamera tuşlara ve fareye tepki vermez. */
  etkin = true;
  /** Temel hız (m/sn); tekerlekle değişir. Shift basılıyken HIZLANMA kat sayısı kadar artar. */
  hiz = 25;
  static readonly HIZLANMA = 4;
  private yatay = 0; private dikey = 0;
  private tuslar = new Set<string>();
  private bakiyor = false;
  private onceki = { x: 0, y: 0 };

  constructor(readonly kamera: THREE.PerspectiveCamera, private dom: HTMLElement) {
    kamera.rotation.order = 'YXZ';
    addEventListener('keydown', (e) => { if (!(e.target instanceof HTMLInputElement) && !e.ctrlKey && !e.metaKey) this.tuslar.add(e.code); });
    addEventListener('keyup', (e) => this.tuslar.delete(e.code));
    addEventListener('blur', () => this.tuslar.clear()); // Alt+Tab'ta takılı tuş kalmasın
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('pointerdown', (e) => { if (e.button === 2 && this.etkin) { this.bakiyor = true; this.onceki = { x: e.clientX, y: e.clientY }; dom.setPointerCapture(e.pointerId); } });
    dom.addEventListener('pointerup', (e) => { if (e.button === 2) { this.bakiyor = false; dom.releasePointerCapture(e.pointerId); } });
    dom.addEventListener('pointermove', (e) => {
      if (!this.bakiyor || !this.etkin) return;
      this.yatay -= (e.clientX - this.onceki.x) * 0.003; this.dikey = THREE.MathUtils.clamp(this.dikey - (e.clientY - this.onceki.y) * 0.003, -1.5, 1.5);
      this.onceki = { x: e.clientX, y: e.clientY }; this.donusUygula();
    });
    dom.addEventListener('wheel', (e) => { e.preventDefault(); this.hiz = THREE.MathUtils.clamp(this.hiz * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 2, 400); }, { passive: false });
  }

  private donusUygula(): void { this.kamera.rotation.set(this.dikey, this.yatay, 0); }

  /** `konum` noktasına `hedef`e bakacak şekilde yerleşir. */
  bak(konum: THREE.Vector3, hedef: THREE.Vector3): void {
    this.kamera.position.copy(konum);
    const d = hedef.clone().sub(konum);
    this.yatay = Math.atan2(-d.x, -d.z); this.dikey = Math.atan2(d.y, Math.hypot(d.x, d.z));
    this.donusUygula();
  }

  /** Bir kutuyu görecek kadar uzaktan ona bakar (F tuşu). */
  odakla(kutu: THREE.Box3): void {
    const merkez = kutu.getCenter(new THREE.Vector3()), r = Math.max(kutu.getSize(new THREE.Vector3()).length() / 2, 1);
    const yon = new THREE.Vector3(0, 0, -1).applyEuler(this.kamera.rotation);
    this.kamera.position.copy(merkez).addScaledVector(yon, -r * 2.5);
  }

  guncelle(dt: number): void {
    if (!this.etkin || !this.bakiyor) return; // uçuş yalnız sağ fare tuşu basılıyken; yoksa W/E/R araç kısayoludur (arayüz dinler)
    const t = this.tuslar;
    const ileri = (t.has('KeyW') ? 1 : 0) - (t.has('KeyS') ? 1 : 0), yan = (t.has('KeyD') ? 1 : 0) - (t.has('KeyA') ? 1 : 0), yuk = (t.has('KeyE') ? 1 : 0) - (t.has('KeyQ') ? 1 : 0);
    if (!ileri && !yan && !yuk) return;
    const h = this.hiz * (t.has('ShiftLeft') || t.has('ShiftRight') ? UcanKamera.HIZLANMA : 1) * dt;
    const bakis = new THREE.Vector3(0, 0, -1).applyEuler(this.kamera.rotation), sag = new THREE.Vector3(1, 0, 0).applyEuler(this.kamera.rotation);
    this.kamera.position.addScaledVector(bakis, ileri * h).addScaledVector(sag, yan * h).addScaledVector(THREE.Object3D.DEFAULT_UP, yuk * h);
  }
}
