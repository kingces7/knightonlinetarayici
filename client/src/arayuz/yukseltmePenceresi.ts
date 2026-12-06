// Örs: 1098 görünümü (kullanıcı kararı) = resmî 1298 istemcisinin klasik pencereleri: seçim (upgradeselect), eşya (ItemUpgrade), takı (ringUpgrade).
// Eşya: eşya soldaki yuvaya, parşömen (ve istenirse Trina) ortadaki 3×3 ızgaraya sürüklenir ya da sağ tıkla konur.
// Takı: üç AYNI takı üç yuvaya, takı parşömeni (ve istenirse Accessory Trina) soldaki iki yuvaya; onayda "... Upgrade in progress." yazılır.
// Onaydan sonra kapaklar yuvaları örter; cevap gelince sonuç yazılır, kapakların üstünde ışık oynar (beyaz: yükseldi, kırmızı: yandı), kapaklar açılır.
// Zamanlama KnightOnline.exe'den: aynı öğeleri kullanan evcil yükseltme penceresi (klasik eşya penceresinin kendi kodu Myko exe'sinde yok).
// Kurallar ve paketler oyun mantığında (oyun/yukseltme.ts, OrsIslemleri).
import { UiPencere } from './orijinal';
import { yuvaSurukle } from './yuvaSurukle';
import { ortayaYerlestir, yuvaCiz } from './pazarPenceresi';
import { esyaAdi } from './esyaBilgisi';
import { ORS_ONAY_SORUSU, type OrsIslemleri, type OrsSonucu } from '../oyun/yukseltme';
import type { EsyaTanimi } from '../oyun/veri';

const UYMUYOR = 'The items required for upgrade does not match. '; // Texts_us 6704
// Myko'daki co_ eşlerinde ayrıca "Preview" düğmesi (btn_review) var; kodu aşağıda hazır
const SECIM = 'usko_co_upgradeselect_us', ESYA = 'usko_co_itemupgrade_us', TAKI = 'usko_co_ringupgrade_us';
const ISIK_KARE = 19, ISIK_MS = 100, KAPAK_ADIM = 10, KAPAK_MS = 50;
/** Takı yuvasına girebilen eşya yuvası kodları: 10 küpe, 11 kolye, 12 yüzük, 14 kemer. */
const TAKI_YUVALARI = [10, 11, 12, 14];
const no = (e: EsyaTanimi): number => e.sunucuNo ?? e.no;

export interface OrsKancalari {
  kok: HTMLElement;
  istek: OrsIslemleri;
  envanter: () => (EsyaTanimi | null)[]; altin: () => number;
  ipucu: (e: EsyaTanimi, ev: MouseEvent) => void; ipucuGizle: () => void;
  mesaj: (m: string) => void;
  /** Yükseltme sonucunu yazar (başarı/yanma renkli; Information ve sohbet). */
  sonucYaz: (s: OrsSonucu) => void;
  /** Information penceresine satır. */
  bilgi: (metin: string, renk: string) => void;
  /** Evet/Hayır kutusu; dönen söz kutuyu kapatan işlevi verir. */
  onayla: (soru: string, cevap: (evet: boolean) => void) => Promise<() => void>;
  olcek: () => number; altBos: () => number;
  /** Envanterin görünen üst kenarı (ekran pikseli). */
  sagUst: () => number;
  sohbetAc: () => void;
  kapandi: () => void;
}

type Yuva = { k: 'canta' | 'izgara' | 'esya'; i: number } | { k: 'sonuc' };

export class YukseltmePenceresi {
  private p: UiPencere | null = null;
  private kapali = false;
  /** null: seçim penceresi açık. */
  private taki: boolean | null = null;
  /** Yükseltilecek eşyanın (takıda üç yuvanın) çanta yuvaları. */
  private esyalar: (number | null)[] = [];
  /** Malzeme yuvalarındakiler (en çok bir parşömen + bir Trina; `canta`: çanta yuvası, `kare`: a_m_ sırası). */
  private malzemeler: { canta: number; kare: number; trina: boolean }[] = [];
  /** Sonuç yuvasında görünen: önizleme ya da yükselen eşya. */
  private sonucEsya: EsyaTanimi | null = null;
  private soru: Promise<() => void> | null = null;
  /** 'bekle': istek gitti, kapaklar kapalı; 'isik': sonuç ışığı; 'kapak': kapaklar açılıyor. */
  private asama: 'yok' | 'bekle' | 'isik' | 'kapak' = 'yok';
  private zaman: ReturnType<typeof setInterval> | null = null;
  private imza = '';

