// Character Report / Quest / Clan / Friend sayfalarının ORTAK üst çerçevesi: sol üstteki el süsü, sekmelerin arkasındaki koyu şerit ve kapatma (X) düğmesi.
// Quest ve Clan pencereleri bunları kendi dosyalarında taşır (re_el_page_quest: el süsü (1,2,55,41), şerit (0,40,286,81), X (9,18,29,38));
// Character Report (re_el_page_state) ve Friend (re_el_page_friend) dosyalarında yoktur, bu yüzden aynı resimlerle buradan eklenir.
// Konumlar pencere dosyasının koordinatlarındadır (kök sol kenarı çıkarılır); böylece sekmeler arasında geçerken X hep aynı yerde kalır.
import { karusMu, ulusDokusu, type UiPencere } from './orijinal';

const doku = (ad: string): string => `/arayuz/doku/${encodeURIComponent(`${ulusDokusu(ad)}.png`)}`;
// Parça yerleri *_page_quest dosyalarından: [u, v, en, boy, sol, üst]; X: [normal, üzerinde, basılı] u'ları ve v
const CERCEVE = {
  el: { suslu: [4, 3, 54, 39, 1, 2], serit: [4, 41, 286, 41, 0, 40], x: [38, 82, 60], xv: 56, xk: [9, 18, 20] },
  ka: { suslu: [293, 5, 53, 39, -2, 1], serit: [2, 2, 286, 41, -3, 39], x: [39, 62, 86], xv: 43, xk: [4, 17, 22] },
} as const;

/** Doku parçasını (piksel UV) verilen kutuya oturan bir öğe yapar. Doku 512×512'dir. */
function parca(url: string, u: number, v: number, uw: number, vh: number, sol: number, ust: number, w: number, h: number): HTMLElement {
  const e = document.createElement('div');
  Object.assign(e.style, {
    position: 'absolute', left: `${sol}px`, top: `${ust}px`, width: `${w}px`, height: `${h}px`, backgroundImage: `url("${url}")`, backgroundRepeat: 'no-repeat',
    backgroundSize: `${(512 * w) / uw}px ${(512 * h) / vh}px`, backgroundPosition: `${-(u * w) / uw}px ${-(v * h) / vh}px`,
  });
  return e;
}

/** Üst çerçeveyi ekler: el süsü + şerit (sekme düğmelerinin arkasında) ve kapatma düğmesi (en üstte). `kapat` X'e basılınca çağrılır. */
export function ustCerceveEkle(p: UiPencere, kapat: () => void): void {
  const [kokSol] = p.kokKutu;
  const s = (x: number) => x - kokSol;
  const c = CERCEVE[karusMu() ? 'ka' : 'el'], myinfo = doku('ui_el_myinfo');
  const [el, serit] = [c.suslu, c.serit].map(([u, v, w, h, x, y]) => parca(myinfo, u, v, w, h, s(x), y, w, h));
  for (const e of [serit, el]) e.style.zIndex = '1';
  p.el.append(serit, el);

  // Kapatma düğmesi: Quest penceresindekiyle aynı resim ve yer (20×20; normal, üzerinde, basılı)
  const [xSol, xUst, boy] = c.xk, [normal, uzerinde, basili] = c.x;
  const x = parca(doku('ui_el_transaction_person trade'), normal, c.xv, 20, 20, s(xSol), xUst, boy, boy);
  const goster = (u: number) => { x.style.backgroundPosition = `${(-u * boy) / 20}px ${(-c.xv * boy) / 20}px`; };
  Object.assign(x.style, { zIndex: '5', cursor: 'pointer' });
  x.title = 'Close';
  goster(normal);
  x.addEventListener('pointerenter', () => goster(uzerinde)); x.addEventListener('pointerleave', () => goster(normal));
  x.addEventListener('pointerdown', (e) => { e.stopPropagation(); goster(basili); }); x.addEventListener('pointerup', () => goster(uzerinde));
  x.addEventListener('click', kapat);
  p.el.appendChild(x);
  p.sinirTemizle();
}
