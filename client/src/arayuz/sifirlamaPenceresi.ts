// Stat / skill sıfırlama penceresi (orijinal CUINPCChangeEvent + CUIPointInitDlg: co_change_us, co_change_bill_us; sunucu WIZ_CLASS_CHANGE alt 1 ile açtırır).
// Pencereler yoksa dönüştürücü: npm run arayuz -- co_change_us co_change_bill_us
import { UiPencere } from './orijinal';

/** Tür: 1 stat (deneyim puanı), 2 skill. */
export type SifirlamaTuru = 1 | 2;
export interface SifirlamaKancalari {
  /** Stat sıfırlama yalnız üzerinde eşya yokken yapılır (sunucu da denetler). */
  giyiliVar: () => boolean;
  /** Premium 12 ya da iade jetonu: sunucu fiyat sorusuna cevap vermeden hemen sıfırlar, onayı client sorar. */
  sormadanSifirlar: () => boolean;
  fiyatSor: (tur: SifirlamaTuru) => void;
  onayla: (tur: SifirlamaTuru) => void;
  mesaj: (m: string) => void;
}

export class SifirlamaPenceresi {
  private el: HTMLElement | null = null;
  private tur: SifirlamaTuru = 1;
  private sira = 0; // yüklenirken kapatıldıysa/yenisi istendiyse eski pencere eklenmez
  constructor(private ust: HTMLElement, private k: SifirlamaKancalari) {}

  kapat(): void { this.sira++; this.el?.remove(); this.el = null; }

  private async goster(ad: string, hazirla: (p: UiPencere) => void): Promise<void> {
    this.kapat();
    const no = this.sira, p = await UiPencere.yukle(ad);
    if (no !== this.sira) return;
    hazirla(p);
    for (const y of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) if (!y.closest('.ui-t1')) y.style.pointerEvents = 'none'; // düğmelerin üstündeki yazılar tıklamayı yutmasın
    Object.assign(p.el.style, { position: 'fixed', left: '50%', top: '50%', translate: '-50% -50%', zIndex: '8000', pointerEvents: 'auto' });
    this.el = p.el; this.ust.appendChild(p.el);
  }

  /** Sunucuya fiyatı sorar; cevap gelince onay penceresi açılır. Stat sıfırlama yalnız üzerinde eşya yokken. */
  sor(tur: SifirlamaTuru): void {
    if (tur === 1 && this.k.giyiliVar()) { this.kapat(); this.k.mesaj('You cannot change your stat while there are items equipped on you.'); return; }
    this.tur = tur;
    if (this.k.sormadanSifirlar()) this.fiyat(0); else this.k.fiyatSor(tur);
  }

  /** Seçim penceresi (sunucu açtırır). */
  ac(): void {
    void this.goster('co_change_us', (p) => {
      p.tikla.set('Btn_repoint0', () => this.sor(1));
      p.tikla.set('Btn_repoint1', () => this.sor(2));
      p.tikla.set('btn_close', () => this.kapat());
    });
  }

  /** Sunucunun bildirdiği fiyatla onay penceresi; 0 = ücretsiz (SERVER_SETTINGS.FreeSkillandStat; sunucu yaması sifirlama-fiyat.patch). */
  fiyat(coin: number): void {
    const tur = this.tur;
    void this.goster('co_change_bill_us', (p) => {
      p.metin('string_gold', coin ? coin.toLocaleString('en-US') : 'Ücretsiz');
      if (!coin) p.metin('String_info', 'Sıfırlama ücretsiz. Onaylıyor musun?');
      for (const y of p.el.querySelectorAll<HTMLElement>('.ui-yazi span')) if (y.textContent?.trim() === 'O K') y.textContent = ''; // Myko'nun düğme resminde "Confirm" gömülü: üstüne ikinci yazı binmesin
      p.tikla.set('btn_ok', () => { this.kapat(); this.k.onayla(tur); });
      p.tikla.set('btn_cancel', () => this.kapat());
    });
  }
}
