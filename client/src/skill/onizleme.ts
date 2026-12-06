// Skill Editor önizlemesi: seçili skill'i o sınıfın karakteriyle (ya da canavarla) oyunun kendi animasyon ve efekt kurallarıyla (oyun/beceriGosterim.ts) oynatır.
// Kullanım: const p = new SkillOnizleme(); yer.append(p.kap); void p.goster(beceri, kural);
import './onizleme.css';
import * as THREE from 'three';
import { animBilgisiYukle, KarakterModeli, modelBirak, modelBosalt, silahBilgisiYukle } from '../dunya/karakter';
import { EfektYoneticisi } from '../dunya/efekt';
import { beceriAnimSec, etkiEfektleri, fazOynat, sprintMi, ucusSuresi, UcanEfektler, type BeceriGorunumu, type Oynatan, type Sonra } from '../oyun/beceriGosterim';
import { irkModeli } from '../oyun/veri';
import { IRK_ADI } from '../../../kopru/protokol/olustur.ts';
import { hedefTuru, sayfaSinifi, secilebilirIrklar, SILAH_TURU, silahSec, varsayilanMeslek, ZIRH } from './onizlemeKurali';

/** beceriler.json kaydı (canavar/eşya skill'lerinde aynı alan adlarıyla). */
export interface OnizlemeBecerisi {
  no: number; ad: string; sayfa?: number; anim?: number; vurusAnim?: number; kombo?: number[]; okSayisi?: number; efektKendi?: number | null; parcaKendi?: number; efektKendi2?: number | null;
  efektHedef?: number | null; parcaHedef?: number; efektUcan?: number | null; silah?: string;
}
/** Veritabanındaki (ya da editörde değiştirilen) değerler; verilmeyen alan oyuncu.json'dan okunur. */
export interface OnizlemeKurali { tip?: number; moral?: number; /** CastTime, 0,1 sn */ hazirlik?: number; menzil?: number; tip4?: { turu: number }; /** canavar skill'i: K_MONSTER.sPid */ model?: number }

const GORUS = 30;
// kamera eğimi; şehir fotoğrafları aynı görüş açısı ve eğimle çekilir (client/scripts/onizlemeArkaPlani.mjs)
const EGIM = 0.12;
const DUZ = new THREE.Color(0x171a20);
let veriler: Promise<Record<string, OnizlemeKurali>> | null = null;
const veriYukle = () => (veriler ??= Promise.all([
  fetch('/oyun/oyuncu.json').then((r) => r.json() as Promise<{ beceri: Record<string, OnizlemeKurali> }>).then((v) => v.beceri).catch(() => ({} as Record<string, OnizlemeKurali>)),
  animBilgisiYukle(), silahBilgisiYukle(),
]).then(([kurallar]) => kurallar));

interface AktorTanimi { model: number; irk?: number; meslek?: number; silah?: string }
const anahtarAl = (t: AktorTanimi) => `${t.model}/${t.meslek ?? ''}/${t.meslek ? Object.values(silahSec(t.meslek, t.silah)).join() : ''}`;

/** Sahnedeki karakter ya da canavar (oyundaki DigerOyuncu'nun skill oynatırken kullanılan yüzü). */
class Aktor implements Oynatan {
  readonly grup = new THREE.Group();
  readonly olu = false;
  private bitis = 0;
  private constructor(readonly anahtar: string, readonly url: string, readonly canavar: boolean, readonly model: KarakterModeli, readonly boy: number, readonly en: number) { this.grup.add(model.kok); }

