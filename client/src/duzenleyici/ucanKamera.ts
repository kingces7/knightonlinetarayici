// Düzenleyici için serbest uçan kamera: W/S ileri-geri, A/D yan, Q/E aşağı-yukarı, Shift hızlı (HER ZAMAN; yalnız bir kutuya yazılırken değil);
// SAĞ FARE TUŞU BASILIYKEN sürükle = bakış (fare kilitlenir, pencereden çıkmaz; tuş bırakılınca ya da Esc ile çözülür); tekerlek = imlecin gösterdiği noktaya yaklaş/uzaklaş. Araç kısayollarını (1-4, Delete, Ctrl+…) arayüz dinler.
import * as THREE from 'three';

/** Klavye bir yazı alanına mı gidiyor (sayı/arama kutusu, liste)? Kaydırıcı ve onay kutusu odaktayken kamera çalışır. */
const yaziAlani = (h: EventTarget | null): boolean => h instanceof HTMLTextAreaElement || h instanceof HTMLSelectElement || (h instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'button'].includes(h.type));

export class UcanKamera {
  /** false iken (ör. araç sürüklenirken) kamera tuşlara ve fareye tepki vermez. */
  etkin = true;
  /** Temel hız (m/sn); paneldeki kaydırıcıyla değişir. Shift basılıyken HIZLANMA kat sayısı kadar artar. */
  hiz = 25;
  static readonly HIZLANMA = 4;
  /** Ekran noktasının (-1..1) altındaki yere uzaklık (tekerlek yakınlaştırması için; çekirdek atar); yer yoksa null. */
  hedefUzakligi?: (ekran: THREE.Vector2) => number | null;
  private yatay = 0; private dikey = 0;
  private tuslar = new Set<string>();
  private bakiyor = false;
  private onceki = { x: 0, y: 0 };
  private readonly isin = new THREE.Raycaster();

  constructor(readonly kamera: THREE.PerspectiveCamera, private dom: HTMLElement) {
    kamera.rotation.order = 'YXZ';
    addEventListener('keydown', (e) => { if (!yaziAlani(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) this.tuslar.add(e.code); });
    addEventListener('keyup', (e) => this.tuslar.delete(e.code));
    // Odak giderse keyup/pointerup gelmeyebilir: basılı tuşlar ve bakış sıfırlanır (Alt+Tab, sekme değiştirme, tarayıcı menüsü).
    addEventListener('blur', () => this.sifirla());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.sifirla(); });
    addEventListener('contextmenu', (e) => { if (!e.defaultPrevented) this.sifirla(); }); // tuvaldeki sağ tık aşağıda engellenir; gerçek bir menü açılırsa keyup'ı o yutar
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === dom) { if (!this.bakiyor) document.exitPointerLock(); } // tuş, kilit gelmeden bırakıldı
      else if (this.bakiyor) this.sifirla(); // kilidi biz değil tarayıcı çözdü (Esc, Alt+Tab)
    });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('pointerdown', (e) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); // sahneye tıklayınca odak kutudan kalkar: W/A/S/D yazıya gitmez
      if (e.button === 2 && this.etkin) { this.bakiyor = true; this.onceki = { x: e.clientX, y: e.clientY }; dom.setPointerCapture(e.pointerId); }
    });
    // Kilit, pointerdown'da değil mousedown'da istenir: yoksa aynı basışta TransformControls'ün setPointerCapture çağrısı hata fırlatır.
    dom.addEventListener('mousedown', (e) => { if (e.button === 2 && this.bakiyor) Promise.resolve(dom.requestPointerLock?.()).catch(() => {}); }); // verilmezse (ör. Esc'ten hemen sonra) kilitsiz bakış sürer
    dom.addEventListener('pointerup', (e) => { if (e.button === 2) this.bakisBitir(); });
    dom.addEventListener('pointermove', (e) => {
      if (!this.bakiyor) return;
      if (!(e.buttons & 2)) { this.bakisBitir(); return; } // sağ tuş pencere dışında (ya da sol tuş basılıyken) bırakılmış
      if (!this.etkin) return;
      const kilitli = document.pointerLockElement === dom; // kilitliyken clientX/Y donar, hareket movementX/Y ile gelir
      const dx = kilitli ? e.movementX : e.clientX - this.onceki.x, dy = kilitli ? e.movementY : e.clientY - this.onceki.y;
      this.yatay -= dx * 0.003; this.dikey = THREE.MathUtils.clamp(this.dikey - dy * 0.003, -1.5, 1.5);
      this.onceki = { x: e.clientX, y: e.clientY }; this.donusUygula();
    });
    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!this.etkin) return;
      const r = dom.getBoundingClientRect(), ekran = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.yakinlas(ekran, -e.deltaY * (e.deltaMode === 1 ? 33 : 1) / 100); // fare tekerleğinde bir çentik = 1
    }, { passive: false });
  }

  /** `centik` > 0 yaklaşır, < 0 uzaklaşır: ekran noktasının gösterdiği yöne, oradaki yere uzaklığın ~%15'i kadar (yere yaklaştıkça yavaşlar). */
  yakinlas(ekran: THREE.Vector2, centik: number): void {
    this.kamera.updateMatrixWorld();
    this.isin.setFromCamera(ekran, this.kamera);
    const uzaklik = THREE.MathUtils.clamp(this.hedefUzakligi?.(ekran) ?? 60, 4, 600);
    this.kamera.position.addScaledVector(this.isin.ray.direction, uzaklik * (1 - Math.pow(0.85, THREE.MathUtils.clamp(centik, -3, 3))));
  }

  private bakisBitir(): void {
    this.bakiyor = false;
    if (document.pointerLockElement === this.dom) document.exitPointerLock();
  }

  private sifirla(): void { this.tuslar.clear(); this.bakisBitir(); }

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
    const merkez = kutu.getCenter(new THREE.Vector3()), r = Math.max(kutu.getSize(new THREE.Vector3()).length() / 2, 5); // küçük öğede (NPC) çevresi de görünsün
    const yon = new THREE.Vector3(0, 0, -1).applyEuler(this.kamera.rotation);
    this.kamera.position.copy(merkez).addScaledVector(yon, -r * 2.5);
  }

  guncelle(dt: number): void {
    if (!this.etkin) return;
    const t = this.tuslar;
    const ileri = (t.has('KeyW') ? 1 : 0) - (t.has('KeyS') ? 1 : 0), yan = (t.has('KeyD') ? 1 : 0) - (t.has('KeyA') ? 1 : 0), yuk = (t.has('KeyE') ? 1 : 0) - (t.has('KeyQ') ? 1 : 0);
    if (!ileri && !yan && !yuk) return;
    const h = this.hiz * (t.has('ShiftLeft') || t.has('ShiftRight') ? UcanKamera.HIZLANMA : 1) * dt;
    const bakis = new THREE.Vector3(0, 0, -1).applyEuler(this.kamera.rotation), sag = new THREE.Vector3(1, 0, 0).applyEuler(this.kamera.rotation);
    this.kamera.position.addScaledVector(bakis, ileri * h).addScaledVector(sag, yan * h).addScaledVector(THREE.Object3D.DEFAULT_UP, yuk * h);
  }
}
