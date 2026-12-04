// Satıcı pazarı kurma: orijinal `re_tradeinventory` (üstte 12 satış yuvası, altta çanta, pazar mesajı, Confirm/Cancel) ve fiyat penceresi `re_tradeprice`.
// Sunucu (MerchantHandler.cpp, WIZ_MERCHANT): önce MERCHANT_OPEN; her ekleme/çıkarma tek tek onaylatılır; MERCHANT_INSERT pazarı açar.
// DİKKAT: eşyasız MERCHANT_INSERT yollanırsa sunucu oyuncuyu oyundan ATAR. Envanter burada yalnız GÖRÜNÜMDE eksilir.
import { UiPencere } from './orijinal';
import { adetKutusu } from './adetKutusu';
import { yuvaSurukle } from './yuvaSurukle';
import type { EsyaTanimi } from '../oyun/veri';

const PAZAR_YUVASI = 12;
const MESAJ_SINIRI = 40; // MAX_MERCH_MESSAGE; uzunu sunucu sessizce yok sayar
const FIYAT_SINIRI = 2_100_000_000;
const SIMGE = '142.22% 142.22%';

/** Client → sunucu; cevaplar PazarSistemi'nin acSonucu / koySonucu / cikarSonucu / kuruldu / kapandi yöntemlerine gelir. */
export interface PazarIstekleri {
  /** MERCHANT_OPEN. */
  ac(): void;
  /** MERCHANT_ITEM_ADD: `cantaYuvasi` 0–27, `pazarYuvasi` 0–11, `fiyat` sayılabilir eşyada tanesi (Coin). */
  koy(cantaYuvasi: number, pazarYuvasi: number, no: number, adet: number, fiyat: number): void;
  /** MERCHANT_ITEM_CANCEL. */
  cikar(pazarYuvasi: number): void;
  /** MERCHANT_INSERT: pazar mesajıyla pazarı açar. */
  kur(mesaj: string): void;
  /** MERCHANT_CLOSE. */
  kapat(): void;
}

export interface PazarKancalari {
  kok: HTMLElement;
  istek: () => PazarIstekleri | undefined;
  envanter: () => (EsyaTanimi | null)[]; altin: () => number;
  ipucu: (e: EsyaTanimi, ev: MouseEvent) => void; ipucuGizle: () => void;
  mesaj: (m: string) => void; yok: () => void;
  onayla: (soru: string, evet: () => void) => void;
  olcek: () => number; altBos: () => number;
  /** Satış penceresi açılmadan önce (diğer pencereler kapansın). */
  hazirlaniyor: () => void;
}

/** Yuva altına sığan fiyat yazısı: 10 milyon ve üstü kısaltılır ("999.9M"); tam toplam pencerede ayrıca yazar. */
const yuvaFiyati = (n: number): string => (n < 10_000_000 ? n.toLocaleString('en-US') : `${(Math.floor(n / 100_000) / 10).toLocaleString('en-US')}M`);

interface Satilan { canta: number; e: EsyaTanimi; adet: number; fiyat: number }
type Yuva = { k: 'canta' | 'pazar'; i: number };

export class PazarSistemi {
  private durum: 'kapali' | 'soruldu' | 'hazirlik' | 'kuruluyor' | 'acik' = 'kapali';
  private p: UiPencere | null = null;
  private yuvalar: (Satilan | null)[] = Array<Satilan | null>(PAZAR_YUVASI).fill(null);
  /** Sunucu cevabı beklenen ekleme/çıkarma (aynı anda tek). */
  private bekleyen: { yuva: number; s: Satilan } | 'cikar' | null = null;
  private soruKapat: () => void = () => {};
  private mesajGirdi = document.createElement('input');

  constructor(private k: PazarKancalari) {}

  /** Satış penceresi hazırlanıyor ya da pazar açık: yürüme, saldırı vb. kapalı olmalı. */
  get mesgul(): boolean { return this.durum === 'hazirlik' || this.durum === 'kuruluyor' || this.durum === 'acik'; }
  get acik(): boolean { return this.durum === 'acik'; }

  /** "Selling Merchant" düğmesi; pazar açıkken kapatma sorusu. */
  baslat(): void {
    const i = this.k.istek(); if (!i) { this.k.yok(); return; }
    if (this.durum === 'acik') { this.k.onayla('Do you want to quit vendor mode?', () => i.kapat()); return; }
    if (this.durum === 'kapali' || this.durum === 'soruldu') { this.durum = 'soruldu'; i.ac(); }
  }

