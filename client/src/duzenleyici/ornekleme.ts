// Düzenleyicide çizim performansı: harita nesneleri (2841 kök, 4182 mesh) yalnız 116 modelin kopyasıdır. Her (geometri, malzeme) çifti için TEK `InstancedMesh` çizilir
// (yüzlerce çizim çağrısı yerine binlerce). Veri ağacı (kök düğümler: kimlik, seçme kutusu, araç oku, dönüşüm) değişmez ve sahneye EKLENMEZ; bu sınıf yalnız
// çizimi ve ışın isabetini yönetir: bir kök düğümün dönüşümü değişince `guncelle(kok)` çağrılır.
// shortcut: bir nesne düzenleyicide ayna (negatif ölçek) yapılırsa üçgen yönü ancak `kur()` ile düzelir (başlangıçtaki ayna nesneler doğru kurulur).
import * as THREE from 'three';

interface Girdi { im: THREE.InstancedMesh; sira: number; yerel: THREE.Matrix4 }
const GIZLI = new THREE.Matrix4().makeScale(0, 0, 0); // silinmiş nesne: sıfır ölçek, hiçbir şey çizilmez

export class NesneOrnekleri {
  readonly grup = new THREE.Group();
  private girdiler = new Map<THREE.Object3D, Girdi[]>();
  private sahipler = new Map<THREE.InstancedMesh, THREE.Object3D[]>();
  private aynaMalzemeler = new Map<THREE.Material, THREE.Material>();
  private gecici = new THREE.Matrix4();

  constructor(private kok: THREE.Object3D) { this.kur(); }

  /** Kök düğümlerin hepsinden (eklenenler dahil) örnekli çizimi baştan kurar. Matrisler (`.matrix`) güncel olmalı. */
  kur(): void {
    for (const im of this.sahipler.keys()) { im.dispose(); this.grup.remove(im); }
    this.girdiler.clear(); this.sahipler.clear();
    interface Kayit { kok: THREE.Object3D; yerel: THREE.Matrix4 }
    const gruplar = new Map<string, { geometri: THREE.BufferGeometry; malzeme: THREE.Material; ayna: boolean; kayitlar: Kayit[] }>();
    for (const kok of this.kok.children) {
      kok.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return;
        const yerel = m.matrix.clone(); // kök düğümden mesh'e kadar olan matrisler çarpılır (kökün kendisi hariç)
        for (let p = m.parent; p && p !== kok; p = p.parent) yerel.premultiply(p.matrix);
        const ayna = this.gecici.multiplyMatrices(kok.matrix, yerel).determinant() < 0;
        const anahtar = `${m.geometry.uuid}|${(m.material as THREE.Material).uuid}|${ayna ? 1 : 0}`;
        let g = gruplar.get(anahtar); if (!g) gruplar.set(anahtar, g = { geometri: m.geometry, malzeme: m.material as THREE.Material, ayna, kayitlar: [] });
        g.kayitlar.push({ kok, yerel });
      });
    }
    for (const g of gruplar.values()) {
      const im = new THREE.InstancedMesh(g.geometri, g.ayna ? this.aynaMalzeme(g.malzeme) : g.malzeme, g.kayitlar.length);
      im.count = g.kayitlar.length; im.frustumCulled = false; // örnekler kapsama küresinin dışına taşınabilir; 70 bin üçgen ucuz
      const sahipler: THREE.Object3D[] = [];
      g.kayitlar.forEach((k, sira) => {
        sahipler.push(k.kok);
        im.setMatrixAt(sira, k.kok.visible ? this.gecici.multiplyMatrices(k.kok.matrix, k.yerel) : GIZLI);
        const l = this.girdiler.get(k.kok); const girdi = { im, sira, yerel: k.yerel };
        if (l) l.push(girdi); else this.girdiler.set(k.kok, [girdi]);
      });
      im.instanceMatrix.needsUpdate = true;
      this.sahipler.set(im, sahipler); this.grup.add(im);
    }
  }

  private aynaMalzeme(m: THREE.Material): THREE.Material {
    let a = this.aynaMalzemeler.get(m);
    if (!a) {
      a = m.clone();
      if (m.side === THREE.FrontSide) a.side = THREE.BackSide; else if (m.side === THREE.BackSide) a.side = THREE.FrontSide; // ayna matris üçgen yönünü çevirir
      this.aynaMalzemeler.set(m, a);
    }
    return a;
  }

  /** Bir kök düğümün dönüşümü/görünürlüğü değişti: örnek matrisleri yazılır. (`kok.matrix` güncel olmalı.) */
  guncelle(kok: THREE.Object3D): void {
    const l = this.girdiler.get(kok); if (!l) return;
    for (const g of l) {
      g.im.setMatrixAt(g.sira, kok.visible ? this.gecici.multiplyMatrices(kok.matrix, g.yerel) : GIZLI);
      g.im.instanceMatrix.needsUpdate = true;
      g.im.boundingSphere = null; // ışın isabeti için bir sonraki ışında yeniden hesaplanır
    }
  }

  /** Yeni bir kök düğüm eklendi (kök.children'a): baştan kurulur (nadir işlem). */
  ekle(): void { this.kur(); }

  /** Işın isabetindeki örneğin sahibi kök düğüm. */
  sahip(im: THREE.Object3D, ornekNo: number | undefined): THREE.Object3D | null {
    return ornekNo === undefined ? null : this.sahipler.get(im as THREE.InstancedMesh)?.[ornekNo] ?? null;
  }
  get cizimCagrisi(): number { return this.sahipler.size; }
}
