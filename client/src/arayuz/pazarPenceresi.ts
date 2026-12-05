// Satıcı pazarı kurma: orijinal `re_tradeinventory` (üstte 12 satış yuvası, altta çanta, pazar mesajı, Confirm/Cancel) ve fiyat penceresi `re_tradeprice`.
// Sunucu (MerchantHandler.cpp, WIZ_MERCHANT): önce MERCHANT_OPEN; her ekleme/çıkarma tek tek onaylatılır; MERCHANT_INSERT pazarı açar.
// DİKKAT: eşyasız MERCHANT_INSERT yollanırsa sunucu oyuncuyu oyundan ATAR. Envanter burada yalnız GÖRÜNÜMDE eksilir.
import { UiPencere } from './orijinal';
import { adetKutusu } from './adetKutusu';
import { yuvaSurukle } from './yuvaSurukle';
import type { EsyaTanimi } from '../oyun/veri';

export const PAZAR_YUVASI = 12;
const MESAJ_SINIRI = 40; // MAX_MERCH_MESSAGE; uzunu sunucu sessizce yok sayar
export const FIYAT_SINIRI = 2_100_000_000;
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
  /** MERCHANT_ITEM_BUY (başkasının pazarı): `cantaYuvasi` 0–27. Cevap: pazarAlSonucu. */
  al(pazarYuvasi: number, no: number, adet: number, cantaYuvasi: number): void;
  /** MERCHANT_TRADE_CANCEL: başkasının pazarına bakmayı bıraktım (alış tezgahı için de). */
  birak(): void;
  // alıcı pazarı (alisPazari.ts)
  alisAc(): void;
  /** `fiyat` tanesi (Coin). */
  alisKur(istekler: { no: number; adet: number; fiyat: number }[]): void;
  alisKapat(): void;
  alisSat(cantaYuvasi: number, pazarYuvasi: number, adet: number): void;
}

/** MERCHANT_ITEM_LIST satırı. `kc`: Knight Cash ile satılıyor (client alamaz). */
export interface PazarMali { no: number; adet: number; dayanim: number; fiyat: number; kc: boolean }

export interface PazarKancalari {
  kok: HTMLElement;
  istek: () => PazarIstekleri | undefined;
  envanter: () => (EsyaTanimi | null)[]; altin: () => number;
  /** `satin`: bilgi kutusunda alış fiyatı yazılsın. */
  ipucu: (e: EsyaTanimi, ev: MouseEvent, satin?: boolean) => void; ipucuGizle: () => void;
  /** Sunucu eşya numarasından tanım. */
  esya: (no: number) => EsyaTanimi;
  mesaj: (m: string) => void; yok: () => void;
  onayla: (soru: string, evet: () => void) => void;
  olcek: () => number; altBos: () => number;
  /** Satış penceresi açılmadan önce (diğer pencereler kapansın). */
  hazirlaniyor: () => void;
}

/** Yuva altına sığan fiyat yazısı: 10 milyon ve üstü kısaltılır ("999.9M"); tam toplam pencerede ayrıca yazar. */
export const yuvaFiyati = (n: number): string => (n < 10_000_000 ? n.toLocaleString('en-US') : `${(Math.floor(n / 100_000) / 10).toLocaleString('en-US')}M`);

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
  /** Kendi tabelamda görünen ilk 4 eşya (sunucu gibi boş yuvalar atlanır). */
  get tabela(): number[] { return this.yuvalar.flatMap((s) => (s ? [s.e.sunucuNo ?? s.e.no] : [])).slice(0, 4); }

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
      this.k.mesaj(pazarAcHatasi(kod));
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
    p.surukle(); this.k.kok.appendChild(p.el); sagaYerlestir(p, this.k);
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
    for (let i = 0; i < PAZAR_YUVASI; i++) {
      const s = this.yuvalar[i];
      yuvaCiz(this.k, p.alan(`at${i}`), s?.e ?? null);
      fiyatUste(p, `at${i}`, `st${i}`, s ? yuvaFiyati(s.fiyat) : '');
    }
    for (let i = 0; i < 28; i++) {
      const e = this.cantadaki(i);
      yuvaCiz(this.k, p.alan(`a${i}`), e);
    }
    p.para('text_money', this.k.altin().toLocaleString('en-US'));
    p.para('text_sell_money', this.yuvalar.reduce((t, s) => t + (s ? s.fiyat * s.adet : 0), 0).toLocaleString('en-US'));
    p.metin('text_sell_KnightCash', '0');
    p.dugmePasif('btn_ok', this.durum !== 'hazirlik');
  }
}

/**
 * Başkasının pazarı: orijinal `co_tradebuyinventory` (üstte satıcının 12 yuvası, altta çantam, Coin'im, "O K" = bırak).
 * Satıcının eşyasına sağ tıkla ya da çantana sürükle → adet → "Will you buy this item?" → MERCHANT_ITEM_BUY.
 */
