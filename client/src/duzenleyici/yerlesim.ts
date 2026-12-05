// Düzenleyicide NPC ve canavar bölgesi katmanı (Adım 3): haritadaki kayıtları (harita/<ad>/npc.json, canavar.json = sunucu K_NPCPOS1098 dışa aktarımı) zeminde işaretlerle gösterir,
// düzenlemeleri tutar ve düzenleme dosyasındaki `npc` / `canavar` kayıtlarına çevirir (biçim: duzenlemeDenetle.ts; fast bu kayıtları veritabanına yazar).
// Kimlik: mevcut kayıt = dizideki sıra ("n12", "b3"); düzenleyicide eklenenler "nn1", "bn1". Konumlar TAM SAYIDIR (veritabanı LeftX/TopZ int); bölge KAREDİR (x,z merkez, alan yarı kenar).
// Görünüm: oyunun kendi NPC/canavar modeli (bekleme animasyonlu; yükleme, boyut, yön ve zemin oyundaki Npc sınıfından). NPC = model + ince sarı yön oku + ad;
// canavar bölgesi = kare çizgi (zemini izler) + merkezde bir model + "ad ×adet". Modeli olmayan türde (ve uzakta) eski işaret: mavi koni / turuncu elmas.
import * as THREE from 'three';
import type { Arazi } from '../dunya/arazi';
import { Npc } from '../oyun/varliklar';
import type { CanavarDuzenlemesi, NpcDuzenlemesi, TurDuzenlemesi } from './duzenlemeDenetle';
import { yonDuzelt } from './yonHalkasi';

/** dbAd = veritabanındaki (oyunda görünen) ad; yer/adet = bütün haritalardaki doğuş satırı ve sayı; adYerleri = adı konum satırından okunan NPC'lerde ad başına satır (duzenleyici-verisi.ts). */
export interface TurBilgisi { sid: number; ad: string; seviye?: number; model?: number; boyut?: number; dbAd?: string; listeAdi?: string; yer?: number; adet?: number; adYerleri?: Record<string, number> }
export interface TurAdBoy { ad: string; boyut: number }
export const CIFT_UYARI = 'Bu numara veritabanında iki ayrı kayıtta duruyor; sunucunun hangisini kullandığı belli olmadığından adı ve boyu değiştirilemez.';
export interface NpcTemel { sid: number; ad?: string; x: number; z: number; yon?: number; model?: number; boyut?: number }
export interface BolgeTemel { sid: number; x: number; z: number; alan: number; adet: number; dogus: number; yon?: number }

export interface NpcDurumu { x: number; z: number; yon: number; silindi: boolean }
export interface BolgeDurumu { x: number; z: number; alan: number; adet: number; dogus: number; yon: number; silindi: boolean }
/** Görünen kısım: `govde` = model yokken/uzakta işaret; `varlik` = yüklenmiş oyun modeli (`varlik.secimKutusu` tıklama alanı). */
interface Gorunum { isaret: THREE.Group; govde: THREE.Mesh; etiket: THREE.Sprite; modelNo: number; boyut: number; /** veritabanındaki ad: tür değişikliğinin anahtarı */ ozgunAd: string; varlik?: Npc; modelIstendi?: boolean; modelBoyu?: number }
export interface NpcOgesi extends NpcDurumu, Gorunum { tur: 'npc'; id: string; sid: number; ad: string; kayit?: number; eski?: { sid: number; x: number; z: number; yon: number }; ok: THREE.Mesh }
export interface BolgeOgesi extends BolgeDurumu, Gorunum { tur: 'canavar'; id: string; sid: number; ad: string; seviye?: number; kayit?: number; eski?: { sid: number; x: number; z: number; alan: number; adet: number; dogus: number }; eskiYon: number; cizgi: THREE.Line }
export type Oge = NpcOgesi | BolgeOgesi;
/** Canavarın adı + seviyesi (tür listesinde seviye yoksa yalnız ad). */
export const adSv = (o: { ad: string; seviye?: number }): string => (o.seviye === undefined ? o.ad : `${o.ad} Sv ${o.seviye}`);

