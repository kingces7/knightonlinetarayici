// Oyuncular arası takas penceresi (orijinal re_el_personaltrade; akış OPENKO SubProcPerTrade): üstte benim 9 yuvam ve karşının 9 yuvası, altta envanterim (7×4).
// Sunucu kuralı: konan eşya geri alınamaz, her ekleme tek tek onaylanır, iptalde sunucu iade eder. Envanter burada yalnız GÖRÜNÜMDE eksilir; gerçek güncelleme main.ts'te.
import { UiPencere } from './orijinal';
import { yuvaSurukle } from './yuvaSurukle';
import { adetKutusu } from './adetKutusu';
import { onayKutusu } from './davetPenceresi';
import type { EsyaTanimi } from '../oyun/veri';

const SIMGE = '142.22% 142.22%';
const YUVA_SAYISI = 9;

export interface TakasPencereKancalari {
  envanter: () => (EsyaTanimi | null)[]; altin: () => number;
  ipucu: (e: EsyaTanimi, ev: MouseEvent) => void; ipucuGizle: () => void;
  mesaj: (m: string) => void; olcek: () => number; altBos: () => number;
  ekle: (yuva: number | 'coin', adet: number) => void; onayla: () => void; iptal: () => void;
}

interface Teklif { e: EsyaTanimi; adet: number }
type Yuva = { k: 'canta'; i: number } | { k: 'benim' };

function koy(liste: Teklif[], e: EsyaTanimi, adet: number): void {
  const ayni = e.sayilabilir ? liste.find((t) => (t.e.sunucuNo ?? t.e.no) === (e.sunucuNo ?? e.no)) : undefined;
  if (ayni) ayni.adet += adet; else liste.push({ e: { ...e }, adet });
}

export class TakasPenceresi {
  private p: UiPencere | null = null;
  private kapandi = false;
  private benim: Teklif[] = []; private karsi: Teklif[] = [];
  private coin = 0; private karsiCoin = 0;
  /** Çanta yuvasından takasa konan adet. */
  private ayrilan = new Map<number, number>();
  /** Sunucu cevabı beklenen ekleme (aynı anda tek). */
  private bekleyen: { yuva: number | 'coin'; adet: number } | null = null;
  private onayladim = false; private karsiOnay = false;
  private soruKapat: () => void = () => {};
  private benimYuva: HTMLElement[] = []; private karsiYuva: HTMLElement[] = []; private canta: HTMLElement[] = [];

  constructor(private ust: HTMLElement, private k: TakasPencereKancalari, private benimAd: string, private karsiAd: string) {
    void UiPencere.yukle('re_el_personaltrade').then((p) => this.kur(p)).catch((e) => { console.warn('Takas penceresi açılamadı', e); this.k.mesaj('Takas penceresi açılamadı.'); this.k.iptal(); });
  }

