// Harita düzenleme katmanı: biçim (docs/duzenleyici.md; tipler ve denetim three'siz duzenlemeDenetle.ts'te, uç nokta ile ortak) + yükleme + uygulama. Oyun (`dunya/nesneler.ts`) ve düzenleyici (`cekirdek.ts`) AYNI kodu kullanır:
// düzenleyicide görülen = oyunda görülen. Dosya: harita-duzenlemeleri/<harita>.json (geliştirme sunucusu `/__duzenleme/<harita>` ile okur/yazar).
//
// Koordinat sözleşmesi (docs/duzenleyici.md): dosyada OYUN koordinatı: konum [x, y, z] ve z sunucuyla aynı; sahnede (three) z işareti ters (sahne z = -oyun z).
// Dönme dört-bileşenlidir ve aynı yansımayla çevrilir: sahne (qx, qy, qz, qw) ↔ dosya (−qx, −qy, qz, qw). Ölçek değişmez. (fast: .opd/.smd'ye yazarken bu çeviriyi kullan.)
import * as THREE from 'three';

import { HARITA_ADI, duzenlemeDenetle, haritaGenisligi, kokOzetiHesapla, type HaritaDuzenlemesi, type NesneDonusumu, type NesneKimligi } from './duzenlemeDenetle';
export { HARITA_ADI, duzenlemeDenetle } from './duzenlemeDenetle';
export type { HaritaDuzenlemesi, NesneDonusumu, NesneKimligi } from './duzenlemeDenetle';

export const bosDuzenleme = (harita: string): HaritaDuzenlemesi => ({ surum: 1, harita, nesneler: { degisti: [], silindi: [], eklendi: [] }, npc: [], canavar: [] });

/** Sahne (three) ↔ dosya (oyun) çevirisi; kendi tersidir. */
export const konumCevir = (v: THREE.Vector3): [number, number, number] => [v.x, v.y, -v.z];
export const donusCevir = (q: THREE.Quaternion): [number, number, number, number] => [-q.x, -q.y, q.z, q.w];

export function donusumuOku(n: THREE.Object3D): NesneDonusumu {
  return { konum: konumCevir(n.position), donus: donusCevir(n.quaternion), olcek: [n.scale.x, n.scale.y, n.scale.z] };
}
export function donusumuYaz(n: THREE.Object3D, d: NesneDonusumu): void {
  n.position.set(d.konum[0], d.konum[1], -d.konum[2]);
  n.quaternion.set(-d.donus[0], -d.donus[1], d.donus[2], d.donus[3]).normalize(); // dosyadaki dört sayı birim uzunlukta olmak zorunda değil
  n.scale.set(d.olcek[0], d.olcek[1], d.olcek[2]);
  n.updateMatrix();
}

/** glb kök düğümünün kimliği: dönüştürücünün yazdığı `extras.id`; yoksa kök sırası. */
export function nesneKimligi(n: THREE.Object3D, sira: number): NesneKimligi {
  const id = n.userData?.id;
  // shortcut: extras.id yoksa (eski glb) kök düğüm sırası kullanılır; glb yeniden üretilirse sıra kayabilir, fast'in extras.id'si olan glb'de bu dal çalışmaz
  return typeof id === 'number' || typeof id === 'string' ? id : sira;
}

/** GLTFLoader aynı adlı düğümleri "ad_1", "ad_2" diye yeniden adlandırır; özgün (glb'deki) ad kök düğümlere `userData.ornek` olarak yazılır. Eklenen nesnelerin `ornek`i bu addır. */
export function ornekAdlariniYaz(gltf: { scene: THREE.Object3D; parser: { json: { nodes?: { name?: string }[] }; associations: Map<unknown, { nodes?: number }> } }): void {
  for (const c of gltf.scene.children) {
    const sira = gltf.parser.associations.get(c)?.nodes;
    c.userData.ornek = (sira !== undefined ? gltf.parser.json.nodes?.[sira]?.name : undefined) ?? c.name;
  }
}
export const ornekAdi = (n: THREE.Object3D): string => (n.userData?.ornek as string | undefined) ?? n.name;

export function nesneleriIndeksle(kok: THREE.Object3D): Map<NesneKimligi, THREE.Object3D> {
  const m = new Map<NesneKimligi, THREE.Object3D>();
  kok.children.forEach((c, i) => m.set(nesneKimligi(c, i), c));
  return m;
}

