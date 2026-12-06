// Item Editor (/item-editor.html), 2. adım: SALT OKUNUR. Liste (aynı ad tek satır) → pencere: numara ailesi / + seviyesi / çeşit, oyun ipucu, ITEM sütunları.
// Veri: /__esya (client/vite.esya.ts, araclar/oyun/esya-duzenle.ts).
import { TUR_YAZISI, esyaBilgisiOlustur } from '../arayuz/esyaBilgisi';
import { bul, el, esyaSatiri, hataGoster, ipucuGizle, ipucuVerisiYukle, istekci, pencereAc, sayfaDugmeleriCiz } from '../ganimet/ortak';
import { esyaBulSunucu } from '../oyun/veri';

// Uç noktanın cevapları (araclar/oyun/esya-duzenle.ts; o dosya Node'a bağlı olduğundan buradan alınamaz)
interface Satir { ad: string; no: number; kind: number; simge: string; aile: number; adet: number; elde: boolean }
interface Numara { no: number; arti: number; ad: string; tur: number; ozet: string; simge: string; elde: boolean }
interface Aile { kok: number; etiket: string; numaralar: Numara[] }
interface Ayrinti { no: number; bolumler: { ad: string; alanlar: [string, string][] }[]; fiyat: { alis: number; satis: number; kural: '' | 'tam' | 'npc' } | null; elde: boolean }

const istek = istekci('/__esya');
const SAYFA_BOYU = 100;
/** Süzgeçteki tür adları (ITEM.Kind): oyunun tür yazıları; listede olmayan türler "Diğer". */
const TURLER: Record<number, string> = { ...TUR_YAZISI, 120: 'Arrow', 181: 'Priest Mace' };
const sayi = (n: number) => n.toLocaleString('tr-TR');

let satirlar: Satir[] = [], sayfa = 1, yalnizElde = false;
const ara = bul<HTMLInputElement>('ara'), tur = bul<HTMLSelectElement>('tur'), eldeDugmesi = bul<HTMLButtonElement>('elde'), sayac = bul('sayac');
const ipucuHazir = ipucuVerisiYukle();

function kopyalaDugmesi(no: number): HTMLButtonElement {
  const d = el('button', { type: 'button', className: 'kopyala', title: `${no} numarasını panoya kopyala` }, 'ID kopyala');
  d.onclick = async (o) => {
    o.stopPropagation();
    try { await navigator.clipboard.writeText(String(no)); d.textContent = 'Kopyalandı'; setTimeout(() => { d.textContent = 'ID kopyala'; }, 1200); }
    catch { prompt('Panoya kopyalanamadı; numarayı buradan alın:', String(no)); }
  };
  d.onkeydown = (o) => o.stopPropagation(); // Enter satırı açmasın
  return d;
}

/** Tıklanabilir satır (Enter ile de). */
function satir(sec: () => void, ...icerik: Node[]): HTMLElement {
  return el('div', { className: 'satir', tabIndex: 0, onclick: sec, onkeydown: (o) => { if (o.key === 'Enter' && o.target === o.currentTarget) sec(); } }, ...icerik);
}

// ---- Liste ----
function uygunlar(): Satir[] {
  const q = ara.value.trim().toLowerCase(), t = tur.value;
  return satirlar.filter((s) => (!yalnizElde || s.elde) && (!t || (t === 'diger' ? !TURLER[s.kind] : s.kind === Number(t))) && (!q || s.ad.toLowerCase().includes(q) || String(s.no).startsWith(q)));
}