  private kur(p: UiPencere): void {
    if (this.kapandi) return;
    // Parti listesinin (genelPencereler SABIT_Z 7000; boş satırları da tıklamayı yutar) üstünde, mesaj kutularının (8500) altında:
    // altta kalınca karşı oyuncunun adı yerine partinin mavi adları görünüyor, Coin düğmesine tıklanamıyordu.
    this.p = p; p.el.style.zIndex = '7500'; p.el.dataset.takas = '1';
    p.el.querySelectorAll<HTMLElement>('.ui-yazi').forEach((y) => { if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none'; });
    // Yuva kimlikleri üç bölümde de 0'dan başlar: konumla ayrılır
    for (let i = 0; i < 28; i++) for (const el of p.bul(String(i))) {
      if (!el.classList.contains('ui-t9')) continue;
      const x = parseFloat(el.style.left), y = parseFloat(el.style.top);
      if (y >= 300) this.canta[i] = el; else if (x < 200) this.benimYuva[i] = el; else this.karsiYuva[i] = el;
    }
    p.tikla.set('btn_close', () => this.k.iptal());
    p.tikla.set('btn_gold', () => this.coinSor()); // envanterimin Coin simgesi (orijinal)
    p.tikla.set('btn_gold2', () => this.coinSor()); // "benim teklifim" satırındaki Coin simgesi
    p.tikla.set('btn_trade_my', () => this.onaylaBas());
    this.canta.forEach((el, i) => { el.oncontextmenu = (ev) => { ev.preventDefault(); this.k.ipucuGizle(); this.teklifEt(i); }; });
    yuvaSurukle<Yuva>(p.el, {
      yuvaBul: (hedef) => {
        const el = (hedef as HTMLElement | null)?.closest?.('.ui-t9') as HTMLElement | null; if (!el) return null;
        const c = this.canta.indexOf(el); if (c >= 0) return { k: 'canta', i: c };
        return this.benimYuva.includes(el) || el.dataset.id === 'area_my' ? { k: 'benim' } : null;
      },
      kaynakEleman: (y) => (y.k === 'canta' && this.kalan(y.i) > 0 ? this.canta[y.i] : null),
      birak: (y, h) => { if (y.k === 'canta' && h?.k === 'benim') this.teklifEt(y.i); },
    });
    p.surukle(); this.ust.appendChild(p.el);
    const [sl, st, sr, sb] = p.sinir();
    p.olcekAyarla(Math.max(0.4, Math.min(this.k.olcek(), (innerWidth - 16) / (sr - sl), (innerHeight - this.k.altBos() - 14) / (sb - st))));
    const [, t2, r2] = p.sinir();
    p.el.style.left = `${innerWidth - r2 * p.olcek - 2}px`; p.el.style.top = `${10 - t2 * p.olcek}px`;
    this.ciz();
  }

  private kalan(i: number): number { const e = this.k.envanter()[i]; return e ? (e.adet ?? 1) - (this.ayrilan.get(i) ?? 0) : 0; }

  private teklifEt(i: number): void {
    if (this.onayladim) { this.k.mesaj('Onayladıktan sonra takasa eşya konamaz.'); return; }
    const e = this.k.envanter()[i], kalan = this.kalan(i); if (!e || kalan <= 0 || this.bekleyen) return;
    const birlesir = e.sayilabilir && this.benim.some((t) => (t.e.sunucuNo ?? t.e.no) === (e.sunucuNo ?? e.no));
    if (!birlesir && this.benim.length >= YUVA_SAYISI) { this.k.mesaj(`Takasa en çok ${YUVA_SAYISI} eşya konabilir.`); return; }
    if (e.sayilabilir && kalan > 1) this.sor(e.ad, 'Takasa kaç tane koyacaksın?', kalan, (n) => this.gonder(i, n)); else this.gonder(i, 1);
  }

  private coinSor(): void {
    if (this.onayladim || this.bekleyen) return;
    const maks = this.k.altin() - this.coin; if (maks <= 0) { this.k.mesaj('Takasa koyacak Coin yok.'); return; }
    this.sor('Coin', 'Takasa kaç Coin koyacaksın?', maks, (n) => this.gonder('coin', n));
  }

  private sor(ad: string, soru: string, maks: number, onay: (n: number) => void): void {
    this.soruKapat();
    if (this.p) this.soruKapat = adetKutusu(this.p.el, { ad, soru, maks, onayYazisi: 'OK', birimFiyat: 0, onay });
  }

  private gonder(yuva: number | 'coin', adet: number): void {
    if (this.kapandi || this.onayladim || this.bekleyen) return;
    this.bekleyen = { yuva, adet }; this.k.ekle(yuva, adet);
  }

  /** Trade düğmesi: önce onay kutusu (kullanıcı isteği); Trade takası onaylar, Cancel/Esc takas ekranına döner. Sunucuya onay ancak Trade'de gider. */
  private onaylaBas(): void {
    if (this.onayladim || this.bekleyen || this.onaySoruluyor) return; // bekleyen ekleme bitmeden onaylanmaz
    this.soruKapat(); this.onaySoruluyor = true;
    let kapatIstendi = false, kapat: () => void = () => { kapatIstendi = true; };
    this.soruKapat = () => { kapat(); this.onaySoruluyor = false; };
    void onayKutusu(this.ust, 'Takası onaylıyor musun?', 'Trade', 'Cancel', (evet) => {
      this.onaySoruluyor = false;
      if (!evet || this.kapandi || this.onayladim || this.bekleyen) return;
      this.onayladim = true; this.k.onayla(); this.ciz();
    }).then((k) => { kapat = k; if (kapatIstendi) k(); }); // kutu yüklenirken takas kapandıysa
  }
  private onaySoruluyor = false;

  /** Sunucunun benim eklememe cevabı. */
  eklendi(basarili: boolean): void {
    const b = this.bekleyen; this.bekleyen = null; if (!b || !basarili) return; // ret iletisini main.ts yazar
    if (b.yuva === 'coin') this.coin += b.adet;
    else { const e = this.k.envanter()[b.yuva]; if (e) { this.ayrilan.set(b.yuva, (this.ayrilan.get(b.yuva) ?? 0) + b.adet); koy(this.benim, e, b.adet); } }
    this.ciz();
  }
  /** Karşı taraf ekledi; `e` null ise Coin. */
  karsiEkledi(e: EsyaTanimi | null, adet: number): void { if (e) koy(this.karsi, e, adet); else this.karsiCoin += adet; this.ciz(); }
  karsiOnayladi(): void { this.karsiOnay = true; this.ciz(); }

  kapat(): void { this.kapandi = true; this.soruKapat(); this.k.ipucuGizle(); this.p?.el.remove(); this.p = null; }

  private yuvaCiz(el: HTMLElement | undefined, e: EsyaTanimi | null): void {
    if (!el) return;
    el.style.backgroundImage = e?.simge ? `url(${e.simge})` : ''; el.style.backgroundSize = SIMGE; el.style.backgroundPosition = '0 0'; el.style.cursor = e ? 'pointer' : 'default';
    el.onmouseenter = e ? (ev) => this.k.ipucu(e, ev) : null; el.onmouseleave = () => this.k.ipucuGizle();
  }

  /** Yuva altındaki adet yazısı (pencere dosyasında yuvayla aynı numaralı yazı düğümü). */
  private adetYaz(kimlik: number, adet: number): void {
    for (const el of this.p!.bul(String(kimlik))) if (!el.classList.contains('ui-t9')) { const s = el.querySelector('span'); if (s) s.textContent = adet > 1 ? adet.toLocaleString('en-US') : ''; }
  }

  private ciz(): void {
    const p = this.p; if (!p) return;
    p.metin('text_id_my', this.benimAd); p.metin('text_id_other', this.karsiAd);
    p.metin('string_money_my', this.coin.toLocaleString('en-US')); p.metin('string_money_other', this.karsiCoin.toLocaleString('en-US'));
    p.metin('string_money_inv', Math.max(0, this.k.altin() - this.coin).toLocaleString('en-US'));
    for (let i = 0; i < YUVA_SAYISI; i++) {
      this.yuvaCiz(this.benimYuva[i], this.benim[i]?.e ?? null); this.adetYaz(i, this.benim[i]?.adet ?? 0);
      this.yuvaCiz(this.karsiYuva[i], this.karsi[i]?.e ?? null); this.adetYaz(100 + i, this.karsi[i]?.adet ?? 0);
    }
    const env = this.k.envanter();
    for (let i = 0; i < 28; i++) { const kalan = this.kalan(i); this.yuvaCiz(this.canta[i], kalan > 0 ? env[i] : null); this.adetYaz(200 + i, kalan); }
    p.dugmePasif('btn_trade_my', this.onayladim); p.dugmePasif('btn_trade_other', this.karsiOnay);
    p.goster('img_trade_other_normal', !this.karsiOnay); p.goster('img_trade_other_down', this.karsiOnay);
  }
}