  constructor(private k: OrsKancalari) {
    this.yukle(SECIM, (p) => this.secimKur(p));
  }

  /** Sunucunun cevabı. false: bu pencere bir istek beklemiyordu (iletiyi çağıran yazsın). */
  sonuc(s: OrsSonucu): boolean {
    if (this.asama !== 'bekle') return false;
    this.k.sonucYaz(s);
    if (s.kod !== 0 && s.kod !== 1) { this.animBitir(); this.ciz(); return true; } // ret: ışık yok, kapaklar hemen kalkar, eşyalar yerinde kalır
    this.asama = 'isik';
    const tur = s.kod === 1 ? 's' : 'f';
    this.say(ISIK_KARE, ISIK_MS, (i) => this.gorunum(0, tur, i), () => {
      // ışık bitti: sonuç kapakların altına çizilir, sonra kapaklar açılır
      this.asama = 'kapak'; this.sonucEsya = s.yeni; this.bosalt(); this.imza = ''; this.ciz();
      this.say(KAPAK_ADIM, KAPAK_MS, (i) => this.gorunum((i + 1) / KAPAK_ADIM), () => this.animBitir());
    });
    return true;
  }

  kapat(): void {
    if (this.kapali) return;
    this.kapali = true;
    void this.soru?.then((kapat) => kapat()); this.soru = null;
    this.animBitir(); this.k.ipucuGizle();
    const p = this.p; this.p = null;
    if (p) { delete p.el.dataset.ors; p.el.inert = true; p.el.classList.add('kapali'); setTimeout(() => p.el.remove(), 300); } // kayarak çıkar
    this.k.kapandi();
  }

  /** Envanter gibi: görünen resim sağ kenara yaslı, envanterle aynı üst kenar; sağdan kayarak gelir (stil.css .kayan / .kapali). */
  private sagaYerlestir(p: UiPencere): void {
    p.el.classList.add('kayan', 'kapali'); p.el.style.setProperty('--kay', '150px');
    const [sl, st, sr, sb] = p.sinir(), bos = this.k.altBos();
    p.olcekAyarla(Math.max(0.4, Math.min(this.k.olcek(), (innerWidth - 16) / (sr - sl), (innerHeight - bos - 14) / (sb - st))));
    const [, t2, r2, b2] = p.sinir(), o = p.olcek;
    p.el.style.left = `${innerWidth - r2 * o}px`;
    p.el.style.top = `${Math.max(-t2 * o, Math.min(innerHeight - bos - b2 * o, this.k.sagUst() - t2 * o))}px`;
    void p.el.offsetWidth; // başlangıç konumu işlensin, sonra kayarak gelsin
    p.el.classList.remove('kapali');
  }

  private yukle(ad: string, kur: (p: UiPencere) => void): void {
    void UiPencere.yukle(ad).then((p) => { if (!this.kapali) kur(p); }).catch((e) => { console.warn('Örs penceresi açılamadı', e); this.k.mesaj('Örs penceresi açılamadı.'); this.kapat(); });
  }

  private goster(p: UiPencere): void {
    this.p = p; p.el.dataset.ors = '1'; p.el.style.zIndex = '7500';
    for (const ad of ['mousedown', 'mouseup', 'contextmenu', 'wheel']) p.el.addEventListener(ad, (e) => e.stopPropagation());
    p.el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.k.kok.appendChild(p.el);
  }

  private secimKur(p: UiPencere): void {
    for (const el of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) el.style.pointerEvents = 'none'; // yazılar düğmelerin üstünde
    for (const el of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) el.style.zIndex = '1';
    p.tikla.set('upgrade_1', () => this.sec(false)); p.tikla.set('upgrade_2', () => this.sec(true)); p.tikla.set('btn_close', () => this.kapat());
    this.goster(p); p.surukle(); ortayaYerlestir(p, this.k); // seçim ortada (kullanıcı isteği); eşya ve takı pencereleri sağdan kayar
  }

