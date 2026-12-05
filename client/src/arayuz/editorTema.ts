// Editör sayfaları (Drop / Map / Exchange) oyunun arayüz dokularıyla giydirilir: çerçeve, taş düğme, kaydırma çubuğu, yazı tipi, Karus imleci.
// Parçalar orijinal doku atlaslarından (re_buystoreindex penceresinin kullandıkları) kesilip CSS değişkenine konur; görünüm editorTema.css'te.
// Yalnız görünüm: editörlerin kendi kodu ve stilleri değişmez. Doku yoksa düz renkli yedek görünüm kalır.
import './editorTema.css';

const yukle = async (ad: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = `/arayuz/doku/${ad}.png`; await i.decode(); return i; };
const tuval = (en: number, boy: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = en; c.height = boy; return [c, c.getContext('2d')!]; };
const degisken = (ad: string, c: HTMLCanvasElement): void => document.documentElement.style.setProperty(`--ed-${ad}`, `url(${c.toDataURL()})`);
/** Atlasın (x, y) köşeli en×boy parçası. */
function kes(ad: string, img: HTMLImageElement, x: number, y: number, en: number, boy: number): void {
  const [c, g] = tuval(en, boy); g.drawImage(img, x, y, en, boy, 0, 0, en, boy); degisken(ad, c);
}
/** Süslü pencere çerçevesi: üst köşeler ve üst kenar dosyadan, alt yarı bunların aynası (dilim: 37px üst/alt, 58px yan). */
function cerceve(m: HTMLImageElement, ad = 'cerceve', dolgu = true): void {
  const K = 58, Y = 37, ORTA = 16, en = 2 * K + ORTA, boy = 2 * Y + ORTA;
  const [c, g] = tuval(en, boy);
  if (dolgu) { g.fillStyle = '#000'; g.fillRect(0, 0, en, boy); }
  const ust = (): void => { g.drawImage(m, 2, 391, K, Y, 0, 0, K, Y); g.drawImage(m, 199, 391, K, Y, en - K, 0, K, Y); g.drawImage(m, 126, 391, 1, Y, K, 0, ORTA, Y); };
  const yan = (): void => { g.drawImage(m, 2, 423, 21, 1, 0, Y, 21, ORTA); };
  ust(); yan();
  g.save(); g.translate(0, boy); g.scale(1, -1); ust(); g.restore();
  g.save(); g.translate(en, 0); g.scale(-1, 1); yan(); g.restore();
  if (!dolgu) { // boş çerçevede süsün kendi siyah zemini de saydam olur: zemin altın çizgilere kadar uzanır
    const d = g.getImageData(0, 0, en, boy);
    for (let i = 0; i < d.data.length; i += 4) if (Math.max(d.data[i], d.data[i + 1], d.data[i + 2]) <= 20) d.data[i + 3] = 0;
    g.putImageData(d, 0, 0);
  }
  degisken(ad, c);
}

document.documentElement.classList.add('ed');
// Bütün editörlerin zemini: oyunun pencere dokusunun kopyası renksizleştirilip pastel duman grisine çekilir (dosya değişmez);
// panellerde kenar süsü kalır, siyah dolgu kalkar. Ton DUMAN'dan ayarlanır (son sayı: gri örtünün gücü).
const DUMAN = 'rgba(104, 108, 115, .8)';
void Promise.all([yukle('ui_marketing'), yukle('re_akara_01')]).then(([m, z]) => {
  cerceve(m, 'cerceve-bos', false);
  const [c, g] = tuval(780, 470);
  g.filter = 'grayscale(1) brightness(2.5)'; g.drawImage(z, 70, 180, 780, 470, 0, 0, 780, 470);
  g.filter = 'none'; g.fillStyle = DUMAN; g.fillRect(0, 0, 780, 470);
  degisken('zemin', c);
  document.documentElement.classList.add('ed-zemin');
}).catch((e) => console.warn('Editör zemini yüklenemedi', e));
void Promise.all([yukle('ui_marketing'), yukle('ui_whisper')]).then(([m, w]) => {
  cerceve(m);
  kes('dugme', m, 366, 3, 72, 23); kes('dugme-basili', m, 366, 29, 72, 23); kes('dugme-uzeri', m, 366, 54, 72, 23);
  kes('yukari', w, 52, 219, 14, 16); kes('asagi', w, 0, 219, 14, 16); kes('kol', w, 95, 219, 14, 16); kes('iz', w, 112, 221, 10, 10);
}).catch((e) => console.warn('Editör dokuları yüklenemedi', e));