export class PazarAlisveris {
  private p: UiPencere | null = null;
  private kapandi = false;
  private bekleyen: number | null = null;
  private soruKapat: () => void = () => {};

  constructor(private k: PazarKancalari, private mallar: (PazarMali | null)[], private bitti: () => void) {
    void UiPencere.yukle('co_tradebuyinventory').then((p) => this.kur(p)).catch((e) => { console.warn('Pazar alışveriş penceresi açılamadı', e); this.k.mesaj('Pazar açılamadı.'); this.kapat(); });
  }

  private kur(p: UiPencere): void {
    if (this.kapandi) return;
    this.p = p; p.el.style.zIndex = '7500'; p.el.dataset.pazaralis = '1';
    p.el.querySelectorAll<HTMLElement>('.ui-yazi').forEach((y) => { if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none'; });
    p.tikla.set('btn_ok', () => this.kapat());
    const mal = Array.from({ length: PAZAR_YUVASI }, (_, i) => p.alan(`at${i}`)), canta = Array.from({ length: 28 }, (_, i) => p.alan(`a${i}`));
    mal.forEach((el, i) => { if (el) el.oncontextmenu = (ev) => { ev.preventDefault(); this.k.ipucuGizle(); this.satinAl(i); }; });
    yuvaSurukle<Yuva>(p.el, {
      yuvaBul: (hedef) => {
        const el = (hedef as HTMLElement | null)?.closest?.('.ui-t9') as HTMLElement | null; if (!el) return null;
        const s = mal.indexOf(el); if (s >= 0) return { k: 'pazar', i: s };
        const c = canta.indexOf(el); return c >= 0 ? { k: 'canta', i: c } : null;
      },
      kaynakEleman: (y) => (y.k === 'pazar' && this.mallar[y.i] ? mal[y.i]! : null),
      birak: (y, h) => { if (y.k === 'pazar' && h?.k === 'canta') this.satinAl(y.i, h.i); },
    });
    p.surukle(); this.k.kok.appendChild(p.el); sagaYerlestir(p, this.k);
    this.ciz();
  }

  private satinAl(yuva: number, hedef?: number): void {
    const m = this.mallar[yuva]; if (!m || this.bekleyen !== null) return;
    if (m.kc) { this.k.yok(); return; } // Knight Cash yok
    const tanim = this.k.esya(m.no), env = this.k.envanter();
    const ayni = (x: EsyaTanimi | null | undefined) => !!x && !!tanim.sayilabilir && (x.sunucuNo ?? x.no) === m.no;
    // çanta yuvası: sürüklenen uygunsa o; yoksa aynı yığın; yoksa ilk boş
    let yer = hedef !== undefined && (!env[hedef] || ayni(env[hedef])) ? hedef : Array.from({ length: 28 }, (_, i) => env[i]).findIndex(ayni);
    if (yer < 0) yer = Array.from({ length: 28 }, (_, i) => env[i]).findIndex((x) => !x);
    if (yer < 0) { this.k.mesaj('Your inventory is full. '); return; }
    const sor = (adet: number) => {
      const toplam = adet * m.fiyat;
      if (toplam > this.k.altin()) { this.k.mesaj('Not enough coins.'); return; }
      this.k.onayla(`[Price: ${toplam.toLocaleString('en-US')} ] Will you buy this item? Please double check the price!`, () => {
        const i = this.k.istek();
        if (!i || this.kapandi || this.bekleyen !== null || this.mallar[yuva] !== m) return; // soru açıkken pencere/satır değiştiyse
        this.bekleyen = yuva; i.al(yuva, m.no, adet, yer);
      });
    };
    if (tanim.sayilabilir && m.adet > 1) {
      this.soruKapat();
      this.soruKapat = adetKutusu(this.p!.el, { ad: tanim.ad, soru: 'Please enter the quantity.', maks: Math.min(m.adet, Math.max(1, Math.floor(this.k.altin() / m.fiyat))), onayYazisi: 'Buy', birimFiyat: m.fiyat, onay: sor });
    } else sor(m.adet);
  }

  /** MERCHANT_ITEM_BUY cevabı: `kalanAdet` satıcıda kalan. Envanter güncellendikten SONRA çağrılmalı. */
  alSonucu(basarili: boolean, pazarYuvasi: number, kalanAdet: number): void {
    this.bekleyen = null;
    if (!basarili) this.k.mesaj('Failed trading. ');
    else { const m = this.mallar[pazarYuvasi]; if (m) this.mallar[pazarYuvasi] = kalanAdet > 0 ? { ...m, adet: kalanAdet } : null; }
    this.ciz();
  }

  /** Pencere kapanır; `haber`: sunucuya "bakmayı bıraktım" gider (yerine yeni pazar listesi geldiyse gitmez: yeni bakışı siler). */
  kapat(haber = true): void {
    if (this.kapandi) return;
    this.kapandi = true; this.soruKapat(); this.k.ipucuGizle(); this.p?.el.remove(); this.p = null;
    if (haber) this.k.istek()?.birak();
    this.bitti();
  }

  private ciz(): void {
    const p = this.p; if (!p) return;
    const env = this.k.envanter();
    for (let i = 0; i < PAZAR_YUVASI; i++) {
      const m = this.mallar[i];
      const e = m ? { ...this.k.esya(m.no), sunucuNo: m.no, adet: m.adet, suru: m.dayanim, fiyat: m.fiyat } : null;
      yuvaCiz(this.k, p.alan(`at${i}`), e, true);
      fiyatUste(p, `at${i}`, `st${i}`, m ? yuvaFiyati(m.fiyat) + (m.kc ? ' KC' : '') : '');
    }
    for (let i = 0; i < 28; i++) {
      const e = env[i] ?? null;
      yuvaCiz(this.k, p.alan(`a${i}`), e);
    }
    p.para('text_money', this.k.altin().toLocaleString('en-US'));
  }
}

/** MERCHANT_OPEN / BUY_OPEN hata kodu (satış ve alış pazarında aynı). */
export const pazarAcHatasi = (kod: number): string => (kod === 30 ? 'Pazar açmak için seviyen yetersiz.' : kod === -2 ? 'Ölüyken pazar açılamaz.' : kod === -3 ? 'Takas sırasında pazar açılamaz.' : 'Pazar açılamadı.');

/** Pazar pencerelerinin yeri: sağ üst; görev çubuğunun üstüne sığacak ölçekte. */
export function sagaYerlestir(p: UiPencere, k: PazarKancalari): void {
  const [sl, st, sr, sb] = p.sinir();
  p.olcekAyarla(Math.max(0.4, Math.min(k.olcek(), (innerWidth - 16) / (sr - sl), (innerHeight - k.altBos() - 14) / (sb - st))));
  const [, t2, r2] = p.sinir();
  p.el.style.left = `${innerWidth - r2 * p.olcek - 2}px`; p.el.style.top = `${10 - t2 * p.olcek}px`;
}

export function yuvaCiz(k: PazarKancalari, el: HTMLElement | undefined, e: EsyaTanimi | null, satin = false): void {
  if (!el) return;
  el.style.backgroundImage = e?.simge ? `url(${e.simge})` : ''; el.style.backgroundSize = SIMGE; el.style.backgroundPosition = '0 0'; el.style.cursor = e ? 'pointer' : 'default';
  el.dataset.adet = (e?.adet ?? 1) > 1 ? String(e!.adet) : ''; // yığın adedi sol altta (stil.css .ui-t9[data-adet])
  el.onmouseenter = e ? (ev) => k.ipucu(e, ev, satin) : null; el.onmouseleave = () => k.ipucuGizle();
}

/** Yuva altındaki fiyat yazısı (pencere dosyasında yuvanın altında kaldığı için öne alınır). */
function fiyatYaz(p: UiPencere, id: string, metin: string): void {
  p.metin(id, metin);
  // 1.500.000 gibi fiyatlar yuvadan biraz geniş: kesilirse yanlış okunuyor
  const el = p.alan(id); if (el) Object.assign(el.style, { zIndex: '2', fontSize: '8px', textShadow: '0 0 2px #000, 0 0 2px #000', overflow: 'visible', whiteSpace: 'nowrap', justifyContent: 'center', letterSpacing: '-0.4px' });
}

/** Pazar yuvasında adet sol altta (kullanıcı kuralı); fiyat onunla çakışmasın diye yuvanın üst kenarında. */
export function fiyatUste(p: UiPencere, yuva: string, id: string, metin: string): void {
  fiyatYaz(p, id, metin);
  const a = p.alan(yuva), f = p.alan(id);
  if (a && f) Object.assign(f.style, { top: a.style.top, height: '12px', alignItems: 'flex-start' });
}

/** Pencere dosyasındaki yazma alanının üstüne gerçek bir girdi koyar (alanın kendi zemin resmi kalır); yazarken oyun tuşları çalışmaz. */
export function girdiYerlestir(alan: HTMLElement, g: HTMLInputElement, esc: () => void, enter: () => void): void {
  for (const s of alan.querySelectorAll('span')) s.textContent = '';
  alan.style.pointerEvents = 'auto'; alan.appendChild(g);
  g.type = 'text';
  Object.assign(g.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', padding: '2px 5px', background: 'transparent', border: '0', outline: '0', color: '#fff', font: '12px Verdana, Arial, sans-serif', userSelect: 'text' });
  g.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') esc(); else if (e.key === 'Enter') enter(); };
  g.onkeyup = (e) => e.stopPropagation();
  g.onpointerdown = (e) => e.stopPropagation();
}
