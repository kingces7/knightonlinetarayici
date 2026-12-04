// Üçüncü şahıs kamera: hedefi (oyuncu) takip eder.
// Sağ fare tuşu basılıyken sürükle = döndür, tekerlek = yakınlaş/uzaklaş.
import * as THREE from 'three';

/** Oyuna bu uzaklıktan (m) başlanır (kullanıcı ayarı: karakter ekranda rahat oynanacak yakınlıkta). */
const BASLANGIC_UZAKLIK = 12.5;

/**
 * Orijinal kamera görünümleri (F9, CGameEng::ViewPointChange sırasıyla): sırt arkası, birinci şahıs, önden, üçüncü şahıs (varsayılan; bizim ayarlı takip kameramız).
 * İlk üçünde kamera karakterin yönüne bağlıdır (main.ts: arkayaKilitle; sağ tuşla sürüklemek karakteri döndürür), eğim sıfırdır.
 */
const GORUNUMLER = ['sirt', 'birinci', 'on', 'ucuncu'] as const;
export type Gorunum = (typeof GORUNUMLER)[number];
/** Orijinal sırt arkası uzaklığı 2 × boy / FOV(70°, rad) × yakınlık; önden 2 × boy × yakınlık (yakınlık 0,4–1,6). */
const ORIJINAL_FOV = (70 * Math.PI) / 180;

export class TakipKamerasi {
  readonly kamera: THREE.PerspectiveCamera;
  aci = Math.PI * 0.75; // yatay açı
  egim = (23 * Math.PI) / 180; // dikey açı: 23° (kullanıcı ayarı; varsayılan kamera dosyasındaki 13° fazla yataydı)
  uzaklik = 14;
  gorunum: Gorunum = 'ucuncu';
  /** Sırt arkası ve önden görünümde tekerlek yakınlığı. */
  private yakinlik = 1;
  /** Bakış açısını (derece) değiştirir: 8°–45° arası, kaydedilir. Yeni değeri döndürür. */
  egimDegistir(derece: number): number {
    const yeni = Math.max(8, Math.min(45, Math.round((this.egim * 180) / Math.PI + derece)));
    this.egim = (yeni * Math.PI) / 180;
    try { localStorage.setItem('ke_kamera_egim', String(yeni)); } catch { /* depolama kapalı */ }
    return yeni;
  }
  /** Eğimi sürekli (kesirli) değiştirir, kaydetmez; tuş bırakılınca egimKaydet çağrılır. */
  egimKaydir(derece: number): void {
    this.egim = (Math.max(8, Math.min(45, (this.egim * 180) / Math.PI + derece)) * Math.PI) / 180;
  }
  egimKaydet(): void {
    try { localStorage.setItem('ke_kamera_egim', String(Math.round((this.egim * 180) / Math.PI))); } catch { /* depolama kapalı */ }
  }
  /** Fareyle girilmiş ama henüz uygulanmamış dönüş (rad); her karede kademeli uygulanır. */
  private bekleyenDonus = 0;
  /** Yakınlaştırma/uzaklaştırma sınırları (m). En uzak = oyunun varsayılan kamerası (DefaultCamera.N3Camera: göz–hedef mesafesi ≈ 21,8 m). */
  enYakin = 3; enUzak = 21.8;
  private surukleniyor = false;
  /** Hızlı dönüş: ulaşılacak yatay açı (null = dönüş yok). */
  private donusHedefi: number | null = null;
  private donusBaslangic = 0;
  private donusGecen = 0;
  /** Orta tuşla 180° dönüşün süresi (sn). */
  static readonly DONUS_SURESI = 0.45; // orta tuş 180° dönüşü süresi (sn): deneyerek ayarlanacak

