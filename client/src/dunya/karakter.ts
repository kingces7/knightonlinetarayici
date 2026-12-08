// Animasyonlu karakter/canavar modeli (araclar/model ile üretilen .glb).
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as iskeletKopyala } from 'three/addons/utils/SkeletonUtils.js';
import { boyala, pelerinDokuAdlari } from './pelerinDoku.ts';
import { silahModelNo } from '../oyun/veri.ts';

const onbellek = new Map<string, Promise<GLTF>>();
type AnimBilgisi = Record<string, { animasyonlar: Record<string, { hiz: number; vurus: number | null; sure: number }> }>;
let animBilgisi: AnimBilgisi = {};

/** karakterler.json: her model için animasyon hızları (bir kez yüklenir). */
export async function animBilgisiYukle(): Promise<void> {
  try { animBilgisi = await (await fetch('/karakter/karakterler.json')).json(); } catch { animBilgisi = {}; }
}

/** silah.json: eşya numarası → takılacak eklem (iskelet ön-sıra numarası; 12 sağ el, 7 sol el). araclar: npm run silahlar */
let silahBilgisi: Record<string, { eklem: number; kalkan?: number; glb?: number }> = {}; // glb: modeli olmayan eşya için yedek model (aynı türden en yakın eşya)
export async function silahBilgisiYukle(): Promise<void> {
  try { silahBilgisi = await (await fetch('/silah/silah.json')).json(); } catch { silahBilgisi = {}; }
}

/** pelerin.json / kolluk.json: ırk → pelerinin ve klan kolluğunun takılacağı eklem. araclar: npm run pelerin */
let pelerinBilgisi: Record<string, { eklem: number }> = {}, kollukBilgisi: Record<string, { eklem: number }> = {};
export async function pelerinBilgisiYukle(): Promise<void> {
  const oku = async (yol: string) => { try { return await (await fetch(yol)).json(); } catch { return {}; } };
  [pelerinBilgisi, kollukBilgisi] = await Promise.all([oku('/pelerin/pelerin.json'), oku('/kolluk/kolluk.json')]);
}

const pelerinDokulari = new Map<string, Promise<THREE.Texture>>();
/** Pelerinin kumaşı ile kenar süsünü tek dokuda birleştirir; `renk` ≠ 0 ise kumaş (süs değil) o renkte yeniden üretilir. Kimlik+renk başına bir kez. */
function pelerinDokusu(kimlik: number, renk: number): Promise<THREE.Texture> {
  const anahtar = `${kimlik}_${renk}`;
  let p = pelerinDokulari.get(anahtar);
  if (!p) {
    const [kumas, sus] = pelerinDokuAdlari(kimlik), resim = (ad: string) => new THREE.ImageLoader().loadAsync(`/pelerin/doku/${ad}.png`);
    p = Promise.all([resim(kumas), sus ? resim(sus) : null]).then(([k, s]) => {
      const tuval = document.createElement('canvas'); tuval.width = k.width; tuval.height = k.height;
      const c = tuval.getContext('2d')!; c.drawImage(k, 0, 0);
      if (renk) { const veri = c.getImageData(0, 0, k.width, k.height); boyala(veri.data, renk); c.putImageData(veri, 0, 0); }
      if (s) c.drawImage(s, 0, 0, k.width, k.height);
      const doku = new THREE.CanvasTexture(tuval); doku.flipY = false; doku.colorSpace = THREE.SRGBColorSpace; // glTF UV düzeni
      return doku;
    });
    pelerinDokulari.set(anahtar, p);
  }
  return p;
}

function yukle(url: string): Promise<GLTF> {
  let p = onbellek.get(url);
  if (!p) { p = new GLTFLoader().loadAsync(url); onbellek.set(url, p); }
  return p;
}
/** Önbellekteki model dosyasını bırakır (Drop Editor: açık sayfada olmayan modeller bellekte birikmesin). Yaratılmış kopyalar etkilenmez. */
export function modelBirak(url: string): void { onbellek.delete(url); }
/** Sahneden çıkarılan modelin ekran kartı belleğini boşaltır (yükleyicinin önbelleği durur; yeniden çizilirse yeniden gönderilir). Editör önizlemeleri. */
export function modelBosalt(model: KarakterModeli): void {
  model.kok.removeFromParent();
  model.kok.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    if (m.isSkinnedMesh) m.skeleton.dispose();
    m.geometry.dispose();
    for (const mat of ([] as THREE.Material[]).concat(m.material)) { (mat as THREE.MeshStandardMaterial).map?.dispose(); mat.dispose(); }
  });
}

export class KarakterModeli {
  readonly kok: THREE.Object3D;
  private karistirici: THREE.AnimationMixer;
  private klipler = new Map<string, THREE.AnimationClip>();
  private aktif: THREE.AnimationAction | null = null;
  aktifAd = '';
  /** Animasyon hız çarpanları (ad -> çarpan); varsayılan 1. */
  readonly hizlar = new Map<string, number>();
  /** Animasyon adı -> vuruş anı (sn, hız uygulanmış; orijinal NeedStrike: hasarın/vuruş efektinin işlendiği kare). */
  readonly vurusZamanlari = new Map<string, number>();
  /** Performans: ekran dışındayken animasyon ~0,1 sn'de bir (biriken süreyle) ilerler; ekrana girince `yakala()` ile çizimden önce tam güncellenir. */
  ekranDisi = false;
  private birikenDt = 0;

