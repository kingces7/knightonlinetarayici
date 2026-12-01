// Düzenleyicide NPC ve canavar bölgesi katmanı (Adım 3): haritadaki kayıtları (harita/<ad>/npc.json, canavar.json = sunucu K_NPCPOS1098 dışa aktarımı) zeminde işaretlerle gösterir,
// düzenlemeleri tutar ve düzenleme dosyasındaki `npc` / `canavar` kayıtlarına çevirir (biçim: duzenlemeDenetle.ts; fast bu kayıtları veritabanına yazar).
// Kimlik: mevcut kayıt = dizideki sıra ("n12", "b3"); düzenleyicide eklenenler "nn1", "bn1". Konumlar TAM SAYIDIR (veritabanı LeftX/TopZ int); bölge KAREDİR (x,z merkez, alan yarı kenar).
// İşaretler: NPC = mavi koni + sarı yön oku + ad etiketi; canavar bölgesi = turuncu kare çizgi (zemini izler) + merkez elması + etiket.
import * as THREE from 'three';
import type { Arazi } from '../dunya/arazi';
import type { CanavarDuzenlemesi, NpcDuzenlemesi } from './duzenlemeDenetle';

export interface TurBilgisi { sid: number; ad: string; seviye?: number; model?: number }
export interface NpcTemel { sid: number; ad?: string; x: number; z: number; yon?: number }
export interface BolgeTemel { sid: number; x: number; z: number; alan: number; adet: number; dogus: number }

export interface NpcDurumu { x: number; z: number; yon: number; silindi: boolean }
export interface BolgeDurumu { x: number; z: number; alan: number; adet: number; dogus: number; silindi: boolean }
export interface NpcOgesi extends NpcDurumu { tur: 'npc'; id: string; sid: number; ad: string; kayit?: number; eski?: { sid: number; x: number; z: number; yon: number }; isaret: THREE.Group }
export interface BolgeOgesi extends BolgeDurumu { tur: 'canavar'; id: string; sid: number; ad: string; kayit?: number; eski?: { sid: number; x: number; z: number; alan: number; adet: number; dogus: number }; isaret: THREE.Group; cizgi: THREE.Line; etiket: THREE.Sprite }
export type Oge = NpcOgesi | BolgeOgesi;

const RAD = Math.PI / 180;
/** Düzenleme sınırları (duzenlemeDenetle.ts ile aynı): gerçek veri adet ≤ 7, doğma ≥ 5 sn, alan 0-34. */
export const SINIR = { alan: [1, 200], adet: [1, 100], dogus: [5, 86400] } as const; // alan 0 yalnız mevcut patron bölgelerinde, değişmeden kalırsa (duzenlemeDenetle.ts)
export const yuvarla = (v: number): number => Math.round(v);

