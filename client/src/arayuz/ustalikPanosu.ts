// Skill penceresinin Master sekmesi, usta olmayana: kilitli pano ve usta olmak için gereken eşyalar.
// Veri: /oyun/ustalik.json, anahtar ulus × 100 + meslek (1 savaşçı, 2 rogue, 3 büyücü, 4 rahip).
import type { UiPencere } from './orijinal';
import { esyaTablo, tumEsyalariYukle, type EsyaTanimi } from '../oyun/veri';

interface Kosul { seviye?: number; para?: number; npc?: string; esyalar: { no: number; adet: number }[] }

/** Orijinal Texts_us 6039 / 6047 / 6055 / 6063. */
const MESLEK_YAZISI = ['Learn the Master Skills of various weapons.', 'Learn the Master Skills of Archery and Assassination.',
  'Learn the Master Skills of elemental magic.', 'Learn the Master Skill of a Priest.'];

let veri: Promise<Record<string, Kosul>> | null = null;
/** Dosya yoksa (Vite sayfa döndürür) ya da bozuksa null; sonraki açılışta yeniden denenir. */
const kosulAl = async (anahtar: number): Promise<Kosul | null> => {
  veri ??= fetch('/oyun/ustalik.json').then((y) => y.json() as Promise<Record<string, Kosul>>);
  try { return (await veri)[String(anahtar)] ?? null; } catch (e) { veri = null; console.warn('ustalik.json okunamadı', e); return null; }
};

const kutu = (sinif: string, metin = ''): HTMLDivElement => { const e = document.createElement('div'); e.className = sinif; e.textContent = metin; return e; };

/** Panoyu pencereye bir kez kurar. Dönen işlev: anahtar verilirse pano o sınıfın koşuluyla açılır, null ise gizlenir. */
export function ustalikPanosu(p: UiPencere, ipucu: (el: HTMLElement, e: EsyaTanimi) => void): (anahtar: number | null) => void {
  const [kokSol, kokUst] = p.kokKutu;
  const pano = kutu('ke-usta'), liste = kutu('ke-usta-liste'), yazi = kutu('ke-usta-yazi'), kosulYazisi = kutu('ke-usta-kosul');
  // sekme düğmelerinin altından sayfa oklarının altına kadar (re_el_skill koordinatları)
  Object.assign(pano.style, { left: `${8 - kokSol}px`, top: `${188 - kokUst}px`, width: '347px', height: '362px', display: 'none' });
  pano.append(kutu('ke-usta-kilit'), kutu('ke-usta-baslik', 'Master'), yazi, kosulYazisi, liste, kutu('ke-usta-not', 'Usta olunca Master skill\'leri bu sekmede açılır.'));
  pano.addEventListener('wheel', (e) => e.stopPropagation()); // liste kaydırılsın; pencerenin sayfa çevirme tekerleği karışmasın
  p.el.appendChild(pano);

  let son = 0, sira = 0;
  const doldur = async (anahtar: number): Promise<void> => {
    const no_ = ++sira;
    yazi.textContent = MESLEK_YAZISI[(anahtar % 100) - 1] ?? '';
    kosulYazisi.textContent = ''; liste.replaceChildren();
    const [kosul] = await Promise.all([kosulAl(anahtar), tumEsyalariYukle()]);
    if (no_ !== sira) return; // bu arada yeniden dolduruldu
    if (!kosul) { liste.append(kutu('ke-usta-bos', 'Eşya listesi henüz hazır değil.')); return; }
    kosulYazisi.textContent = [kosul.seviye ? `Required Level : ${kosul.seviye}` : '', kosul.para ? `Coins : ${kosul.para.toLocaleString('en-US')}` : '', kosul.npc ?? ''].filter(Boolean).join('  ·  ');
    for (const { no, adet } of kosul.esyalar) {
      const e = esyaTablo(no), satir = kutu('ke-usta-satir'), simge = kutu('ke-usta-simge');
      if (e?.simge) simge.style.backgroundImage = `url(${e.simge})`;
      if (e) ipucu(simge, e);
      satir.append(simge, kutu('ke-usta-ad', e?.ad ?? `Item ${no}`), kutu('ke-usta-adet', `x ${adet}`));
      liste.append(satir);
    }
  };
  // her karede çağrılabilir: yalnız sekme yeni açılınca doldurulur (kapanıp açılınca veri yeniden denenir)
  return (anahtar) => {
    pano.style.display = anahtar ? '' : 'none';
    if ((anahtar ?? 0) === son) return;
    son = anahtar ?? 0;
    if (anahtar) void doldur(anahtar);
  };
}
