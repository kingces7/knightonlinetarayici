// Harita nesneleri (binalar, ağaçlar…): araclar/harita ile üretilen nesneler.glb.
// Çizim sayısını azaltmak için aynı malzemeyi kullanan sabit parçalar birleştirilir.
import * as THREE from 'three';
import { suzme } from '../oyun/grafik';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { duzenlemeUygula, ornekAdlariniYaz, type HaritaDuzenlemesi } from '../duzenleyici/duzenleme';

/** Animasyonlu doku (ateş, duman, ışınlanma işareti…): motorun `doku listesi + fps` kuralı; kare = süre × fps. */
export interface DokuAnimasyonu { fps: number; kareler: THREE.Texture[]; malzeme: THREE.MeshLambertMaterial | THREE.MeshBasicMaterial }

/** ka_/el_bindpoint01_fire ışıltılarında saydamlık yok (siyah zemin): orijinaldeki gibi toplamalı karışımla çizilir, siyah kaybolur yalnız ışık kalır (kullanıcı kararı, 2026-12-05). */
export const isiltiMi = (anim: { kareler: string[] }): boolean => /^(ka|el)_bindpoint01_fire/.test(anim.kareler[0] ?? '');
/** Sis kapalı: açık olsaydı uzakta siyah zemine sis rengi eklenip kare yine görünürdü. */
export const isiltiMalzemesi = (map: THREE.Texture): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false });

/** Animasyonlu dokuların karesini zamana göre ilerletir. */
export function nesneAnimasyonunuIlerlet(animlar: DokuAnimasyonu[], saniye: number): void {
  for (const a of animlar) {
    const k = a.kareler[Math.floor(saniye * a.fps) % a.kareler.length];
    if (a.malzeme.map !== k) { a.malzeme.map = k; a.malzeme.needsUpdate = false; }
  }
}

export async function nesneleriYukle(url: string, anizotropi = 8, duzenleme: HaritaDuzenlemesi | null = null): Promise<THREE.Group & { animlar?: DokuAnimasyonu[]; kutular?: THREE.Box3[]; tasKutulari?: THREE.Box3[]; orsKutulari?: THREE.Box3[] }> {
  const gltf = await new GLTFLoader().loadAsync(url);
  if (duzenleme) { ornekAdlariniYaz(gltf); duzenlemeUygula(gltf.scene, duzenleme); } // harita düzenleyicisinin taşıdığı/sildiği/eklediği nesneler; parçalar birleştirilmeden ÖNCE
  gltf.scene.updateMatrixWorld(true);
  // Örs: seçim halkası sunucu noktasına değil görünen modelin altına konur (Moradon'da ikisi ~1 m ayrı). Birleştirmeden ÖNCE ölçülür.
  const orsKutulari = gltf.scene.children.filter((c) => c.name.startsWith('obj_co_itemup') && c.children.length).map((c) => new THREE.Box3().setFromObject(c));
  const gruplar = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const klasor = url.slice(0, url.lastIndexOf('/'));
  const yukleyici = new THREE.TextureLoader();
  const kareOnbellegi = new Map<string, THREE.Texture>();
  const kare = (ad: string): THREE.Texture => {
    let t = kareOnbellegi.get(ad);
    if (!t) { t = yukleyici.load(`${klasor}/anim/${ad}.png`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; kareOnbellegi.set(ad, t); }
    return t;
  };
  const animlar: DokuAnimasyonu[] = [];
  const ayriMeshler: THREE.Mesh[] = [];
  const kutular: THREE.Box3[] = []; // birleştirmeden önce her parçanın dünya sınır kutusu (ör. portal tabanının boyutu için)
  const tasKutulari: THREE.Box3[] = []; // yeniden doğma taşı modellerinin parçaları (tıklama kutusu için)
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const kutu = new THREE.Box3().setFromObject(m);
    kutular.push(kutu);
    if (/bindpoint|magicston/i.test(m.name)) tasKutulari.push(kutu);
    const anim = (m.userData as { anim?: { fps: number; kareler: string[] } }).anim;
    if (anim) {
      // Animasyonlu parça birleştirilmez: kendi malzemesi ve dünya konumlu kendi geometrisi olur
      const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
      if (m.matrixWorld.determinant() < 0 && g.index) { const ind = g.index.array as Uint16Array | Uint32Array; for (let i = 0; i + 2 < ind.length; i += 3) { const t = ind[i + 1]; ind[i + 1] = ind[i + 2]; ind[i + 2] = t; } }
      for (const ad of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(ad)) g.deleteAttribute(ad);
      if (!g.attributes.normal) g.computeVertexNormals();
      const std = m.material as THREE.MeshStandardMaterial;
      const mat = isiltiMi(anim) ? isiltiMalzemesi(kare(anim.kareler[0])) : new THREE.MeshLambertMaterial({ map: kare(anim.kareler[0]), transparent: std.transparent, alphaTest: std.alphaTest, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true }); // tek geçiş (orijinal motor gibi); iki geçişte three.js her karede gölgelendiriciyi yeniden hesaplıyordu
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1;
      ayriMeshler.push(mesh);
      animlar.push({ fps: anim.fps, kareler: anim.kareler.map(kare), malzeme: mat });
      return;
    }
    const g = m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    // Ayna (negatif ölçek) varsa üçgen yönünü düzelt
    if (m.matrixWorld.determinant() < 0 && g.index) {
      const ind = g.index.array as Uint16Array | Uint32Array;
      for (let i = 0; i + 2 < ind.length; i += 3) { const t = ind[i + 1]; ind[i + 1] = ind[i + 2]; ind[i + 2] = t; }
    }
    for (const ad of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(ad)) g.deleteAttribute(ad);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    const mat = m.material as THREE.Material;
    if (!gruplar.has(mat)) gruplar.set(mat, []);
    gruplar.get(mat)!.push(g.index ? g.toNonIndexed() : g);
  });
  const sonuc = new THREE.Group() as THREE.Group & { animlar?: DokuAnimasyonu[]; kutular?: THREE.Box3[]; tasKutulari?: THREE.Box3[]; orsKutulari?: THREE.Box3[] };
  sonuc.name = 'nesneler'; sonuc.animlar = animlar; sonuc.kutular = kutular; sonuc.tasKutulari = tasKutulari; sonuc.orsKutulari = orsKutulari;
  for (const m of ayriMeshler) sonuc.add(m);
  for (const [mat, geos] of gruplar) {
    const birlesik = mergeGeometries(geos, false);
    if (!birlesik) continue;
    const std = mat as THREE.MeshStandardMaterial;
    if (std.map) suzme(std.map, 'nesne', anizotropi); // eğik bakılan yüzeylerde (zemin, duvar) dokular bulanıklaşmasın
    const yeni = new THREE.MeshLambertMaterial({
      map: std.map ?? null, transparent: std.transparent, alphaTest: std.alphaTest || (std.map && !std.transparent ? 0 : 0),
      side: std.side, depthWrite: !std.transparent, forceSinglePass: true, // saydam+çift yüz: tek geçiş (bkz. yukarı)
    });
    if (std.alphaTest > 0) { yeni.alphaTest = std.alphaTest; yeni.transparent = false; yeni.depthWrite = true; }
    // Aynı dokulu tüm nesneler tek geometri olunca bütün harita hep çiziliyordu (görüş alanı kırpması işe yaramaz). Üçgenler HUCRE metrelik karelere bölünür:
    // yalnız görüş alanındaki kareler çizilir (büyük haritalarda — Luferson, El Morad — üçgen sayısı kat kat düşer). Malzeme ortak kalır (doku animasyonu bozulmaz).
    for (const p of HUCRE > 0 ? hucrelereBol(birlesik, HUCRE) : [birlesik]) {
      const mesh = new THREE.Mesh(p, yeni);
      mesh.name = mat.name;
      sonuc.add(mesh);
    }
    if (HUCRE > 0) birlesik.dispose();
  }
  return sonuc;
}

