// Güncelleme notları (kullanıcı isteği 2026-12-08): oyun ekranının üstünde, hedef çerçevesinin altında en çok 10 satır, en yeni üstte.
// Satırlar sağdan kayarak girer; kutuya sığmayan satır kaymayı sürdürür. 30 sn sonra "Güncellemeler" düğmesine küçülür;
// aynı liste bir daha kendiliğinden açılmaz (yeni not gelince yine açılır).
// Veri: ../guncellemeler.json ([{ tarih, metin }], en yeni başta). Yeri ve boyu: --ke-hedef-alti / --ke-olcek (oyunArayuzu.ts).
import notlar from '../guncellemeler.json';

const ANAHTAR = 'ke_guncelleme_goruldu', ACIK_SURE = 30_000, HIZ = 60; // px/sn

export function guncellemeYazisi(kok: HTMLElement): void {
  const liste = (notlar as { tarih: string; metin: string }[]).slice(0, 10);
  if (!liste.length) return;
  const imza = `${liste[0].tarih}|${liste[0].metin}`;
  const kutu = document.createElement('div'), dugme = document.createElement('button'), satirlar = document.createElement('ul');
  kutu.className = 'ke-guncelleme'; dugme.type = 'button';
  satirlar.append(...liste.map((n) => {
    const li = document.createElement('li');
    li.appendChild(document.createElement('span')).textContent = n.metin;
    return li;
  }));
  kutu.append(dugme, satirlar);
  for (const ad of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'contextmenu']) kutu.addEventListener(ad, (e) => e.stopPropagation()); // oyun alanına geçmesin

  const kaydir = (): void => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [...satirlar.children].forEach((li, i) => {
      const yazi = li.firstElementChild as HTMLElement;
      for (const a of yazi.getAnimations()) a.cancel();
      const en = li.clientWidth, uzun = yazi.offsetWidth > en;
      li.classList.toggle('uzun', uzun);
      if (uzun) yazi.animate([{ transform: `translateX(${en}px)` }, { transform: `translateX(${-yazi.offsetWidth}px)` }], { duration: ((en + yazi.offsetWidth) / HIZ) * 1000, iterations: Infinity });
      else yazi.animate([{ transform: `translateX(${en}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: i * 150, easing: 'ease-out', fill: 'backwards' });
    });
  };
  let zaman = 0;
  const ac = (acik: boolean): void => {
    clearTimeout(zaman);
    satirlar.hidden = !acik;
    dugme.textContent = `Güncellemeler ${acik ? '▴' : '▾'}`;
    dugme.setAttribute('aria-expanded', String(acik));
    if (acik) kaydir(); else try { localStorage.setItem(ANAHTAR, imza); } catch { /* depolama kapalı */ }
  };
  dugme.onclick = () => { ac(satirlar.hidden); dugme.blur(); }; // odak düğmede kalırsa boşluk tuşu oyuna gitmez

  kok.appendChild(kutu);
  let gorulmus = false;
  try { gorulmus = localStorage.getItem(ANAHTAR) === imza; } catch { /* depolama kapalı */ }
  ac(!gorulmus);
  if (!gorulmus) zaman = window.setTimeout(() => ac(false), ACIK_SURE);
}
