// Klasik (1098) Knight Online yükleme ekranı: oyunun kendi yükleme penceresi co_loading (yarı Orc yarı insan yüzü, logo, ilerleme çubuğu).
// Siyah tam ekran zeminde, orijinaldeki gibi 1024×768 ekrana göre ortada. Harita yüklenirken ve haritalar arası geçişte gösterilir.
import { UiPencere } from './orijinal';

export class YuklemeEkrani {
  private katman = document.createElement('div');
  private pencere: UiPencere | null = null;
  private bekleyen: { oran: number; metin: string } | null = null;
  private kapali = false;
  private yenidenBoyutla = () => this.yerlestir();

  constructor(ust: HTMLElement = document.body) {
    Object.assign(this.katman.style, { position: 'fixed', inset: '0', background: '#000', zIndex: '10000', overflow: 'hidden' });
    ust.appendChild(this.katman);
    addEventListener('resize', this.yenidenBoyutla);
    void UiPencere.yukle('co_loading_us').then((p) => {
      if (this.kapali) return;
      p.el.style.display = '';
      p.gizle('Text_Version'); p.metin('Text_Info', '');
      this.pencere = p;
      this.katman.appendChild(p.el); this.yerlestir();
      if (this.bekleyen) this.ilerle(this.bekleyen.oran, this.bekleyen.metin);
    }).catch(() => { /* pencere yoksa düz siyah zemin kalır */ });
  }

  private yerlestir(): void {
    const p = this.pencere; if (!p) return;
    const [w, h] = p.boyut;
    const ol = Math.max(0.3, Math.min(innerWidth / 1024, innerHeight / 768)); // orijinalde pencere 1024×768'de doğal boyutuyla ortadadır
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
    this.kapali = true; removeEventListener('resize', this.yenidenBoyutla);
    this.katman.style.transition = 'opacity .35s'; this.katman.style.opacity = '0';
    setTimeout(() => this.katman.remove(), 400);
  }
}
