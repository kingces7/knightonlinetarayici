// NPC / canavar döndürme halkası (Döndür aracı). three.js'in TransformControls halkası açıyı farenin DÜZ hareketinden hesapladığı için daire çizince
// nesne ileri geri oynuyordu; burada açı, imlecin zeminde öğenin merkezine göre yaptığı açıdır. Yön: derece 0-359; sahnede bakış (x, z) = (cos yön, sin yön).
// Aynı halka canavarda Ölçek aracında boy için kullanılır: dışa sürükle büyür, içe sürükle küçülür.
import * as THREE from 'three';
import { BOY_SINIRI } from './duzenlemeDenetle.ts';

export const SHIFT_ADIMI = 15;
const DERECE = 180 / Math.PI;
export const yonDuzelt = (yon: number): number => ((Math.round(yon) % 360) + 360) % 360;
/** Sürüklemenin yeni yönü: başlangıç yönü + imlecin merkez çevresinde döndüğü açı (`aci0` → `aci`, radyan). `adimli` (Shift) ise 15°'nin katı. */
export function yonHesapla(yon0: number, aci0: number, aci: number, adimli: boolean): number {
  const yon = yon0 + (aci - aci0) * DERECE;
  return yonDuzelt(adimli ? Math.round(yon / SHIFT_ADIMI) * SHIFT_ADIMI : yon);
}

/** Sürüklemenin yeni boyu (yüzde): imleç merkezden bir halka yarıçapı uzaklaşınca iki katı, yaklaşınca yarısı. `adimli` (Shift) ise 10'un katı. */
export function boyHesapla(boy0: number, uzaklik0: number, uzaklik: number, yaricap: number, adimli: boolean): number {
  const boy = boy0 * 2 ** ((uzaklik - uzaklik0) / yaricap);
  return Math.min(BOY_SINIRI[1], Math.max(BOY_SINIRI[0], adimli ? Math.round(boy / 10) * 10 : Math.round(boy)));
}

export class YonHalkasi {
  /** Yarıçapı 1 olan halka + bakış yönünü gösteren çubuk ve topuz; `grup.scale` ekrandaki boyutu ayarlar. */
  readonly grup = new THREE.Group();
  private readonly ibre = new THREE.Group();
  private readonly hedef: THREE.Mesh;
  private readonly duzlem = new THREE.Plane(THREE.Object3D.DEFAULT_UP.clone(), 0);

  constructor() {
    const malzeme = new THREE.MeshBasicMaterial({ color: 0x4dff88, depthTest: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ekle = (g: THREE.BufferGeometry, ust: THREE.Object3D) => { const m = new THREE.Mesh(g, malzeme); m.renderOrder = 20; ust.add(m); return m; };
    ekle(new THREE.TorusGeometry(1, 0.035, 8, 64).rotateX(Math.PI / 2), this.grup);
    ekle(new THREE.BoxGeometry(1, 0.03, 0.05).translate(0.5, 0, 0), this.ibre);
    ekle(new THREE.SphereGeometry(0.13, 12, 8).translate(1, 0, 0), this.ibre);
    // tutma alanı görünmez ve geniştir: ince çizgiye isabet gerektirmez
    this.hedef = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.28, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
    this.grup.add(this.ibre, this.hedef);
    this.grup.visible = false;
  }

  /** Halkayı öğenin yerine koyar, ekranda hep aynı büyüklükte tutar ve ibreyi `yon`a çevirir. */
  yerlestir(konum: THREE.Vector3, yon: number, kamera: THREE.Camera): void {
    this.grup.position.copy(konum); this.grup.position.y += 0.25;
    this.grup.scale.setScalar(THREE.MathUtils.clamp(kamera.position.distanceTo(konum) * 0.09, 1.4, 25));
    this.ibre.rotation.y = -yon / DERECE;
    this.grup.updateMatrixWorld(true);
  }
  isabet(isin: THREE.Raycaster): boolean { return this.grup.visible && isin.intersectObject(this.hedef, false).length > 0; }
  /** Işının halka düzlemini kestiği noktanın merkeze göre açısı (radyan) ve uzaklığı; ışın düzlemi kesmiyorsa null. */
  nokta(isin: THREE.Raycaster): { aci: number; uzaklik: number } | null {
    this.duzlem.constant = -this.grup.position.y;
    const p = isin.ray.intersectPlane(this.duzlem, new THREE.Vector3());
    if (!p) return null;
    const x = p.x - this.grup.position.x, z = p.z - this.grup.position.z;
    return { aci: Math.atan2(z, x), uzaklik: Math.hypot(x, z) };
  }
  get yaricap(): number { return this.grup.scale.x; }
  /** Yön ibresi yalnız döndürmede görünür. */
  ibreGoster(acik: boolean): void { this.ibre.visible = acik; }
}
