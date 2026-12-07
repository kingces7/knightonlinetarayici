// Güncelleme notları (kullanıcı isteği 2026-12-08): oyunun orijinal üst duyuru şeridinde sağdan sola akan sarı yazı.
// Pencere karakterin ulusuna göre orijinal re_el_ / re_ka_maintopnotice (istemcinin UIs_us tablosundaki MainTopNotice; kullanıcı seçimi).
// Yazının sarısı (#ffff00) kullanıcı isteği. Veri: ../guncellemeler.json ([{ tarih, metin }], en yeni başta, en çok 10 not).
import notlar from '../guncellemeler.json';
import { UiPencere, karusMu } from './orijinal';

const HIZ = 75; // pencere pikseli / sn
const UST = 7; // şeridin zemini pencere kutusundan yukarı taşar
/** Şeridin altı (pencere pikseli, ölçekle çarpılır): hedef çerçevesi buradan başlar. */
export const SERIT_ALTI = 42;

/** Dönen işlev şeridi yerine koyar; ölçek ya da ekran değişince yeniden çağrılır. */
export async function guncellemeSeridi(kok: HTMLElement): Promise<(olcek: number) => void> {
  const liste = (notlar as { metin: string }[]).slice(0, 10);
  if (!liste.length) return () => {};
  const p = await UiPencere.yukle(karusMu() ? 're_ka_maintopnotice' : 're_el_maintopnotice');
  p.el.classList.add('ke-serit');
  Object.assign(p.el.style, { pointerEvents: 'none', zIndex: '2' });
  const kutu = p.alan('text_notice')!, yazi = kutu.querySelector('span')!;
  kutu.dataset.kayan = '1'; // kayan yazı kutuya sığsın diye küçültülmez
  Object.assign(kutu.style, { color: '#ffff00', justifyContent: 'flex-start', whiteSpace: 'nowrap' });
  yazi.style.display = 'inline-block';
  yazi.textContent = liste.map((n) => n.metin).join('      •      ');
  kok.appendChild(p.el);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const en = parseFloat(kutu.style.width);
    yazi.animate([{ transform: `translateX(${en}px)` }, { transform: `translateX(${-yazi.offsetWidth}px)` }], { duration: ((en + yazi.offsetWidth) / HIZ) * 1000, iterations: Infinity });
  }
  return (olcek) => {
    p.olcekAyarla(olcek);
    p.el.style.left = `${Math.max(280 * olcek, (innerWidth - p.boyut[0] * olcek) / 2)}px`; // solda HP penceresinin payı
    p.el.style.top = `${UST * olcek}px`;
  };
}