  /** MERCHANT_OPEN cevabı (1 = tamam). */
  acSonucu(kod: number): void {
    if (this.durum !== 'soruldu') return;
    if (kod !== 1) {
      this.durum = 'kapali';
      this.k.mesaj(kod === 30 ? 'Pazar açmak için seviyen yetersiz.' : kod === -2 ? 'Ölüyken pazar açılamaz.' : kod === -3 ? 'Takas sırasında pazar açılamaz.' : 'Pazar açılamadı.');
      return;
    }
    this.sifirla(); this.durum = 'hazirlik'; this.mesajGirdi.value = ''; this.k.hazirlaniyor();
    void UiPencere.yukle('re_tradeinventory').then((p) => this.kur(p)).catch((e) => { console.warn('Pazar penceresi açılamadı', e); this.k.mesaj('Pazar açılamadı.'); this.iptal(); });
  }

  /** MERCHANT_ITEM_ADD cevabı. */
  koySonucu(basarili: boolean): void {
    const b = this.bekleyen; if (!b || b === 'cikar') return;
    this.bekleyen = null;
    if (!basarili) { this.k.mesaj('Failed registering. '); return; }
    this.yuvalar[b.yuva] = b.s; this.ciz();
  }

  /** MERCHANT_ITEM_CANCEL cevabı (`null` = başarısız). */
  cikarSonucu(pazarYuvasi: number | null): void {
    if (this.bekleyen !== 'cikar') return;
    this.bekleyen = null;
    if (pazarYuvasi === null) { this.k.mesaj('Eşya pazardan çıkarılamadı.'); return; }
    this.yuvalar[pazarYuvasi] = null; this.ciz();
  }

  /** MERCHANT_INSERT (kendi pazarım). */
  kuruldu(): void {
    if (this.durum !== 'kuruluyor') return;
    this.pencereKapat(); this.durum = 'acik'; this.saatliMesaj('Initiated');
  }

  /** MERCHANT_CLOSE (kendi pazarım): satış bitti, sunucu kapattı ya da bağlantı koptu. */
  kapandi(): void {
    const acikti = this.durum === 'acik';
    this.sifirla();
    if (acikti) this.saatliMesaj('Ended');
  }

  private saatliMesaj(on: 'Initiated' | 'Ended'): void { const t = new Date(); this.k.mesaj(`${on} vendor mode at ${t.getHours()}hour ${t.getMinutes()}minute. `); }

  private iptal(): void { this.k.istek()?.kapat(); this.sifirla(); }
  private sifirla(): void { this.pencereKapat(); this.durum = 'kapali'; this.bekleyen = null; this.yuvalar.fill(null); }
  private pencereKapat(): void { this.soruKapat(); this.k.ipucuGizle(); this.p?.el.remove(); this.p = null; }

