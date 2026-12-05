// Skill efektleri (.fxb): araclar/oyun/efekt.ts'in ürettiği JSON'u oynatır. Davranış OpenKO 1299 istemci kaynağındaki N3FXPartParticles / N3FXParticle /
// N3FXPartBillBoard / N3FXPartBottomBoard Tick-Create mantığından alındı (docs/formatlar/fxb.md). Mesh parçaları henüz yok.
// Koordinat: efekt (x, y, z) → sahne (x, y, −z); efekt dünyaya hizalıdır (karakterin yönüne göre döndürülmez).
import * as THREE from 'three';

interface FxParca {
  tur: number; baslangic: number; omur: number;
  hiz: number[]; ivme: number[]; donusHizi: number[]; konum: number[];
  dokuFps: number; dokular: string[];
  kaynakKarisim: number; hedefKarisim: number; solmaGiris: number; solmaCikis: number; cizimBayraklari: number;
  // parçacık
  adet?: number; boyut?: [number, number]; parcacikOmru?: [number, number]; olusumMin?: number[]; olusumMaks?: number[];
  olusumAraligi?: number; olusumAdedi?: number; yayilimTuru?: number; yayilimAcisi?: number; toplanmaNoktasi?: number[];
  yon?: number[]; parcacikHizi?: number; parcacikDonusHizi?: number; yercekimi?: number; renkAnahtarlari?: number[] | null;
  dokuDonusHizi?: number; olcekHizX?: number; olcekHizY?: number;
  /** Mesh'li yayıcı: parçacıklar bu şeklin merkezinden çıkar. */
  yayici?: Sekil & { merkez: number[]; konum: number[]; fps: number };
  // mesh
  meshler?: { konum: number[]; uv: number[]; indeks: number[]; dokular: string[]; fps: number }[]; sekil?: Sekil; meshFps?: number | null; dokuYonu?: number; u?: number; v?: number; olcekHizi?: number[]; olcekIvmesi?: number[] | null; birimOlcek?: number[] | null;
  // tahta / zemin tahtası
  boyutX?: number; boyutY?: number; boyutZ?: number; dokuDongu?: boolean; yaricap?: number; olcekIvmeX?: number; olcekIvmeY?: number; olcekHizZ?: number; aralik?: number;
  sadeceYDonus?: boolean; matris?: number[] | null; yerde?: boolean;
}
interface FxVeri { id: number; omur: number; parcalar: FxParca[] }
/** Mesh şeklinin animasyonu (CN3AnimKey): `hiz` anahtar/sn; konum 3, dönüş 4, ölçek 3 değer. */
interface Anahtarlar { hiz: number; d: number[] }
interface Sekil { donus: number[]; olcek: number[]; anahtar: (Anahtarlar | null)[] }

/** `kare` (30 fps birimi) için iki komşu anahtar ve aradaki oran (orijinal CN3AnimKey::DataGet). */
function anahtarArasi(a: Anahtarlar, en: number, kare: number): [number[], number[], number] {
  const adet = a.d.length / en, x = Math.max(0, kare * a.hiz / 30), i = Math.min(adet - 1, Math.floor(x)), j = Math.min(adet - 1, i + 1);
  return [a.d.slice(i * en, (i + 1) * en), a.d.slice(j * en, (j + 1) * en), Math.min(1, x - i)];
}

/** Şeklin toplam kare sayısı (orijinal CN3Transform: anahtar sayısı × hız / 30). */
const kareSayisi = (sk: Sekil) => Math.max(0, ...sk.anahtar.map((a, i) => (a ? (a.d.length / (i === 1 ? 4 : 3)) * a.hiz / 30 : 0)));