  static async kur(t: AktorTanimi): Promise<Aktor> {
    const url = `/karakter/${t.model}.glb`, model = await KarakterModeli.olustur(url);
    if (t.irk && t.meslek) {
      const taban = ZIRH[t.meslek] * 10000, el = silahSec(t.meslek, t.silah);
      model.giyimUygula(t.irk, { govde: taban + 100, bacak: taban + 200, bas: taban + 300, el: taban + 400, ayak: taban + 500 });
      const sagTur = el.sag ? SILAH_TURU[el.sag] : 0, solTur = el.sol ? SILAH_TURU[el.sol] : 0;
      model.silahAyarla(sagTur || (solTur === 70 ? solTur : 0), solTur);
      void model.plugTak('sag', el.sag ?? 0); void model.plugTak('sol', el.sol ?? 0);
    }
    model.oynat('bekle'); model.guncelle(0); model.kok.updateMatrixWorld(true);
    const kutu = new THREE.Box3().expandByObject(model.kok, true), boyut = kutu.getSize(new THREE.Vector3());
    return new Aktor(anahtarAl(t), url, !t.meslek, model, Math.max(1, kutu.max.y || 2), Math.max(boyut.x, boyut.z) || 1);
  }
  beceriAnimOynat(animNo: number | undefined, yay = false): number { const sn = this.model.beceriOynat(animNo, yay); this.kilitle(sn); return sn; }
  /** `sn` boyunca son duruş korunur, sonra beklemeye döner. */
  kilitle(sn: number): void { this.bitis = performance.now() + sn * 1000; }
  hazirlikKilidi(sn: number): void { this.bitis = Math.max(this.bitis, performance.now() + sn * 1000); }
  dinlen(): void { this.bitis = 0; this.model.oynat('bekle'); }
  guncelle(dt: number): void {
    this.model.guncelle(dt);
    if (this.bitis && performance.now() > this.bitis) this.dinlen();
  }
  /** Yüzünü (x, z) yönüne çevirir (modelin önü −z). */
  don(x: number, z: number): void { this.grup.rotation.y = Math.atan2(x, z) + Math.PI; }
  birak(): void { this.grup.removeFromParent(); modelBosalt(this.model); }
}

interface Secim { beceri: OnizlemeBecerisi; v: OnizlemeKurali & { tip: number; moral: number; hazirlik: number }; canavar: boolean; dusman: boolean; /** sağ eldeki silahın türü (Hoodwink gibi silaha uyan animasyonlar) */ silahTuru: number }