/** Kök düğümlerin kimlik+özgün ad özeti. Düzenleme dosyasına yazılır; yüklemede (ve çarpışma uygulanırken) glb ile karşılaştırılır. */
export const kokOzeti = (kok: THREE.Object3D): string => kokOzetiHesapla(kok.children.map((c, i) => [nesneKimligi(c, i), ornekAdi(c)]));
/** Dosya bu glb için yazılmış mı? Uyuşmazsa nedeni (yoksa null). Eski dosyalarda (alan yok) denetlenmez. */
export function duzenlemeUyumsuzlugu(kok: THREE.Object3D, d: HaritaDuzenlemesi): string | null {
  if (d.kokSayisi !== undefined && d.kokSayisi !== kok.children.length) return `glb ${kok.children.length} kök nesneli, dosya ${d.kokSayisi} nesneli glb için yazılmış`;
  if (d.kokOzeti !== undefined && d.kokOzeti !== kokOzeti(kok)) return 'glb nesne kimlikleri/adları dosyanın yazıldığı glb ile aynı değil';
  return null;
}

/**
 * Düzenlemeyi nesne kökü (glb sahnesi) üzerine uygular. `gizle`: silinenler kaldırılmaz, `visible=false` olur (düzenleyici geri alabilsin).
 * Oyunda statik nesneler birleştirilip matrisleri dondurulmadan ÖNCE çağrılır. Döndürür: kimliği olan düğüm indeksi (eklenenler dahil).
 */
export function duzenlemeUygula(kok: THREE.Object3D, d: HaritaDuzenlemesi, gizle = false): Map<NesneKimligi, THREE.Object3D> {
  const indeks = nesneleriIndeksle(kok);
  const uyumsuz = duzenlemeUyumsuzlugu(kok, d);
  if (uyumsuz) { console.warn(`Düzenleme dosyası UYGULANMADI (${uyumsuz}): ${d.harita}. Kimlikler kaymış olabilir; dosya yanlış nesneleri taşırdı.`); return indeks; }
  for (const c of d.nesneler.degisti) { const n = indeks.get(c.id); if (n) donusumuYaz(n, c); }
  if (d.nesneler.eklendi.length) {
    const sablonlar = new Map<string, THREE.Object3D>();
    for (const n of indeks.values()) if (n.children.length && !sablonlar.has(ornekAdi(n))) sablonlar.set(ornekAdi(n), n); // boş düğüm (kış görünümünde gizlenen bitki) şablon olmaz
    for (const e of d.nesneler.eklendi) {
      const sablon = sablonlar.get(e.ornek); if (!sablon) continue;
      const k = sablon.clone(true); k.userData = { ...sablon.userData, id: e.yeniId };
      donusumuYaz(k, e); kok.add(k); indeks.set(e.yeniId, k);
    }
  }
  for (const id of d.nesneler.silindi) {
    const n = indeks.get(id); if (!n) continue;
    if (gizle) n.visible = false; else { n.removeFromParent(); indeks.delete(id); }
  }
  return indeks;
}

/** Geliştirme sunucusundan düzenleme dosyasını okur. Dosya yoksa (204/404) sessizce null; dosya VAR ama geçersizse nedeniyle konsola uyarı yazar ve null (oyun düzenlemesiz açılır). */
export async function duzenlemeYukle(harita: string, surumAl?: (surum: string) => void): Promise<HaritaDuzenlemesi | null> {
  if (!HARITA_ADI.test(harita)) return null;
  try {
    const [r, arazi] = await Promise.all([fetch(`/__duzenleme/${harita}`), fetch(`/harita/${harita}/arazi.json`)]); // harita genişliği: NPC/canavar konumları haritanın içinde olmalı
    surumAl?.(r.headers.get('X-Surum') ?? ''); // düzenleyici kayıtta geri yollar (iki sekme koruması)
    if (r.status === 204 || r.status === 404 || !r.ok) return null;
    try { return duzenlemeDenetle(await r.json(), harita, haritaGenisligi((await arazi.json()) as { boyut: number; birim: number })); }
    catch (e) { console.warn(`Düzenleme dosyası atlandı (${(e as Error).message}): ${harita}`); return null; }
  } catch { return null; }
}