function listeCiz(): void {
  const l = uygunlar(), adet = Math.max(1, Math.ceil(l.length / SAYFA_BOYU));
  sayfa = Math.min(sayfa, adet);
  sayac.textContent = `${sayi(l.length)} eşya${l.length < satirlar.length ? ` (toplam ${sayi(satirlar.length)})` : ''}`;
  sayfaDugmeleriCiz(sayfa, adet, (n) => { sayfa = n; listeCiz(); bul('detay').scrollTop = 0; });
  ipucuGizle();
  bul('liste').replaceChildren(...(l.length ? l.slice((sayfa - 1) * SAYFA_BOYU, sayfa * SAYFA_BOYU).map((s) => satir(
    () => void ac(s.no),
    esyaSatiri({ no: s.no, ad: s.ad, simge: s.simge, tur: 0, arti: 0, bilgi: s.aile > 1 ? `${s.aile} aile` : '', uyari: [] }, s.no),
    kopyalaDugmesi(s.no),
  )) : [bosListe()]));
}

/** Temsilci olmayan tam numara listede satır bulmaz: "eşya yok" demek yerine o numarayı açma düğmesi. */
function bosListe(): HTMLElement {
  const no = tamNumara();
  return no ? el('button', { type: 'button', onclick: () => void ac(no, true) }, `${no} numarasını aç`) : el('p', { className: 'kucuk' }, 'Bu süzgece uyan eşya yok.');
}

function turleriKur(): void {
  const say = new Map<string, number>();
  for (const s of satirlar) { const k = TURLER[s.kind] ? String(s.kind) : 'diger'; say.set(k, (say.get(k) ?? 0) + 1); }
  const secenek = (deger: string, yazi: string) => el('option', { value: deger }, yazi);
  tur.replaceChildren(secenek('', 'Bütün türler'),
    ...Object.entries(TURLER).filter(([k]) => say.has(k)).map(([k, ad]) => secenek(k, `${ad} (${say.get(k)})`)),
    ...(say.has('diger') ? [secenek('diger', `Diğer (${say.get('diger')})`)] : []));
}

// ---- Eşya penceresi ----
const acikBolumler = new Set(['Genel', 'Fiyat']);
let istekSirasi = 0;

/** Numaranın ad satırını açar ve o numarayı seçer. sessiz: bulunamazsa uyarı kutusu yerine sayaç satırına yazar. */
async function ac(no: number, sessiz = false): Promise<void> {
  const sira = ++istekSirasi;
  try {
    const [g] = await Promise.all([istek<{ ad: string; aileler: Aile[] }>(`grup?no=${no}`), ipucuHazir]);
    if (sira === istekSirasi) pencereCiz(g.ad, g.aileler, no);
  } catch (e) {
    if (sira !== istekSirasi) return;
    if (sessiz) sayac.textContent = (e as Error).message; else hataGoster(e);
  }
}

