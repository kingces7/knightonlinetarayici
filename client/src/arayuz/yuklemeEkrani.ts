// Klasik Knight Online yükleme ekranı: oyunun kendi yükleme pencereleri (afiş + ilerleme çubuğu), siyah tam ekran zeminde ortada.
// Harita yüklenirken ve haritalar arası geçişte gösterilir. Her yüklemede rastgele bir afiş; yükleme uzarsa sıradakine geçilir.
import { UiPencere } from './orijinal';

// Myko'nun Karus, El Morad ve etkinlik afişleri + 1298'in ortak afişi. co_loading_luna'nın dokusu (map1.dxt) iki istemcide de yok.
const AFISLER = ['ka_loading_us', 'el_loading_us', 'usko_co_loading_us', 'co_loading_event_us'];
const DEGISME = 5000;
const ANAHTAR = 'ke.afis';
interface Durum { ilk: number; t0: number; acik: boolean }

const durumYaz = (d: Durum): void => { try { sessionStorage.setItem(ANAHTAR, JSON.stringify(d)); } catch { /* depolama kapalı */ } };
/** Yeni yükleme öncekinden farklı bir afişle başlar. Açık bir yükleme varsa (üst üste iki ekran, ışınlanmada sayfanın yenilenmesi) aynısı sürer. */
function afisDurumu(): Durum {
  let d: Durum | null = null;
  try { d = JSON.parse(sessionStorage.getItem(ANAHTAR) ?? 'null') as Durum | null; } catch { /* depolama kapalı */ }
  if (d?.acik) return d;
  const n = AFISLER.length;
  const ilk = d ? (d.ilk + 1 + Math.floor(Math.random() * (n - 1))) % n : Math.floor(Math.random() * n);
  const yeni = { ilk, t0: Date.now(), acik: true };
  durumYaz(yeni);
  return yeni;
}

export class YuklemeEkrani {
  private katman = document.createElement('div');
  private pencere: UiPencere | null = null;
  private bekleyen: { oran: number; metin: string } | null = null;
  private kapali = false;
  private afis = afisDurumu();
  private sira = -1;
  private zamanlayici: number;
  private yenidenBoyutla = () => this.yerlestir();

  constructor(ust: HTMLElement = document.body) {
    Object.assign(this.katman.style, { position: 'fixed', inset: '0', background: '#000', zIndex: '10000', overflow: 'hidden' });
    ust.appendChild(this.katman);
    addEventListener('resize', this.yenidenBoyutla);
    this.goster();
    this.zamanlayici = window.setInterval(() => this.goster(), 500);
  }

  /** Zamanı gelen afişi gösterir; yenisi hazır olana kadar eskisi durur. */
  private goster(): void {
    const sira = (this.afis.ilk + Math.floor((Date.now() - this.afis.t0) / DEGISME)) % AFISLER.length;
    if (sira === this.sira) return;
    this.sira = sira;
    void UiPencere.yukle(AFISLER[sira]!).then((p) => {
      if (this.kapali || this.sira !== sira) return;
      p.el.style.display = '';
      p.gizle('Text_Version'); p.metin('Text_Info', ''); // etkinlik afişinin kendi yazısı bozuk Korece
      this.pencere?.el.remove(); this.pencere = p;
      this.katman.appendChild(p.el); this.yerlestir();
      if (this.bekleyen) this.ilerle(this.bekleyen.oran, this.bekleyen.metin);
    }).catch(() => { /* pencere yoksa eskisi (ya da düz siyah zemin) kalır */ });
  }

  private yerlestir(): void {
    const p = this.pencere; if (!p) return;
    const [w, h] = p.boyut; // afişlerin boyu farklı: dikey 556x768, yatay 1024x512
    const ol = Math.max(0.3, Math.min(innerWidth / w, innerHeight / h));
    p.olcekAyarla(ol);
    p.el.style.left = `${Math.round((innerWidth - w * ol) / 2)}px`; p.el.style.top = `${Math.round((innerHeight - h * ol) / 2)}px`;
  }

  /** İlerleme (0–1) ve altındaki bilgi yazısı. */
  ilerle(oran: number, metin: string): void {
    this.bekleyen = { oran, metin };
    const p = this.pencere; if (!p) return;
    p.ilerleme('Progress_Loading', Math.max(0, Math.min(1, oran)));
    p.metin('Text_Info', metin);
  }

  kapat(): void {
    this.kapali = true; clearInterval(this.zamanlayici); removeEventListener('resize', this.yenidenBoyutla);
    durumYaz({ ilk: this.sira, t0: 0, acik: false });
    this.katman.style.transition = 'opacity .35s'; this.katman.style.opacity = '0';
    setTimeout(() => this.katman.remove(), 400);
  }
}