function etiketUret(metin: string): THREE.Sprite {
  const t = metin.length > 30 ? `${metin.slice(0, 29)}…` : metin;
  const kanvas = document.createElement('canvas'); kanvas.width = 320; kanvas.height = 56;
  const b = kanvas.getContext('2d')!; b.font = '600 26px "Segoe UI", Tahoma, sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle';
  b.lineWidth = 6; b.strokeStyle = '#000c'; b.strokeText(t, 160, 28); b.fillStyle = '#ffe9a8'; b.fillText(t, 160, 28);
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
  private readonly canavarAdlari: Map<number, string>;

  constructor(private arazi: Arazi, readonly npcTurleri: TurBilgisi[], readonly canavarTurleri: TurBilgisi[]) {
    this.canavarAdlari = new Map(canavarTurleri.map((t) => [t.sid, t.ad]));
  }

  npcTuru(sid: number): TurBilgisi | undefined { return this.npcTurleri.find((t) => t.sid === sid); }
  canavarTuru(sid: number): TurBilgisi | undefined { return this.canavarTurleri.find((t) => t.sid === sid); }

  /** Haritadaki özgün kayıtları işaretleriyle kurar. */
  yukle(npc: NpcTemel[], bolgeler: BolgeTemel[]): void {
    npc.forEach((n, i) => {
      const o = this.npcOlustur(n.sid, n.ad ?? this.npcTuru(n.sid)?.ad ?? `NPC ${n.sid}`, yuvarla(n.x), yuvarla(n.z), yuvarla(n.yon ?? 0), false, `n${i}`);
      o.kayit = i; o.eski = { sid: n.sid, x: o.x, z: o.z, yon: o.yon };
    });
    bolgeler.forEach((b, i) => {
      const o = this.bolgeOlustur(b.sid, yuvarla(b.x), yuvarla(b.z), yuvarla(b.alan), yuvarla(b.adet), yuvarla(b.dogus), false, `b${i}`);
      o.kayit = i; o.eski = { sid: b.sid, x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus };
    });
  }

  /** Koordinatı haritanın içine (0..genişlik) kısar. */
  haritaIci(v: number): number { return Math.min(this.arazi.genislik, Math.max(0, v)); }
  disardaMi(x: number, z: number): boolean { return x < 0 || z < 0 || x > this.arazi.genislik || z > this.arazi.genislik; }

  private yuksek(x: number, z: number): number { return this.arazi.yukseklikAl(x, z); }

  // ---------------------------------------------------------------- NPC
  npcOlustur(sid: number, ad: string, x: number, z: number, yon: number, silindi: boolean, id?: string): NpcOgesi {
    const g = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 10).translate(0, 0.9, 0), new THREE.MeshBasicMaterial({ color: 0x4aa3ff }));
    const ok = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 8).rotateZ(-Math.PI / 2).translate(1.1, 1.2, 0), new THREE.MeshBasicMaterial({ color: 0xffe46b })); // +x yönü = bakış yönü
    const etiket = etiketUret(ad); etiket.position.y = 3.2;
    g.add(govde, ok, etiket); this.grup.add(g);
    const o: NpcOgesi = { tur: 'npc', id: id ?? `nn${++this.npcSayac}`, sid, ad, x, z, yon, silindi, isaret: g };
    g.userData.oge = o; this.npcler.push(o); this.npcCiz(o);
    return o;
  }
  private npcCiz(o: NpcOgesi): void {
    o.isaret.visible = !o.silindi;
    o.isaret.position.set(o.x, this.yuksek(o.x, o.z), -o.z);
    o.isaret.rotation.set(0, o.yon * RAD, 0); // oyun: yön vektörü (cos, sin) = (x, oyun z) → sahnede rotation.y = yon°
    o.isaret.scale.set(1, 1, 1);
  }

  // ---------------------------------------------------------------- canavar bölgesi
  bolgeOlustur(sid: number, x: number, z: number, alan: number, adet: number, dogus: number, silindi: boolean, id?: string): BolgeOgesi {
    const ad = this.canavarAdlari.get(sid) ?? `Monster ${sid}`;
    const g = new THREE.Group();
    const elmas = new THREE.Mesh(new THREE.OctahedronGeometry(0.7).translate(0, 1, 0), new THREE.MeshBasicMaterial({ color: 0xff9f40 }));
    const cizgi = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff6a3d }));
    cizgi.frustumCulled = false;
    const etiket = etiketUret(`${ad} ×${adet}`); etiket.position.y = 3.2;
    g.add(elmas, cizgi, etiket); this.grup.add(g);
    const o: BolgeOgesi = { tur: 'canavar', id: id ?? `bn${++this.bolgeSayac}`, sid, ad, x, z, alan, adet, dogus, silindi, isaret: g, cizgi, etiket };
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
  }
  private etiketiYenile(o: BolgeOgesi): void {
    const eski = o.etiket; const y = eski.position.y;
    o.isaret.remove(eski); eski.material.map?.dispose(); eski.material.dispose();
    o.etiket = etiketUret(`${o.ad} ×${o.adet}`); o.etiket.position.y = y; o.isaret.add(o.etiket);
  }

  // ---------------------------------------------------------------- durum okuma/yazma (geri al/yinele ve araç için)
  durumOku(o: Oge): NpcDurumu | BolgeDurumu { return o.tur === 'npc' ? { x: o.x, z: o.z, yon: o.yon, silindi: o.silindi } : { x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus, silindi: o.silindi }; }
  durumYaz(o: Oge, d: NpcDurumu | BolgeDurumu): void {
    if (o.tur === 'npc') { const n = d as NpcDurumu; o.x = n.x; o.z = n.z; o.yon = n.yon; o.silindi = n.silindi; this.npcCiz(o); return; }
    const b = d as BolgeDurumu; const adetDegisti = b.adet !== o.adet;
    o.x = b.x; o.z = b.z; o.alan = b.alan; o.adet = b.adet; o.dogus = b.dogus; o.silindi = b.silindi;
    this.bolgeCiz(o); if (adetDegisti) this.etiketiYenile(o);
  }
  /** Araç sürüklenirken işaretin (grup) o anki dönüşümünden durum; `tamsayi` true ise yuvarlar (sürükleme bitince). */
  gruptan(o: Oge, tamsayi: boolean): NpcDurumu | BolgeDurumu {
    const g = o.isaret, r = tamsayi ? yuvarla : (v: number) => v;
    const x = tamsayi ? this.haritaIci(r(g.position.x)) : g.position.x, z = tamsayi ? this.haritaIci(r(-g.position.z)) : -g.position.z; // kalıcı durumda harita kenarına kenetlenir
    if (o.tur === 'npc') { const yon = (((g.rotation.y / RAD) % 360) + 360) % 360; return { x, z, yon: tamsayi ? yuvarla(yon) % 360 : yon, silindi: o.silindi }; }
    const olcek = Math.max(Math.abs(g.scale.x), Math.abs(g.scale.z)), alan = Math.min(SINIR.alan[1], olcek === 1 ? o.alan : Math.max(1, r(o.alan * olcek))); // ölçek yalnız boyut sürüklenirse uygulanır (alan 0 bölge büyütülürse en az 1)
    return { x, z, alan, adet: o.adet, dogus: o.dogus, silindi: o.silindi };
  }

  /** Işın isabetindeki nesnenin sahibi öge (yoksa/silinmişse null). */
  ogeBul(nesne: THREE.Object3D): Oge | null {
    for (let n: THREE.Object3D | null = nesne; n; n = n.parent) { const o = n.userData.oge as Oge | undefined; if (o) return o.silindi ? null : o; }
    return null;
  }
  bul(tur: 'npc' | 'canavar', id: string): Oge | undefined { return (tur === 'npc' ? this.npcler : this.bolgeler).find((o) => o.id === id); }

  // ---------------------------------------------------------------- dosya
  /** Düzenleme dosyasındaki npc/canavar kayıtlarını uygular; uygulanamayanlar için uyarı iletileri döndürür (özgün kayıtla `eski` uyuşmazsa atlanır). */
  dosyadanUygula(npc: NpcDuzenlemesi[], canavar: CanavarDuzenlemesi[]): string[] {
    const uyari: string[] = [];
    for (const k of npc) {
      if (k.islem === 'ekle') { this.npcOlustur(k.sid, this.npcTuru(k.sid)?.ad ?? `NPC ${k.sid}`, k.x, k.z, k.yon, false); continue; }
      const o = this.npcler.find((x) => x.kayit === k.kayit);
      if (!o || !o.eski || o.eski.sid !== k.eski!.sid || o.eski.x !== k.eski!.x || o.eski.z !== k.eski!.z) { uyari.push(`NPC kaydı #${k.kayit} (sid ${k.eski?.sid}) haritadaki kayıtla uyuşmuyor, atlandı`); continue; }
      this.durumYaz(o, k.islem === 'sil' ? { ...this.durumOku(o) as NpcDurumu, silindi: true } : { x: k.x, z: k.z, yon: k.yon, silindi: false });
    }
    for (const k of canavar) {
      if (k.islem === 'ekle') { this.bolgeOlustur(k.sid, k.x, k.z, k.alan, k.adet, k.dogus, false); continue; }
      const o = this.bolgeler.find((x) => x.kayit === k.kayit);
      if (!o || !o.eski || o.eski.sid !== k.eski!.sid || o.eski.x !== k.eski!.x || o.eski.z !== k.eski!.z) { uyari.push(`Canavar bölgesi #${k.kayit} (sid ${k.eski?.sid}) haritadaki kayıtla uyuşmuyor, atlandı`); continue; }
      this.durumYaz(o, k.islem === 'sil' ? { ...this.durumOku(o) as BolgeDurumu, silindi: true } : { x: k.x, z: k.z, alan: k.alan, adet: k.adet, dogus: k.dogus, silindi: false });
    }
    return uyari;
  }

  /** Özgün hâlinden farklı olan kayıtlar: düzenleme dosyasındaki `npc` ve `canavar` dizileri. */
  kayitlar(): { npc: NpcDuzenlemesi[]; canavar: CanavarDuzenlemesi[] } {
    const npc: NpcDuzenlemesi[] = [], canavar: CanavarDuzenlemesi[] = [];
    for (const o of this.npcler) {
      if (o.kayit === undefined || !o.eski) { if (!o.silindi) npc.push({ islem: 'ekle', sid: o.sid, x: o.x, z: o.z, yon: o.yon }); continue; }
      const e = o.eski;
      if (o.silindi) npc.push({ islem: 'sil', kayit: o.kayit, eski: e, ...e });
      else if (o.x !== e.x || o.z !== e.z || o.yon !== e.yon) npc.push({ islem: 'tasi', kayit: o.kayit, eski: e, sid: e.sid, x: o.x, z: o.z, yon: o.yon });
    }
    for (const o of this.bolgeler) {
      if (o.kayit === undefined || !o.eski) { if (!o.silindi) canavar.push({ islem: 'ekle', sid: o.sid, x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus }); continue; }
      const e = o.eski;
      if (o.silindi) canavar.push({ islem: 'sil', kayit: o.kayit, eski: e, ...e });
      else if (o.x !== e.x || o.z !== e.z || o.alan !== e.alan || o.adet !== e.adet || o.dogus !== e.dogus) canavar.push({ islem: 'degistir', kayit: o.kayit, eski: e, sid: e.sid, x: o.x, z: o.z, alan: o.alan, adet: o.adet, dogus: o.dogus });
    }
    return { npc, canavar };
  }
}