function pencereCiz(ad: string, aileler: Aile[], ilk: number): void {
  let aile = aileler.find((a) => a.numaralar.some((n) => n.no === ilk)) ?? aileler[0];
  let secili: Numara = aile.numaralar.find((n) => n.no === ilk) ?? aile.numaralar[0];
  const aileSatiri = el('div', { className: 'dugmeler aileler' }), artiSatiri = el('div', { className: 'dugmeler artilar' });
  const cesitler = el('div', { className: 'cesitler' }), ipucu = el('div', { className: 'ipucu durgun' }), sag = el('div', { className: 'pencere-sag' });
  let ayrintiSirasi = 0;

  const dugme = (yazi: string, basili: boolean, bas: () => void) => {
    const d = el('button', { type: 'button', className: basili ? 'secili' : '', onclick: bas }, yazi);
    d.setAttribute('aria-pressed', String(basili));
    return d;
  };
  const ciz = () => {
    aileSatiri.replaceChildren(...aileler.map((a) => dugme(`${a.etiket || 'Normal'} · ${a.kok}`, a === aile, () => {
      aile = a; secili = a.numaralar.find((n) => n.arti === secili.arti) ?? a.numaralar[0]; ciz();
    })));
    artiSatiri.replaceChildren(...[...new Set(aile.numaralar.map((n) => n.arti))].sort((a, b) => a - b).map((arti) => dugme(`+${arti}`, arti === secili.arti, () => {
      secili = aile.numaralar.find((n) => n.arti === arti)!; ciz();
    })));
    const kaydirma = cesitler.scrollTop;
    cesitler.replaceChildren(...aile.numaralar.filter((n) => n.arti === secili.arti).map((n) => {
      const s = satir(() => { secili = n; ciz(); },
        el('div', {}, el('div', {}, String(n.no), ' ', n.elde ? el('span', { className: 'elde' }, '● oyunda var') : null), el('small', {}, n.ozet || n.ad)),
        kopyalaDugmesi(n.no));
      s.classList.toggle('secili', n === secili); s.dataset.no = String(n.no);
      return s;
    }));
    cesitler.scrollTop = kaydirma;
    ipucu.replaceChildren(esyaBilgisiOlustur(esyaBulSunucu(secili.no), null, false));
    void ayrintiCiz(secili);
  };

  const ayrintiCiz = async (n: Numara) => {
    const sira = ++ayrintiSirasi;
    sag.replaceChildren(el('p', { className: 'kucuk' }, 'Yükleniyor…'));
    try {
      const a = await istek<Ayrinti>(`esya?no=${n.no}`);
      if (sira !== ayrintiSirasi) return;
      const kural = { '': '', tam: ' (tam fiyata satılır)', npc: ' (NPC sabit fiyat öder)' }[a.fiyat?.kural ?? ''];
      sag.replaceChildren(
        el('div', { className: 'dugmeler' }, el('strong', {}, `${n.ad} · ${n.no}`), kopyalaDugmesi(n.no), a.elde ? el('span', { className: 'elde' }, '● oyunda var') : el('small', {}, 'oyunda elde edilemiyor')),
        ...(a.fiyat ? [el('p', { className: 'fiyat-satiri' }, `Alış: ${sayi(a.fiyat.alis)} · Satış: ${sayi(a.fiyat.satis)}${kural}`)] : []),
        ...a.bolumler.filter((b) => b.alanlar.length).map((b) => {
          const d = el('details', { className: 'katlanir', open: acikBolumler.has(b.ad) }, el('summary', {}, el('h3', {}, b.ad)),
            el('table', {}, ...b.alanlar.map(([sutun, deger]) => el('tr', {}, el('td', {}, sutun), el('td', {}, deger)))));
          d.ontoggle = () => { if (d.open) acikBolumler.add(b.ad); else acikBolumler.delete(b.ad); };
          return d;
        }));
    } catch (e) {
      if (sira === ayrintiSirasi) sag.replaceChildren(el('p', { className: 'uyari' }, (e as Error).message));
    }
  };

  pencereAc(ad, aileSatiri, el('div', { className: 'pencere-govde' }, el('div', { className: 'pencere-sol' }, artiSatiri, cesitler, ipucu), sag));
  ciz();
}

// ---- Süzgeçler ----
let numaraBekle = 0;
const suz = () => { sayfa = 1; listeCiz(); };
/** 9-10 haneli yazı tam eşya numarasıdır: liste yalnız temsilci numarayı bildiği için sunucuya sorulur. */
const tamNumara = () => (/^\d{9,10}$/.test(ara.value.trim()) ? Number(ara.value.trim()) : 0);
ara.oninput = () => {
  suz(); clearTimeout(numaraBekle);
  const no = tamNumara();
  if (no) numaraBekle = window.setTimeout(() => void ac(no, true), 700); // 10 haneli numara yazılırken 9'uncu hanede açılmasın
};
ara.onkeydown = (o) => { const no = tamNumara(); if (o.key === 'Enter' && no) { clearTimeout(numaraBekle); void ac(no, true); } };
tur.onchange = suz;
eldeDugmesi.onclick = () => {
  yalnizElde = !yalnizElde;
  eldeDugmesi.classList.toggle('secili', yalnizElde); eldeDugmesi.setAttribute('aria-pressed', String(yalnizElde));
  suz();
};

void (async () => {
  try {
    satirlar = await istek<Satir[]>('liste');
    turleriKur(); listeCiz();
    await ipucuHazir;
  } catch (e) {
    bul('liste').replaceChildren(el('p', { className: 'uyari' }, (e as Error).message));
  }
})();
