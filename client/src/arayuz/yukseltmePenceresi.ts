// Örs: önce orijinal re_UpgradeSelect (CUIUpgradeSelect), seçime göre re_ItemUpgrade (CUIItemUpgrade) ya da re_RingUpgrade (CUIRingUpgrade).
// Eşya: eşya soldaki yuvaya, parşömen (ve istenirse Trina) ortadaki 3×3 ızgaraya sürüklenir ya da sağ tıkla konur; onaydan sonra 31 karelik örs
// animasyonu oynar (zamanlama KnightOnline.exe'den: 0,1 sn tik, 0,5 sn giriş ve çıkış), sonuç animasyonun sonunda yazılır.
// Takı: üç AYNI takı üç yuvaya, takı parşömeni (ve istenirse Accessory Trina) soldaki iki yuvaya. Orijinalde bu pencerede animasyon yoktur
// (re_ dosyasında UpgradeGage olmadığı için exe oynatmıyor): onayda "... Upgrade in progress." yazılır, cevap gelince sonuç hemen görünür.
// Kurallar ve paketler oyun mantığında (oyun/yukseltme.ts, OrsIslemleri).
import { UiPencere } from './orijinal';
import { yuvaSurukle } from './yuvaSurukle';
import { ortayaYerlestir, yuvaCiz } from './pazarPenceresi';
import { esyaAdi } from './esyaBilgisi';
import { ORS_ONAY_SORUSU, type OrsIslemleri, type OrsSonucu } from '../oyun/yukseltme';
import type { EsyaTanimi } from '../oyun/veri';

