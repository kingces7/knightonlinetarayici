// Ganimet düzenleyici sayfası (/ganimet.html). Sunucu tarafı: client/vite.ganimet.ts + araclar/oyun/ganimet-duzenle.ts
import { ortalama, yuzdeOku, yuzdeYaz } from './hesap.ts';
import { CanavarOnizleme } from './onizleme';
import { esyaBilgisiOlustur } from '../arayuz/esyaBilgisi';
import { esyaBulSunucu, esyaEkYukle, esyalariYukle, tumEsyalariYukle } from '../oyun/veri';

interface Yuva { no: number; oran: number }
interface Zar { sira: number; esik: number; oran: number; esyalar: number[] }
interface Esya { no: number; ad: string; simge: string; tur: number; arti: number; bilgi: string; uyari: string[] }
interface Saha { bolge: number; ad: string; adet: number }
interface Canavar { sid: number; ad: string; seviye: number; saha: Saha[] }
interface Detay { sid: number; ad: string; seviye: number; sIndex: number; model?: number; yuvalar: Yuva[] | null; satir: number; zarlar: Zar[]; paylasan: { sid: number; ad: string }[]; esyalar: Record<number, Esya>; gruplar: Record<number, number[]>; gorunumEksik: number[] }

const YUVA = 12, ZAR_ODUL = 8, ZAR_AZAMI = 8, GRUP_SINIRI = 100_000_000;
const UYGULA = 'Kaydedildi. Oyunda geçerli olması için GM karakterle sohbete +reloaddrops yazın (ya da sunucuyu yeniden başlatın).';

type Cocuk = Node | string | null | false | undefined;
function el<K extends keyof HTMLElementTagNameMap>(etiket: K, ozellik: Partial<HTMLElementTagNameMap[K]> = {}, ...cocuk: Cocuk[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(etiket), ozellik);
  e.append(...cocuk.filter((c): c is Node | string => !!c));
  return e;
}
const bul = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const pencere = bul<HTMLDialogElement>('pencere');