/** Şeklin `kare`deki dönüşümü (z yansımalı); konum anahtarı yoksa `yedekKonum`. */
function sekilGuncelle(g: THREE.Object3D, sk: Sekil, yedekKonum: number[], kare: number): void {
  const vek = (a: Anahtarlar | null, yedek: number[]) => { if (!a) return yedek; const [x, y, o] = anahtarArasi(a, 3, kare); return x.map((v, i) => v + (y[i] - v) * o); };
  const konum = vek(sk.anahtar[0], yedekKonum), olcek = vek(sk.anahtar[2], sk.olcek);
  g.position.set(konum[0], konum[1], -konum[2]);
  g.scale.set(olcek[0], olcek[1], olcek[2]);
  // boş dörtey: dönüş yok. Orijinal w = 0'a bakar; ham veride tam 0 yok, ama yarım turda w dosyaya 4 haneyle 0 yazılır → yalnız w'ye bakılmaz.
  const dortlu = (q: number[]) => (q.some((v) => v) ? new THREE.Quaternion(-q[0], -q[1], q[2], q[3]) : new THREE.Quaternion());
  const d = sk.anahtar[1];
  if (d) { const [x, y, o] = anahtarArasi(d, 4, kare); g.quaternion.slerpQuaternions(dortlu(x), dortlu(y), o); } else g.quaternion.copy(dortlu(sk.donus));
}

/**
 * Mesh'li yayıcının parça konumuna eklediği kayma (sahne ekseninde, ölçeksiz): mesh merkezi şeklin ölçek/dönüş/konumundan geçer.
 * Kare sona gelince başa döner: parçacıklar karakterin etrafında döner (kullanıcı kararı; sızmış kaynakta kare hesabı ilk karede kalıyor).
 */
function yayiciKaymasi(y: NonNullable<FxParca['yayici']>, t: number): THREE.Vector3 {
  const g = new THREE.Object3D(), toplam = kareSayisi(y);
  sekilGuncelle(g, y, y.konum, toplam ? (t * y.fps) % toplam : 0);
  return sahneV(y.merkez).multiply(g.scale).applyQuaternion(g.quaternion).add(g.position);
}

/** `azamiSure` aşılınca efekt bu kadar saniyede söner. */
const SONME = 0.12;
const D3D_KARISIM: Record<number, THREE.BlendingDstFactor> = {
  1: THREE.ZeroFactor, 2: THREE.OneFactor, 3: THREE.SrcColorFactor, 4: THREE.OneMinusSrcColorFactor, 5: THREE.SrcAlphaFactor, 6: THREE.OneMinusSrcAlphaFactor,
  7: THREE.DstAlphaFactor, 8: THREE.OneMinusDstAlphaFactor, 9: THREE.DstColorFactor, 10: THREE.OneMinusDstColorFactor,
};
const sahneV = (v: number[]) => new THREE.Vector3(v[0], v[1], -v[2]);
const rastgele = (a: number, b: number) => a + (b - a) * (Math.floor(Math.random() * 100) / 100);

interface Tanecik {
  sprite: THREE.Sprite; mat: THREE.SpriteMaterial; omur: number; yas: number; boyut: number;
  baslangicNoktasi: THREE.Vector3; yerel: THREE.Vector3; hiz: THREE.Vector3; dusus: number; dusmeHizi: number; donus: number; eksen: THREE.Vector3;
}
interface ParcaDurumu {
  p: FxParca; dokular: THREE.Texture[]; olusumSayaci: number; taneler: Tanecik[]; mesh?: THREE.Object3D; mats?: THREE.MeshBasicMaterial[]; bitti: boolean;
}
interface Ornek { zeminKokte: boolean; yon: number; azami: number | null; veri: FxVeri; kok: THREE.Object3D; nokta: THREE.Object3D | null; kok0: THREE.Vector3; t: number; sure: number; parcalar: ParcaDurumu[]; grup: THREE.Group; olcek: number }

export class EfektYoneticisi {
  private onbellek = new Map<number, Promise<FxVeri | null>>();
  private dokular = new Map<string, THREE.Texture>();
  private aktif: Ornek[] = [];
  private nesil = 0; // temizle() sonrası, yüklenmesi süren efekt oynamasın
  private yukleyici = new THREE.TextureLoader();
  private sahne: THREE.Scene;
  private kamera: THREE.Camera;
  constructor(sahne: THREE.Scene, kamera: THREE.Camera) { this.sahne = sahne; this.kamera = kamera; } // parametre özelliği yok: araclar (erasableSyntaxOnly) testleri bu dosyayı da derliyor

