// Ortak "kaç tane?" kutusu (mağaza, banka, takas, pazar): oyunun kendi penceresi (re_tradecount): başlık, sayı alanı, O K / Cancel.
// Orijinaldeki gibi alan boş açılır, boşken ya da 0 iken OK bir şey yapmaz, aynı anda tek kutu vardır. Enter onaylar, Esc iptal eder.
import { UiPencere, girdiYerlestir } from './orijinal';

export interface AdetKutusuSecenek {
  /** Başlık, oyunun metni: "Please enter the quantity." (eşya) / "Please enter the amount." (coin). */ soru: string;
  /** Seçilebilecek en çok adet (en az 1); fazlası yazılamaz. */ maks: number;
  onay: (adet: number) => void;
}

let oncekiKapat = (): void => {};

/** Kutuyu `ust` penceresinin ortasında açar; kapatma işlevini döndürür. */
export function adetKutusu(ust: HTMLElement, { soru, maks, onay }: AdetKutusuSecenek): () => void {
  oncekiKapat();
  let vazgecildi = false, pencere: UiPencere | null = null;
  const kapat = () => { vazgecildi = true; pencere?.el.remove(); };
  oncekiKapat = kapat;
  void UiPencere.yukle('re_tradecount').then((p) => {
    if (vazgecildi) return;
    pencere = p;
    p.metin('Text_Title', soru);
    const g = document.createElement('input'); g.inputMode = 'numeric'; g.autocomplete = 'off';
    g.addEventListener('input', () => { const n = g.value.replace(/\D/g, ''); g.value = n && String(Math.min(maks, Number(n))); });
    const tamam = () => { const n = Number(g.value); if (n < 1) { g.focus(); return; } kapat(); onay(n); };
    p.tikla.set('btn_ok', tamam); p.tikla.set('btn_cancel', kapat);
    const alan = p.alan('edit_count'); if (alan) girdiYerlestir(alan, g, kapat, tamam);
    g.style.textAlign = 'right'; // pencere dosyasındaki yazı hizası
    Object.assign(p.el.style, { left: `calc(50% - ${p.boyut[0] / 2}px)`, top: `calc(50% - ${p.boyut[1] / 2}px)`, zIndex: '20' });
    ust.appendChild(p.el); g.focus();
  });
  return kapat;
}