  private constructor(kok: THREE.Object3D, klipler: THREE.AnimationClip[]) {
    this.kok = kok;
    this.karistirici = new THREE.AnimationMixer(kok);
    for (const k of klipler) this.klipler.set(k.name, k);
    let ortak: THREE.Skeleton | null = null;
    kok.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh) return;
      m.frustumCulled = false;
      // Performans: GLTFLoader/SkeletonUtils her parçaya ayrı iskelet kopyası verir; aynı kemik+ters matrisli parçalar tek iskeleti paylaşır (kemik matrisi ve iskelet dokusu kare başı bir kez)
      const s = m.skeleton;
      if (!ortak) ortak = s;
      else if (s !== ortak && s.bones.length === ortak.bones.length && s.bones.every((b, i) => b === ortak!.bones[i] && s.boneInverses[i].equals(ortak!.boneInverses[i]))) m.bind(ortak, m.bindMatrix);
    });
  }

  static async olustur(url: string): Promise<KarakterModeli> {
    const g = await yukle(url);
    const m = new KarakterModeli(iskeletKopyala(g.scene), g.animations);
    const no = /\/(\d+)\.glb$/.exec(url)?.[1];
    for (const [ad, b] of Object.entries(no ? animBilgisi[no]?.animasyonlar ?? {} : {})) { if (b.hiz > 0) m.hizlar.set(ad, b.hiz); if (b.vurus && b.hiz > 0) m.vurusZamanlari.set(ad, b.vurus / b.hiz); }
    return m;
  }

  var(ad: string): boolean { return this.klipler.has(ad); }

  /** Ekipman yuvası → gövde parçası (modelde `parca_<ad>_giyili` ve `parca_<ad>_ciplak` düğümleri bulunur). */
  private static readonly GIYIM_YUVALARI: [string, number][] = [['bas', 1], ['govde', 4], ['bacak', 10], ['el', 12], ['ayak', 13]];
  private giyimImzasi = '';
  /** Giyilen eşyaya göre parçaları açar/kapatır: yuvada eşya varsa giyili parça, yoksa çıplak parça görünür. */
  // ---- Eşyaya göre giyinme (ırk modelleri): zırh parçası giyim/<ırk>/<kaynak>.glb, modelin iskeletine bağlanır; çıplak parça gizlenir.
  private giyimNesneleri = new Map<string, { kaynak: number; nesne: THREE.SkinnedMesh | null }>();
  private static giyimDizini: Record<string, number[]> | null = null;
  private static giyimDizinYukle: Promise<void> | null = null;
  private static readonly DINAMIK_YUVALAR: [string, number][] = [['bas', 1], ['govde', 4], ['bacak', 10], ['el', 12], ['ayak', 13]];
  /** Çıplak ırk modeli mi (parca_<yuva>_ciplak var, parca_<yuva>_giyili yok)? */
  private get irkModeli(): boolean { let v = false; this.kok.traverse((o) => { if (/^parca_[a-z]+_ciplak$/.test(o.name)) v = true; if (/^parca_[a-z]+_giyili$/.test(o.name)) v = false; }); return v; }
  private taban(): THREE.SkinnedMesh | null { let s: THREE.SkinnedMesh | null = null; this.kok.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!s && m.isSkinnedMesh && !o.name.startsWith('giyim_')) s = m; }); return s; }
  /**
   * Giyilen eşyalara göre zırh parçalarını yükler/değiştirir. `kaynaklar[yuva]` = eşyanın görünüm kaynağı (0 = çıplak). Yükleme asenkron; her çağrı yalnız değişen yuvalara dokunur.
   */
  giyimUygula(irk: number, kaynaklar: Record<string, number>): void {
    if (!irk) return;
    if (!KarakterModeli.giyimDizini) { KarakterModeli.giyimDizinYukle ??= fetch('/giyim/dizin.json').then((r) => r.json()).then((d) => { KarakterModeli.giyimDizini = d; }).catch(() => { KarakterModeli.giyimDizini = {}; }); void KarakterModeli.giyimDizinYukle.then(() => this.giyimUygula(irk, kaynaklar)); return; }
    for (const [yuva] of KarakterModeli.DINAMIK_YUVALAR) {
      const k = kaynaklar[yuva] ?? 0, mevcut = this.giyimNesneleri.get(yuva);
      if ((mevcut?.kaynak ?? 0) === k) continue;
      if (mevcut?.nesne) { mevcut.nesne.removeFromParent(); }
      this.giyimNesneleri.set(yuva, { kaynak: k, nesne: null });
      const ciplak = (goster: boolean) => this.kok.traverse((o) => { if (o.name === `parca_${yuva}_ciplak`) o.visible = goster; });
      if (!k || !(KarakterModeli.giyimDizini[String(irk)] ?? []).includes(k)) { ciplak(true); continue; } // eşyanın bu ırk için görünümü yok: çıplak kalır
      void yukle(`/giyim/${irk}/${k}.glb`).then((g) => {
        const t = this.giyimNesneleri.get(yuva); if (!t || t.kaynak !== k) return; // bu arada başka eşya giyildi
        const kaynakMesh = (() => { let m: THREE.SkinnedMesh | null = null; g.scene.traverse((o) => { const s = o as THREE.SkinnedMesh; if (!m && s.isSkinnedMesh) m = s; }); return m as THREE.SkinnedMesh | null; })();
        const taban = this.taban(); if (!kaynakMesh || !taban) return;
        const mesh = new THREE.SkinnedMesh(kaynakMesh.geometry, kaynakMesh.material);
        mesh.name = `giyim_${yuva}`; mesh.frustumCulled = false; mesh.bind(taban.skeleton, taban.bindMatrix);
        taban.parent?.add(mesh); t.nesne = mesh; ciplak(false);
      }).catch(() => ciplak(true));
    }
  }

  giyimAyarla(ekipman: ({ no: number; kaynak?: number } | null)[], irk = 0): void {
    if (irk && this.irkModeli) { const k: Record<string, number> = {}; for (const [y, s] of KarakterModeli.DINAMIK_YUVALAR) k[y] = ekipman[s]?.kaynak ?? 0; this.giyimUygula(irk, k); return; }
    const imza = KarakterModeli.GIYIM_YUVALARI.map(([, y]) => (ekipman[y] ? 1 : 0)).join('');
    if (imza === this.giyimImzasi) return;
    this.giyimImzasi = imza;
    const giyili = new Map(KarakterModeli.GIYIM_YUVALARI.map(([ad, y]) => [ad, !!ekipman[y]]));
    this.kok.traverse((o) => {
      const m = /^parca_([a-z]+)_(giyili|ciplak)$/.exec(o.name); if (!m) return;
      o.visible = (m[2] === 'giyili') === giyili.get(m[1]);
    });
  }

  // ---- Elde taşınan eşyalar (.n3cplug → /silah/<eşya no>.glb): ilgili el kemiğine takılır.
  private static readonly EKLEM_SAG = 12; // UPC_DefaultLooks.tbl iJointRH / iJointLH / iJointLH2 (sütun 18-20; oyuncu ırklarında hep 12/7/5)
  private static readonly EKLEM_SOL = 7;
  private static readonly EKLEM_KALKAN = 5;
  private plugler = new Map<string, { no: number; nesne: THREE.Object3D; kemik: THREE.Object3D }>();
  kemikBul(i: number): THREE.Object3D | null {
    let sonuc: THREE.Object3D | null = null;
    this.kok.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!sonuc && m.isSkinnedMesh && m.skeleton.bones[i]) sonuc = m.skeleton.bones[i]; });
    return sonuc;
  }
  private istenenPlug = new Map<string, number>();
  /** `yuva` ('sag' | 'sol') için eşya modelini takar; no = 0 ya da modeli yoksa kaldırır. */
  async plugTak(yuva: string, no: number): Promise<void> {
    this.istenenPlug.set(yuva, no);
    const eski = this.plugler.get(yuva);
    if (eski?.no === no) return;
    if (eski) { eski.kemik.remove(eski.nesne); this.plugler.delete(yuva); }
    let model = silahModelNo(no); // Item Editor kopyası kaynağının modelini kullanır
    if (!silahBilgisi[String(model)]) model -= model % 1000; // artılı eşya (ör. 126010006 = +6) temel eşyanın modelini kullanır; silah.json yalnız temel numaraları içerir
    const bilgi = no ? silahBilgisi[String(model)] : undefined;
    if (!bilgi) return;
    // Orijinal (PlayerBase::PlugSet): bağlanacak eklem eşyanın dosyasındaki değil, ELİN yuvasına göre looks tablosundan gelir: sağ el ucu (RH), sol el ucu (LH), kalkan = sol kol (LH2).
    const eklem = yuva === 'sag' ? KarakterModeli.EKLEM_SAG : bilgi.kalkan ? KarakterModeli.EKLEM_KALKAN : KarakterModeli.EKLEM_SOL;
    const kemik = this.kemikBul(eklem); if (!kemik) return;
    try {
      const g = await yukle(`/silah/${bilgi.glb ?? model}.glb`);
      if (this.istenenPlug.get(yuva) !== no || this.plugler.get(yuva)) return; // yüklenirken eşya değişti/çıkarıldı ya da başka bir istek taktı
      const nesne = g.scene.clone(true);
      kemik.add(nesne);
      this.plugler.set(yuva, { no, nesne, kemik });
    } catch { /* model yoksa elde bir şey görünmez */ }
  }

  /**
   * Bütün modelin (gövde, zırh, silah, pelerin) saydamlığı (orijinal PlayerBase::Render, FlickerFactorSet: m_Chr.Render() TFACTOR alfasıyla). a >= 1: özgün malzemelere döner.
   * Malzemeler aynı modelin bütün kopyalarıyla ORTAK olduğundan yalnız bu karakterin meshleri için klonlanır; bitince klonlar dispose edilir. depthWrite orijinaldeki gibi açık kalır.
   */
  private alfaOzgun = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  alfaAyarla(a: number): void {
    if (a >= 1) {
      for (const [mesh, ozgun] of this.alfaOzgun) { for (const m of ([] as THREE.Material[]).concat(mesh.material)) m.dispose(); mesh.material = ozgun; }
      this.alfaOzgun.clear(); return;
    }
    this.kok.traverse((o) => {
      const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
      let ozgun = this.alfaOzgun.get(mesh);
      if (!ozgun) { // yeni mesh (zırh/silah blink sırasında yüklenmiş olabilir): klonla
        ozgun = mesh.material; this.alfaOzgun.set(mesh, ozgun);
        mesh.material = Array.isArray(ozgun) ? ozgun.map((m) => m.clone()) : ozgun.clone();
      }
      const oz = ([] as THREE.Material[]).concat(ozgun), kl = ([] as THREE.Material[]).concat(mesh.material);
      kl.forEach((m, i) => { m.transparent = true; m.opacity = oz[i].opacity * a; m.alphaTest = oz[i].alphaTest * a; }); // alphaTest opaklıkla çarpıldığı için aynı oranda düşer (yoksa delikli dokular kaybolur)
    });
  }

  // ---- Klan ekleri: pelerin (sırt) ve klan kolluğu. Yüklenirken istek değişirse (klan bozuldu, ayrıldı) geç gelen model takılmaz.
  private ekler = new Map<string, { anahtar: string; nesne: THREE.Object3D; kemik: THREE.Object3D }>();
  private istenenEk = new Map<string, string>();
  private async ekTak(yuva: string, anahtar: string, eklem: number | undefined, nesneYukle: () => Promise<THREE.Object3D>): Promise<void> {
    this.istenenEk.set(yuva, anahtar);
    const eski = this.ekler.get(yuva);
    if (eski?.anahtar === anahtar) return;
    if (eski) { eski.kemik.remove(eski.nesne); this.ekler.delete(yuva); }
    const kemik = anahtar && eklem !== undefined ? this.kemikBul(eklem) : null;
    if (!kemik) return;
    try {
      const nesne = await nesneYukle();
      if (this.istenenEk.get(yuva) !== anahtar || this.ekler.has(yuva)) return;
      kemik.add(nesne);
      this.ekler.set(yuva, { anahtar, nesne, kemik });
    } catch { /* model ya da doku yoksa görünmez */ }
  }

  /** Irka uygun pelerini sırtına takar; kimlik < 0 kaldırır. `renk`: klanın boya rengi 0xRRGGBB (0 = boyasız). */
  pelerinTak(irk: number, kimlik: number, renk = 0): Promise<void> {
    const bilgi = pelerinBilgisi[String(irk)];
    return this.ekTak('pelerin', kimlik >= 0 && bilgi ? `${irk}_${kimlik}_${renk}` : '', bilgi?.eklem, async () => {
      const [g, doku] = await Promise.all([yukle(`/pelerin/${irk}.glb`), pelerinDokusu(kimlik, renk)]);
      const nesne = g.scene.clone(true);
      nesne.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return;
        const malzeme = (m.material as THREE.MeshStandardMaterial).clone();
        malzeme.map = doku; malzeme.alphaTest = 0.5; // desenli pelerinlerin alt kenarı kesiktir
        m.material = malzeme;
      });
      return nesne;
    });
  }

  /** Klan kolluğu (orijinal PlayerBase::KnightsInfoSet): klan derecesi 1–5; başka değer kaldırır. */
  kollukTak(irk: number, derece: number): Promise<void> {
    const bilgi = kollukBilgisi[String(irk)];
    return this.ekTak('kolluk', derece >= 1 && derece <= 5 && bilgi ? `${irk}_${derece}` : '', bilgi?.eklem, async () => (await yukle(`/kolluk/${irk}_${derece}.glb`)).scene.clone(true));
  }

  /**
   * Oyuncu iskeletinde animasyonlar silah türüne göre numaralıdır (32_breath_sword0, 33_attack_sword0_A…).
   * Silah türü (eşya tablosu sütun 10) → [bekleme, saldırı A, saldırı B, skill A, skill B] animasyon numaraları. Eşleşme adlardan çıkarıldı
   * (X0 = tek el, Twohand/Twoblunt = iki el); orijinal istemci kodu olmadığı için sınıflandırma varsayımdır.
   */
  private static readonly SILAH_AILESI: Record<number, [number, number, number, number, number]> = {
    0: [86, 87, 88, 0, 0], // silahsız: yumruk
    1000: [44, 45, 46, 118, 119], // çift silah (ANI_DUAL_BREATH_A, ATTACK_A0/A1, SKILL_DUAL0/1)
    11: [38, 39, 40, 116, 117], 21: [32, 33, 34, 128, 129], 22: [50, 51, 52, 134, 135],
    // 32 (iki el balta): orijinalde ANI_BLUNT2H (62-64); 71-73 tek el baltanın B ailesidir
    31: [68, 69, 70, 112, 113], 32: [62, 63, 64, 132, 133],
    41: [56, 57, 58, 120, 121], 42: [62, 63, 64, 122, 123],
    181: [56, 57, 58, 120, 121], // rahip gürzü (sunucu WEAPON_KIND_MACE): küt silah ailesi
    51: [74, 75, 76, 126, 127], 52: [80, 81, 82, 124, 125], 70: [92, 96, 97, 0, 0], 71: [93, 96, 97, 0, 0],
    60: [98, 99, 100, 0, 0], // kalkan (ANI_SHIELD_BREATH_A, ATTACK_A0/A1)
    110: [0, 39, 39, 0, 0], // asa: özel duruş yok, saldırı hep ANI_DAGGER_ATTACK_A0 (orijinal JudgeAnimationAttack)
  };
  /** Ağır silah ailesi (orijinal ANI_*_BREATH_B / ATTACK_B0/B1): [bekleme, saldırı 1, saldırı 2]; skill hareketleri A ailesindekiyle aynı. Anahtar 1000 = çift silah. */
  private static readonly SILAH_AILESI_B: Record<number, [number, number, number]> = { 21: [35, 36, 37], 31: [71, 72, 73], 41: [59, 60, 61], 181: [59, 60, 61], 1000: [47, 48, 49] };
  private aile: [number, number, number, number, number] | null = null;
  /** Yürüme/koşma/geri animasyonları (hız buff'ında hızlanır: orijinalde animasyon hızı m_fMoveDelta ile çarpılır). */
  private static readonly HAREKET = new Set(['yuru', 'kos', 'geri']);
  /** Saldırı hızı büyüsü çarpanı: temel vuruş klipleri (orijinal PSA_ATTACK) bu hızla oynar. */
  saldiriCarpani = 1;
  private hareketCarpaniDeger = 1;
  get hareketCarpani(): number { return this.hareketCarpaniDeger; }
  set hareketCarpani(c: number) {
    if (c === this.hareketCarpaniDeger) return;
    this.hareketCarpaniDeger = c;
    if (this.aktif && KarakterModeli.HAREKET.has(this.aktifAd)) { const g = this.aktifAd; this.aktifAd = ''; this.calistir(g, true, 0); }
  }
  private silahTipi = -1;
  private savasDurusuDeger = false;
  /** Düşman hedef seçiliyken true: bekleme animasyonu silahlı savaş duruşu olur. */
  get savasDurusu(): boolean { return this.savasDurusuDeger; }
  set savasDurusu(d: boolean) {
    if (d === this.savasDurusuDeger) return;
    this.savasDurusuDeger = d;
    if (this.aktifAd === 'bekle') { this.aktifAd = ''; this.calistir('bekle', true, 0.2); }
  }
  private basKemigi: THREE.Object3D | null | undefined;
  /** Başın dünya konumu (ad etiketini karakterin görünen merkezine oturtmak için); baş kemiği yoksa false. */
  basKonumu(hedef: THREE.Vector3): boolean {
    if (this.basKemigi === undefined) { this.basKemigi = null; this.kok.traverse((o) => { if (!this.basKemigi && (o as THREE.Bone).isBone && /head/i.test(o.name)) this.basKemigi = o; }); }
    if (!this.basKemigi) return false;
    this.basKemigi.getWorldPosition(hedef); return true;
  }
  /**
   * Ad etiketinin bağlandığı sabit yükseklik (model yerel y): baş kemiğine (ve alt kemiklerine) bağlı köşelerin bağlama pozundaki en yükseği.
   * Kask/giysi parçaları ve silahlar sayılmaz, animasyonla oynamaz; bir kez hesaplanır. Baş kemiği yoksa null (çağıran model kutusunu kullanır).
   */
  basTepesi(): number | null {
    if (this.basUst !== undefined) return this.basUst;
    let bas: THREE.Object3D | null = null, ciplakVar = false;
    this.kok.traverse((o) => { if (!bas && (o as THREE.Bone).isBone && /head$/i.test(o.name)) bas = o; if (/_ciplak$/.test(o.name)) ciplakVar = true; });
    if (!bas) return (this.basUst = null);
    const aile = new Set<THREE.Object3D>(); (bas as THREE.Object3D).traverse((o) => { aile.add(o); });
    let ust = -Infinity, bagY: number | null = null; const v = new THREE.Vector3();
    this.kok.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.name.startsWith('giyim_') || (ciplakVar && /_giyili/.test(`${m.name} ${m.parent?.name ?? ''}`))) return;
      const kemikler = m.skeleton.bones, p = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
      const bi = kemikler.indexOf(bas as unknown as THREE.Bone); if (bi >= 0) bagY ??= new THREE.Vector3().setFromMatrixPosition(m.skeleton.boneInverses[bi].clone().invert()).y;
      for (let i = 0; i < p.count; i++) {
        let w = 0;
        for (const [k, a] of [[si.getX(i), sw.getX(i)], [si.getY(i), sw.getY(i)], [si.getZ(i), sw.getZ(i)], [si.getW(i), sw.getW(i)]]) if (aile.has(kemikler[k])) w += a;
        if (w >= 0.5) ust = Math.max(ust, v.fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix).y);
      }
    });
    if (!Number.isFinite(ust)) { if (bagY === null) return (this.basUst = null); ust = bagY + 0.25; } // başa bağlı köşe yok (ör. Heppa): kemiğin üstüne tipik baş boyu
    // Oyunda görünen duruş bekleme pozudur (kambur modellerde baş bağlama pozundan aşağıda): baş kemiğinin "bekle" ilk karesindeki yüksekliği + başın kemik üstündeki boyu
    const bekleBas = this.beklemedekiY(bas);
    return (this.basUst = bekleBas === null || bagY === null ? ust : bekleBas + (ust - bagY));
  }
  /** Orijinal CN3Chr::Height (FindMinMax): kemiklerin en yüksek noktası (bekleme duruşu); kemik açıklığı 0,5 m'den azsa üstten 0,25 m eklenir. Canavar adı bunun %10 üstüne konur. */
  kemikTepesi(): number | null {
    if (this.kemikUst !== undefined) return this.kemikUst;
    let alt = Infinity, ust = -Infinity;
    this.kok.traverse((o) => { if (!(o as THREE.Bone).isBone) return; const y = this.beklemedekiY(o); if (y !== null) { alt = Math.min(alt, y); ust = Math.max(ust, y); } });
    if (!Number.isFinite(ust)) return (this.kemikUst = null);
    return (this.kemikUst = ust - alt < 0.5 ? ust + 0.25 : ust);
  }
  private kemikUst: number | null | undefined;
  /** Bir düğümün "bekle" animasyonunun ilk karesindeki model yerel yüksekliği (sahneye dokunmadan, izlerden hesaplanır). */
  private beklemedekiY(dugum: THREE.Object3D): number | null {
    const klip = this.klipler.get('bekle'); if (!klip) return null;
    const ilk = (ad: string) => klip.tracks.find((t) => t.name === ad)?.values;
    const toplam = new THREE.Matrix4(), yerel = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (let n: THREE.Object3D | null = dugum; n && n !== this.kok; n = n.parent) {
      const vp = ilk(`${n.name}.position`), vq = ilk(`${n.name}.quaternion`), vs = ilk(`${n.name}.scale`);
      p.copy(n.position); q.copy(n.quaternion); s.copy(n.scale);
      if (vp) p.fromArray(vp); if (vq) q.fromArray(vq); if (vs) s.fromArray(vs);
      toplam.premultiply(yerel.compose(p, q, s));
    }
    return new THREE.Vector3().setFromMatrixPosition(toplam).y;
  }
  private basUst: number | null | undefined;
  /** İlk 18 animasyon numarası standart adlarla saklanır (karakterGlb ROLLER); skill tablosu bunlardan büyü hazırlık hareketlerini (16, 17 = ANI_SPELLMAGIC0_A/B) numarayla ister. */
  private static readonly ADLI_NUMARALAR: Record<number, string> = { 16: 'buyu0', 17: 'buyu1' };
  private klipNo(no: number): string | undefined {
    if (!no) return undefined;
    const adli = KarakterModeli.ADLI_NUMARALAR[no]; if (adli) return this.klipler.has(adli) ? adli : undefined;
    for (const ad of this.klipler.keys()) if (ad.startsWith(`${no}_`)) return ad;
    return undefined;
  }
  // ---- Hareket ederken saldırı (orijinal PlayerBase::Action PSA_ATTACK: IsMovingNow → ANI_ATTACK_WITH_WEAPON_WHEN_MOVE = 14, "yalnız üst gövde").
  // Kemikler iki gruba bölünür: üst gövde (göğüs, omuz, kol, boyun, baş) saldırı animasyonunu oynar, bacak/kalça koşmayı sürdürür.
  private static readonly UST_KEMIKLER = new Set(['Chest', 'Chest2', 'LeftCollar', 'LeftShoulder', 'LeftElbow', 'RightCollar', 'RightShoulder', 'RightElbow', 'Neck', 'Head']);
  private bolunmus = new Map<string, { ust: THREE.AnimationClip; alt: THREE.AnimationClip }>();
  private ustSaldiriAktif = false;
  private bol(klip: THREE.AnimationClip): { ust: THREE.AnimationClip; alt: THREE.AnimationClip } {
    let b = this.bolunmus.get(klip.name);
    if (!b) {
      const ustMu = (iz: THREE.KeyframeTrack) => KarakterModeli.UST_KEMIKLER.has(iz.name.split('.')[0]);
      b = { ust: new THREE.AnimationClip(klip.name + '_ust', klip.duration, klip.tracks.filter(ustMu)), alt: new THREE.AnimationClip(klip.name + '_alt', klip.duration, klip.tracks.filter((t) => !ustMu(t))) };
      this.bolunmus.set(klip.name, b);
    }
    return b;
  }
  /** Koşarken/yürürken saldırı: üst gövde 14 numaralı animasyonu bir kez oynar, alt gövde hareket animasyonuna devam eder. */
  ustSaldiri(skillAnimNo?: number, klipAdi?: string): void {
    if (this.ustSaldiriAktif || this.oturAsama !== 'yok' || (this.aktifAd !== 'kos' && this.aktifAd !== 'yuru' && !(klipAdi && (this.aktifAd === 'bekle' || this.aktifAd === 'geri')))) return;
    // Skill kullanılırken skill tablosundaki animasyon (yürüyerek de) üst gövdede oynar; numara yoksa/26 ise silahın hareket-saldırısı (14).
    const skillAd = skillAnimNo && skillAnimNo !== 26 ? this.klipNo(skillAnimNo) : null;
    const saldiri = (klipAdi ? this.klipler.get(klipAdi) : undefined) ?? (skillAd ? this.klipler.get(skillAd) : undefined) ?? [...this.klipler.values()][[0, 1060, 70].includes(this.silahTipi) ? 15 : 14] /* 14/15 = MoveAttack_Weapon/Naked; sağ el boşsa (silahsız, yalnız kalkan, yay) 15 */, hareket = this.aktif?.getClip();
    if (!saldiri || !hareket || !this.aktif) return;
    const ust = this.bol(saldiri).ust, alt = this.bol(hareket).alt;
    if (!ust.tracks.length || !alt.tracks.length) return;
    this.ustSaldiriAktif = true;
    const altEylem = this.karistirici.clipAction(alt); altEylem.reset(); altEylem.timeScale = this.aktif.timeScale; altEylem.play();
    this.aktif.crossFadeTo(altEylem, 0.05, false); this.aktif = altEylem;
    const ustHiz = (this.hizlar.get(saldiri.name) || 1) * (skillAd || klipAdi ? 1 : this.saldiriCarpani); // üst gövde animasyonu kendi hızıyla (hareket animasyonunun hızıyla değil)
    const ustEylem = this.karistirici.clipAction(ust); ustEylem.reset(); ustEylem.timeScale = ustHiz; ustEylem.setLoop(THREE.LoopOnce, 1); ustEylem.clampWhenFinished = false; ustEylem.play(); ustEylem.fadeIn(0.05);
    const ad = this.aktifAd;
    setTimeout(() => {
      ustEylem.fadeOut(0.08); this.ustSaldiriAktif = false;
      if (this.aktifAd === ad) { this.aktifAd = ''; this.calistir(ad, true, 0.08); } // tam hareket animasyonuna dön
    }, Math.max(150, ust.duration * 1000 / Math.max(0.1, ustHiz)));
  }
  /**
   * Hasar alma (orijinal PlayerBase::Action PSA_STRUCK). Durum tablosu (sTableAction): yalnız BASIC/STRUCK durumundan girilir; saldırı (PSA_ATTACK), skill/büyü, oturma ve
   * ölüm sürerken darbe animasyonu OYNAMAZ (vuruş saldırıyı bölmez). Oyuncuda her zaman yalnız ÜST GÖVDEDE (AniUpperSet; bacaklar bekleme/yürümeye devam eder).
   * Oyuncu iskeletinde struck0..2 tek karelik duruştur (başlangıç = bitiş kare, 1 kare/sn): tam gövde oynatılınca son karede donup kalıyordu.
   * Canavarlarda (NPC) bütün vücut (oynatRastgele) varliklar.ts'te çağrılır.
   */
  darbeOynat(_ustGovde = true): void {
    const a = this.aktif, bos = ['bekle', 'yuru', 'kos', 'geri'].includes(this.aktifAd) || !a || !a.isRunning() || a.time >= a.getClip().duration - 1e-3;
    if (!bos || this.oturAsama !== 'yok') return;
    const ad = `darbe${Math.floor(Math.random() * 3)}`;
    if (this.klipler.has(ad)) this.ustSaldiri(undefined, ad); // üst gövde darbesi sürerken (ustSaldiriAktif) yenisi başlamaz
  }
  /**
   * Bir temel saldırı klibi (saldir0/saldir1) hâlâ oynuyor mu? Orijinal (PlayerBase::TickAnimation, PSA_ATTACK döngülü): sürekli saldırıda vuruş klibi
   * sonuna kadar oynar, bitince yenisi (A0/A1 rastgele) başlar; vuruşlar arasında bekleme duruşuna dönülmez.
   */
  saldiriKlibiSuruyor(): boolean {
    if (!this.aktif || !this.aktifAd.startsWith('saldir')) return false;
    const sure = this.aktif.getClip().duration;
    return this.aktif.isRunning() && this.aktif.time < sure - 1e-3;
  }
  /** Numaralı animasyonu (ör. 104 selamlama) bir kez oynatır; süresini (sn) döndürür, yoksa 0. */
  /** Numaralı animasyonun süresi (sn); yoksa 0. */
  /** Numaralı animasyonun GERÇEK oynama süresi (sn): klip süresi animasyon hızına (fFrmPerSec) bölünür, `oynat` dönüş değeriyle aynı. */
  numaraSure(no: number): number { const ad = this.klipNo(no); return ad ? (this.klipler.get(ad)?.duration ?? 0) / (this.hizlar.get(ad) || 1) : 0; }
  /** Numaralı animasyonda vuruşun işlendiği an (sn, hız uygulanmış); yoksa 0. */
  numaraVurus(no: number): number { const ad = this.klipNo(no); return ad ? this.vurusZamanlari.get(ad) ?? 0 : 0; }
  numaraOynat(no: number): number { const ad = this.klipNo(no); return ad ? this.oynat(ad, false, 0.1) : 0; }
  /** Eldeki silahın türüne göre bekleme/saldırı/skill animasyonlarını seçer (0 = silahsız). Silah değişince bekleme yenilenir. */
  silahAyarla(tip: number, solTip = 0, agirlik = 0): void {
    // Orijinal JudgeAnimationBreath: sağda kılıç/balta + solda kılıç/balta = çift silah (ANI_DUAL); sağ el boş + solda kalkan = kalkan duruşu; yoksa sağ eldeki silaha göre.
    const cift = (t: number) => t === 21 || t === 31;
    // Ağırlık (eşya tablosu siWeight, birim 0,1): sağ el kılıç/balta ≥ 5,0 ya da gürz ≥ 8,0 ise B ailesi (ağır duruş ve vuruşlar); çift silahta sağ elin ağırlığına göre.
    const agir = (tip === 21 || tip === 31) ? agirlik >= 50 : (tip === 41 || tip === 181) ? agirlik >= 80 : false;
    const anahtar = (cift(tip) && cift(solTip) ? 1000 : !tip && solTip === 60 ? 1060 : tip) + (agir ? 100000 : 0);
    if (anahtar === this.silahTipi) return;
    this.silahTipi = anahtar;
    const temel = anahtar % 100000;
    const aile = temel === 1000 ? KarakterModeli.SILAH_AILESI[1000] : temel === 1060 ? KarakterModeli.SILAH_AILESI[60] : (KarakterModeli.SILAH_AILESI[tip] ?? KarakterModeli.SILAH_AILESI[21]);
    const b = agir ? KarakterModeli.SILAH_AILESI_B[temel === 1000 ? 1000 : tip] : undefined;
    this.aile = this.klipNo(32) ? (b ? [b[0], b[1], b[2], aile[3], aile[4]] : aile) : null; // numaralı animasyonu olmayan modellerde (canavar) yok
    if (this.aktifAd === 'bekle') { this.aktifAd = ''; this.calistir('bekle', true, 0.2); }
  }
  /** Fiziksel skill animasyonu: silah türüne özgü skill hareketi (A ya da B), yoksa büyü hareketi. Süreyi döndürür. */
  beceriOynat(animNo?: number, yay = false): number {
    if (yay && animNo) { const ad = this.klipNo(animNo); if (ad) return this.oynat(ad, false, 0.08); } // yay: 26 = Shoot_Arrow_A (gerilme)
    // Skill tablosundaki animasyon numarası (iSelfAnimID1) oyuncu iskeletinde doğrudan animasyon numarasıdır (153 dribble, 154 shoot, 24 magic4…).
    // 26 (Shoot_Arrow_A) yakın dövüş skill'lerinde de yazılı: yay animasyonu silahla uyuşmaz, bu yüzden silahın saldırı animasyonu kullanılır (varsayım).
    // klibi boş modeller de var (ör. El Morad savaşçı kadın/erkek 136, Blade of hate): karakter donmasın, silah saldırısına düşülür
    if (animNo && animNo !== 26 && this.numaraSure(animNo) > 0.05) return this.oynat(this.klipNo(animNo)!, false, 0.08);
    return this.oynatRastgele('saldir', 2, false, 0.08);
  }
  /** `onek0..onek(adet-1)` animasyonlarından var olan birini rastgele oynatır (ör. darbe0-2, olum0-1, saldir0-1). */
  oynatRastgele(onek: string, adet: number, tekrar = false, gecis = 0.1): number {
    const adaylar = Array.from({ length: adet }, (_, i) => `${onek}${i}`).filter((a) => this.klipler.has(a) || (this.aile !== null && onek === 'saldir'));
    if (!adaylar.length) return 0;
    return this.oynat(adaylar[Math.floor(Math.random() * adaylar.length)], tekrar, gecis);
  }

  /** Özgün adı olmayan modellerde (oyuncu iskeleti) saldırı animasyonları silah türüne göre adlandırılmıştır; aile seçilmediyse kılıç (sword0). */
  private static readonly YEDEK_AD: Record<string, string> = { saldir0: '33_attack_sword0_A', saldir1: '34_attack_sword0_B' };

  /**
   * Animasyonu oynatır. tekrar=false ise son karede durur. Bitiş süresini (sn) döndürür.
   * Oturma animasyonları sürerken 'bekle' çağrıları yok sayılır; başka bir animasyon isteği (yürüme, darbe…) oturmayı bitirir.
   */
  oynat(ad: string, tekrar = true, gecis = 0.15): number {
    if (this.oturAsama !== 'yok') {
      if (ad === 'bekle') return 0;
      this.oturAsama = 'yok'; this.oturHedef = 0;
    }
    return this.calistir(ad, tekrar, gecis);
  }

  private calistir(ad: string, tekrar: boolean, gecis: number): number {
    let gercek = this.klipler.has(ad) ? ad : KarakterModeli.YEDEK_AD[ad] ?? ad;
    // Orijinal (JudgeAnimationBreath): silaha özgü bekleme duruşu YALNIZCA düşman bir hedef varken; aksi hâlde normal soluma (ANI_BREATH).
    if (this.aile) { const f = ad === 'bekle' ? (this.savasDurusu ? this.klipNo(this.aile[0]) : undefined) : ad === 'saldir0' ? this.klipNo(this.aile[1]) : ad === 'saldir1' ? this.klipNo(this.aile[2]) : undefined; if (f) gercek = f; }
    const klip = this.klipler.get(gercek);
    if (!klip) return 0;
    if (this.aktifAd === ad && tekrar) return klip.duration;
    const yeni = this.karistirici.clipAction(klip);
    const hiz = this.hizlar.get(gercek) ?? 1;
    yeni.reset();
    yeni.setLoop(tekrar ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    yeni.clampWhenFinished = !tekrar;
    yeni.timeScale = (hiz > 0 ? hiz : 1) * (KarakterModeli.HAREKET.has(ad) ? this.hareketCarpani : ad.startsWith('saldir') ? this.saldiriCarpani : 1);
    yeni.play();
    if (this.aktif && this.aktif !== yeni) this.aktif.crossFadeTo(yeni, gecis, false);
    this.aktif = yeni;
    this.aktifAd = ad;
    return klip.duration / (yeni.timeScale || 1);
  }

  // ---- Oturma, gerçek animasyonla: oturBasla (SitDown) → otur (SitDown_Breath, döngü) → kalk (StandUp).
  private oturAsama: 'yok' | 'basla' | 'otur' | 'kalk' = 'yok';
  private oturSayac = 0;
  private get gercekOturma(): boolean { return this.klipler.has('oturBasla') && this.klipler.has('otur') && this.klipler.has('kalk'); }

  // ---- Oturma: modelde oturma animasyonu yok; animasyonun üstüne yerde oturma pozu (kemik açıları) uygulanır.
  // Ölçüm (scripts/oturgor.mjs): kalça −140°, diz +160° (X ekseni) → dizler yukarıda, baldır geriye eğik, ayaklar yerde; kalça kökü 0,90 m alçalır.
  // Her karede: önceki karenin pozu geri yüklenir → animasyon güncellenir → ham poz saklanır → oturma eklenir (birikme/kayma olmaz).
  private static readonly OTUR_KALCA = -140;
  private static readonly OTUR_DIZ = 160;
  private static readonly OTUR_INDIR = 0.9;
  private oturHedef = 0;
  private oturDeger = 0;
  private kemikler: { hips: THREE.Object3D; ayak: { kemik: THREE.Object3D; aci: number }[] } | null = null;
  private kayit: { q: THREE.Quaternion[]; hipsY: number } | null = null;
  private static readonly EKSEN_X = new THREE.Vector3(1, 0, 0);
  private readonly oturDonus = new THREE.Quaternion();

  oturPozu(aktif: boolean): void {
    this.oturHedef = aktif ? 1 : 0;
    if (!this.gercekOturma) return;
    if (aktif && (this.oturAsama === 'yok' || this.oturAsama === 'kalk')) { this.oturAsama = 'basla'; this.oturSayac = this.calistir('oturBasla', false, 0.1); }
    else if (!aktif && this.oturAsama !== 'yok' && this.oturAsama !== 'kalk') { this.oturAsama = 'kalk'; this.oturSayac = this.calistir('kalk', false, 0.1); }
  }
  get oturuyor(): boolean { return this.oturHedef === 1; }

  /** Ekran dışında biriken animasyon süresini hemen uygular (karakter görünür olduğunda, çizimden önce). */
  yakala(): void {
    this.ekranDisi = false;
    if (this.birikenDt > 0) { const d = this.birikenDt; this.birikenDt = 0; this.guncelle(d); }
  }

  guncelle(dt: number): void {
    if (this.ekranDisi) { this.birikenDt += dt; if (this.birikenDt < 0.1) return; dt = this.birikenDt; this.birikenDt = 0; }
    const kb = this.kemikler;
    if (this.kayit && kb) { // önceki karede eklenen oturma pozunu geri al
      kb.ayak.forEach((a, i) => a.kemik.quaternion.copy(this.kayit!.q[i]));
      kb.hips.position.y = this.kayit.hipsY;
    }
    this.kayit = null;
    this.karistirici.update(dt);
    if (this.oturAsama !== 'yok') {
      this.oturSayac -= dt;
      if (this.oturSayac <= 0) {
        if (this.oturAsama === 'basla') { this.oturAsama = 'otur'; this.calistir('otur', true, 0.1); }
        else if (this.oturAsama === 'kalk') this.oturAsama = 'yok';
      }
    }
    if (this.gercekOturma) return; // kemik pozu yalnızca oturma animasyonu olmayan modeller için
    const fark = this.oturHedef - this.oturDeger;
    if (fark !== 0) this.oturDeger += Math.sign(fark) * Math.min(Math.abs(fark), dt * 2.2); // ~0,45 sn
    if (this.oturDeger <= 0.0005) { this.oturDeger = Math.max(0, this.oturDeger); return; }
    if (!this.kemikler) {
      const b = (ad: string) => this.kok.getObjectByName(ad);
      const hips = b('Hips');
      const ayak = ([['LeftHip', KarakterModeli.OTUR_KALCA], ['RightHip', KarakterModeli.OTUR_KALCA], ['LeftKnee', KarakterModeli.OTUR_DIZ], ['RightKnee', KarakterModeli.OTUR_DIZ]] as [string, number][])
        .flatMap(([ad, aci]) => { const k = b(ad); return k ? [{ kemik: k, aci }] : []; });
      if (!hips || !ayak.length) { this.oturDeger = 0; return; }
      this.kemikler = { hips, ayak };
    }
    const k = this.kemikler;
    const e = this.oturDeger * this.oturDeger * (3 - 2 * this.oturDeger); // yumuşatma
    this.kayit = { q: k.ayak.map((a) => a.kemik.quaternion.clone()), hipsY: k.hips.position.y };
    for (const a of k.ayak) {
      this.oturDonus.setFromAxisAngle(KarakterModeli.EKSEN_X, (a.aci * e * Math.PI) / 180);
      a.kemik.quaternion.multiply(this.oturDonus);
    }
    k.hips.position.y -= KarakterModeli.OTUR_INDIR * e;
  }
}