  constructor(tuval: HTMLCanvasElement) {
    this.kamera = new THREE.PerspectiveCamera(55, 1, 0.5, 2000);
    try { const k = Number(localStorage.getItem('ke_kamera_egim')); if (k >= 8 && k <= 45) this.egim = (k * Math.PI) / 180; } catch { /* kayıt yok */ }
    tuval.addEventListener('contextmenu', (e) => e.preventDefault());
    tuval.addEventListener('pointerdown', (e) => { if (e.button === 2) this.surukleniyor = true; });
    // Orta fare tuşu (tekerlek tıklaması): hızlıca arkaya dön (180°). Otomatik kaydırma imlecini engelle.
    tuval.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
    // Orta tuş: sol/sağ tuş basılıyken de çalışsın diye 'mousedown' (pointerdown, ikinci tuş için tetiklenmez)
    tuval.addEventListener('mousedown', (e) => { if (e.button === 1) { e.preventDefault(); this.arkayaDon(); } });
    tuval.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
    addEventListener('pointerup', (e) => { if (e.button === 2) this.surukleniyor = false; });
    // Sol tuş basılıyken sağ tuşa basılırsa tarayıcı ayrı bir pointerdown göndermez; bu yüzden basılı tuşlar (buttons) her harekette okunur.
    addEventListener('pointermove', (e) => {
      if (!(e.buttons & 2)) { this.surukleniyor = false; return; }
      if (e.target === tuval) this.surukleniyor = true;
      if (!this.surukleniyor) return;
      // Sağ tuşla sürükleme: yalnızca yatay dönüş (yukarı/aşağı eğim kapalı); yavaş ve yumuşak
      this.aci -= e.movementX * 0.0032; // anlık (yumuşatma yok)
    });
    try { const g = localStorage.getItem('ke_kamera_gorunum') as Gorunum; if (GORUNUMLER.includes(g)) this.gorunum = g; } catch { /* kayıt yok */ }
    tuval.addEventListener('wheel', (e) => {
      const kat = e.deltaY > 0 ? 1.1 : 0.9;
      if (this.gorunum === 'sirt' || this.gorunum === 'on') this.yakinlik = THREE.MathUtils.clamp(this.yakinlik * kat, 0.4, 1.6);
      else if (this.gorunum === 'ucuncu') this.uzaklik = THREE.MathUtils.clamp(this.uzaklik * kat, this.enYakin, this.enUzak);
    }, { passive: true });
  }

  /** F9: sıradaki görünüme geçer, seçim kaydedilir (orijinal "CameraMode" ayarı). */
  gorunumDegistir(): Gorunum {
    this.gorunum = GORUNUMLER[(GORUNUMLER.indexOf(this.gorunum) + 1) % GORUNUMLER.length];
    try { localStorage.setItem('ke_kamera_gorunum', this.gorunum); } catch { /* depolama kapalı */ }
    return this.gorunum;
  }
  /** Kamerayı karakterin yönüne bağlar (heading: Knight Online x,z açısı). */
  arkayaKilitle(heading: number): void { this.aci = Math.atan2(-Math.cos(heading), Math.sin(heading)); this.donusHedefi = null; this.bekleyenDonus = 0; }

  /** Hızlıca 180° arkaya döner (orta fare tuşu / görev çubuğu kamera düğmesi). */
  arkayaDon(): void {
    this.donusBaslangic = this.aci; this.donusGecen = 0;
    this.donusHedefi = (this.donusHedefi ?? this.aci) - Math.PI; // ters yönde (saat yönü), kısa ve yumuşak
  }

  /** Fareyle kamera çevriliyor mu? */
  get suruklenirken(): boolean { return this.surukleniyor; }
  /** Kamerayı doğrudan `d` radyan döndürür (sol+sağ tuş basılıyken A/D: karakter kamerayla birlikte döner). */
  aciEkle(d: number): void { this.aci += d; }
  /** Kameranın yatay bakış yönü. */
  ileriYon(): THREE.Vector2 { return new THREE.Vector2(-Math.sin(this.aci), Math.cos(this.aci)); } // (x, y) = karakter koordinatı; sahne z = −y

  /** Duvar/tavan çarpışması: 1 = engel yok; küçüldükçe kamera oyuncuya yaklaşır. Engelden hemen çıkmak değil, yavaşça açılmak için yumuşatılır. */
  private acikluk = 1;
  private static readonly ENGEL_PAYI = 0.35; // kamera duvardan en az bu kadar (m) önde durur