const UYMUYOR = 'The items required for upgrade does not match. '; // Texts_us 6704
const TIK_MS = 100, GIRIS_TIK = 5, SON_KARE = 30, CIKIS_TIK = 5;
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
  private anim: ReturnType<typeof setInterval> | null = null;
  /** Takı: cevap bekleniyor (animasyonu yok). */
  private bekliyor = false;
  private tik = 0;
  private cevap: OrsSonucu | null = null;
  private yazildi = false;
  private imza = '';

  constructor(private k: OrsKancalari) {
    this.yukle('re_upgradeselect', (p) => this.secimKur(p));
  }

  /** Sunucunun cevabı. false: bu pencere bir istek beklemiyordu (iletiyi çağıran yazsın). */
  sonuc(s: OrsSonucu): boolean {
    if (this.bekliyor) {
      this.bekliyor = false; this.k.sonucYaz(s);
      if (s.kod === 0 || s.kod === 1) { this.sonucEsya = s.yeni; this.bosalt(); }
      this.imza = ''; this.ciz();
      return true;
    }
    if (!this.anim || this.cevap) return false;
    this.cevap = s;
    if (s.kod !== 0 && s.kod !== 1) { this.k.sonucYaz(s); this.yazildi = true; this.animBitir(); this.ciz(); } // ret: animasyon hemen kesilir, eşyalar yerinde kalır
    return true;
  }

  kapat(): void {
    if (this.kapali) return;
    this.kapali = true;
    void this.soru?.then((kapat) => kapat()); this.soru = null;
    if (this.cevap && !this.yazildi) this.k.sonucYaz(this.cevap); // animasyon bitmeden kapatıldı: sonuç yine de yazılır
    this.animBitir(); this.k.ipucuGizle(); this.p?.el.remove(); this.p = null;
    this.k.kapandi();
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
    this.goster(p); p.surukle(); ortayaYerlestir(p, this.k);
  }

  private sec(taki: boolean): void {
    if (this.taki !== null) return;
    this.taki = taki; this.esyalar = taki ? [null, null, null] : [null];
    this.p?.el.remove(); this.p = null;
    this.yukle(taki ? 're_ringupgrade' : 're_itemupgrade', (p) => this.kur(p));
  }

  private kur(p: UiPencere): void {
    for (const e of p.bul('group_fx')) e.style.pointerEvents = 'none';
    p.gizle('img_result_Effect');
    p.tikla.set('btn_close', () => this.kapat()); p.tikla.set('btn_cancel', () => this.kapat());
    p.tikla.set('btn_review', () => this.onizle()); p.tikla.set('btn_ok', () => this.onayBas()); p.tikla.set('Chat', () => this.k.sohbetAc());
    this.goster(p); this.animGorunumu(-1, false);
    const yuvalar = this.yuvalar();
    for (const [el, y] of yuvalar) el.oncontextmenu = (ev) => { ev.preventDefault(); ev.stopPropagation(); this.sagTik(y); };
    yuvaSurukle<{ y: Yuva; el: HTMLElement }>(p.el, {
      yuvaBul: (hedef) => { const el = hedef instanceof Element ? hedef.closest<HTMLElement>('.ui-t9') : null, y = el ? yuvalar.get(el) : undefined; return el && y ? { y, el } : null; },
      kaynakEleman: ({ y, el }) => (this.mesgul() || y.k === 'sonuc' || !el.style.backgroundImage ? null : el),
      birak: (kaynak, hedef) => this.birak(kaynak.y, hedef?.y ?? null),
    });
    p.surukle();
    this.ciz(); ortayaYerlestir(p, this.k);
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
  private mesgul(): boolean { return this.anim !== null || this.bekliyor; }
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
      this.sonucEsya = null; this.ciz(); // çanta animasyon boyunca bu görünümde kalır (sonucu önceden göstermesin)
      this.dene();
    });
  }

  private dene(): void {
    const e = this.secilenler(), m = this.malzemeYuvalari(), ilk = this.k.envanter()[e[0]];
    const neden = this.taki ? this.k.istek.takiDene(e, m) : this.k.istek.yukseltmeDene(e[0], m);
    if (neden !== null) { this.k.mesaj(neden); return; }
    this.k.ipucuGizle(); this.tik = 0; this.cevap = null; this.yazildi = false;
    if (this.taki) { this.bekliyor = true; if (ilk) this.k.bilgi(`${esyaAdi(ilk).adMetni} Upgrade in progress.`, '#ffff80'); return; } // Texts_us 6706
    this.animGorunumu(-1, true);
    this.anim = setInterval(() => this.adim(), TIK_MS);
  }

  private adim(): void {
    const kare = ++this.tik - GIRIS_TIK;
    if (kare <= 0) return;
    if (kare <= SON_KARE) { this.animGorunumu(kare, true); return; }
    if (!this.cevap) { this.tik--; return; } // cevap gecikti: son karede bekler
    if (kare === SON_KARE + 1) {
      this.animGorunumu(-1, true);
      for (const id of ['a_upgrade', ...Array.from({ length: 9 }, (_, i) => `a_m_${i}`)]) yuvaCiz(this.k, this.p?.alan(id), null);
      this.k.sonucYaz(this.cevap); this.yazildi = true;
      return;
    }
    if (kare < SON_KARE + 1 + CIKIS_TIK) return;
    this.sonucEsya = this.cevap.yeni; this.bosalt();
    this.animBitir(); this.ciz();
  }

  private animBitir(): void {
    if (this.anim) clearInterval(this.anim);
    this.anim = null; this.imza = ''; this.animGorunumu(-1, false);
  }

  /** `kare`: gösterilen animasyon karesi (−1: hiçbiri); `ortu`: gri örtü. Takı penceresinde bu öğeler yoktur. */
  private animGorunumu(kare: number, ortu: boolean): void {
    this.p?.goster('img_cover', ortu);
    for (let i = 0; i <= SON_KARE; i++) this.p?.goster(`group_img_load_${i}`, i === kare);
  }

  /** Her karede de çağrılır (yalnız değişince çizer); animasyon sürerken dokunmaz. */
  ciz(): void {
    const p = this.p; if (!p || this.taki === null || this.anim) return;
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