async function istek<T>(yol: string, govde?: unknown): Promise<T> {
  const y = await fetch(`/__ganimet/${yol}`, govde === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  const metin = await y.text();
  let v: unknown; try { v = JSON.parse(metin); } catch { throw new Error(metin.startsWith('<') ? 'Düzenleyicinin sunucu tarafı yüklü değil: geliştirme sunucusunu (npm run dev) kapatıp yeniden başlatın.' : metin || `Sunucu hatası (${y.status})`); }
  if (!y.ok) throw new Error((v as { hata?: string }).hata ?? `Sunucu hatası (${y.status})`);
  return v as T;
}
const hataGoster = (e: unknown) => alert((e as Error).message);

let canavarlar: Canavar[] = [];
let detay: Detay | null = null;
let yuvalar: Yuva[] = []; // taslak (kaydedilmemiş hâl)
let zarlar: Zar[] = [];
let bilinen: Record<number, Esya> = {};
let gruplar: Record<number, number[]> = {};
let mesaj = '';
const onizleme = new CanavarOnizleme();
(window as unknown as { keOnizleme: CanavarOnizleme }).keOnizleme = onizleme; // tarayıcı testi için
const acik = new Set<string>(['zar']); // açık duran katlanır bölümler (yeniden çizimde korunur)

const bosYuvalar = (): Yuva[] => Array.from({ length: YUVA }, () => ({ no: 0, oran: 0 }));
const dususDegisti = () => !!detay && JSON.stringify(yuvalar) !== JSON.stringify(detay.yuvalar ?? bosYuvalar());
const zarDegisti = () => !!detay && JSON.stringify(zarlar) !== JSON.stringify(detay.zarlar);
const odulsuzZar = () => zarlar.some((z) => !z.esyalar.some(Boolean));
const kirli = () => dususDegisti() || zarDegisti();
window.addEventListener('beforeunload', (e) => { if (kirli()) e.preventDefault(); });

// ---- Canavar listesi ----
function listeCiz(): void {
  const q = bul<HTMLInputElement>('ara').value.trim().toLowerCase(), yalniz = bul<HTMLInputElement>('sahada').checked;
  const uygun = canavarlar.filter((c) => (!yalniz || c.saha.length) && (!q || c.ad.toLowerCase().includes(q) || String(c.sid).startsWith(q)));
  bul('sayac').textContent = `${uygun.length} canavar${uygun.length > 300 ? ' (ilk 300 gösteriliyor)' : ''}`;
  bul('liste').replaceChildren(...uygun.slice(0, 300).map((c) => el('div', { className: `satir${detay?.sid === c.sid ? ' secili' : ''}`, onclick: () => void sec(c.sid) },
    el('div', {}, `${c.ad} `, el('small', {}, `#${c.sid} · sv ${c.seviye}`)),
    el('small', {}, c.saha.length ? c.saha.map((s) => `${s.ad} [${s.bolge}]: ${s.adet}`).join(' · ') : 'sahada yok'))));
}

async function sec(sid: number, sormadan = false): Promise<void> {
  if (!sormadan && kirli() && !confirm('Kaydedilmemiş değişiklikler silinecek. Devam edilsin mi?')) return;
  if (!sormadan) mesaj = '';
  try {
    const y = await istek<Detay>(`canavar?sid=${sid}`);
    if (!Array.isArray(y.zarlar)) throw new Error('Düzenleyicinin sunucu tarafı eski: geliştirme sunucusunu (npm run dev) kapatıp yeniden başlatın.');
    detay = y;
  } catch (e) { return hataGoster(e); }
  yuvalar = structuredClone(detay.yuvalar ?? bosYuvalar()); zarlar = structuredClone(detay.zarlar);
  bilinen = detay.esyalar; gruplar = detay.gruplar;
  listeCiz(); detayCiz();
}

// ---- Eşya ipucu: oyundakiyle aynı pencere (arayuz/esyaBilgisi.ts), oyunun kullandığı eşya listesinden ----
const ipucu = el('div', { id: 'ipucu', className: 'ipucu', hidden: true });
const ipucuGizle = () => { ipucu.hidden = true; };
function ipucuYerlestir(ev: MouseEvent): void {
  const r = ipucu.getBoundingClientRect(), x = ev.clientX + 18 + r.width > innerWidth - 6 ? ev.clientX - r.width - 18 : ev.clientX + 18;
  ipucu.style.left = `${Math.max(6, x)}px`; ipucu.style.top = `${Math.max(6, Math.min(ev.clientY + 12, innerHeight - r.height - 6))}px`;
}
function ipucuGoster(no: number, ev: MouseEvent): void {
  const kap = (ev.currentTarget as Element).closest('dialog') ?? document.body; // açık pencere üst katmandadır: ipucu içine konmazsa arkasında kalır
  if (ipucu.parentElement !== kap) kap.append(ipucu);
  ipucu.replaceChildren(esyaBilgisiOlustur(esyaBulSunucu(no), null, false));
  ipucu.hidden = false;
  ipucuYerlestir(ev);
}

// ---- Eşya gösterimi ----
const renk = (e: Esya) => (e.tur === 4 ? 'sari' : e.arti > 0 ? 'mor' : '');
function esyaKutusu(no: number): HTMLElement {
  const e = bilinen[no];
  if (!e) return el('div', {}, `Eşya ${no}`, el('div', { className: 'uyari' }, 'Bu numara eşya tablosunda yok'));
  return el('div', { className: 'esya', onmouseenter: (ev) => ipucuGoster(no, ev), onmousemove: ipucuYerlestir, onmouseleave: ipucuGizle },
    e.simge ? el('img', { className: 'ikon', src: `/esya/${e.simge}`, onerror: function (this: GlobalEventHandlers) { (this as HTMLImageElement).style.visibility = 'hidden'; } }) : null,
    el('div', {}, el('span', { className: renk(e) }, e.ad), ' ', el('small', {}, `${no}${e.bilgi ? ` · ${e.bilgi}` : ''}`),
      ...e.uyari.map((u) => el('div', { className: 'uyari' }, u))));
}
function grupKutusu(no: number): HTMLElement {
  const icerik = gruplar[no] ?? [];
  const sayac = new Map<number, number>(); for (const n of icerik) sayac.set(n, (sayac.get(n) ?? 0) + 1);
  return el('details', {}, el('summary', {}, `Eşya grubu ${no} `, el('small', {}, `(${icerik.length} girdi; biri rastgele düşer)`)),
    ...[...sayac].map(([n, adet]) => el('div', {}, esyaKutusu(n), el('small', {}, `grup içinde %${(100 * adet / icerik.length).toFixed(1).replace('.', ',')}`))));
}

/** Yüzde kutusu: geçerliyse degistir(oran) çağrılır, değilse kırmızı olur ve kaydetme kapanır. */
function yuzdeKutusu(oran: number, degistir: (oran: number) => void): HTMLInputElement {
  const k = el('input', { className: 'kisa', value: yuzdeYaz(oran), inputMode: 'decimal' });
  k.oninput = () => { const v = yuzdeOku(k.value); k.classList.toggle('hatali', v === null); if (v !== null) degistir(v); dugmeDurumu(); };
  return k;
}
function dugmeDurumu(): void {
  const hatali = !!document.querySelector('#detay input.hatali');
  for (const [id, degisti] of [['dususKaydet', dususDegisti()], ['zarKaydet', zarDegisti() && !odulsuzZar()]] as const) {
    const d = document.getElementById(id) as HTMLButtonElement | null;
    if (d) d.disabled = !degisti || hatali;
  }
}

// ---- Seçili canavar ----
function detayCiz(): void {
  const d = detay!;
  ipucuGizle();
  bul('detay').replaceChildren(...[
    el('div', { className: 'ust' }, onizleme.kap, el('div', {},
      el('h2', {}, d.ad, ' ', el('small', {}, `#${d.sid} · seviye ${d.seviye}`)),
      el('div', { className: 'dugmeler' }, el('button', { onclick: () => kopyalaPenceresi() }, 'Başka canavara kopyala…')))),
    mesaj ? el('div', { className: 'kutu tamam' }, mesaj) : null,
    d.paylasan.length ? el('div', { className: 'kutu' }, `Dikkat: normal düşüş listesi şu canavarlarla ORTAK, değişiklik hepsini etkiler: ${d.paylasan.map((p) => `${p.ad} #${p.sid}`).join(', ')}`) : null,
    d.satir > 1 ? el('div', { className: 'kutu' }, `Dikkat: veritabanında bu listeden ${d.satir} satır var; kaydedince hepsi aynı olur (geçmişten geri alınca her biri eski hâline döner).`) : null,
    d.gorunumEksik.length ? el('div', { className: 'kutu' }, `${d.gorunumEksik.length} yükseltmeli eşyanın oyun ekranı kaydı yok (oyunda düz adla görünür). `, el('button', { onclick: (o) => void gorunumYenile(o.target as HTMLButtonElement) }, 'Eşya görünümlerini yenile (1-2 dakika)')) : null,
    dususBolumu(), zarBolumu()].filter((c): c is HTMLElement => !!c));
  void onizleme.goster(d.model);
  dugmeDurumu();
}

function dususBolumu(): HTMLElement {
  const dolu = yuvalar.map((y, i) => ({ y, i })).filter(({ y }) => y.no);
  const ekle = (no: number) => { const i = yuvalar.findIndex((y) => !y.no); if (i >= 0) { yuvalar[i] = { no, oran: 100 }; detayCiz(); } };
  return el('div', {},
    el('h3', {}, `Normal düşüşler (${dolu.length}/${YUVA} yuva)`),
    el('table', {}, el('tr', {}, el('th', {}, 'Eşya ya da grup'), el('th', {}, 'Yüzde'), el('th', {}, 'Ortalama'), el('th', {})),
      ...dolu.map(({ y, i }) => {
        const ort = el('td', { className: 'kucuk' }, ortalama(y.oran));
        return el('tr', {}, el('td', {}, y.no < GRUP_SINIRI ? grupKutusu(y.no) : esyaKutusu(y.no)),
          el('td', {}, '% ', yuzdeKutusu(y.oran, (v) => { yuvalar[i].oran = v; ort.textContent = ortalama(v); })), ort,
          el('td', {}, el('button', { onclick: () => { yuvalar[i] = { no: 0, oran: 0 }; detayCiz(); } }, 'Sil')));
      })),
    el('div', { className: 'dugmeler' },
      el('button', { disabled: dolu.length >= YUVA, onclick: () => esyaPenceresi((e) => { bilinen[e.no] = e; ekle(e.no); }) }, '+ Eşya ekle'),
      el('button', { disabled: dolu.length >= YUVA, onclick: () => void grupPenceresi(ekle) }, '+ Grup ekle'),
      el('button', { id: 'dususKaydet', className: 'ana', onclick: () => void kaydet('dusus', { sid: detay!.sid, onceki: detay!.yuvalar, yeni: yuvalar }) }, 'Kaydet'),
      el('button', { disabled: !dususDegisti(), onclick: () => { yuvalar = structuredClone(detay!.yuvalar ?? bosYuvalar()); detayCiz(); } }, 'Vazgeç')),
    el('small', {}, 'Her satır ayrı ayrı atılır. Premium ve drop etkinlikleri oranı artırır. Bir kutuya (para dahil) en çok 8 şey sığar.'));
}

/** Açılıp daraltılabilen bölüm (+ / −); durumu `acik` kümesinde saklanır. */
function katlanir(anahtar: string, baslik: Node[], ...icerik: HTMLElement[]): HTMLDetailsElement {
  const d = el('details', { className: 'katlanir', open: acik.has(anahtar) }, el('summary', {}, ...baslik), ...icerik);
  d.dataset.anahtar = anahtar;
  d.ontoggle = () => { if (d.open) acik.add(anahtar); else acik.delete(anahtar); };
  return d;
}

function zarOzeti(z: Zar): string {
  const oduller = z.esyalar.filter(Boolean).map((no) => bilinen[no]?.ad ?? `Eşya ${no}`);
  return `her ${z.esik}. kesim, %${yuzdeYaz(z.oran)}: ${oduller.slice(0, 3).join(', ') || 'ödül yok'}${oduller.length > 3 ? ` +${oduller.length - 3}` : ''}`;
}

function zarSatiri(z: Zar, n: number): HTMLElement {
  const dolu = z.esyalar.map((no, i) => ({ no, i })).filter((x) => x.no);
  const baslik = el('small', {}, zarOzeti(z)), ozet = el('div', { className: 'kucuk' });
  const ozetYaz = () => {
    baslik.textContent = zarOzeti(z);
    ozet.textContent = `Ödül: ${ortalama(z.oran, z.esik)}.${dolu.length > 1 ? ` Belirli bir eşya: ${ortalama(z.oran / dolu.length, z.esik)}.` : ''} Tutarsa ödüllerden biri rastgele düşer.`;
  };
  ozetYaz();
  const esik = el('input', { className: 'kisa', type: 'number', min: '1', max: '1000000', value: String(z.esik) });
  esik.oninput = () => { const v = Number(esik.value), gecerli = Number.isInteger(v) && v >= 1 && v <= 1_000_000; esik.classList.toggle('hatali', !gecerli); if (gecerli) { z.esik = v; ozetYaz(); } dugmeDurumu(); };
  return katlanir(`zar:${detay!.sid}:${z.sira}`, [el('strong', {}, `Zar ${n + 1} `), baslik],
    el('div', { className: 'dugmeler' }, 'Her', esik, '. kesimde zar at; tutma oranı %', yuzdeKutusu(z.oran, (v) => { z.oran = v; ozetYaz(); })), ozet,
    el('table', {}, el('tr', {}, el('th', {}, `Ödüller (${dolu.length}/${ZAR_ODUL})`), el('th', {})),
      ...dolu.map(({ no, i }) => el('tr', {}, el('td', {}, esyaKutusu(no)), el('td', {}, el('button', { onclick: () => { z.esyalar[i] = 0; detayCiz(); } }, 'Sil'))))),
    el('div', { className: 'dugmeler' },
      el('button', { disabled: dolu.length >= ZAR_ODUL, onclick: () => esyaPenceresi((e) => { bilinen[e.no] = e; z.esyalar[z.esyalar.indexOf(0)] = e.no; detayCiz(); }) }, '+ Ödül ekle'),
      el('button', { className: 'tehlike', onclick: () => { zarlar = zarlar.filter((x) => x !== z); detayCiz(); } }, 'Bu zarı sil')));
}

function zarBolumu(): HTMLElement {
  const ekle = () => {
    const sira = Math.max(0, ...zarlar.map((z) => z.sira), ...detay!.zarlar.map((z) => z.sira)) + 1; // silinen sıra hemen yeniden kullanılmaz: sunucu sayacı sıraya bağlıdır
    zarlar.push({ sira, esik: 1, oran: 100, esyalar: Array(ZAR_ODUL).fill(0) });
    acik.add(`zar:${detay!.sid}:${sira}`); detayCiz();
  };
  return katlanir('zar', [el('h3', {}, `Zar düşüşleri (${zarlar.length}/${ZAR_AZAMI})`)],
    el('div', { className: 'kucuk' }, zarlar.length ? 'Her zar ayrı sayılır ve ayrı atılır.' : 'Bu canavarda zar düşüşü yok.'),
    ...zarlar.map(zarSatiri),
    odulsuzZar() ? el('div', { className: 'uyari' }, 'Kaydetmek için her zara en az bir ödül ekleyin (ya da o zarı silin).') : el('span'),
    el('div', { className: 'dugmeler' },
      el('button', { disabled: zarlar.length >= ZAR_AZAMI, onclick: ekle }, '+ Zar düşüşü ekle'),
      el('button', { id: 'zarKaydet', className: 'ana', onclick: () => void kaydet('zar', { sid: detay!.sid, onceki: detay!.zarlar, yeni: zarlar }) }, 'Kaydet'),
      el('button', { disabled: !zarDegisti(), onclick: () => { zarlar = structuredClone(detay!.zarlar); detayCiz(); } }, 'Vazgeç')));
}

/** Kaydeder ve canavarı veritabanından yeniden okur; öbür bölümün kaydedilmemiş taslağı korunur. */
async function kaydet(tur: 'dusus' | 'zar', govde: unknown): Promise<void> {
  const digerTaslak = tur === 'dusus' ? (zarDegisti() ? structuredClone(zarlar) : undefined) : (dususDegisti() ? structuredClone(yuvalar) : undefined);
  const eskiBilinen = bilinen, eskiGruplar = gruplar;
  try { await istek(tur, govde); } catch (e) { return hataGoster(e); }
  mesaj = UYGULA;
  await sec(detay!.sid, true);
  if (digerTaslak === undefined) return;
  if (tur === 'dusus') zarlar = digerTaslak as Zar[]; else yuvalar = digerTaslak as Yuva[];
  bilinen = { ...eskiBilinen, ...bilinen }; gruplar = { ...eskiGruplar, ...gruplar }; detayCiz();
}

async function gorunumYenile(dugme: HTMLButtonElement): Promise<void> {
  dugme.disabled = true; dugme.textContent = 'Yenileniyor, bekleyin…';
  try { await istek('gorunum-yenile', {}); mesaj = 'Eşya görünümleri yenilendi. Açık oyun sayfasını F5 ile yenileyin.'; } catch (e) { hataGoster(e); }
  if (kirli()) detayCiz(); else await sec(detay!.sid, true);
}

// ---- Pencereler ----
function pencereAc(baslik: string, ...icerik: Node[]): void {
  ipucuGizle();
  pencere.replaceChildren(el('div', { className: 'dugmeler' }, el('strong', {}, baslik), el('button', { className: 'sag', onclick: () => pencere.close() }, 'Kapat')), ...icerik);
  if (!pencere.open) pencere.showModal();
}

function esyaPenceresi(secildi: (e: Esya) => void): void {
  const ara = el('input', { placeholder: 'Eşya adı ya da numarası (en az 2 harf)', size: 36 });
  const arti = el('select', {}, el('option', { value: '' }, '+N: hepsi'), ...Array.from({ length: 11 }, (_, i) => el('option', { value: String(i) }, i ? `+${i}` : 'artısız')));
  const hepsi = el('input', { type: 'checkbox' });
  const sonuc = el('div', { className: 'sonuclar' });
  let sira = 0, bekle = 0;
  const calis = () => {
    clearTimeout(bekle);
    bekle = window.setTimeout(async () => {
      const bu = ++sira;
      try {
        const c = await istek<{ toplam: number; sonuc: Esya[] }>(`esya-ara?q=${encodeURIComponent(ara.value)}&arti=${arti.value}&hepsi=${hepsi.checked ? 1 : 0}`);
        if (bu !== sira) return;
        sonuc.replaceChildren(el('small', {}, `${c.toplam} sonuç${c.toplam > c.sonuc.length ? ` (ilk ${c.sonuc.length})` : ''}`), ...c.sonuc.map((e) => {
          bilinen[e.no] ??= e;
          return el('div', { className: 'satir', onclick: () => { if (e.uyari.length && !confirm(`${e.ad}\n\n${e.uyari.join('\n')}\n\nYine de eklensin mi?`)) return; pencere.close(); secildi(e); } }, esyaKutusu(e.no));
        }));
      } catch (e) { hataGoster(e); }
    }, 300);
  };
  ara.oninput = calis; arti.onchange = calis; hepsi.onchange = calis;
  pencereAc('Eşya seç', el('div', { className: 'dugmeler' }, ara, arti, el('label', {}, hepsi, ' büyülü / nadir / unique çeşitleri de')), sonuc);
  ara.focus();
}

async function grupPenceresi(secildi: (no: number) => void): Promise<void> {
  let liste: { no: number; adet: number; ornek: string }[];
  try { liste = await istek('gruplar'); } catch (e) { return hataGoster(e); }
  const ara = el('input', { placeholder: 'Grup numarası ya da içindeki eşya', size: 36 });
  const sonuc = el('div', { className: 'sonuclar' });
  const ciz = () => {
    const q = ara.value.trim().toLowerCase();
    sonuc.replaceChildren(...liste.filter((g) => !q || String(g.no).startsWith(q) || g.ornek.toLowerCase().includes(q)).map((g) => el('div', { className: 'satir', onclick: async () => {
      try { // satır içeriğiyle çizilsin
        const c = await istek<{ icerik: number[]; esyalar: Record<number, Esya> }>(`grup?no=${g.no}`);
        gruplar[g.no] = c.icerik; Object.assign(bilinen, c.esyalar); pencere.close(); secildi(g.no);
      } catch (e) { hataGoster(e); }
    } }, `Grup ${g.no} `, el('small', {}, `${g.adet} girdi · ${g.ornek}`))));
  };
  ara.oninput = ciz; ciz();
  pencereAc('Eşya grubu seç', ara, sonuc);
}

function kopyalaPenceresi(): void {
  if (kirli()) return alert('Önce bu canavardaki değişiklikleri kaydedin ya da vazgeçin.');
  const kaynak = detay!;
  const hedef = el('input', { placeholder: 'Hedef canavar numarası ya da adı', size: 36 });
  hedef.setAttribute('list', 'hedefler');
  const liste = el('datalist', { id: 'hedefler' }, ...canavarlar.filter((c) => c.sid !== kaynak.sid).map((c) => el('option', { value: String(c.sid) }, `${c.ad} · sv ${c.seviye}${c.saha.length ? '' : ' · sahada yok'}`)));
  const normal = el('input', { type: 'checkbox', checked: !!kaynak.yuvalar, disabled: !kaynak.yuvalar }), zarli = el('input', { type: 'checkbox', checked: !!kaynak.zarlar.length, disabled: !kaynak.zarlar.length });
  const tamam = el('button', { className: 'ana', onclick: async () => {
    const sid = Number(hedef.value);
    if (!canavarlar.some((c) => c.sid === sid) || sid === kaynak.sid) return alert('Listeden bir hedef canavar numarası seçin.');
    if (!normal.checked && !zarli.checked) return;
    try {
      const h = await istek<Detay>(`canavar?sid=${sid}`);
      const ortak = normal.checked && h.paylasan.length ? `\nHedefin normal listesi ortak: ${h.paylasan.map((p) => p.ad).join(', ')} de değişir.` : '';
      if (!confirm(`${kaynak.ad} → ${h.ad} #${h.sid}: ${[normal.checked && 'normal düşüşler', zarli.checked && 'zar düşüşleri'].filter(Boolean).join(' ve ')} ÜZERİNE YAZILACAK.${ortak}`)) return;
      if (normal.checked) await istek('dusus', { sid, onceki: h.yuvalar, yeni: kaynak.yuvalar });
      if (zarli.checked) await istek('zar', { sid, onceki: h.zarlar, yeni: kaynak.zarlar });
      pencere.close(); mesaj = `${h.ad} #${h.sid} üzerine kopyalandı. ${UYGULA}`; await sec(sid, true);
    } catch (e) { hataGoster(e); }
  } }, 'Kopyala');
  pencereAc(`${kaynak.ad} düşüşlerini kopyala`, el('div', { className: 'dugmeler' }, hedef, liste), el('div', { className: 'dugmeler' }, el('label', {}, normal, ' normal düşüşler'), el('label', {}, zarli, ' zar düşüşleri'), tamam));
}

async function gecmisPenceresi(): Promise<void> {
  let kayitlar: { no: string; zaman: string; sid: number; ad: string; tur: string; geriAlma: boolean; once: string; sonra: string }[];
  try { kayitlar = await istek('gecmis'); } catch (e) { return hataGoster(e); }
  pencereAc('Değişiklik geçmişi (en yeni üstte)', el('div', { className: 'sonuclar' }, ...(kayitlar.length ? kayitlar.map((k) => el('div', { className: 'satir' },
    el('div', {}, `${new Date(k.zaman).toLocaleString('tr-TR')} · ${k.ad} #${k.sid} · ${k.tur === 'zar' ? 'zar düşüşü' : 'normal düşüş'}${k.geriAlma ? ' (geri alma)' : ''} `,
      el('button', { onclick: async () => {
        if (kirli() && !confirm('Açık canavardaki kaydedilmemiş değişiklikler silinecek. Devam?')) return;
        try { await istek('geri-al', { no: k.no }); mesaj = `Geri alındı. ${UYGULA}`; await sec(k.sid, true); await gecmisPenceresi(); } catch (e) { hataGoster(e); }
      } }, 'Geri al')),
    el('small', {}, `Önce: ${k.once}`), el('br'), el('small', {}, `Sonra: ${k.sonra}`))) : [el('small', {}, 'Henüz değişiklik yok.')])));
}

pencere.addEventListener('close', ipucuGizle);
void Promise.all([esyaEkYukle(), tumEsyalariYukle(), esyalariYukle()]); // ipucu verisi
bul('ara').oninput = listeCiz;
bul('sahada').onchange = listeCiz;
bul('gecmisDugme').onclick = () => void gecmisPenceresi();
istek<Canavar[]>('liste').then((l) => { canavarlar = l; listeCiz(); }).catch((e) => { bul('liste').textContent = `Liste alınamadı: ${(e as Error).message}`; });
