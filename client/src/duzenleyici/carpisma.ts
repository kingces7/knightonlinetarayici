// Düzenleyicide çarpışma (duvar) gösterimi. Veri: fast'in sahiplik dosyası (/__duzenleyici-veri/carpisma/<harita>.json: nesne kimliği → sunucu/client yüz indeksleri + kesinlik)
// ve yüz koordinatları (-s.bin = sunucu .smd, -o.bin = client .opd; üçgen başına 9 Float32, OYUN koordinatı; araclar/harita/carpisma-yuzler.ts üretir).
// Seçili nesnenin client duvarı KIRMIZI, sunucu duvarı TURUNCU tel kafestir; nesne taşınırken (özgün dönüşümüne göre fark matrisiyle) birlikte hareket eder. Yalnız GÖRÜNTÜ:
// gerçek çarpışma dosyaları bu sınıfla değişmez. "Sahipsiz" duvarlar (hiçbir nesneye ait olmayan yüzler) istenince gri gösterilir.
import * as THREE from 'three';

export type Duvar = 'kesin' | 'sablon' | 'yaklasik' | 'yok';
interface Girdi { ad: string; kesinlik: 'vmesh' | 'sablon' | 'yaklasik'; s: number[]; o: number[] }
interface Sahiplik { nesneler: Record<string, Girdi>; sahipsiz?: { s?: number[]; o?: number[] } }
const ETIKET: Record<Girdi['kesinlik'], Duvar> = { vmesh: 'kesin', sablon: 'sablon', yaklasik: 'yaklasik' };

async function ikili(url: string): Promise<Float32Array | null> {
  try { const r = await fetch(url); if (!r.ok || r.status === 204) return null; return new Float32Array(await r.arrayBuffer()); } catch { return null; }
}

/** Üçgen listesinin kenarlarından çizgi parçaları (sahne koordinatı: oyun z işareti ters). */
function kafes(yuzler: Float32Array, indeksler: number[], renk: number, opaklik: number, kesikli = false): THREE.LineSegments {
  const nok = new Float32Array(indeksler.length * 18);
  let o = 0;
  const ekle = (t: number, a: number, b: number) => { nok[o++] = yuzler[t * 9 + a * 3]; nok[o++] = yuzler[t * 9 + a * 3 + 1]; nok[o++] = -yuzler[t * 9 + a * 3 + 2]; nok[o++] = yuzler[t * 9 + b * 3]; nok[o++] = yuzler[t * 9 + b * 3 + 1]; nok[o++] = -yuzler[t * 9 + b * 3 + 2]; };
  for (const t of indeksler) if (t >= 0 && (t + 1) * 9 <= yuzler.length) { ekle(t, 0, 1); ekle(t, 1, 2); ekle(t, 2, 0); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(nok.subarray(0, o), 3));
  // Kesikli (sunucu): client ile aynı yüzler üst üste bindiğinde kırmızı çizgi aralardan görünsün
  const c = new THREE.LineSegments(g, kesikli ? new THREE.LineDashedMaterial({ color: renk, dashSize: 0.6, gapSize: 0.5, depthTest: false, transparent: true, opacity: opaklik }) : new THREE.LineBasicMaterial({ color: renk, depthTest: false, transparent: true, opacity: opaklik }));
  if (kesikli) c.computeLineDistances();
  c.frustumCulled = false; c.renderOrder = kesikli ? 7 : 6;
  return c;
}

export class CarpismaGosterimi {
  /** Seçili nesnenin duvarı; `matrix` = (şimdiki dönüşüm × özgün dönüşümün tersi). */
  readonly grup = new THREE.Group();
  /** Hiçbir nesneye ait olmayan duvarlar (gri), yalnız istenince görünür. */
  readonly sahipsizGrup = new THREE.Group();
  private tersOzgun = new THREE.Matrix4();
  private sahipsizKuruldu = false;
  duvar: Duvar = 'yok';
  yuzSayisi = { s: 0, o: 0 };

  private constructor(private veri: Sahiplik, private S: Float32Array, private O: Float32Array) {
    this.grup.matrixAutoUpdate = false; this.sahipsizGrup.visible = false;
  }

  /** Veri yoksa (dosyalar üretilmemiş) null: gösterim kapalı, düzenleyici etkilenmez. */
  static async yukle(harita: string): Promise<CarpismaGosterimi | null> {
    const taban = `/__duzenleyici-veri/carpisma/${harita}`;
    try {
      const r = await fetch(`${taban}.json`);
      if (!r.ok || r.status === 204) return null;
      const veri = (await r.json()) as Sahiplik;
      const [S, O] = await Promise.all([ikili(`${taban}-s.bin`), ikili(`${taban}-o.bin`)]);
      return S && O && veri.nesneler ? new CarpismaGosterimi(veri, S, O) : null;
    } catch { return null; }
  }

  /** Bir nesnenin duvarını gösterir (kimlik yoksa/yoksa temizler). `ozgun`: nesnenin ÖZGÜN (dosya uygulanmadan önceki) dönüşüm matrisi (sahne koordinatı). */
  sec(id: number | string | null, ozgun?: THREE.Matrix4): void {
    for (const c of [...this.grup.children]) { this.grup.remove(c); (c as THREE.LineSegments).geometry.dispose(); }
    this.duvar = 'yok'; this.yuzSayisi = { s: 0, o: 0 };
    const g = id === null ? undefined : this.veri.nesneler[String(id)];
    if (!g || !ozgun) return;
    this.duvar = ETIKET[g.kesinlik] ?? 'yok'; this.yuzSayisi = { s: g.s.length, o: g.o.length };
    this.tersOzgun.copy(ozgun).invert();
    if (g.o.length) this.grup.add(kafes(this.O, g.o, 0xff3030, 1)); // client duvarı: kırmızı
    if (g.s.length) this.grup.add(kafes(this.S, g.s, 0xff9f1a, 1, true)); // sunucu duvarı: turuncu, kesikli
    this.grup.matrix.identity();
  }

  /** Nesne taşındı/döndü/ölçeklendi: duvar aynı farkla birlikte hareket eder. `simdiki`: nesnenin şimdiki yerel matrisi (sahne koordinatı). */
  guncelle(simdiki: THREE.Matrix4): void {
    if (!this.grup.children.length) return;
    this.grup.matrix.multiplyMatrices(simdiki, this.tersOzgun); this.grup.matrixWorldNeedsUpdate = true;
  }

  /** Sahipsiz (hiçbir nesneye atanmamış) duvarları gri tel kafes olarak açar/kapatır. */
  sahipsizGoster(acik: boolean): void {
    if (acik && !this.sahipsizKuruldu) {
      this.sahipsizKuruldu = true;
      const sp = this.veri.sahipsiz ?? {};
      if (sp.o?.length) this.sahipsizGrup.add(kafes(this.O, sp.o, 0x9a9a9a, 0.8));
      if (sp.s?.length) this.sahipsizGrup.add(kafes(this.S, sp.s, 0xc8c8c8, 0.8));
    }
    this.sahipsizGrup.visible = acik;
  }
  get sahipsizAcik(): boolean { return this.sahipsizGrup.visible; }
  get sahipsizYuz(): { s: number; o: number } { return { s: this.veri.sahipsiz?.s?.length ?? 0, o: this.veri.sahipsiz?.o?.length ?? 0 }; }
}