  private sec(taki: boolean): void {
    if (this.taki !== null) return;
    this.taki = taki; this.esyalar = taki ? [null, null, null] : [null];
    this.p?.el.remove(); this.p = null;
    this.yukle(taki ? TAKI : ESYA, (p) => this.kur(p));
  }

  private kur(p: UiPencere): void {
    // kapaklar yuvalardaki simgelerin, ışık da kapakların üstünde (orijinal çizim sırası)
    for (const id of ['img_cover_01', 'img_cover_02']) for (const e of p.bul(id)) e.style.zIndex = '5';
    for (let i = 0; i < ISIK_KARE; i++) for (const e of [...p.bul(`img_s_load_${i}`), ...p.bul(`img_f_load_${i}`)]) {
      e.style.zIndex = '6';
      // gizli öğenin resmi gösterilene dek indirilmez; baştan indirilmezse ilk yükseltmede ışık görünmeyebilir
      const url = /url\("(.+)"\)/.exec(e.style.backgroundImage)?.[1]; if (url) new Image().src = url;
    }
    p.tikla.set('btn_close', () => this.kapat()); p.tikla.set('btn_cancel', () => this.kapat());
    p.tikla.set('btn_review', () => this.onizle()); p.tikla.set('btn_ok', () => this.onayBas()); p.tikla.set('btn_conversation', () => this.k.sohbetAc());
    this.goster(p); this.gorunum(null);
    const yuvalar = this.yuvalar();
    for (const [el, y] of yuvalar) el.oncontextmenu = (ev) => { ev.preventDefault(); ev.stopPropagation(); this.sagTik(y); };
    yuvaSurukle<{ y: Yuva; el: HTMLElement }>(p.el, {
      yuvaBul: (hedef) => { const el = hedef instanceof Element ? hedef.closest<HTMLElement>('.ui-t9') : null, y = el ? yuvalar.get(el) : undefined; return el && y ? { y, el } : null; },
      kaynakEleman: ({ y, el }) => (this.mesgul() || y.k === 'sonuc' || !el.style.backgroundImage ? null : el),
      birak: (kaynak, hedef) => this.birak(kaynak.y, hedef?.y ?? null),
    });
    p.surukle();
    this.ciz(); this.sagaYerlestir(p);
  }

  /** Pencerenin yuva elemanları → ne oldukları. */
  private yuvalar(): Map<HTMLElement, Yuva> {
    const m = new Map<HTMLElement, Yuva>(), ekle = (id: string, y: Yuva) => { const el = this.p?.alan(id); if (el) m.set(el, y); };
    for (let i = 0; i < 28; i++) ekle(`a_slot_${i}`, { k: 'canta', i });
    for (let i = 0; i < 9; i++) ekle(`a_m_${i}`, { k: 'izgara', i });
    this.esyaAlanlari().forEach((id, i) => ekle(id, { k: 'esya', i }));
    ekle('a_result', { k: 'sonuc' });
    return m;
  }

  private esyaAlanlari(): string[] { return this.taki ? ['a_upgrade_0', 'a_upgrade_1', 'a_upgrade_2'] : ['a_upgrade']; }
  private mesgul(): boolean { return this.asama !== 'yok'; }
  private trinaMi(canta: number): boolean { return this.taki ? this.k.istek.takiTrinasiMi(canta) : this.k.istek.trinaMi(canta); }
  private malzemeMi(canta: number): boolean { return this.trinaMi(canta) || (this.taki ? this.k.istek.takiParsomeniMi(canta) : this.k.istek.parsomenMi(canta)); }
  private secilenler(): number[] { return this.esyalar.filter((x) => x !== null); }
  private malzemeYuvalari(): number[] { return this.malzemeler.map((m) => m.canta).sort((a, b) => a - b); }
  private bosalt(): void { this.esyalar.fill(null); this.malzemeler = []; }

