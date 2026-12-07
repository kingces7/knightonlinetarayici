// Yama notları (N tuşu): oyunun orijinal "Notice" penceresi (re_el_notice / re_ka_Notice).
// Veri koda gömülü değildir: client/src/veri/yama-notlari.json ([{ tarih, baslik, maddeler[] }]); yalnız bu dosya güncellenir.
import notlar from '../veri/yama-notlari.json';
import { UiPencere, arayuzOlcegi, karusMu } from './orijinal';

interface YamaNotu { tarih: string; baslik: string; maddeler: string[] }

const SERIT_ANAHTARI = 'ke_yama_seridi', SERIT_HIZI = 75; // px/sn
/**
 * Son sürümün maddeleri, ekranın üst ortasındaki orijinal üst bildirim çubuğunda (re_el_maintopnotice / re_ka_maintopnotice) sağdan sola 2 kez geçip kaybolur
 * (tıklamaları engellemez). Bir tur geçince görüldü sayılır; yeni tarih ya da yeni madde gelince yine gösterilir. Gösterilmeyecekse null; dönen söz şerit kalkınca biter.
 */
export function yamaSeridi(ust: HTMLElement, yanPay: number): Promise<void> | null {
  const son = [...(notlar as YamaNotu[])].sort((a, b) => b.tarih.localeCompare(a.tarih))[0];
  if (!son) return null;
  const surum = `${son.tarih}|${son.maddeler.length}`;
  try { if (localStorage.getItem(SERIT_ANAHTARI) === surum) return null; } catch { /* depolama kapalı */ }
  return (async () => {
    let p: UiPencere;
    try { p = await UiPencere.yukle(karusMu() ? 're_ka_maintopnotice' : 're_el_maintopnotice'); }
    catch (e) { console.warn('Top notice bar could not be loaded', e); return; }
    const ol = Math.max(0.5, Math.min(arayuzOlcegi(), (innerWidth - 2 * yanPay) / p.boyut[0]));
    p.olcekAyarla(ol); p.el.classList.add('yama-seridi');
    Object.assign(p.el.style, { left: `${(innerWidth - p.boyut[0] * ol) / 2}px`, top: '2px', pointerEvents: 'none', zIndex: '2' });
    const kutu = p.alan('text_notice')!, yazi = kutu.querySelector('span')!; // yazı tipi ve rengi pencere dosyasından
    kutu.style.justifyContent = 'flex-start'; kutu.style.whiteSpace = 'nowrap'; kutu.dataset.kayan = '1'; // kayan şerit: kutuya sığdırılmaz
    yazi.style.display = 'inline-block'; yazi.textContent = son.maddeler.join('  •  ');
    ust.appendChild(p.el);
    const genislik = parseFloat(kutu.style.width);
    const kareler = [{ transform: `translateX(${genislik}px)` }, { transform: `translateX(${-yazi.offsetWidth}px)` }];
    const sure = ((genislik + yazi.offsetWidth) / SERIT_HIZI) * 1000;
    for (let tur = 0; tur < 2; tur++) {
      await yazi.animate(kareler, { duration: sure, fill: 'forwards' }).finished;
      try { localStorage.setItem(SERIT_ANAHTARI, surum); } catch { /* depolama kapalı */ }
    }
    p.el.remove();
  })();
}

export class YamaNotlari {
  acik = false;
  private yukleme: Promise<UiPencere> | null = null;
  private el: HTMLElement | null = null;

  constructor(private ust: HTMLElement) {}
  degistir(): void { if (this.acik) this.kapat(); else void this.ac(); }
  kapat(): void { this.acik = false; if (this.el) this.el.style.display = 'none'; }

  private async ac(): Promise<void> {
    this.acik = true;
    let p: UiPencere;
    try { p = await (this.yukleme ??= this.kur()); }
    catch (e) { console.warn('Notice window could not be loaded', e); this.yukleme = null; this.acik = false; return; }
    if (!this.acik) return; // yüklenirken kapatıldı
    p.el.style.display = '';
    const [sl, st, sr, sb] = p.sinir();
    const ol = Math.min(arayuzOlcegi(), (innerWidth - 16) / (sr - sl), (innerHeight - 16) / (sb - st));
    p.olcekAyarla(ol);
    p.el.style.left = `${innerWidth / 2 - ((sl + sr) / 2) * ol}px`; p.el.style.top = `${innerHeight / 2 - ((st + sb) / 2) * ol}px`;
  }

  private async kur(): Promise<UiPencere> {
    const p = await UiPencere.yukle(karusMu() ? 're_ka_Notice' : 're_el_notice'); // hangi dosya: orijinal istemcinin UIs_us tablosu
    for (const ad of ['pointerup', 'mousedown', 'mouseup', 'contextmenu', 'wheel']) p.el.addEventListener(ad, (e) => e.stopPropagation()); // oyun alanına geçmesin
    // El Morad dosyasında kapatma düğmesinin kutusu pencerenin içini kaplıyor: çarpı resminin kutusuna daraltılır
    const dugme = p.alan('btn_quit')!, resimler = [...dugme.querySelectorAll<HTMLElement>(':scope > .ui-durum')];
    const r = resimler[0].style;
    Object.assign(dugme.style, { left: `${parseFloat(dugme.style.left) + parseFloat(r.left)}px`, top: `${parseFloat(dugme.style.top) + parseFloat(r.top)}px`, width: r.width, height: r.height });
    for (const d of resimler) { d.style.left = '0'; d.style.top = '0'; }
    p.tikla.set('btn_quit', () => this.kapat());
    // Notlar üstteki "Notice" kutusuna yazılır; renkler pencere dosyasındaki yazı renkleri
    const yer = p.alan('text_notice')!; yer.style.display = 'none';
    const gov = document.createElement('div'); gov.className = 'yama-notlari';
    Object.assign(gov.style, {
      position: 'absolute', left: yer.style.left, top: yer.style.top, width: yer.style.width, height: '270px', overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: '#6a5a3a transparent',
      font: "11px/1.4 Verdana, 'Segoe UI', sans-serif", color: '#ffff80', textShadow: '0 1px 1px #000',
    } as Partial<CSSStyleDeclaration>);
    for (const n of notlar as YamaNotu[]) {
      const b = document.createElement('div'); b.textContent = `${n.tarih}  ·  ${n.baslik}`;
      Object.assign(b.style, { color: '#ff8080', fontWeight: '700', margin: '2px 0 5px' }); gov.appendChild(b);
      for (const m of n.maddeler) { const d = document.createElement('div'); d.textContent = `• ${m}`; Object.assign(d.style, { margin: '2px 4px 4px 0', textIndent: '-10px', paddingLeft: '10px' }); gov.appendChild(d); }
    }
    // Doku yarı saydam, arkadaki oyun yazıları karışıyordu: çerçevenin içine bankadaki gibi koyu zemin
    const zemin = document.createElement('div'), kk = p.kokKutu;
    Object.assign(zemin.style, { position: 'absolute', left: `${10 - kk[0]}px`, top: `${138 - kk[1]}px`, width: '344px', height: '503px', background: '#14100c' });
    p.el.prepend(zemin); p.el.style.isolation = 'isolate';
    p.el.appendChild(gov);
    p.el.style.display = 'none'; p.el.style.zIndex = '9';
    this.ust.appendChild(p.el); this.el = p.el;
    return p;
  }
}
