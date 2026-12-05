// Alıcı pazarı (Buying Merchant): istek listesi `re_buystoreindex`, eşya arama `re_buystorefind`, başkasının tezgahına satış `re_buystoreinven`.
// Sunucu (MerchantHandler.cpp, BuyingMerchant*) reddettiği kurma/satış isteğine HİÇ cevap vermez: cevap gelmeden hiçbir şey değiştirilmez, bekleyişte süre sınırı vardır.
import { UiPencere, girdiYerlestir } from './orijinal';
import { adetKutusu } from './adetKutusu';
import { cubukParcalari } from './mesajListesi';
import { yuvaSurukle } from './yuvaSurukle';
import { FIYAT_SINIRI, PAZAR_YUVASI, fiyatUste, pazarAcHatasi, sagaYerlestir, yuvaCiz, yuvaFiyati, type PazarKancalari } from './pazarPenceresi';
import { alisEsyalari, type EsyaTanimi } from '../oyun/veri';
import type { AlisIstegi } from '../../../kopru/protokol/pazar.ts';

const ADET_SINIRI = 9999; // ITEMCOUNT_MAX
const SONUC_BEKLEME = 5000;
const sayi = (n: number): string => n.toLocaleString('en-US');
const alanlar = (p: UiPencere, on: string, n: number) => Array.from({ length: n }, (_, i) => p.alan(`${on}${i}`));
/** Yazıların üstüne tıklanınca altındaki yuva/düğme çalışsın. */
const yaziGecirgen = (p: UiPencere): void => p.el.querySelectorAll<HTMLElement>('.ui-yazi').forEach((y) => { if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none'; });

interface Istek { no: number; e: EsyaTanimi; adet: number; fiyat: number }

/** Kendi alış tezgahım: 12 istek (boş yuvaya tıkla → eşya ara; dolu yuvaya sağ tık → çıkar), OK → "Item Wish List" onayı → kur. */
export class AlisTezgahi {
  private durum: 'kapali' | 'soruldu' | 'hazirlik' | 'kuruluyor' | 'acik' = 'kapali';
  private p: UiPencere | null = null;
  private yuvalar: (Istek | null)[] = Array<Istek | null>(PAZAR_YUVASI).fill(null);
  private ara: EsyaArama | null = null;
  private ilkSatir = 0;
  private sure = 0;

  constructor(private k: PazarKancalari) {}

  get mesgul(): boolean { return this.durum === 'hazirlik' || this.durum === 'kuruluyor' || this.durum === 'acik'; }
  get acik(): boolean { return this.durum === 'acik'; }
  get tabela(): number[] { return this.yuvalar.flatMap((s) => (s ? [s.no] : [])).slice(0, 4); }

  /** "Buying Merchant" düğmesi; tezgah açıkken kapatma sorusu. */
  baslat(): void {
    const i = this.k.istek(); if (!i) { this.k.yok(); return; }
    if (this.durum === 'acik') { this.k.onayla('Do you want to quit vendor mode?', () => i.alisKapat()); return; }
    if (this.durum === 'kapali' || this.durum === 'soruldu') { this.durum = 'soruldu'; i.alisAc(); }
  }

  acSonucu(kod: number): void {
    if (this.durum !== 'soruldu') return;
    if (kod !== 1) { this.durum = 'kapali'; this.k.mesaj(pazarAcHatasi(kod)); return; }
    this.sifirla(); this.durum = 'hazirlik'; this.k.hazirlaniyor();
    void UiPencere.yukle('re_buystoreindex').then((p) => this.kur(p)).catch((e) => { console.warn('Alış pazarı penceresi açılamadı', e); this.k.mesaj('Pazar açılamadı.'); this.iptal(); });
  }

  kuruldu(): void {
    if (this.durum !== 'kuruluyor') return;
    clearTimeout(this.sure); this.pencereKapat(); this.durum = 'acik'; this.saatliMesaj('Initiated');
  }

  /** Tezgahım kapandı (sunucu bunu iki kez yollayabilir; ikincisi etkisiz). */
  kapandi(): void {
    const acikti = this.durum === 'acik';
    if (this.durum === 'kapali') return;
    this.sifirla();
    if (acikti) this.saatliMesaj('Ended');
  }

  /** Tezgahıma satış yapıldı (adet gelmez; çanta ve Coin sunucu paketleriyle güncellenir). */
  alindi(yuva: number, satan: string): void { if (this.durum === 'acik') this.k.mesaj(`Tezgahına satış yapıldı: ${this.yuvalar[yuva]?.e.ad ?? 'eşya'} (satan: ${satan})`); }

  private saatliMesaj(on: 'Initiated' | 'Ended'): void { const t = new Date(); this.k.mesaj(`${on} vendor mode at ${t.getHours()}hour ${t.getMinutes()}minute. `); }
  private iptal(): void { this.k.istek()?.alisKapat(); this.sifirla(); }
  private sifirla(): void { clearTimeout(this.sure); this.pencereKapat(); this.durum = 'kapali'; this.yuvalar.fill(null); }
  private pencereKapat(): void { this.ara?.kapat(); this.k.ipucuGizle(); this.p?.el.remove(); this.p = null; }

  private kur(p: UiPencere): void {
    if (this.durum !== 'hazirlik' || this.p) return;
    this.p = p; p.el.style.zIndex = '7500'; p.el.dataset.alistezgah = '1';
    yaziGecirgen(p);
    p.gizleDesen(/^(img_X\d+|edit_text|list)$/); // protokolde tabela mesajı yok
    p.tikla.set('btn_ok', () => this.listeGoster());
    p.tikla.set('btn_close', () => this.iptal()); p.tikla.set('btn_cancle', () => this.iptal());
    alanlar(p, 'area', PAZAR_YUVASI).forEach((el, i) => {
      if (!el) return;
      el.onclick = () => { if (!this.yuvalar[i]) this.aramaAc(i); };
      el.oncontextmenu = (ev) => { ev.preventDefault(); this.k.ipucuGizle(); if (this.durum !== 'hazirlik') return; if (this.yuvalar[i]) { this.yuvalar[i] = null; this.ciz(); } else this.aramaAc(i); };
    });
    // "Item Wish List": 4 satır (ad: text0-3, fiyat: text4-7), tekerlek ve çubuk düğmeleri kaydırır
    const liste = p.alan('list');
    if (liste) {
      liste.style.zIndex = '3'; liste.style.pointerEvents = 'auto';
      const kaydir = (n: number) => { this.ilkSatir += n; this.listeCiz(); };
      liste.addEventListener('wheel', (ev) => { ev.preventDefault(); kaydir(Math.sign(ev.deltaY)); }, { passive: false });
      const c = cubukParcalari(p.alan('scroll')); if (c) { c.yukari.onclick = () => kaydir(-1); c.asagi.onclick = () => kaydir(1); }
    }
    p.tikla.set('btn_msg_ok', () => this.gonder());
    p.tikla.set('btn_msg_cancle', () => p.gizle('list')); p.tikla.set('btn_msg_close', () => p.gizle('list'));
    p.surukle(); this.k.kok.appendChild(p.el); sagaYerlestir(p, this.k);
    this.ciz();
  }

  /** Esc: açık arama penceresini kapatır (odak yazı kutusunda olmasa da). Tezgah hazırlığı sürer. */
  aramaKapat(): boolean { if (!this.ara) return false; this.ara.kapat(); return true; }

  private aramaAc(yuva: number): void {
    if (this.durum !== 'hazirlik' || !this.p) return;
    this.ara?.kapat(); this.p.gizle('list');
    const digerleri = this.yuvalar.reduce((t, s) => t + (s?.fiyat ?? 0), 0);
    this.ara = new EsyaArama(this.k, this.p, digerleri, (s) => { if (this.durum !== 'hazirlik') return; this.yuvalar[yuva] = s; this.ciz(); }, () => { this.ara = null; });
  }

  private listeGoster(): void {
    if (this.durum !== 'hazirlik' || !this.p) return;
    if (!this.yuvalar.some(Boolean)) { this.k.mesaj('Önce almak istediğin bir eşya ekle.'); return; }
    this.ara?.kapat(); this.ilkSatir = 0; this.p.goster('list'); this.listeCiz();
    // liste penceresi ana pencereden yukarı taşar (pencere yeri liste gizliyken hesaplanır): ekranın üstünde kesilmesin
    const l = this.p.alan('list'), tasan = l ? 4 - l.getBoundingClientRect().top : 0;
    if (l && tasan > 0) l.style.top = `${(parseFloat(l.style.top) || 0) + tasan / this.p.olcek}px`;
  }

  private listeCiz(): void {
    const p = this.p; if (!p) return;
    const dolu = this.yuvalar.filter((s): s is Istek => !!s);
    this.ilkSatir = Math.max(0, Math.min(this.ilkSatir, dolu.length - 4));
    for (let i = 0; i < 4; i++) {
      const s = dolu[this.ilkSatir + i];
      p.metin(`text${i}`, s ? `${s.e.ad}${s.adet > 1 ? ` × ${s.adet}` : ''}` : '');
      p.metin(`text${i + 4}`, s ? `${sayi(s.fiyat)} Coin` : '');
    }
    p.metin('str_TotalPrice', sayi(dolu.reduce((t, s) => t + s.fiyat * s.adet, 0)));
  }

  private gonder(): void {
    const i = this.k.istek(), dolu = this.yuvalar.filter((s): s is Istek => !!s);
    if (!i || this.durum !== 'hazirlik' || !dolu.length) return;
    // sunucu: tane fiyatlarının toplamı kadar Coin'in olmalı
    if (dolu.reduce((t, s) => t + s.fiyat, 0) > this.k.altin()) { this.k.mesaj('Not enough coins.'); return; }
    this.durum = 'kuruluyor'; this.p?.gizle('list'); this.ciz();
    i.alisKur(dolu.map((s) => ({ no: s.no, adet: s.adet, fiyat: s.fiyat })));
    this.sure = window.setTimeout(() => {
      if (this.durum !== 'kuruluyor') return;
      this.durum = 'hazirlik'; this.ciz(); this.k.mesaj('Tezgah açılamadı: sunucu cevap vermedi. Eşyalardan biri alınıp satılamıyor olabilir.');
    }, SONUC_BEKLEME);
  }

  private ciz(): void {
    const p = this.p; if (!p) return;
    for (let i = 0; i < PAZAR_YUVASI; i++) {
      const s = this.yuvalar[i], el = p.alan(`area${i}`);
      yuvaCiz(this.k, el, s?.e ?? null, true);
      if (el) { el.style.cursor = 'pointer'; el.title = s ? '' : 'Eşya eklemek için tıkla'; }
      fiyatUste(p, `area${i}`, `str${i}`, s ? yuvaFiyati(s.fiyat) : '');
    }
    p.dugmePasif('btn_ok', this.durum !== 'hazirlik');
  }
}

/** Alınacak eşyayı ara ve ekle: ada göre arama, +N seçimi, adet ve tane fiyatı, "Registration". */
class EsyaArama {
  private p: UiPencere | null = null;
  private bitti_ = false;
  private arti = 0;
  private ilk = 0;
  private sonuc: EsyaTanimi[] = [];
  private secili: EsyaTanimi | null = null;
  private aranan = document.createElement('input');
  private adet = document.createElement('input');
  private fiyat = document.createElement('input');

  constructor(private k: PazarKancalari, private yani: UiPencere, private digerToplam: number, private ekle: (s: Istek) => void, private bitti: () => void) {
    void UiPencere.yukle('re_buystorefind').then((p) => this.kur(p)).catch((e) => { console.warn('Eşya arama penceresi açılamadı', e); this.k.mesaj('Eşya arama açılamadı.'); this.kapat(); });
  }

  kapat(): void {
    if (this.bitti_) return;
    this.bitti_ = true; this.k.ipucuGizle(); this.p?.el.remove(); this.p = null; this.bitti();
  }

  private kur(p: UiPencere): void {
    if (this.bitti_) return;
    this.p = p; p.el.style.zIndex = '7600'; p.el.dataset.esyaarama = '1';
    yaziGecirgen(p);
    p.gizleDesen(/^(base_find|base_upgrade|btn_find_list|btn_nomal|btn_affect|btn_reverse|img_select)$/);
    // uzun başlıklar kutusuna sığsın ("Wish Noah Amount to Purcahse" sonradan Coin'e çevrilir: burada henüz Noah yazar)
    p.el.querySelectorAll<HTMLElement>('.ui-yazi span').forEach((s) => { const m = s.textContent ?? ''; if (/Possession|Amount to/.test(m)) s.style.fontSize = /Amount to/.test(m) ? '8px' : '9px'; });
    const yerlestir = (id: string, g: HTMLInputElement, enter: () => void) => { const a = p.alan(id); if (a) girdiYerlestir(a, g, () => this.kapat(), enter); };
    yerlestir('edit_name', this.aranan, () => this.araBas());
    yerlestir('edit_num', this.adet, () => this.ekleBas());
    yerlestir('edit_noah', this.fiyat, () => this.ekleBas());
    for (const g of [this.adet, this.fiyat]) { g.inputMode = 'numeric'; g.maxLength = 10; g.autocomplete = 'off'; g.oninput = () => { g.value = g.value.replace(/\D/g, ''); }; }
    this.aranan.maxLength = 40; this.aranan.autocomplete = 'off'; this.aranan.spellcheck = false; this.aranan.placeholder = 'Eşya adı';
    this.adet.placeholder = 'Adet'; this.fiyat.placeholder = 'Tane fiyatı';
    p.tikla.set('btn_name', () => this.araBas());
    p.tikla.set('btn_ok', () => this.ekleBas());
    p.tikla.set('btn_cancle', () => this.kapat()); p.tikla.set('btn_close', () => this.kapat());
    this.artiKur(p);
    alanlar(p, 'area', 35).forEach((el, i) => { if (el) el.onclick = () => this.sec(this.sonuc[this.ilk + i]); });
    const kaydir = (satir: number) => { this.ilk = Math.max(0, Math.min(this.ilk + satir * 7, Math.max(0, Math.ceil(this.sonuc.length / 7) - 5) * 7)); this.ciz(); };
    p.el.addEventListener('wheel', (ev) => { ev.preventDefault(); kaydir(Math.sign(ev.deltaY)); }, { passive: false });
    const c = cubukParcalari(p.alan('scroll_inven')); if (c) { c.yukari.onclick = () => kaydir(-1); c.asagi.onclick = () => kaydir(1); }
    p.surukle(); this.k.kok.appendChild(p.el);
    p.olcekAyarla(this.yani.olcek);
    const [sl, st, sr] = p.sinir(), sol = this.yani.el.getBoundingClientRect().left + this.yani.sinir()[0] * this.yani.olcek;
    const [x, y] = p.ekranIcinde(sol - sr * p.olcek - 4, 10 - st * p.olcek);
    p.el.style.left = `${Math.max(-sl * p.olcek, x)}px`; p.el.style.top = `${y}px`;
    this.araBas(); this.aranan.focus();
  }

  /** +N listesi: orijinal "Upgrade" açılır paneli (base_upgrade), satırlar kendi kaydırma çubuğuyla. */
  private artiKur(p: UiPencere): void {
    const panel = p.alan('base_upgrade'), liste = p.alan('list_upgrade'); if (!panel || !liste) return;
    panel.style.zIndex = '4'; liste.style.pointerEvents = 'auto';
    const kap = document.createElement('div');
    Object.assign(kap.style, { position: 'absolute', left: '0', top: '0', width: '100px', height: '112px', overflow: 'hidden' });
    for (let n = 0; n <= 9; n++) {
      const s = document.createElement('div'); s.textContent = `+${n}`; s.dataset.arti = String(n);
      Object.assign(s.style, { font: '11px/16px Verdana, sans-serif', paddingLeft: '4px', cursor: 'pointer' });
      s.onclick = () => { this.arti = n; p.gizle('base_upgrade'); this.secili = null; this.araBas(); };
      kap.appendChild(s);
    }
    liste.appendChild(kap);
    const c = cubukParcalari(p.alan('scroll_upgrade'));
    const kaydir = (satir: number) => {
      kap.scrollTop += satir * 16;
      if (c) c.kutucuk.style.top = `${(kap.scrollTop / (kap.scrollHeight - kap.clientHeight)) * (c.yol.offsetHeight - c.kutucuk.offsetHeight)}px`;
    };
    if (c) { c.yukari.onclick = () => kaydir(-1); c.asagi.onclick = () => kaydir(1); }
    liste.addEventListener('wheel', (ev) => { ev.preventDefault(); ev.stopPropagation(); kaydir(Math.sign(ev.deltaY)); }, { passive: false }); // alttaki eşya listesi kaymasın
    p.tikla.set('btn_upgrade_list', () => {
      if (panel.style.display !== 'none') { p.gizle('base_upgrade'); return; }
      p.goster('base_upgrade');
      Array.from(kap.children as HTMLCollectionOf<HTMLElement>).forEach((s, n) => { s.style.color = n === this.arti ? '#ffe135' : '#fff'; });
      kap.scrollTop = 0; kaydir(Math.max(0, this.arti - 6)); // seçili satır görünsün
    });
  }

  private araBas(): void {
    const m = this.aranan.value.trim().toLowerCase();
    this.sonuc = alisEsyalari(this.arti).filter((e) => e.ad.toLowerCase().includes(m)).sort((a, b) => a.ad.localeCompare(b.ad));
    this.ilk = 0; this.ciz();
  }

  private sec(e: EsyaTanimi | undefined): void {
    if (!e) return;
    this.secili = e;
    this.adet.disabled = !e.sayilabilir; this.adet.value = e.sayilabilir ? '' : '1';
    this.ciz(); (e.sayilabilir ? this.adet : this.fiyat).focus();
  }

  private ekleBas(): void {
    const e = this.secili;
    if (!e) { this.k.mesaj('Önce listeden bir eşyaya tıkla.'); return; }
    const adet = e.sayilabilir ? Number(this.adet.value) : 1, fiyat = Number(this.fiyat.value);
    if (!(adet >= 1 && adet <= ADET_SINIRI)) { this.k.mesaj(`Adet 1 ile ${ADET_SINIRI} arasında olmalı.`); this.adet.focus(); return; }
    if (!(fiyat >= 1)) { this.k.mesaj('Tane fiyatını yaz.'); this.fiyat.focus(); return; }
    const toplam = this.digerToplam + fiyat;
    if (toplam > FIYAT_SINIRI) { this.k.mesaj(`Fiyatların toplamı en çok ${sayi(FIYAT_SINIRI)} olabilir.`); return; }
    if (toplam > this.k.altin()) { this.k.mesaj('Not enough coins.'); return; }
    this.ekle({ no: e.sunucuNo ?? e.no, e: { ...e, adet }, adet, fiyat });
    this.kapat();
  }

  private ciz(): void {
    const p = this.p; if (!p) return;
    for (let i = 0; i < 35; i++) {
      const e = this.sonuc[this.ilk + i] ?? null, el = p.alan(`area${i}`);
      yuvaCiz(this.k, el, e, true);
      if (el) el.style.boxShadow = e && e.sunucuNo === this.secili?.sunucuNo ? 'inset 0 0 0 2px #ffe135' : '';
    }
    p.metin('text_find', this.secili?.ad ?? `${sayi(this.sonuc.length)} eşya bulundu`);
    p.metin('text_upgrade', `+${this.arti}`);
    const no = this.secili?.sunucuNo, elde = no ? this.k.envanter().reduce((t, x) => t + (x && (x.sunucuNo ?? x.no) === no ? x.adet ?? 1 : 0), 0) : 0;
    p.metin('text_weight', `${elde} / ${this.secili && !this.secili.sayilabilir ? 1 : ADET_SINIRI}`);
    p.para('text_noah', sayi(this.k.altin()));
  }
}

/** Başkasının alış tezgahı: üstte istenen 12 eşya, altta çantam. Çantadaki eşyaya sağ tık (ya da istek yuvasına sürükle) → adet → onay → sat. */
export class AlisSatis {
  private p: UiPencere | null = null;
  private kapandi = false;
  private bekleyen: number | null = null;
  private sure = 0;
  private soruKapat: () => void = () => {};

  constructor(private k: PazarKancalari, private istekler: (AlisIstegi | null)[], private bitti: () => void) {
    void UiPencere.yukle('re_buystoreinven').then((p) => this.kur(p)).catch((e) => { console.warn('Alış tezgahı penceresi açılamadı', e); this.k.mesaj('Pazar açılamadı.'); this.kapat(); });
  }

  private kur(p: UiPencere): void {
    if (this.kapandi) return;
    this.p = p; p.el.style.zIndex = '7500'; p.el.dataset.alissatis = '1';
    yaziGecirgen(p);
    p.gizleDesen(/^(msg_ok|msg_count)$/); // onay ve adet için oyunun ortak kutuları kullanılır
    p.tikla.set('btn_ok', () => this.kapat()); p.tikla.set('btn_close', () => this.kapat());
    const istek = alanlar(p, 'u', PAZAR_YUVASI), canta = alanlar(p, 'area', 28);
    canta.forEach((el, i) => { if (el) el.oncontextmenu = (ev) => { ev.preventDefault(); this.k.ipucuGizle(); this.sat(i); }; });
    yuvaSurukle<{ k: 'canta' | 'istek'; i: number }>(p.el, {
      yuvaBul: (hedef) => {
        const el = (hedef as HTMLElement | null)?.closest?.('.ui-t9') as HTMLElement | null; if (!el) return null;
        const c = canta.indexOf(el); if (c >= 0) return { k: 'canta', i: c };
        const s = istek.indexOf(el); return s >= 0 ? { k: 'istek', i: s } : null;
      },
      kaynakEleman: (y) => (y.k === 'canta' && this.k.envanter()[y.i] ? canta[y.i]! : null),
      birak: (y, h) => { if (y.k === 'canta' && h?.k === 'istek') this.sat(y.i, h.i); },
    });
    p.surukle(); this.k.kok.appendChild(p.el); sagaYerlestir(p, this.k);
    this.ciz();
  }

  private sat(canta: number, hedef?: number): void {
    const e = this.k.envanter()[canta]; if (!e || this.bekleyen !== null) return;
    const no = e.sunucuNo ?? e.no;
    const yuva = hedef !== undefined && this.istekler[hedef]?.no === no ? hedef : this.istekler.findIndex((s) => s?.no === no);
    const s = this.istekler[yuva]; if (!s) { this.k.mesaj('Bu tezgah o eşyayı istemiyor.'); return; }
    const enCok = Math.min(s.adet, e.sayilabilir ? e.adet ?? 1 : 1);
    const sor = (adet: number) => this.k.onayla(`[Price: ${sayi(adet * s.fiyat)} ] Do you really want to sell it?`, () => {
      const i = this.k.istek(), simdi = this.k.envanter()[canta];
      if (!i || this.kapandi || this.bekleyen !== null || this.istekler[yuva] !== s || !simdi || (simdi.sunucuNo ?? simdi.no) !== no) return; // soru açıkken bir şey değiştiyse
      this.bekleyen = yuva; i.alisSat(canta, yuva, adet);
      this.sure = window.setTimeout(() => { this.bekleyen = null; this.k.mesaj('Failed trading. (Dayanıklılığı eksik, mühürlü, bağlı ya da süreli eşya satılamaz.)'); }, SONUC_BEKLEME);
    });
    if (enCok > 1) { this.soruKapat(); this.soruKapat = adetKutusu(this.p!.el, { soru: 'Please enter the quantity.', maks: enCok, onay: sor }); }
    else sor(1);
  }

  /** Sattım: tezgahın `yuva`sında `kalan` adet daha isteniyor. */
  sattim(yuva: number, kalan: number): void {
    clearTimeout(this.sure); this.bekleyen = null;
    const s = this.istekler[yuva]; if (s) this.istekler[yuva] = kalan > 0 ? { ...s, adet: kalan } : null;
    this.ciz();
    window.setTimeout(() => this.ciz(), 300); // çanta ve Coin paketleri cevaptan sonra gelebilir
  }

  /** `haber`: sunucuya "bakmayı bıraktım" gider (yerine yeni liste geldiyse gitmez). */
  kapat(haber = true): void {
    if (this.kapandi) return;
    this.kapandi = true; clearTimeout(this.sure); this.soruKapat(); this.k.ipucuGizle(); this.p?.el.remove(); this.p = null;
    if (haber) this.k.istek()?.birak();
    this.bitti();
  }

  private ciz(): void {
    const p = this.p; if (!p) return;
    for (let i = 0; i < PAZAR_YUVASI; i++) {
      const s = this.istekler[i], el = p.alan(`u${i}`);
      yuvaCiz(this.k, el, s ? { ...this.k.esya(s.no), sunucuNo: s.no, adet: s.adet, suru: s.dayanim, fiyat: s.fiyat } : null, true);
      fiyatUste(p, `u${i}`, `stru${i}`, s ? yuvaFiyati(s.fiyat) : '');
    }
    const env = this.k.envanter();
    for (let i = 0; i < 28; i++) {
      const e = env[i] ?? null, el = p.alan(`area${i}`);
      yuvaCiz(this.k, el, e);
      p.metin(`str${i}`, '');
    }
    p.para('text_gold', sayi(this.k.altin()));
  }
}