  /** Çantadaki eşyayı yerine koyar: parşömen ve Trina malzeme yuvasına, diğerleri eşya yuvasına. `hedef`: sürüklenip bırakılan yuva sırası. */
  private koy(canta: number, hedef?: number): void {
    const env = this.k.envanter(), e = env[canta];
    if (this.mesgul() || !e) return;
    if (this.malzemeMi(canta)) {
      // aynı türden eskisinin yerine geçer; istenen yuvada öbür malzeme varsa boş olana
      const trina = this.trinaMi(canta), eski = this.malzemeler.find((m) => m.trina === trina), oteki = this.malzemeler.find((m) => m !== eski);
      let kare = hedef ?? eski?.kare ?? 0;
      if (oteki?.kare === kare) kare = kare === 0 ? 1 : 0;
      this.malzemeler = [...(oteki ? [oteki] : []), { canta, kare, trina }];
    } else if (!this.taki) this.esyalar[0] = canta;
    else {
      // orijinaldeki gibi: yalnız takı girer ve üç yuvadakiler aynı eşya olmalı
      const i = hedef ?? this.esyalar.indexOf(null);
      if (i < 0 || !TAKI_YUVALARI.includes(e.yuva) || this.esyalar.includes(canta)) return;
      if (this.esyalar.some((x, j) => x !== null && j !== i && no(env[x]!) !== no(e))) return;
      this.esyalar[i] = canta;
    }
    this.sonucEsya = null; this.ciz();
  }

  private cikar(y: Yuva): void {
    if (this.mesgul()) return;
    if (y.k === 'esya' && this.esyalar[y.i] !== null) this.esyalar[y.i] = null;
    else if (y.k === 'izgara' && this.malzemeler.some((m) => m.kare === y.i)) this.malzemeler = this.malzemeler.filter((m) => m.kare !== y.i);
    else return;
    this.sonucEsya = null; this.ciz();
  }

  private sagTik(y: Yuva): void {
    this.k.ipucuGizle();
    if (y.k === 'canta') { if (!this.esyalar.includes(y.i)) this.koy(y.i); } else this.cikar(y);
  }

  private birak(kaynak: Yuva, hedef: Yuva | null): void {
    if (kaynak.k === 'canta') {
      if (!hedef || (hedef.k !== 'esya' && hedef.k !== 'izgara')) return;
      if (this.malzemeMi(kaynak.i) !== (hedef.k === 'izgara')) return; // eşya malzeme yuvasına, malzeme eşya yuvasına konmaz
      this.koy(kaynak.i, hedef.i);
    } else if (kaynak.k === 'izgara' && hedef?.k === 'izgara') {
      const m = this.malzemeler.find((x) => x.kare === kaynak.i); if (!m) return;
      const dolu = this.malzemeler.find((x) => x.kare === hedef.i); if (dolu) dolu.kare = kaynak.i; // dolu yuvaya bırakılırsa yer değişir
      m.kare = hedef.i; this.ciz();
    } else if (kaynak.k === 'esya' && hedef?.k === 'esya') {
      [this.esyalar[kaynak.i], this.esyalar[hedef.i]] = [this.esyalar[hedef.i], this.esyalar[kaynak.i]]; this.ciz();
    } else if (!hedef || hedef.k === 'canta') this.cikar(kaynak); // çantaya ya da dışarı bırakıldı
  }

  /** Seçimi mantığa denetletir; uymuyorsa iletisini gösterir ve null döner. */
  private denetle(): EsyaTanimi | null {
    const e = this.secilenler(), m = this.malzemeYuvalari();
    if (!e.length || !m.length) { this.k.mesaj(UYMUYOR); return null; }
    const d = this.taki ? this.k.istek.takiDenetle(e, m) : this.k.istek.denetle(e[0], m);
    if (!d.tamam) { this.k.mesaj(d.neden); return null; }
    return d.yeni;
  }

  private onizle(): void {
    if (this.mesgul()) return;
    const yeni = this.denetle(); if (!yeni) return;
    this.sonucEsya = yeni; this.ciz();
  }

  private onayBas(): void {
    if (this.mesgul() || this.soru || !this.denetle()) return;
    const secim = () => JSON.stringify([this.esyalar, this.malzemeYuvalari()]), onceki = secim();
    this.soru = this.k.onayla(ORS_ONAY_SORUSU, (evet) => {
      this.soru = null;
      // kutu açıkken yuvalar değiştiyse eski soruya göre yükseltilmez
      if (!evet || this.kapali || this.mesgul() || secim() !== onceki) return;
      this.sonucEsya = null; this.ciz(); // çanta ışık bitene kadar bu görünümde kalır
      this.dene();
    });
  }