/** Bir kare hücrenin kenarı (metre). 256: 2048 m'lik haritada 8×8 hücre; küçük haritalarda (Moradon 512 m) 2×2. */
const HUCRE = Number(new URLSearchParams(location.search).get('hucre') ?? 256); // 0 = bölme yok (karşılaştırma için)

/** Üçgenleri ağırlık merkezlerine göre (x, z) karelerine böler; girdi indekssiz olmalı (3 köşe ardışık). */
function hucrelereBol(g: THREE.BufferGeometry, hucre: number): THREE.BufferGeometry[] {
  const konum = g.getAttribute('position') as THREE.BufferAttribute, normal = g.getAttribute('normal') as THREE.BufferAttribute, uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const kovalar = new Map<string, number[]>();
  const ucgen = konum.count / 3;
  for (let t = 0; t < ucgen; t++) {
    const i = t * 3;
    const cx = (konum.getX(i) + konum.getX(i + 1) + konum.getX(i + 2)) / 3, cz = (konum.getZ(i) + konum.getZ(i + 1) + konum.getZ(i + 2)) / 3;
    const anahtar = Math.floor(cx / hucre) + ',' + Math.floor(cz / hucre);
    let k = kovalar.get(anahtar); if (!k) kovalar.set(anahtar, k = []);
    k.push(t);
  }
  const sonuc: THREE.BufferGeometry[] = [];
  for (const liste of kovalar.values()) {
    const n = liste.length * 3, p = new Float32Array(n * 3), nr = new Float32Array(n * 3), u = new Float32Array(n * 2);
    let o = 0;
    for (const t of liste) for (let v = 0; v < 3; v++, o++) {
      const i = t * 3 + v;
      p[o * 3] = konum.getX(i); p[o * 3 + 1] = konum.getY(i); p[o * 3 + 2] = konum.getZ(i);
      nr[o * 3] = normal.getX(i); nr[o * 3 + 1] = normal.getY(i); nr[o * 3 + 2] = normal.getZ(i);
      u[o * 2] = uv.getX(i); u[o * 2 + 1] = uv.getY(i);
    }
    const yeni = new THREE.BufferGeometry();
    yeni.setAttribute('position', new THREE.BufferAttribute(p, 3)); yeni.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); yeni.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    yeni.computeBoundingSphere(); yeni.computeBoundingBox();
    sonuc.push(yeni);
  }
  return sonuc;
}