export class SkillOnizleme {
  readonly kap = Object.assign(document.createElement('div'), { id: 'skillOnizleme' });
  private readonly alan = Object.assign(document.createElement('div'), { className: 'so-sahne' });
  private readonly yazi = Object.assign(document.createElement('div'), { className: 'so-durum' });
  private readonly uyari = Object.assign(document.createElement('div'), { className: 'so-not' });
  private readonly irkKutusu = document.createElement('select');
  private readonly kuklaKutusu = Object.assign(document.createElement('input'), { type: 'checkbox', checked: true });
  private cizici: THREE.WebGLRenderer | null = null; // tek WebGL bağlamı; seçim değişince yeniden kullanılır
  private readonly sahne = new THREE.Scene();
  private readonly kamera = new THREE.PerspectiveCamera(GORUS, 4 / 3, 0.1, 300);
  private readonly efektler = new EfektYoneticisi(this.sahne, this.kamera);
  private readonly ucan = new UcanEfektler(this.sahne, this.efektler);
  private kullanan: Aktor | null = null;
  private hedef: Aktor | null = null;
  private secim: Secim | null = null;
  private istek: { beceri: OnizlemeBecerisi; kural?: OnizlemeKurali } | null = null;
  private zamanlar: number[] = [];
  private irkTercihi = 0;
  /** arka plan: 1 Luferson, 2 El Morad, 0 düz (canavar skill'i) */
  private ulus = 0;
  private readonly manzaralar: THREE.Texture[] = [];
  private readonly zemin = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshBasicMaterial({ color: 0x2b2f38 }));
  private sira = 0;
  private son = 0;

  constructor() {
    const gunes = new THREE.DirectionalLight(0xfff2dd, 1.8); gunes.position.set(2, 4, 4);
    this.zemin.rotation.x = -Math.PI / 2;
    this.sahne.add(new THREE.HemisphereLight(0xdfe8ff, 0x6b5a45, 1.8), gunes, this.zemin);
    this.sahne.backgroundIntensity = 0.75; // fotoğraf biraz kısılır: karakter ve efektler seçilsin
    this.arkaPlan();
    for (const u of [1, 2]) new THREE.TextureLoader().load(`/onizleme/arka-${u}.jpg`, (d) => { d.colorSpace = THREE.SRGBColorSpace; this.manzaralar[u] = d; this.arkaPlan(); });

    const etiketle = (yazi: string, kutu: HTMLElement, once = true) => { const l = document.createElement('label'); if (once) l.append(yazi, kutu); else l.append(kutu, yazi); return l; };
    const tekrar = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Tekrar oynat', className: 'so-tekrar' });
    tekrar.onclick = () => this.oynat();
    this.irkKutusu.onchange = () => { this.irkTercihi = Number(this.irkKutusu.value); if (this.istek) void this.goster(this.istek.beceri, this.istek.kural); };
    this.kuklaKutusu.onchange = () => { if (this.hedef) this.hedef.grup.visible = this.kuklaKutusu.checked; };
    const cubuk = Object.assign(document.createElement('div'), { className: 'so-cubuk' });
    cubuk.append(etiketle('Karakter', this.irkKutusu), etiketle('Hedef kukla', this.kuklaKutusu, false), tekrar);
    this.yazi.setAttribute('aria-live', 'polite');
    this.alan.append(this.yazi, this.uyari);
    this.kap.append(this.alan, cubuk);
    new ResizeObserver(() => this.boyutla()).observe(this.alan);

    const kare = (an: number) => {
      requestAnimationFrame(kare);
      const dt = Math.min((an - this.son) / 1000, 0.1); this.son = an;
      if (!this.cizici || !this.kullanan || !this.alan.clientWidth) return; // editör çatısında gizli sekme (kap 0 genişlikte): çizme
      this.kullanan.guncelle(dt); this.hedef?.guncelle(dt);
      this.efektler.guncelle(dt); this.ucan.guncelle(dt);
      this.cizici.render(this.sahne, this.kamera);
    };
    requestAnimationFrame(kare);
  }

  /** Seçili skill'i yükleyip bir kez oynatır; arka arkaya çağrılarda yalnız sonuncusu geçerlidir. */
  async goster(beceri: OnizlemeBecerisi, kural?: OnizlemeKurali): Promise<void> {
    const sira = ++this.sira;
    this.istek = { beceri, kural };
    this.durdur();
    this.secim = null;
    this.yazi.textContent = 'Yükleniyor…';
    this.uyari.textContent = '';
    try {
      const oyun = (await veriYukle())[beceri.no];
      if (sira !== this.sira) return;
      const k: OnizlemeKurali = { ...oyun, ...kural };
      const tip = k.tip ?? (beceri.vurusAnim ? 1 : 3), moral = k.moral ?? 1;
      const v = { ...k, tip, moral, hazirlik: k.hazirlik ?? 0 };
      const tur = hedefTuru(tip, moral), canavar = !!k.model;

      const { ulus, meslek } = sayfaSinifi(beceri.sayfa);
      const irklar = secilebilirIrklar(ulus, meslek);
      const irk = irklar.includes(this.irkTercihi) ? this.irkTercihi : irklar.includes(12) ? 12 : irklar[0];
      this.irkKutusu.replaceChildren(...irklar.map((i) => new Option(IRK_ADI[i], String(i))));
      this.irkKutusu.value = String(irk); this.irkKutusu.parentElement!.hidden = canavar;
      this.kuklaKutusu.disabled = tur === 'kendi';

      const sinif = meslek || varsayilanMeslek(irk), sag = silahSec(sinif, beceri.silah).sag;
      const kullananT: AktorTanimi = canavar ? { model: k.model! } : { model: irkModeli(irk), irk, meslek: sinif, silah: beceri.silah };
      // kukla: düşman için karşı ulusun (canavar skill'inde bir oyuncunun), dost için kendi ulusunun savaşçısı
      const ulusu = canavar || irk > 10 ? 2 : 1;
      const kuklaIrki = (tur === 'dusman' && !canavar ? ulusu === 1 : ulusu === 2) ? 12 : 1;
      const hedefT: AktorTanimi | null = tur === 'kendi' ? null : { model: irkModeli(kuklaIrki), irk: kuklaIrki, meslek: 1 };

      let modelsiz = false;
      // bazı canavarların 3B modeli yok: yerinde görünmez bir karakter durur, efektler yine oynar
      const yedek = (e: unknown) => { if (!canavar) throw e; modelsiz = true; return Aktor.kur({ model: irkModeli(12), irk: 12, meslek: 1 }); };
      const [kullanan, hedef] = await Promise.all([this.aktorAl(this.kullanan, kullananT).catch(yedek), hedefT ? this.aktorAl(this.hedef, hedefT) : null]);
      if (sira !== this.sira) { for (const a of [kullanan, hedef]) if (a && a !== this.kullanan && a !== this.hedef) modelBosalt(a.model); return; }
      this.yerlestir(kullanan, hedef);
      kullanan.model.kok.visible = !modelsiz;
      this.uyari.textContent = modelsiz ? 'Bu canavarın 3B modeli yok: yalnız efektler' : '';
      this.ulus = canavar ? 0 : ulusu; this.arkaPlan();
      this.secim = { beceri, v, canavar, dusman: tur === 'dusman', silahTuru: canavar || !sag ? 0 : SILAH_TURU[sag] };
      this.cizici ??= this.ciziciKur();
      this.boyutla();
      this.kap.dataset.skill = String(beceri.no);
      this.oynat();
    } catch (e) {
      console.warn('Skill önizlemesi yüklenemedi', beceri.no, e);
      if (sira === this.sira) this.yazi.textContent = 'Bu skill\'in modeli yüklenemedi';
    }
  }

  /** Seçili ırkın şehir merkezi; fotoğraf dosyası yoksa ve canavar skill'inde düz zemin. */
  private arkaPlan(): void {
    const d = this.manzaralar[this.ulus];
    this.sahne.background = d ?? DUZ; this.zemin.visible = !d;
  }

  /** Tarayıcı testi için: ekran kartındaki geometri ve doku sayısı. */
  bellek(): { geometries: number; textures: number } | null { return this.cizici ? { ...this.cizici.info.memory } : null; }

  private ciziciKur(): THREE.WebGLRenderer {
    const c = new THREE.WebGLRenderer({ antialias: true });
    c.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.alan.prepend(c.domElement);
    return c;
  }
  /** Aynı karakter zaten sahnedeyse yeniden yüklenmez. */
  private aktorAl(eski: Aktor | null, t: AktorTanimi): Promise<Aktor> { return eski?.anahtar === anahtarAl(t) ? Promise.resolve(eski) : Aktor.kur(t); }

  private yerlestir(kullanan: Aktor, hedef: Aktor | null): void {
    for (const [eski, yeni] of [[this.kullanan, kullanan], [this.hedef, hedef]]) {
      if (!eski || eski === yeni) continue;
      eski.birak();
      if (eski.canavar && eski.url !== kullanan.url) modelBirak(eski.url); // yüzlerce canavar modeli bellekte birikmesin (7 ırk modeli kalır)
    }
    this.kullanan = kullanan; this.hedef = hedef;
    this.sahne.add(kullanan.grup);
    if (hedef) { this.sahne.add(hedef.grup); hedef.grup.visible = this.kuklaKutusu.checked; }
  }

  /** Konumlar ve kamera: yakın dövüşte hedef dibinde, büyü ve okta uzakta. */
  private konumla(): void {
    const s = this.secim, k = this.kullanan, h = this.hedef;
    if (!s || !k) return;
    const yakin = s.v.tip === 1 || !!s.beceri.vurusAnim;
    const mesafe = h ? (yakin ? 1.4 + (s.canavar ? k.en / 2 : 0) : 4 + (s.canavar ? k.en / 2 : 0)) : 0;
    k.grup.position.set(-mesafe / 2, 0, 0); h?.grup.position.set(mesafe / 2, 0, 0);
    if (h) { k.don(1, 0); h.don(-1, 0); } else k.don(0.4, 1);
    this.sahne.updateMatrixWorld(true);
    const boy = Math.max(k.boy, h?.boy ?? 0), genislik = mesafe + (s.canavar ? k.en : 1.4), tanjant = Math.tan(THREE.MathUtils.degToRad(GORUS / 2));
    const uzak = Math.max(genislik / 2 / (tanjant * this.kamera.aspect), (boy * 1.5) / 2 / tanjant), yan = h ? 0.35 : 0;
    this.kamera.position.set(Math.sin(yan) * uzak, boy * 0.5 + uzak * EGIM, Math.cos(yan) * uzak);
    this.kamera.lookAt(0, boy * 0.5, 0);
  }

  private boyutla(): void {
    const en = this.alan.clientWidth, boy = this.alan.clientHeight;
    if (!this.cizici || !en || !boy) return;
    this.cizici.setSize(en, boy, false);
    this.kamera.aspect = en / boy; this.kamera.updateProjectionMatrix();
    this.konumla();
  }

  private durdur(): void {
    for (const z of this.zamanlar) clearTimeout(z);
    this.zamanlar = [];
    this.efektler.temizle(); this.ucan.temizle();
    this.kullanan?.dinlen(); this.hedef?.dinlen();
  }

  /** Oyundaki sıra: hazırlık → (süre) → uçuş → etki; anlık skill'de yalnız etki. */
  private oynat(): void {
    const s = this.secim, kullanan = this.kullanan;
    if (!s || !kullanan) return;
    this.durdur();
    this.konumla();
    const { beceri, v } = s, hedef = this.hedef, vurulan = hedef ?? kullanan;
    const g: BeceriGorunumu = {
      tip: v.tip, hazirlik: v.hazirlik, animNo: beceriAnimSec(beceri.no, beceri.anim, s.silahTuru), tabloAnim: beceri.anim, vurusAnim: beceriAnimSec(beceri.no, beceri.vurusAnim, s.silahTuru), kombo: beceri.kombo, parsomen: false,
      efekt: {
        kendi: sprintMi(beceri.no, v) ? null : beceri.efektKendi ?? null, hedef: beceri.efektHedef ?? null, ucan: beceri.efektUcan ?? null, kendi2: beceri.efektKendi2 ?? null,
        parcaKendi: beceri.parcaKendi ?? -1, parcaHedef: beceri.parcaHedef ?? -1, aksiyonsuz: (beceri.anim ?? 0) < 0, okSayisi: beceri.okSayisi,
      },
    };
    const sonra: Sonra = (is, sn) => void this.zamanlar.push(window.setTimeout(is, sn * 1000));
    let ucus = 0;
    const faz = (f: 'hazirlik' | 'ucus' | 'etki') => fazOynat(f, g, kullanan, this.efektler, () => { ucus = this.ucan.oynat(g.efekt.ucan, kullanan.grup, vurulan.grup, g.efekt.okSayisi); }, sonra);
    const etki = () => {
      this.yazi.textContent = 'Etki';
      faz('etki');
      // oyundaki gibi (varliklar.ts agSaldiriOynat): canavar büyü atarken büyü hareketi, yoksa saldırı
      if (s.canavar && !v.hazirlik && v.tip !== 1 && !beceri.vurusAnim) kullanan.kilitle(kullanan.model.oynatRastgele('buyu', 2, false, 0.1) || kullanan.model.oynatRastgele('saldir', 2, false, 0.1));
      etkiEfektleri(this.efektler, g.efekt, v, kullanan.grup, vurulan.grup, vurulan.model, () => kullanan.model.numaraVurus(g.animNo ?? 0), sonra);
      if (hedef && s.dusman) hedef.model.darbeOynat();
      sonra(() => { this.yazi.textContent = ''; }, 1.5);
    };
    const hazirlikSn = v.tip === 2 ? 1.05 : v.hazirlik * 0.1;
    if (!hazirlikSn) { etki(); return; }
    this.yazi.textContent = `Hazırlık (${hazirlikSn.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} sn)`;
    faz('hazirlik');
    kullanan.kilitle(hazirlikSn);
    sonra(() => {
      this.yazi.textContent = 'Uçuş';
      faz('ucus');
      sonra(etki, v.tip === 2 ? ucusSuresi(kullanan.grup.position.distanceTo(vurulan.grup.position)) : v.tip === 1 ? 0.35 : ucus);
    }, hazirlikSn);
  }
}