  private dene(): void {
    const e = this.secilenler(), m = this.malzemeYuvalari(), ilk = this.k.envanter()[e[0]];
    const neden = this.taki ? this.k.istek.takiDene(e, m) : this.k.istek.yukseltmeDene(e[0], m);
    if (neden !== null) { this.k.mesaj(neden); return; }
    this.k.ipucuGizle(); this.asama = 'bekle'; this.gorunum(0);
    if (this.taki && ilk) this.k.bilgi(`${esyaAdi(ilk).adMetni} Upgrade in progress.`, '#ffff80'); // Texts_us 6706
  }

  /** `n` kare, `ms` arayla: adim(0) hemen, … adim(n−1); bir aralık sonra bitti(). */
  private say(n: number, ms: number, adim: (i: number) => void, bitti: () => void): void {
    if (this.zaman) clearInterval(this.zaman);
    let i = 0; adim(0);
    this.zaman = setInterval(() => { if (++i < n) { adim(i); return; } clearInterval(this.zaman!); this.zaman = null; bitti(); }, ms);
  }

  private animBitir(): void {
    if (this.zaman) clearInterval(this.zaman);
    this.zaman = null; this.asama = 'yok'; this.imza = ''; this.gorunum(null);
  }

  /** `kapak`: 0 kapalı … 1 açık, null gizli (üst kapak yukarı, alt kapak aşağı kayarak açılır); `tur`/`kare`: gösterilen ışık karesi (−1: yok). */
  private gorunum(kapak: number | null, tur: 's' | 'f' = 's', kare = -1): void {
    for (const t of ['s', 'f']) for (let i = 0; i < ISIK_KARE; i++) this.p?.goster(`img_${t}_load_${i}`, t === tur && i === kare);
    const k = (kapak ?? 0) * 100;
    for (const [id, yon, kirp] of [['img_cover_01', -1, `inset(${k}% 0 0 0)`], ['img_cover_02', 1, `inset(0 0 ${k}% 0)`]] as const) {
      this.p?.goster(id, kapak !== null);
      const el = this.p?.alan(id); if (!el) continue;
      el.style.translate = `0 ${yon * k}%`; el.style.clipPath = kirp;
    }
  }

  /** Her karede de çağrılır (yalnız değişince çizer); cevap beklerken ve ışık sürerken dokunmaz. */
  ciz(): void {
    const p = this.p; if (!p || this.taki === null || this.asama === 'bekle' || this.asama === 'isik') return;
    const env = this.k.envanter();
    this.esyalar = this.esyalar.map((x) => (x !== null && env[x] ? x : null));
    this.malzemeler = this.malzemeler.filter((m) => env[m.canta]);
    const imza = JSON.stringify([env.map((e) => e && [no(e), e.adet, e.simge]), this.esyalar, this.malzemeler, this.sonucEsya && no(this.sonucEsya), this.k.altin()]);
    if (imza === this.imza) return;
    this.imza = imza;
    for (let i = 0; i < 28; i++) {
      let e = env[i];
      if (e && this.esyalar.includes(i)) e = null;
      else if (e && this.malzemeler.some((m) => m.canta === i)) { const kalan = (e.adet ?? 1) - 1; e = kalan > 0 ? { ...e, adet: kalan } : null; }
      yuvaCiz(this.k, p.alan(`a_slot_${i}`), e);
    }
    this.esyaAlanlari().forEach((id, i) => { const x = this.esyalar[i]; yuvaCiz(this.k, p.alan(id), x === null ? null : env[x]); });
    for (let i = 0; i < 9; i++) {
      const m = this.malzemeler.find((x) => x.kare === i);
      yuvaCiz(this.k, p.alan(`a_m_${i}`), m ? { ...env[m.canta]!, adet: 1 } : null);
    }
    yuvaCiz(this.k, p.alan('a_result'), this.sonucEsya);
    p.para('text_gold', this.k.altin().toLocaleString('en-US'));
  }
}
