// Düzenleyicide çarpışma (duvar) gösterimi. Veri: fast'in sahiplik dosyası (/__duzenleyici-veri/carpisma/<harita>.json: nesne kimliği → sunucu/client yüz indeksleri + kesinlik)
// ve yüz koordinatları (-s.bin = sunucu .smd, -o.bin = client .opd; üçgen başına 9 Float32, OYUN koordinatı; araclar/harita/carpisma-yuzler.ts üretir).
// Seçili nesnenin client duvarı KIRMIZI tel kafestir (sunucu duvarı çizilmez: bkz. SUNUCU_CIZ); nesne taşınırken (özgün dönüşümüne göre fark matrisiyle) birlikte hareket eder. Yalnız GÖRÜNTÜ:
// gerçek çarpışma dosyaları bu sınıfla değişmez. "Sahipsiz" duvarlar (hiçbir nesneye ait olmayan yüzler) istenince gri gösterilir.
// Düzenleyicide EKLENEN nesnede duvar, türünün yerel uzay şablonudur (<harita>-sablon.json) ve nesnenin matrisiyle yerine konur.
import * as THREE from 'three';

export type Duvar = 'kesin' | 'sablon' | 'yaklasik' | 'yok';
interface Girdi { ad: string; kesinlik: 'vmesh' | 'sablon' | 'yaklasik'; s: number[]; o: number[] }
interface Sahiplik { nesneler: Record<string, Girdi>; sahipsiz?: { s?: number[]; o?: number[] } }
type Sablonlar = Record<string, { s: number[]; o: number[] }>; // tür adı → yerel uzay üçgenleri (9 sayı/üçgen)
const hepsi = (f: Float32Array): number[] => Array.from({ length: f.length / 9 }, (_, t) => t);
const SUNUCU_CIZ = false; // GameServer çarpışma üçgenlerini kullanmaz: turuncu sunucu duvarı kafa karıştırmasın diye gizli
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

  private constructor(private veri: Sahiplik, private S: Float32Array, private O: Float32Array, private sablonlar: Sablonlar) {
    this.grup.matrixAutoUpdate = false; this.sahipsizGrup.visible = false;
  }

  /** Veri yoksa (dosyalar üretilmemiş) null: gösterim kapalı, düzenleyici etkilenmez. */
  static async yukle(harita: string): Promise<CarpismaGosterimi | null> {
    const taban = `/__duzenleyici-veri/carpisma/${harita}`;
    try {
      const r = await fetch(`${taban}.json`);
      if (!r.ok || r.status === 204) return null;
      const veri = (await r.json()) as Sahiplik;
      const [S, O, t] = await Promise.all([ikili(`${taban}-s.bin`), ikili(`${taban}-o.bin`), fetch(`${taban}-sablon.json`)]);
      const sablonlar = t.ok && t.status !== 204 ? ((await t.json()) as Sablonlar) : {}; // yoksa yalnız eklenen nesnelerin duvarı görünmez
      return S && O && veri.nesneler ? new CarpismaGosterimi(veri, S, O, sablonlar) : null;
    } catch { return null; }
  }

  private temizle(): void {
    for (const c of [...this.grup.children]) { this.grup.remove(c); (c as THREE.LineSegments).geometry.dispose(); }
    this.duvar = 'yok'; this.yuzSayisi = { s: 0, o: 0 };
  }
  private ciz(duvar: Duvar, S: Float32Array, s: number[], O: Float32Array, o: number[]): void {
    this.duvar = o.length ? duvar : 'yok'; this.yuzSayisi = { s: s.length, o: o.length }; // oyunda yalnız client duvarı engeller
    if (o.length) this.grup.add(kafes(O, o, 0xff3030, 1)); // client duvarı: kırmızı
    if (SUNUCU_CIZ && s.length) this.grup.add(kafes(S, s, 0xff9f1a, 1, true)); // sunucu duvarı: turuncu, kesikli
    this.grup.matrix.identity(); this.grup.matrixWorldNeedsUpdate = true;
  }

  /** Bir nesnenin duvarını gösterir (kimlik yoksa/yoksa temizler). `ozgun`: nesnenin ÖZGÜN (dosya uygulanmadan önceki) dönüşüm matrisi (sahne koordinatı). */
  sec(id: number | string | null, ozgun?: THREE.Matrix4): void {
    this.temizle();
    const g = id === null ? undefined : this.veri.nesneler[String(id)];
    if (!g || !ozgun) return;
    this.tersOzgun.copy(ozgun).invert();
    this.ciz(ETIKET[g.kesinlik] ?? 'yok', this.S, g.s, this.O, g.o);
  }

  /** Eklenen nesne: türün şablonu (şablonsuz türde 'yok'). Yerel uzayda kurulur; yerine `guncelle(nesne matrisi)` koyar. */
  secSablon(ornek: string): void {
    this.temizle();
    const g = this.sablonlar[ornek];
    if (!g) return;
    const S = Float32Array.from(g.s), O = Float32Array.from(g.o);
    this.tersOzgun.identity();
    this.ciz('sablon', S, hepsi(S), O, hepsi(O));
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
      if (SUNUCU_CIZ && sp.s?.length) this.sahipsizGrup.add(kafes(this.S, sp.s, 0xc8c8c8, 0.8));
    }
    this.sahipsizGrup.visible = acik;
  }
  get sahipsizAcik(): boolean { return this.sahipsizGrup.visible; }
  get sahipsizYuz(): { s: number; o: number } { return { s: this.veri.sahipsiz?.s?.length ?? 0, o: this.veri.sahipsiz?.o?.length ?? 0 }; }
}