const RAD = Math.PI / 180;
/** Bu uzaklıktan yakın ve görüşteki öğenin modeli çizilir; ötesinde ucuz işaret (performans). */
const MODEL_MESAFESI = 150;
/** Bekleme animasyonu yalnız bu kadar yakındaki modellerde ilerler. */
const CANLANDIRMA_MESAFESI = 60;
/** Düzenleme sınırları (duzenlemeDenetle.ts ile aynı): gerçek veri adet ≤ 7, doğma ≥ 5 sn, alan 0-34. */
export const SINIR = { alan: [1, 200], adet: [1, 100], dogus: [5, 32767] } as const; // alan 0 yalnız mevcut patron bölgelerinde, değişmeden kalırsa (duzenlemeDenetle.ts)
export const yuvarla = (v: number): number => Math.round(v);

/** `ek` (ör. " Sv 12 ×5") hiç kesilmez; uzun adda yalnız ad kısalır, yazı tuvale sığacak kadar sıkışır. */
function etiketUret(metin: string, ek = ''): THREE.Sprite {
  const t = (metin.length > 30 ? `${metin.slice(0, 29)}…` : metin) + ek;
  const kanvas = document.createElement('canvas'); kanvas.width = 320; kanvas.height = 56;
  const b = kanvas.getContext('2d')!; b.font = '600 26px "Segoe UI", Tahoma, sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle';
  b.lineWidth = 6; b.strokeStyle = '#000c'; b.strokeText(t, 160, 28, 312); b.fillStyle = '#ffe9a8'; b.fillText(t, 160, 28, 312);
  const doku = new THREE.CanvasTexture(kanvas); doku.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: doku, depthTest: false, transparent: true }));
  s.scale.set(9, 1.575, 1); s.renderOrder = 10;
  return s;
}

export class YerlesimKatmani {
  readonly grup = new THREE.Group();
  readonly npcler: NpcOgesi[] = [];
  readonly bolgeler: BolgeOgesi[] = [];
  private npcSayac = 0; private bolgeSayac = 0;
  /** Kaydedilecek ad/boy değişiklikleri; anahtar "tur:sid:özgün ad". */
  private readonly turDegisiklikleri = new Map<string, TurDuzenlemesi>();

  constructor(private arazi: Arazi, readonly npcTurleri: TurBilgisi[], readonly canavarTurleri: TurBilgisi[]) {
    for (const t of [...npcTurleri, ...canavarTurleri]) { t.dbAd ??= t.ad; t.listeAdi = t.ad; }
  }

  npcTuru(sid: number): TurBilgisi | undefined { return this.npcTurleri.find((t) => t.sid === sid); }
  canavarTuru(sid: number): TurBilgisi | undefined { return this.canavarTurleri.find((t) => t.sid === sid); }

  /** Haritadaki özgün kayıtları işaretleriyle kurar. */
  yukle(npc: NpcTemel[], bolgeler: BolgeTemel[]): void {
    npc.forEach((n, i) => {
      const o = this.npcOlustur(n.sid, n.ad ?? this.npcTuru(n.sid)?.ad ?? `NPC ${n.sid}`, yuvarla(n.x), yuvarla(n.z), yuvarla(n.yon ?? 0), false, `n${i}`, n);
      o.kayit = i; o.eski = { sid: n.sid, x: o.x, z: o.z, yon: o.yon };
    });
    bolgeler.forEach((b, i) => {
      const o = this.bolgeOlustur(b.sid, yuvarla(b.x), yuvarla(b.z), yuvarla(b.alan), yuvarla(b.adet), yuvarla(b.dogus), false, `b${i}`, yonDuzelt(b.yon ?? 0));
      o.kayit = i; o.eski = { sid: b.sid, x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus };
    });
  }

  /** Koordinatı haritanın içine (0..genişlik) kısar. */
  haritaIci(v: number): number { return Math.min(this.arazi.genislik, Math.max(0, v)); }
  disardaMi(x: number, z: number): boolean { return x < 0 || z < 0 || x > this.arazi.genislik || z > this.arazi.genislik; }

  private yuksek(x: number, z: number): number { return this.arazi.yukseklikAl(x, z); }

