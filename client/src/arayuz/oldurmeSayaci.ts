// PvP öldürme sayacı: oyunun orijinal re_killcount penceresi. Üst ortada küçük kalıcı arma (toplam öldürme) ve her öldürmede büyük bildirim
// (seriye göre büyüyen arma, "DOUBLE KILL" gibi yazı resmi, seri sayısı, ad).
import { UiPencere, arayuzOlcegi } from './orijinal';

// Kesintisiz öldürme sayısına (1, 2, … 8+) göre yazı resmi; armalar img_0…img_6 aynı sırayla büyür.
// Orijinal istemcinin sayı→resim eşlemesi bilinmiyor (kapalı kaynak): sıra bizim seçimimiz.
const SERI_RESMI = ['img_first_kill', 'img_double_kill', 'img_multi_kill', 'img_unstoppable', 'img_dominating', 'img_legend_kill', 'img_legendary', 'img_Legendary_hero'];
const RAKAM_YERLERI = ['base_num_100', 'base_num_10', 'base_num_010', 'base_num_01', 'base_num_001'];
const ORTA_X = 141; // pencere içinde armanın orta çizgisi

/** Gruptaki resimlerden yalnız `id` olanı gösterir (null: hiçbiri). */
function sec(p: UiPencere, grup: string, id: string | null): void {
  for (const e of p.alan(grup)!.children as HTMLCollectionOf<HTMLElement>) e.style.display = e.dataset.id === id ? '' : 'none';
}
/** Rakam resimleri: 1, 2 ya da 3 haneye göre pencerenin kendi yerleri. */
function sayiYaz(p: UiPencere, n: number): void {
  const s = String(Math.min(n, 999));
  const yerler = [['base_num_010'], ['base_num_10', 'base_num_01'], ['base_num_100', 'base_num_010', 'base_num_001']][s.length - 1];
  for (const yer of RAKAM_YERLERI) { const i = yerler.indexOf(yer); sec(p, yer, i < 0 ? null : `img_${s[i]}`); }
}
function yerlestir(p: UiPencere, olcek: number, ust: number): void {
  p.olcekAyarla(olcek);
  p.el.style.left = `${innerWidth / 2 - ORTA_X * olcek}px`; p.el.style.top = `${ust}px`;
}

export class OldurmeSayaci {
  private toplam = 0;
  private yukleme: Promise<[UiPencere, UiPencere]> | null = null; // [kalıcı küçük arma, büyük bildirim]
  private animasyon: Animation | null = null;

  constructor(private kok: HTMLElement) {}

  /** Yeni öldürme: sayaç artar, bildirim çıkar. `seri` = 30 sn içindeki kesintisiz öldürme sayısı (sunucudan; yoksa 1). */
  ekle(seri = 1, ad = ''): void { this.toplam++; void this.goster(seri, ad); }

  /** Sunucu sayacı sıfırladı (15 dk sessizlik ya da bölge değişimi). */
  sifirla(): void {
    this.toplam = 0;
    void this.yukleme?.then(([arma]) => { arma.el.style.display = 'none'; });
  }

  private async kur(): Promise<[UiPencere, UiPencere]> {
    const ikisi = await Promise.all([UiPencere.yukle('re_killcount'), UiPencere.yukle('re_killcount')]);
    for (const p of ikisi) {
      Object.assign(p.el.style, { position: 'fixed', display: 'none', pointerEvents: 'none', zIndex: '30' });
      p.gizle('Base_Icon');
      Object.assign(p.alan('str_Id')!.style, { top: '179px', height: '18px' }); // dosyada ad kutusunun üst/alt kenarı ters yazılmış (yükseklik 0)
      this.kok.appendChild(p.el);
    }
    sec(ikisi[0], 'Base_kill', 'img_0'); sec(ikisi[0], 'Base_Msg', null); ikisi[0].gizle('str_Id');
    ikisi[0].el.classList.add('ke-kill-arma'); ikisi[1].el.classList.add('ke-kill-afis');
    return ikisi;
  }

  private async goster(seri: number, ad: string): Promise<void> {
    let arma: UiPencere, afis: UiPencere;
    try { [arma, afis] = await (this.yukleme ??= this.kur()); }
    catch (e) { console.warn('Kill count window could not be loaded', e); this.yukleme = null; return; }
    const sira = Math.max(1, Math.min(seri, SERI_RESMI.length)), ol = arayuzOlcegi();
    sec(afis, 'Base_kill', `img_${Math.min(sira, 7) - 1}`); sec(afis, 'Base_Msg', SERI_RESMI[sira - 1]);
    sayiYaz(afis, seri); afis.metin('str_Id', ad);
    sayiYaz(arma, this.toplam); arma.el.dataset.sayi = String(this.toplam); // test betikleri sayıyı buradan okur
    yerlestir(afis, ol, 90 - 20 * ol); yerlestir(arma, 0.6 * ol, 84 - 42 * ol);
    arma.el.style.display = 'none'; afis.el.style.display = '';
    this.animasyon?.cancel();
    this.animasyon = afis.el.animate(
      [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, transform: 'none', offset: 0.8 }, { opacity: 0, transform: 'translateY(-14px)' }],
      { duration: 2600, easing: 'ease-out' });
    this.animasyon.onfinish = () => { afis.el.style.display = 'none'; arma.el.style.display = this.toplam > 0 ? '' : 'none'; };
  }
}