  private kur(p: UiPencere): void {
    if (this.durum !== 'hazirlik' || this.p) return; // yüklenirken vazgeçildi
    this.p = p; p.el.style.zIndex = '7500'; p.el.dataset.pazar = '1';
    p.el.querySelectorAll<HTMLElement>('.ui-yazi').forEach((y) => { if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none'; });
    p.gizle('btn_ok1'); // tamirci/izleyici düğmesi: aynı yerde duran geniş "Confirm"
    p.tikla.set('btn_ok', () => this.onayBas());
    p.tikla.set('btn_cancel', () => this.iptal()); p.tikla.set('close', () => this.iptal());
    const alanlar = (on: string, n: number) => Array.from({ length: n }, (_, i) => p.alan(`${on}${i}`));
    const canta = alanlar('a', 28), pazar = alanlar('at', PAZAR_YUVASI);
    canta.forEach((el, i) => { if (el) el.oncontextmenu = (ev) => { ev.preventDefault(); this.k.ipucuGizle(); this.teklifEt(i); }; });
    pazar.forEach((el, i) => { if (el) el.oncontextmenu = (ev) => { ev.preventDefault(); this.k.ipucuGizle(); this.cikarBas(i); }; });
    yuvaSurukle<Yuva>(p.el, {
      yuvaBul: (hedef) => {
        const el = (hedef as HTMLElement | null)?.closest?.('.ui-t9') as HTMLElement | null; if (!el) return null;
        const c = canta.indexOf(el); if (c >= 0) return { k: 'canta', i: c };
        const s = pazar.indexOf(el); return s >= 0 ? { k: 'pazar', i: s } : null;
      },
      kaynakEleman: (y) => (y.k === 'canta' ? (this.cantadaki(y.i) ? canta[y.i]! : null) : this.yuvalar[y.i] ? pazar[y.i]! : null),
      birak: (y, h) => { if (y.k === 'canta' && h?.k === 'pazar') this.teklifEt(y.i, h.i); else if (y.k === 'pazar' && h?.k === 'canta') this.cikarBas(y.i); },
    });
    const alan = p.alan('edit_message');
    if (alan) {
      const g = this.mesajGirdi; g.maxLength = MESAJ_SINIRI; g.spellcheck = false; g.autocomplete = 'off';
      girdiYerlestir(alan, g, () => g.blur(), () => this.onayBas());
    }
    p.surukle(); this.k.kok.appendChild(p.el);
    const [sl, st, sr, sb] = p.sinir();
    p.olcekAyarla(Math.max(0.4, Math.min(this.k.olcek(), (innerWidth - 16) / (sr - sl), (innerHeight - this.k.altBos() - 14) / (sb - st))));
    const [, t2, r2] = p.sinir();
    p.el.style.left = `${innerWidth - r2 * p.olcek - 2}px`; p.el.style.top = `${10 - t2 * p.olcek}px`;
    this.ciz();
  }

  /** Çanta yuvasının pazara konmamış eşyası (konan yuva boş görünür: sunucu aynı yuvadan ikinci kez koydurmaz). */
  private cantadaki(i: number): EsyaTanimi | null { return this.yuvalar.some((s) => s?.canta === i) ? null : this.k.envanter()[i] ?? null; }

  private teklifEt(canta: number, hedef?: number): void {
    if (this.durum !== 'hazirlik' || this.bekleyen) return;
    const e = this.cantadaki(canta); if (!e) return;
    const yuva = hedef !== undefined && !this.yuvalar[hedef] ? hedef : this.yuvalar.indexOf(null);
    if (yuva < 0) { this.k.mesaj(`Pazara en çok ${PAZAR_YUVASI} eşya konabilir.`); return; }
    const fiyatla = (adet: number) => this.fiyatSor((fiyat) => this.k.onayla(`[Price: ${fiyat.toLocaleString('en-US')} ] Have you entered the right price? Please double check the price!`, () => this.gonder(canta, yuva, e, adet, fiyat)));
    const eldeki = e.adet ?? 1;
    if (e.sayilabilir && eldeki > 1) { this.soruKapat(); this.soruKapat = adetKutusu(this.p!.el, { ad: e.ad, soru: 'Please enter the quantity.', maks: eldeki, onayYazisi: 'OK', birimFiyat: 0, onay: fiyatla }); }
    else fiyatla(1);
  }

  private fiyatSor(onay: (fiyat: number) => void): void {
    this.soruKapat();
    let vazgecildi = false, pencere: UiPencere | null = null;
    const kapat = () => { vazgecildi = true; pencere?.el.remove(); };
    this.soruKapat = kapat;
    void UiPencere.yukle('re_tradeprice').then((p) => {
      if (vazgecildi) return;
      pencere = p;
      p.gizle('btn_iskc'); // Knight Cash ile satış yok
      p.el.querySelectorAll<HTMLElement>('.ui-yazi span').forEach((s) => { if (s.textContent === 'KC:') s.textContent = 'Coin'; });
      p.el.querySelectorAll<HTMLElement>('.ui-yazi').forEach((y) => { if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none'; });
      const g = document.createElement('input'); g.inputMode = 'numeric'; g.maxLength = 10; g.autocomplete = 'off';
      g.addEventListener('input', () => { g.value = g.value.replace(/\D/g, ''); });
      const tamam = () => { const n = Number(g.value); if (n >= 1 && n <= FIYAT_SINIRI) { kapat(); onay(n); } };
      const alan = p.alan('edit_money'); if (alan) girdiYerlestir(alan, g, kapat, tamam);
      p.tikla.set('btn_ok', tamam); p.tikla.set('btn_cancel', kapat);
      Object.assign(p.el.style, { position: 'fixed', left: '50%', top: '40%', translate: '-50% -50%', zoom: '1.3', zIndex: '8500', pointerEvents: 'auto' });
      this.k.kok.appendChild(p.el); g.focus();
    }).catch((e) => { console.warn('Fiyat penceresi açılamadı', e); this.k.mesaj('Fiyat penceresi açılamadı.'); });
  }

  private gonder(canta: number, yuva: number, e: EsyaTanimi, adet: number, fiyat: number): void {
    const i = this.k.istek();
    // soru açıkken pazar kapanmış, yuva dolmuş ya da çantadaki eşya değişmiş olabilir
    if (!i || this.durum !== 'hazirlik' || this.bekleyen || this.yuvalar[yuva] || this.cantadaki(canta)?.no !== e.no) return;
    this.bekleyen = { yuva, s: { canta, e: { ...e, adet }, adet, fiyat } };
    i.koy(canta, yuva, e.sunucuNo ?? e.no, adet, fiyat);
  }

  private cikarBas(yuva: number): void {
    const i = this.k.istek(); if (!i || this.durum !== 'hazirlik' || this.bekleyen || !this.yuvalar[yuva]) return;
    this.bekleyen = 'cikar'; i.cikar(yuva);
  }

  private onayBas(): void {
    const i = this.k.istek(); if (!i || this.durum !== 'hazirlik' || this.bekleyen) return;
    if (!this.yuvalar.some(Boolean)) { this.k.mesaj('Önce satılacak bir eşya koy.'); return; }
    this.soruKapat(); this.durum = 'kuruluyor'; i.kur(this.mesajGirdi.value.trim()); this.ciz();
  }

  private ciz(): void {
    const p = this.p; if (!p) return;
    const yuvaCiz = (el: HTMLElement | undefined, e: EsyaTanimi | null) => {
      if (!el) return;
      el.style.backgroundImage = e?.simge ? `url(${e.simge})` : ''; el.style.backgroundSize = SIMGE; el.style.backgroundPosition = '0 0'; el.style.cursor = e ? 'pointer' : 'default';
      el.onmouseenter = e ? (ev) => this.k.ipucu(e, ev) : null; el.onmouseleave = () => this.k.ipucuGizle();
    };
    for (let i = 0; i < PAZAR_YUVASI; i++) {
      const s = this.yuvalar[i];
      yuvaCiz(p.alan(`at${i}`), s?.e ?? null);
      p.metin(`st${i}`, s ? yuvaFiyati(s.fiyat) : '');
      const yazi = p.alan(`st${i}`); if (yazi) Object.assign(yazi.style, { zIndex: '2', fontSize: '8px', textShadow: '0 0 2px #000, 0 0 2px #000' }); // dosyada yuvanın altında kalıyor
    }
    for (let i = 0; i < 28; i++) {
      const e = this.cantadaki(i);
      yuvaCiz(p.alan(`a${i}`), e);
      p.metin(String(200 + i), e && (e.adet ?? 1) > 1 ? (e.adet ?? 1).toLocaleString('en-US') : '');
    }
    p.metin('text_money', this.k.altin().toLocaleString('en-US'));
    p.metin('text_sell_money', this.yuvalar.reduce((t, s) => t + (s ? s.fiyat * s.adet : 0), 0).toLocaleString('en-US'));
    p.metin('text_sell_KnightCash', '0');
    p.dugmePasif('btn_ok', this.durum !== 'hazirlik');
  }
}

/** Pencere dosyasındaki yazma alanının üstüne gerçek bir girdi koyar (alanın kendi zemin resmi kalır); yazarken oyun tuşları çalışmaz. */
function girdiYerlestir(alan: HTMLElement, g: HTMLInputElement, esc: () => void, enter: () => void): void {
  for (const s of alan.querySelectorAll('span')) s.textContent = '';
  alan.style.pointerEvents = 'auto'; alan.appendChild(g);
  g.type = 'text';
  Object.assign(g.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', padding: '2px 5px', background: 'transparent', border: '0', outline: '0', color: '#fff', font: '12px Verdana, Arial, sans-serif', userSelect: 'text' });
  g.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') esc(); else if (e.key === 'Enter') enter(); };
  g.onkeyup = (e) => e.stopPropagation();
  g.onpointerdown = (e) => e.stopPropagation();
}