  private veri(id: number): Promise<FxVeri | null> {
    let o = this.onbellek.get(id);
    if (!o) { o = fetch(`/efekt/fx/${id}.json`).then((r) => (r.ok ? (r.json() as Promise<FxVeri>) : null)).catch(() => null); this.onbellek.set(id, o); }
    return o;
  }
  /** `mesh`: mesh parçasının UV'leri D3D düzenindedir (v=0 üst) ve 0..1 dışına taşar/akar: çevrilmez, tekrarlanır. */
  private doku(yol: string, mesh = false): THREE.Texture {
    const anahtar = mesh ? `mesh:${yol}` : yol;
    let t = this.dokular.get(anahtar);
    if (!t) { t = this.yukleyici.load(`/${yol}`); t.colorSpace = THREE.SRGBColorSpace; if (mesh) { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; } this.dokular.set(anahtar, t); }
    return t;
  }
  /** Efektleri önceden yükler (ilk kullanımda gecikme olmasın). */
  async hazirla(idler: number[]): Promise<void> { await Promise.all(idler.map((i) => this.veri(i))); }

  /**
   * Efekti `kok` nesnesinin bulunduğu yerde (`nokta` verilirse o kemiğin yerinde, yönü yine `kok`tan) oynatır. `sure`: yayılan parçalara ne kadar süre yeni parçacık yaptıracağı (sn); varsayılan paket ömrü, en çok 2 sn.
   * `zeminKokte`: `nokta` bir kemik olsa da zemin tahtaları ayak hizasında çizilir (orijinal N3FXPartBottomBoard zemin yüksekliğini kullanır).
   * Dönen değer yoksa (efekt yok/çözülemedi) false.
   */
  async oynat(id: number, kok: THREE.Object3D, secenek: { sure?: number; olcek?: number; azamiSure?: number; nokta?: THREE.Object3D | null; zeminKokte?: boolean } = {}): Promise<boolean> {
    const nesil = this.nesil, veri = await this.veri(id); if (!veri || nesil !== this.nesil) return false;
    const grup = new THREE.Group(); this.sahne.add(grup);
    const parcalar = veri.parcalar.map((p): ParcaDurumu => ({ p, dokular: p.dokular.map((d) => this.doku(d)), olusumSayaci: p.olusumAraligi ?? 0, taneler: [], bitti: false }));
    this.aktif.push({ zeminKokte: secenek.zeminKokte ?? false, yon: new THREE.Euler().setFromQuaternion(kok.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y, azami: secenek.azamiSure ?? null, veri, kok, nokta: secenek.nokta ?? null, kok0: (secenek.nokta ?? kok).getWorldPosition(new THREE.Vector3()), t: 0, sure: secenek.sure ?? Math.min(veri.omur || 2, 2), parcalar, grup, olcek: secenek.olcek ?? 1 });
    return true;
  }

  /** Bu kökte oynayan `id` efektini hemen söndürür (orijinal s_pFX->Stop: hazırlık bozulunca). */
  durdur(id: number, kok: THREE.Object3D): void { for (const o of this.aktif) if (o.veri.id === id && o.kok === kok) o.azami = Math.min(o.azami ?? Infinity, o.t); }

  private malzeme(p: FxParca, harita: THREE.Texture | undefined): THREE.SpriteMaterial {
    const m = new THREE.SpriteMaterial({ map: harita ?? null, transparent: true, depthWrite: false, fog: false });
    this.karisim(m, p);
    return m;
  }

  /** Düz yüzey (tahta, zemin tahtası, mesh) malzemesi. */
  private yuzeyMalzemesi(p: FxParca, harita?: THREE.Texture): THREE.MeshBasicMaterial {
    const m = new THREE.MeshBasicMaterial({ map: harita ?? null, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, forceSinglePass: true });
    this.karisim(m, p);
    return m;
  }

  /** D3D karışımı (5/6 = olağan saydamlık, Three varsayılanı); bütün parça türlerinde aynı (SrcColor/One gibilerde siyah zemin görünmez olur). */
  private karisim(m: THREE.Material, p: FxParca): void {
    const ek = p.kaynakKarisim === 5 && p.hedefKarisim === 2 || p.kaynakKarisim === 2 && p.hedefKarisim === 2;
    if (ek) m.blending = THREE.AdditiveBlending;
    else if (D3D_KARISIM[p.kaynakKarisim] !== undefined && D3D_KARISIM[p.hedefKarisim] !== undefined && !(p.kaynakKarisim === 5 && p.hedefKarisim === 6)) {
      m.blending = THREE.CustomBlending; m.blendSrc = D3D_KARISIM[p.kaynakKarisim] as unknown as THREE.BlendingSrcFactor; m.blendDst = D3D_KARISIM[p.hedefKarisim];
    }
  }

  /** (0,0,1) eksenini `yon`a çeviren dönüş (kaynaktaki RotateQuaternion). */
  private hizala(yon: THREE.Vector3): THREE.Quaternion {
    const q = new THREE.Quaternion();
    if (yon.lengthSq() < 1e-9) return q;
    return q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), yon.clone().normalize());
  }

  private readonly gecici = new THREE.Quaternion();
  guncelle(dt: number): void {
    for (let i = this.aktif.length - 1; i >= 0; i--) {
      const o = this.aktif[i]; o.t += dt;
      (o.nokta ?? o.kok).getWorldPosition(o.kok0); // konum: bağlanma noktası (kemik; orijinal iSelfPart/iTargetPart = iskelet eklemi) ya da kök; yön hep kökten
      o.yon = new THREE.Euler().setFromQuaternion(o.kok.getWorldQuaternion(this.gecici), 'YXZ').y; // efekt kullananın şimdiki yönünü izler (geri dönünce efekt yerinde kalmaz, hep arkasında durur)
      if (o.azami !== null && o.t >= o.azami + SONME) { for (const s of o.parcalar) s.bitti = true; }
      let canli = false;
      for (const s of o.parcalar) { if (!s.bitti) { this.parcaGuncelle(o, s, dt); if (!s.bitti) canli = true; } }
      if (!canli) { this.birak(o); this.aktif.splice(i, 1); }
    }
  }

  /** Biten örneğin sahne nesnelerini ve belleğini bırakır. Halka (PlaneGeometry) ve şerit (BufferGeometry) efektlerinin kendi geometrisi her oynatımda yeni üretilir (GPU sızıntısı olmasın); Sprite'ların ortak geometrisi Mesh değildir, dokunulmaz. */
  private birak(o: Ornek): void {
    o.grup.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh) me.geometry.dispose(); });
    o.grup.removeFromParent();
    for (const s of o.parcalar) { for (const t of s.taneler) t.mat.dispose(); s.mats?.forEach((m) => m.dispose()); }
  }
  /** Bütün efektleri hemen kaldırır (Skill Editor: seçim değişince). */
  temizle(): void { this.nesil++; for (const o of this.aktif) this.birak(o); this.aktif = []; }

  private parcaGuncelle(o: Ornek, s: ParcaDurumu, dt: number): void {
    const p = s.p, t = o.t - p.baslangic;
    if (t < 0) return;
    const son = o.azami === null ? 1 : Math.max(0, Math.min(1, 1 - (o.t - o.azami) / SONME)); // azami süreden sonra hızla sönme
    const omur = p.omur > 0 ? p.omur : o.sure;
    const yayilimBitti = t >= Math.min(omur, o.sure) + p.solmaGiris; // yeni parçacık yaratmayı bırak (kaynak: parça ömrü dolunca Stop)
    const R = (v: THREE.Vector3) => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), o.yon); // efekt, kullananın baktığı yöne döner (efekt +Z = karakterin önü)
    const merkez = o.kok0.clone().add(R(sahneV(p.konum).multiplyScalar(o.olcek)));
    // yayıcı konumu: hız ve ivme (kaynak: CN3FXPartBase::Tick); mesh'li yayıcıda mesh merkezi eklenir
    const yerelKayma = (an: number) => {
      const k = Math.max(0, Math.min(an, omur)), v = sahneV(p.hiz).multiplyScalar(k).addScaledVector(sahneV(p.ivme), 0.5 * k * k);
      return p.yayici ? v.add(yayiciKaymasi(p.yayici, Math.max(0, an))) : v;
    };
    const yayici = merkez.clone().add(R(yerelKayma(t).multiplyScalar(o.olcek)));

    if (p.tur === 1) {
      const yon = p.yon ?? [0, 0, 1], aciYay = p.yayilimAcisi ?? 0;
      if (!yayilimBitti) {
        s.olusumSayaci += dt;
        if (s.olusumSayaci >= (p.olusumAraligi ?? 0.05) && s.taneler.length <= (p.adet ?? 30)) {
          s.olusumSayaci = 0;
          // kaynak (CreateParticles): saçılma yönü, yayıcının o anki gidiş yönüne göre döner
          const gidis = yerelKayma(t).sub(yerelKayma(t - 1 / 60));
          for (let n = 0; n < (p.olusumAdedi ?? 1) && s.taneler.length < (p.adet ?? 30); n++) this.tanecikYarat(o, s, yayici, yon, aciYay, gidis);
        }
      }
      for (let n = s.taneler.length - 1; n >= 0; n--) {
        const k = s.taneler[n]; if (!this.tanecikGuncelle(o, s, k, dt)) { k.sprite.removeFromParent(); k.mat.dispose(); s.taneler.splice(n, 1); }
      }
      if (yayilimBitti && !s.taneler.length) s.bitti = true;
      return;
    }
    // Tahta (billboard) ve zemin tahtası: tek parça, ömür boyunca görünür; solma giriş/çıkış
    const toplam = p.solmaGiris + omur + p.solmaCikis;
    const bitisT = Math.min(toplam, p.solmaGiris + Math.min(omur, Math.max(o.sure, 0.3)) + p.solmaCikis);
    if (t >= bitisT) { s.mesh?.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh) me.geometry.dispose(); }); /* parçanın kendi geometrisi (halka PlaneGeometry / şerit BufferGeometry); grup temizliğinden önce çıkarıldığı için burada boşaltılır (bold) */ s.mesh?.removeFromParent(); s.bitti = true; return; }
    let alfa = son;
    if (p.solmaGiris > 0 && t < p.solmaGiris) alfa = t / p.solmaGiris * son;
    const kalan = bitisT - t;
    if (p.solmaCikis > 0 && kalan < p.solmaCikis) alfa = Math.min(alfa, kalan / p.solmaCikis);
    // kaynak (BillBoard/BottomBoard Render): döngüsüz doku bitince (ya da doku yoksa) parça çizilmez
    const ham = Math.floor(t * p.dokuFps), kare = p.dokuDongu ? ham % s.dokular.length : ham, harita = s.dokular[kare] ?? null;
    // shortcut: zemin = kök yüksekliği; uçan efektte uçuş yüksekliği olur (orijinal arazi yüksekliğini sorar), gerekirse arazi buraya verilir.
    const zemin = () => (o.zeminKokte ? o.kok.getWorldPosition(new THREE.Vector3()).y : o.kok0.y);
    const yuzeyGuncelle = (m: THREE.MeshBasicMaterial) => { m.opacity = alfa; if (m.map !== harita) { m.map = harita; m.needsUpdate = true; } };
    if (p.tur === 2) {
      if (!s.mats) {
        s.mats = []; const kap = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1); s.mesh = kap; o.grup.add(kap);
        for (let n = 0; n < Math.max(1, p.adet ?? 1); n++) { const m = this.yuzeyMalzemesi(p, s.dokular[0]); s.mats.push(m); const q = new THREE.Mesh(geo, m); q.renderOrder = 5; q.matrixAutoUpdate = false; kap.add(q); }
      }
      const ol = o.olcek, boy = (b = 1, h = 0, i = 0) => Math.max(0, b + h * t + 0.5 * i * t * t) * ol;
      const bx = boy(p.boyutX, p.olcekHizX, p.olcekIvmeX), by = boy(p.boyutY, p.olcekHizY, p.olcekIvmeY);
      const konum = yayici.clone(), fark = this.kamera.getWorldPosition(new THREE.Vector3()).sub(yayici), yaricap = (p.yaricap ?? 0) * ol;
      // dik tahta yalnız dik eksende döner; değilse kamera düzlemine paraleldir
      const yon = p.sadeceYDonus ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(fark.x, fark.z)) : this.kamera.getWorldQuaternion(new THREE.Quaternion());
      if (yaricap > 0 && fark.length() > yaricap) { const it = fark.setLength(yaricap); if (p.sadeceYDonus) it.y = 0; konum.add(it); } // kameraya doğru yarıçap kadar öne
      if (p.yerde) konum.y += zemin() + by / 2 - yayici.y; // alt kenar zeminde
      // sabit eğim matrisi (D3D satır düzeni; kamera uzayında z ters), sonra ekran düzleminde dönüş
      const e = p.matris, egim = new THREE.Matrix4();
      if (e) egim.set(e[0], e[4], 0, 0, e[1], e[5], 0, 0, -e[2], -e[6], 1, 0, 0, 0, 0, 1);
      const matris = new THREE.Matrix4().compose(konum, yon, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeRotationZ((p.donusHizi[0] ?? 0) * t)).multiply(egim).scale(new THREE.Vector3(bx, by, 1));
      const kap = s.mesh as THREE.Group; kap.visible = !!harita;
      kap.children.forEach((c, n) => { c.matrix.copy(matris); c.matrixWorldNeedsUpdate = true; yuzeyGuncelle(s.mats![n]); });
    } else if (p.tur === 4) {
      if (!s.mesh) { const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.yuzeyMalzemesi(p, s.dokular[0])); g.rotation.x = -Math.PI / 2; g.renderOrder = 2; s.mesh = g; o.grup.add(g); }
      const g = s.mesh as THREE.Mesh, ol = o.olcek;
      g.scale.set(Math.max(0, (p.boyutX ?? 1) + (p.olcekHizX ?? 0) * t) * ol, Math.max(0, (p.boyutZ ?? 1) + (p.olcekHizZ ?? 0) * t) * ol, 1);
      g.rotation.z = -(p.donusHizi[1] ?? 0) * t; // orijinal BottomBoard: RotationY(ömür × hız); z yansımasında yön ters
      g.position.set(yayici.x, zemin() + 0.05 + (p.aralik ?? 0), yayici.z); g.visible = !!harita; yuzeyGuncelle(g.material as THREE.MeshBasicMaterial);
    } else if (p.tur === 3 && p.meshler?.length) {
      if (!s.mesh) {
        const kap = new THREE.Group(), don = new THREE.Group(), sekil = new THREE.Group(); // dıştan içe: konum+ölçek, parça dönüşü, şeklin kendi dönüşümü
        kap.add(don); don.add(sekil); s.mesh = kap; o.grup.add(kap); s.mats = [];
        for (const mm of p.meshler) {
          const g = new THREE.BufferGeometry();
          const konum = new Float32Array(mm.konum.length); for (let n = 0; n < mm.konum.length; n += 3) { konum[n] = mm.konum[n]; konum[n + 1] = mm.konum[n + 1]; konum[n + 2] = -mm.konum[n + 2]; } // z yansıması
          g.setAttribute('position', new THREE.BufferAttribute(konum, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(mm.uv), 2)); g.setIndex(mm.indeks);
          const m = this.yuzeyMalzemesi(p);
          const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 4; sekil.add(mesh); s.mats.push(m);
        }
      }
      const kap = s.mesh as THREE.Group, ol = o.olcek;
      kap.position.copy(yayici);
      const don = kap.children[0], sekil = don.children[0];
      // orijinal CN3FXPartMesh: kare = ömür × meshFPS, sonda kalır. Konum anahtarı yoksa şekil konumu parçanınkidir (Init PosSet: parça konumu içte de uygulanır).
      if (p.sekil) sekilGuncelle(sekil, p.sekil, p.konum, Math.min(Math.max(0, kareSayisi(p.sekil) - 1), t * (p.meshFps ?? 30)));
      don.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.yon).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-p.donusHizi[0] * t, -p.donusHizi[1] * t, p.donusHizi[2] * t, 'ZYX'))); // orijinal sıra X, Y, Z; z yansımasında X ve Y ters
      const birim = p.birimOlcek ?? [1, 1, 1], hv = p.olcekHizi ?? [0, 0, 0], iv = p.olcekIvmesi ?? [0, 0, 0];
      kap.scale.set(Math.max(0, birim[0] + hv[0] * t + 0.5 * iv[0] * t * t) * ol, Math.max(0, birim[1] + hv[1] * t + 0.5 * iv[1] * t * t) * ol, Math.max(0, birim[2] + hv[2] * t + 0.5 * iv[2] * t * t) * ol);
      sekil.children.forEach((c, n) => {
        const mm = p.meshler![n], m = s.mats![n], fps = p.dokuFps > 0 ? p.dokuFps : mm.fps;
        const kare = mm.dokular.length ? (p.dokuDongu ? Math.floor(t * fps) % mm.dokular.length : Math.min(mm.dokular.length - 1, Math.floor(t * fps))) : -1;
        if (kare >= 0) { const dk = this.doku(mm.dokular[kare], true); if (m.map !== dk) { m.map = dk; m.needsUpdate = true; } }
        if (p.dokuYonu && (p.u || p.v)) { // doku akması (orijinal CN3FXPartMesh::MoveTexUV)
          const uv = (c as THREE.Mesh).geometry.getAttribute('uv') as THREE.BufferAttribute;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, mm.uv[i * 2] + (p.u ?? 0) * t, mm.uv[i * 2 + 1] + (p.v ?? 0) * t);
          uv.needsUpdate = true;
        }
        m.opacity = alfa;
      });
    } else s.bitti = true;
  }

  private tanecikYarat(o: Ornek, s: ParcaDurumu, yayici: THREE.Vector3, yon: number[], aci: number, gidis: THREE.Vector3): void {
    const p = s.p, ol = o.olcek;
    const eksen = sahneV(yon).normalize(); if (eksen.lengthSq() < 1e-9) eksen.set(0, 0, 1);
    else if (gidis.lengthSq() > 1e-12) eksen.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), gidis.clone().normalize())); // (0,0,−1): efektin +Z'si
    const q = this.hizala(eksen);
    const mn = sahneV(p.olusumMin ?? [0, 0, 0]), mx = sahneV(p.olusumMaks ?? [0, 0, 0]);
    const yerel = new THREE.Vector3(rastgele(mn.x, mx.x), rastgele(mn.y, mx.y), rastgele(mn.z, mx.z)).multiplyScalar(ol).applyQuaternion(q);
    let hiz = new THREE.Vector3();
    const hizDeger = (p.parcacikHizi ?? 0) * ol;
    if (p.yayilimTuru === 1) { // yayılma: Z ekseni etrafında koni
      const a = aci ? (Math.floor(Math.random() * Math.max(1, Math.floor(aci))) - aci / 2) * Math.PI / 180 : 0, r = Math.random() * Math.PI * 2;
      const d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).applyAxisAngle(new THREE.Vector3(0, 0, 1), r);
      hiz = d.applyQuaternion(q).multiplyScalar(hizDeger);
    } else if (p.yayilimTuru === 2) { // toplanma: yerel konumdan toplanma noktasına
      const g = sahneV(p.toplanmaNoktasi ?? [0, 0, 0]).multiplyScalar(ol).applyQuaternion(q);
      hiz = g.sub(yerel); if (hiz.lengthSq() > 1e-9) hiz.normalize(); hiz.multiplyScalar(hizDeger);
    }
    const Y = new THREE.Vector3(0, 1, 0); yerel.applyAxisAngle(Y, o.yon); hiz.applyAxisAngle(Y, o.yon);
    const boyut = rastgele(p.boyut?.[0] ?? 0.3, p.boyut?.[1] ?? 0.3) * ol;
    const omur = rastgele(p.parcacikOmru?.[0] ?? 0.5, p.parcacikOmru?.[1] ?? 0.5);
    const m = this.malzeme(p, s.dokular[0]);
    const sp = new THREE.Sprite(m); sp.renderOrder = 5; sp.scale.set(boyut, boyut, 1); o.grup.add(sp);
    s.taneler.push({ sprite: sp, mat: m, omur: Math.max(0.01, omur), yas: 0, boyut, baslangicNoktasi: yayici.clone(), yerel, hiz, dusus: 0, dusmeHizi: 0, donus: 0, eksen });
  }

  private tanecikGuncelle(o: Ornek, s: ParcaDurumu, k: Tanecik, dt: number): boolean {
    const p = s.p, ol = o.olcek, son = o.azami === null ? 1 : Math.max(0, Math.min(1, 1 - (o.t - o.azami) / SONME));
    const renkli = !!p.renkAnahtarlari?.length;
    if (renkli ? k.yas >= k.omur : k.yas >= p.solmaGiris + k.omur + p.solmaCikis) return false;
    const konum = k.baslangicNoktasi.clone().add(k.yerel);
    if (k.donus) konum.copy(k.baslangicNoktasi).add(k.yerel.clone().applyAxisAngle(k.eksen, k.donus));
    konum.y -= k.dusus;
    k.sprite.position.copy(konum);
    const ox = Math.max(0, k.boyut + (p.olcekHizX ?? 0) * k.yas * ol), oy = Math.max(0, k.boyut + (p.olcekHizY ?? 0) * k.yas * ol);
    k.sprite.scale.set(ox, oy, 1);
    k.mat.rotation = (p.dokuDonusHizi ?? 0) * k.yas;
    // renk / saydamlık (kaynak: CN3FXParticle::Tick)
    if (renkli) {
      const anahtar = Math.min(99, Math.floor(k.yas * 100 / k.omur)), c = (p.renkAnahtarlari![Math.min(anahtar, p.renkAnahtarlari!.length - 1)] ?? 0xffffffff) >>> 0;
      k.mat.color.setRGB(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255); k.mat.opacity = ((c >>> 24) & 255) / 255 * son;
    } else {
      let a = 1; if (k.yas <= p.solmaGiris && p.solmaGiris > 0) a = k.yas / p.solmaGiris; else if (k.yas > p.solmaGiris + k.omur) a = p.solmaCikis > 0 ? (p.solmaGiris + k.omur + p.solmaCikis - k.yas) / p.solmaCikis : 0;
      k.mat.color.setRGB(1, 1, 1); k.mat.opacity = Math.max(0, Math.min(1, a)) * son;
    }
    if (s.dokular.length) { const kare = Math.floor(k.yas * p.dokuFps) % s.dokular.length; k.mat.map = s.dokular[kare]; }
    // sonraki adım
    k.yerel.addScaledVector(k.hiz, dt);
    k.dusmeHizi += (p.yercekimi ?? 0) * dt; k.dusus += k.dusmeHizi * dt;
    k.donus += (p.parcacikDonusHizi ?? 0) * dt; k.yas += dt;
    return true;
  }
}