  /**
   * @param engel (başlangıç → kamera) doğru parçası (sahne koordinatı) ilk engelle hangi oranda (0..1) kesişiyor; yoksa null.
   */
  guncelle(hedef: THREE.Vector3, zeminYuksekligi: (x: number, zSahne: number) => number, dt = 1 / 60, engel?: (a: THREE.Vector3, b: THREE.Vector3) => number | null, boy = 1.8): void {
    if (this.donusHedefi !== null) {
      this.donusGecen += dt / TakipKamerasi.DONUS_SURESI;
      const t = Math.min(1, this.donusGecen), e = t * t * (3 - 2 * t); // yumuşak başla, yumuşak dur
      this.aci = this.donusBaslangic + (this.donusHedefi - this.donusBaslangic) * e;
      if (t >= 1) { this.aci = this.donusHedefi; this.donusHedefi = null; }
    }
    if (this.bekleyenDonus !== 0) { const adim = this.bekleyenDonus * (1 - Math.exp(-9 * dt)); this.aci += adim; this.bekleyenDonus -= adim; if (Math.abs(this.bekleyenDonus) < 1e-5) this.bekleyenDonus = 0; }
    const ileri = new THREE.Vector3(-Math.sin(this.aci), 0, -Math.cos(this.aci));
    if (this.gorunum === 'birinci') { // göz karakterin başında; çarpışma denetimi yok (orijinal), kendi başı yakın düzlemde kalır
      this.kamera.position.set(hedef.x, hedef.y + boy - 0.1, hedef.z);
      this.kamera.lookAt(this.kamera.position.clone().add(ileri));
      return;
    }
    const bakY = this.gorunum === 'ucuncu' ? 1.6 : boy * 0.8;
    const bas = new THREE.Vector3(hedef.x, hedef.y + bakY, hedef.z);
    const yatay = Math.cos(this.egim) * this.uzaklik;
    const k = this.gorunum === 'sirt' ? bas.clone().addScaledVector(ileri, (-2 * boy / ORIJINAL_FOV) * this.yakinlik)
      : this.gorunum === 'on' ? bas.clone().addScaledVector(ileri, 2 * boy * this.yakinlik)
      : new THREE.Vector3(hedef.x + Math.sin(this.aci) * yatay, hedef.y + 1.6 + Math.sin(this.egim) * this.uzaklik, hedef.z + Math.cos(this.aci) * yatay);
    if (engel) {
      const boy = bas.distanceTo(k);
      const t = engel(bas, k);
      const hedefAciklik = t === null ? 1 : Math.max(0.04, t - TakipKamerasi.ENGEL_PAYI / Math.max(boy, 0.001));
      // Engele girmeden önce anında yaklaş; engel kalkınca yavaşça uzaklaş (titreme olmasın)
      this.acikluk = hedefAciklik < this.acikluk ? hedefAciklik : Math.min(hedefAciklik, this.acikluk + (hedefAciklik - this.acikluk) * Math.min(1, dt * 4));
      k.lerpVectors(bas, k, this.acikluk);
    }
    k.y = Math.max(k.y, zeminYuksekligi(k.x, k.z) + 1.0); // kamera yerin altına girmesin
    this.kamera.position.copy(k);
    this.kamera.lookAt(bas);
  }

  /** Oyunun varsayılan kamera ayarı (Data/DefaultCamera.N3Camera → /oyun/kamera.json): görüş açısı (rad), yakın ve uzak düzlem. */
  ayarUygula(a: { fov: number; yakin: number; uzak: number; goz?: number[]; bak?: number[] }): void {
    if (a.goz && a.bak) { // Oyunun varsayılan kamerası (DefaultCamera.N3Camera): göz (15,5,−15), bakılan (0,0,0) → mesafe ≈ 21,8 m, eğim ≈ 13°
      const dx = a.goz[0] - a.bak[0], dy = a.goz[1] - a.bak[1], dz = a.goz[2] - a.bak[2];
      this.enUzak = Math.hypot(dx, dy, dz); this.uzaklik = Math.min(BASLANGIC_UZAKLIK, this.enUzak);
    }
    this.kamera.fov = (a.fov * 180) / Math.PI; this.kamera.near = a.yakin; this.kamera.far = a.uzak;
    this.kamera.updateProjectionMatrix();
  }

  boyutlandir(g: number, y: number): void { this.kamera.aspect = g / y; this.kamera.updateProjectionMatrix(); }
}