  // ---------------------------------------------------------------- NPC
  /** `kayit`: haritadaki özgün NPC kaydı (model ve boyut oradan); yeni konan NPC'de tür listesinden. */
  npcOlustur(sid: number, ad: string, x: number, z: number, yon: number, silindi: boolean, id?: string, kayit?: NpcTemel): NpcOgesi {
    const ozgunAd = kayit?.ad ?? this.npcTuru(sid)?.dbAd ?? ad; // oyunda görünen veritabanı adıdır (client tablosundaki liste adı farklı olabilir)
    if (!kayit) ad = this.turDegisiklikleri.get(`npc:${sid}:${ozgunAd}`)?.ad ?? ozgunAd;
    const g = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 10).translate(0, 0.9, 0), new THREE.MeshBasicMaterial({ color: 0x4aa3ff }));
    const ok = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 8).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe46b })); // +x yönü = bakış yönü
    ok.position.set(1.1, 1.2, 0);
    const etiket = etiketUret(ad); etiket.position.y = 3.2;
    g.add(govde, ok, etiket); this.grup.add(g);
    const tur = this.npcTuru(sid), ayni = this.npcler.find((n) => n.sid === sid); // aynı türden haritadaki NPC'nin boyutu
    const o: NpcOgesi = { tur: 'npc', id: id ?? `nn${++this.npcSayac}`, sid, ad, x, z, yon, silindi, isaret: g, govde, ok, etiket, modelNo: kayit?.model ?? tur?.model ?? 0, boyut: kayit?.boyut ?? tur?.boyut ?? ayni?.boyut ?? 100, ozgunAd };
    g.userData.oge = o; this.npcler.push(o); this.npcCiz(o);
    return o;
  }
  private npcCiz(o: NpcOgesi): void {
    o.isaret.visible = !o.silindi;
    o.isaret.position.set(o.x, this.yuksek(o.x, o.z), -o.z);
    o.isaret.rotation.set(0, -o.yon * RAD, 0, 'YXZ'); // oyundaki Npc ile aynı bakış: oyun koordinatında (cos yon, −sin yon). 'YXZ': araçla dönünce y tam açı okunur
    o.isaret.scale.set(1, 1, 1);
    this.modelYerlestir(o);
  }

  // ---------------------------------------------------------------- oyun modelleri
  private async modelYukle(o: Oge): Promise<void> {
    o.modelIstendi = true;
    const boyut = o.modelBoyu = o.boyut;
    const v = new Npc({ sid: o.sid, ad: o.ad, x: o.x, z: o.z, yon: 0, model: o.modelNo, boyut: o.boyut, tur: 0, satis: 0 }); // canavarda da aynı yükleme: model + boyut + bekleme + tıklama alanı
    try { await v.modelYukle(); } catch { return; } // model dosyası yok: işaret kalır
    v.model!.guncelle(0); // bekleme pozunun ilk karesi (canlandırılmayan uzak model T pozunda kalmasın)
    v.model!.kok.traverse((n) => { n.raycast = () => undefined; }); // tıklama oyundaki gibi görünmez isabet silindirine; deri ağını ışınlamak pahalı
    if (boyut !== o.modelBoyu) { v.bellekSalla(); return; } // bu sırada boy yine değişti: yeni yükleme sürüyor
    if (o.varlik) { o.isaret.remove(o.varlik.grup.parent!); o.varlik.bellekSalla(); }
    const tutucu = new THREE.Group(); tutucu.add(v.grup); // 5G sürüklemesinin ölçek telafisi burada: dönmüş model eğrilmez
    o.varlik = v; o.isaret.add(tutucu);
    this.modelYerlestir(o);
  }
  /** Modeli öğenin yerine oyunun kuralıyla oturtur (arazi ya da köprü/kat zemini); işaret ve etiket modele göre ayarlanır. */
  private modelYerlestir(o: Oge): void {
    const v = o.varlik; if (!v) return;
    v.konum.set(o.x, o.z); v.yuksek = null; v.sahneyeYerlestir(this.arazi);
    const dy = v.grup.position.y - this.yuksek(o.x, o.z);
    v.grup.position.set(0, dy, 0);
    v.grup.rotation.y = o.tur === 'npc' ? v.yon : v.yon - o.yon * RAD; // v.yon = oyunun yon=0 açısı; NPC'de işaret grubu, bölgede model −yon döner
    o.etiket.position.y = dy + Math.max(1.6, v.etiketY) + 0.9;
    if (o.tur === 'npc') { o.ok.scale.set(1, 0.45, 0.45); o.ok.position.set(v.secimYaricapi + 0.6, dy + 0.2, 0); } // ince ok, ayak hizasında
  }
  private readonly gorus = new THREE.Frustum(); private readonly kure = new THREE.Sphere(new THREE.Vector3(), 6); private readonly izdusum = new THREE.Matrix4();
  /** Her karede: yakındaki ve görüşteki öğelerin modeli yüklenir ve çizilir, yakın olanlar canlanır; diğerlerinde ucuz işaret. */
  kare(dt: number, kamera: THREE.PerspectiveCamera): void {
    kamera.updateMatrixWorld();
    this.gorus.setFromProjectionMatrix(this.izdusum.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
    for (const liste of [this.npcler, this.bolgeler]) for (const o of liste) {
      if (o.silindi) continue;
      const uzaklik = kamera.position.distanceTo(o.isaret.position), yakin = uzaklik < MODEL_MESAFESI;
      const en = THREE.MathUtils.clamp(uzaklik * 0.15, 3, 16); o.etiket.scale.set(en, en * 0.175, 1); // yakında küçülür: modeli ve sahneyi örtmesin
      this.kure.center.copy(o.isaret.position);
      const goster = yakin && this.gorus.intersectsSphere(this.kure);
      if (!o.varlik) { if (goster && o.modelNo && !o.modelIstendi) void this.modelYukle(o); continue; }
      o.varlik.grup.visible = goster; o.govde.visible = !yakin;
      if (o.tur === 'canavar') o.varlik.grup.parent!.scale.set(1 / o.isaret.scale.x, 1, 1 / o.isaret.scale.z); // bölge boyutlandırılırken model esnemesin
      if (goster && uzaklik < CANLANDIRMA_MESAFESI) o.varlik.model!.guncelle(dt);
    }
  }
  /** Seçim çerçevesi / odaklama kutusu. Model varsa tıklama alanından (deri ağının kutusunu hesaplamak pahalı), bölgede kare çizgiyle birlikte. */
  kutu(o: Oge, kutu: THREE.Box3): THREE.Box3 {
    o.isaret.updateWorldMatrix(true, true);
    if (!o.varlik) return kutu.setFromObject(o.isaret);
    kutu.setFromObject(o.varlik.secimKutusu);
    return o.tur === 'canavar' ? kutu.expandByObject(o.cizgi) : kutu;
  }

  // ---------------------------------------------------------------- canavar bölgesi
  bolgeOlustur(sid: number, x: number, z: number, alan: number, adet: number, dogus: number, silindi: boolean, id?: string, yon = 0): BolgeOgesi {
    const ad = this.canavarTuru(sid)?.ad ?? `Monster ${sid}`;
    const g = new THREE.Group();
    const elmas = new THREE.Mesh(new THREE.OctahedronGeometry(0.7).translate(0, 1, 0), new THREE.MeshBasicMaterial({ color: 0xff9f40 }));
    const cizgi = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff6a3d }));
    cizgi.frustumCulled = false;
    const tur = this.canavarTuru(sid), seviye = tur?.seviye;
    const etiket = etiketUret(ad, `${seviye === undefined ? '' : ` Sv ${seviye}`} ×${adet}`); etiket.position.y = 3.2;
    g.add(elmas, cizgi, etiket); this.grup.add(g);
    const o: BolgeOgesi = { tur: 'canavar', id: id ?? `bn${++this.bolgeSayac}`, sid, ad, seviye, x, z, alan, adet, dogus, yon, eskiYon: yon, silindi, isaret: g, govde: elmas, cizgi, etiket, modelNo: tur?.model ?? 0, boyut: tur?.boyut ?? 100, ozgunAd: tur?.dbAd ?? ad };
    g.userData.oge = o; this.bolgeler.push(o); this.bolgeCiz(o);
    return o;
  }
  /** Bölgenin karesini zemini izleyen çizgi olarak kurar (yerel koordinat: merkeze göre). */
  private bolgeCiz(o: BolgeOgesi): void {
    o.isaret.visible = !o.silindi;
    const h0 = this.yuksek(o.x, o.z);
    o.isaret.position.set(o.x, h0, -o.z); o.isaret.rotation.set(0, 0, 0); o.isaret.scale.set(1, 1, 1);
    const a = Math.max(o.alan, 0.5), adim = Math.max(1, Math.min(4, a / 8)), n = Math.max(2, Math.ceil((2 * a) / adim));
    const nok: number[] = [], ekle = (dx: number, dz: number) => nok.push(dx, this.yuksek(o.x + dx, o.z + dz) - h0 + 0.35, -dz);
    for (let i = 0; i < n; i++) ekle(-a + (2 * a * i) / n, -a);
    for (let i = 0; i < n; i++) ekle(a, -a + (2 * a * i) / n);
    for (let i = 0; i < n; i++) ekle(a - (2 * a * i) / n, a);
    for (let i = 0; i < n; i++) ekle(-a, a - (2 * a * i) / n);
    ekle(-a, -a);
    o.cizgi.geometry.dispose(); o.cizgi.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(nok, 3));
    this.modelYerlestir(o);
  }
  private etiketiYenile(o: Oge): void {
    const eski = o.etiket; const y = eski.position.y;
    o.isaret.remove(eski); eski.material.map?.dispose(); eski.material.dispose();
    o.etiket = etiketUret(o.ad, o.tur === 'npc' ? '' : `${o.seviye === undefined ? '' : ` Sv ${o.seviye}`} ×${o.adet}`); o.etiket.position.y = y; o.isaret.add(o.etiket);
  }

  // ---------------------------------------------------------------- tür: ad ve boy (bütün haritaları etkiler; K_NPC / K_MONSTER)
  /** Öğenin türünün veritabanındaki (özgün) ve şimdiki ad/boyu. */
  turDurumu(o: Oge): { eski: TurAdBoy } & TurAdBoy {
    const k = this.turDegisiklikleri.get(`${o.tur}:${o.sid}:${o.ozgunAd}`);
    return { eski: { ad: o.ozgunAd, boyut: k?.eski.boyut ?? o.boyut }, ad: o.ad, boyut: o.boyut };
  }
  /** Türün ad/boyunu bu haritadaki bütün eşlerine ve tür listesine yazar; özgününe dönerse kayıt silinir. `modeliKur` false: sürükleme önizlemesi (model yalnız ölçeklenir). */
  turYaz(tur: Oge['tur'], sid: number, eski: TurAdBoy, yeni: TurAdBoy, modeliKur = true): void {
    const anahtar = `${tur}:${sid}:${eski.ad}`, adDegisti = yeni.ad !== eski.ad, boyDegisti = tur === 'canavar' && yeni.boyut !== eski.boyut;
    if (adDegisti || boyDegisti) this.turDegisiklikleri.set(anahtar, { tur, sid, eski: { ad: eski.ad, ...(boyDegisti ? { boyut: eski.boyut } : {}) }, ...(adDegisti ? { ad: yeni.ad } : {}), ...(boyDegisti ? { boyut: yeni.boyut } : {}) });
    else this.turDegisiklikleri.delete(anahtar);
    for (const o of tur === 'npc' ? this.npcler : this.bolgeler) {
      if (o.sid !== sid || o.ozgunAd !== eski.ad) continue;
      if (o.ad !== yeni.ad) { o.ad = yeni.ad; this.etiketiYenile(o); }
      if (tur !== 'canavar') continue;
      o.boyut = yeni.boyut; o.varlik?.model!.kok.scale.setScalar(yeni.boyut / 100);
      if (modeliKur && o.modelIstendi && o.modelBoyu !== o.boyut) void this.modelYukle(o); // tıklama alanı ve etiket yüksekliği yeni boya göre
    }
    const t = tur === 'npc' ? this.npcTuru(sid) : this.canavarTuru(sid);
    if (t?.dbAd === eski.ad) { t.ad = adDegisti ? yeni.ad : t.listeAdi!; if (tur === 'canavar') t.boyut = yeni.boyut; } // sonradan eklenenler de yeni ad/boyla
  }
  /** Değişiklik bütün haritalarda kaç yeri etkiler (tür listesi üretildiği andaki sayılar). */
  turEtkisi(o: Oge): { yer?: number; adet?: number; ayniAdli: number; cift: boolean } {
    const liste = o.tur === 'npc' ? this.npcTurleri : this.canavarTurleri, t = liste.find((x) => x.sid === o.sid);
    const ad = o.ozgunAd.trim();
    return { cift: liste.filter((x) => x.sid === o.sid).length > 1, yer: t?.adYerleri ? t.adYerleri[o.ozgunAd.trimEnd()] ?? 0 : t?.yer, adet: o.tur === 'canavar' ? t?.adet : undefined, ayniAdli: liste.filter((x) => x.sid !== o.sid && x.dbAd?.trim() === ad).length };
  }

  // ---------------------------------------------------------------- durum okuma/yazma (geri al/yinele ve araç için)
  durumOku(o: Oge): NpcDurumu | BolgeDurumu { return o.tur === 'npc' ? { x: o.x, z: o.z, yon: o.yon, silindi: o.silindi } : { x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus, yon: o.yon, silindi: o.silindi }; }
  /** Döndürme sürüklenirken yalnız bakış yönünü canlı günceller (modeli yeniden yerleştirmeden). */
  yonYaz(o: Oge, yon: number): void {
    o.yon = yon;
    if (o.tur === 'npc') o.isaret.rotation.set(0, -yon * RAD, 0, 'YXZ');
    else if (o.varlik) o.varlik.grup.rotation.y = o.varlik.yon - yon * RAD;
  }
  durumYaz(o: Oge, d: NpcDurumu | BolgeDurumu): void {
    if (o.tur === 'npc') { const n = d as NpcDurumu; o.x = n.x; o.z = n.z; o.yon = n.yon; o.silindi = n.silindi; this.npcCiz(o); return; }
    const b = d as BolgeDurumu; const adetDegisti = b.adet !== o.adet;
    o.x = b.x; o.z = b.z; o.alan = b.alan; o.adet = b.adet; o.dogus = b.dogus; o.yon = b.yon; o.silindi = b.silindi;
    this.bolgeCiz(o); if (adetDegisti) this.etiketiYenile(o);
  }
  /** Araç sürüklenirken işaretin (grup) o anki dönüşümünden durum; `tamsayi` true ise yuvarlar (sürükleme bitince). */
  gruptan(o: Oge, tamsayi: boolean): NpcDurumu | BolgeDurumu {
    const g = o.isaret, r = tamsayi ? yuvarla : (v: number) => v;
    const x = tamsayi ? this.haritaIci(r(g.position.x)) : g.position.x, z = tamsayi ? this.haritaIci(r(-g.position.z)) : -g.position.z; // kalıcı durumda harita kenarına kenetlenir
    if (o.tur === 'npc') { const yon = (((-g.rotation.y / RAD) % 360) + 360) % 360; return { x, z, yon: tamsayi ? yuvarla(yon) % 360 : yon, silindi: o.silindi }; }
    const olcek = Math.max(Math.abs(g.scale.x), Math.abs(g.scale.z)), alan = Math.min(SINIR.alan[1], olcek === 1 ? o.alan : Math.max(1, r(o.alan * olcek))); // ölçek yalnız boyut sürüklenirse uygulanır (alan 0 bölge büyütülürse en az 1)
    return { x, z, alan, adet: o.adet, dogus: o.dogus, yon: o.yon, silindi: o.silindi };
  }

  /** Işın isabetindeki nesnenin sahibi öge (yoksa/silinmişse null). */
  ogeBul(nesne: THREE.Object3D): Oge | null {
    for (let n: THREE.Object3D | null = nesne; n; n = n.parent) { const o = n.userData.oge as Oge | undefined; if (o) return o.silindi ? null : o; }
    return null;
  }
  bul(tur: 'npc' | 'canavar', id: string): Oge | undefined { return (tur === 'npc' ? this.npcler : this.bolgeler).find((o) => o.id === id); }

  // ---------------------------------------------------------------- dosya
  /** Düzenleme dosyasındaki npc/canavar kayıtlarını uygular; uygulanamayanlar için uyarı iletileri döndürür (özgün kayıtla `eski` uyuşmazsa atlanır). */
  dosyadanUygula(npc: NpcDuzenlemesi[], canavar: CanavarDuzenlemesi[], turler: TurDuzenlemesi[] = []): string[] {
    const uyari: string[] = [];
    for (const k of turler) { // önce tür: aşağıda eklenenler yeni ad/boyla kurulur
      const ornek = (k.tur === 'npc' ? this.npcler : this.bolgeler).find((o) => o.sid === k.sid && o.ozgunAd === k.eski.ad);
      const t = k.tur === 'npc' ? this.npcTuru(k.sid) : this.canavarTuru(k.sid);
      if (!ornek && t?.dbAd !== k.eski.ad) uyari.push(`Ad/boy değişikliği (sid ${k.sid}, "${k.eski.ad}") şimdiki veriyle uyuşmuyor.`);
      const boyut = ornek?.boyut ?? t?.boyut ?? 100, eski = { ad: k.eski.ad, boyut: k.eski.boyut ?? boyut };
      this.turYaz(k.tur, k.sid, eski, { ad: k.ad ?? eski.ad, boyut: k.boyut ?? eski.boyut });
    }
    for (const k of npc) {
      if (k.islem === 'ekle') { this.npcOlustur(k.sid, this.npcTuru(k.sid)?.ad ?? `NPC ${k.sid}`, k.x, k.z, k.yon, false); continue; }
      const o = this.npcler.find((x) => x.kayit === k.kayit);
      if (!o || !o.eski || o.eski.sid !== k.eski!.sid || o.eski.x !== k.eski!.x || o.eski.z !== k.eski!.z) { uyari.push(`NPC kaydı #${k.kayit} (sid ${k.eski?.sid}) haritadaki kayıtla uyuşmuyor, atlandı`); continue; }
      this.durumYaz(o, k.islem === 'sil' ? { ...this.durumOku(o) as NpcDurumu, silindi: true } : { x: k.x, z: k.z, yon: k.yon, silindi: false });
    }
    for (const k of canavar) {
      if (k.islem === 'ekle') { this.bolgeOlustur(k.sid, k.x, k.z, k.alan, k.adet, k.dogus, false, undefined, k.yon ?? 0); continue; }
      const o = this.bolgeler.find((x) => x.kayit === k.kayit);
      if (!o || !o.eski || o.eski.sid !== k.eski!.sid || o.eski.x !== k.eski!.x || o.eski.z !== k.eski!.z) { uyari.push(`Canavar bölgesi #${k.kayit} (sid ${k.eski?.sid}) haritadaki kayıtla uyuşmuyor, atlandı`); continue; }
      this.durumYaz(o, k.islem === 'sil' ? { ...this.durumOku(o) as BolgeDurumu, silindi: true } : { x: k.x, z: k.z, alan: k.alan, adet: k.adet, dogus: k.dogus, yon: k.yon ?? o.yon, silindi: false });
    }
    return uyari;
  }

  /** Özgün hâlinden farklı olan kayıtlar: düzenleme dosyasındaki `npc` ve `canavar` dizileri. */
  kayitlar(): { npc: NpcDuzenlemesi[]; canavar: CanavarDuzenlemesi[]; turler: TurDuzenlemesi[] } {
    const npc: NpcDuzenlemesi[] = [], canavar: CanavarDuzenlemesi[] = [];
    for (const o of this.npcler) {
      if (o.kayit === undefined || !o.eski) { if (!o.silindi) npc.push({ islem: 'ekle', sid: o.sid, x: o.x, z: o.z, yon: yonDuzelt(o.yon) }); continue; }
      const e = o.eski;
      if (o.silindi) npc.push({ islem: 'sil', kayit: o.kayit, eski: e, ...e, yon: yonDuzelt(e.yon) });
      else if (o.x !== e.x || o.z !== e.z || o.yon !== e.yon) npc.push({ islem: 'tasi', kayit: o.kayit, eski: e, sid: e.sid, x: o.x, z: o.z, yon: yonDuzelt(o.yon) });
    }
    for (const o of this.bolgeler) {
      if (o.kayit === undefined || !o.eski) { if (!o.silindi) canavar.push({ islem: 'ekle', sid: o.sid, x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus, ...(o.yon ? { yon: o.yon } : {}) }); continue; }
      const e = o.eski;
      if (o.silindi) canavar.push({ islem: 'sil', kayit: o.kayit, eski: e, ...e });
      else if (o.x !== e.x || o.z !== e.z || o.alan !== e.alan || o.adet !== e.adet || o.dogus !== e.dogus || o.yon !== o.eskiYon) canavar.push({ islem: 'degistir', kayit: o.kayit, eski: e, sid: e.sid, x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus, ...(o.yon !== o.eskiYon ? { yon: o.yon } : {}) });
    }
    return { npc, canavar, turler: [...this.turDegisiklikleri.keys()].sort().map((k) => this.turDegisiklikleri.get(k)!) };
  }
}
