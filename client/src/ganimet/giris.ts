// Ganimet düzenleyici sayfası (/drop-editor.html). Sunucu tarafı: client/vite.ganimet.ts + araclar/oyun/ganimet-duzenle.ts
import { adAnahtari, adaGoreTopla, aramaBicimi, AYRIK, ayrikAdi, BIRINI_AD, birlestirme, okMu, ortalama, paylastir, yuzdeOku, yuzdeYaz } from './hesap.ts';
import { CanavarOnizleme, kucukResim, resimleriSinirla } from './onizleme';
import { aramaAlani as ortakArama, bul, el, esyaSatiri, hataGoster, ipucuGizle, ipucuVerisiYukle, istekci, kaydetDugmesiKur, pencereAc, pencereKapat, pencereKirliAyarla, sayfaDugmeleriCiz, type Esya } from './ortak';
import { esyaFiyatiAyarla, esyaSatisAyarla } from '../oyun/veri';
import { FIYAT_UYGULA, fiyatCiz, fiyatGecerli, fiyatOku, fiyatOnayMetni, fiyatYolla, taslakListesi, type Alan, type Fiyat, type FiyatTaslagi, type FiyatYeri } from './fiyat';

/** birini: sayfada "Tek seferde birini ver" işaretli satır (veritabanında hepsi tek grup yuvası). */
interface Yuva { no: number; oran: number; birini?: boolean }
interface Saha { bolge: number; ad: string; adet: number }
interface Canavar { sid: number; ad: string; seviye: number; model?: number; saha: Saha[]; ozel?: boolean }
interface Detay { sid: number; ad: string; seviye: number; sIndex: number; model?: number; bolge?: number; yuvalar: Yuva[] | null; satir: number; paylasan: { sid: number; ad: string }[]; esyalar: Record<number, Esya>; gruplar: Record<number, number[]>; grupAdlari?: Record<number, string>; gorunumEksik: number[]; fiyatlar: Record<number, Fiyat> }
interface GrupBilgisi { no: number; ad: string; icerik: number[]; esyalar: Record<number, Esya>; salt: boolean; kullanan: { sid: number; ad: string }[] }

const YUVA = 12, GRUP_SINIRI = 100_000_000, GRUP_ESYA = 200;
const UYGULA = 'Kaydedildi. “Oyunda uygula” ile oyuna geçer.';
const BOS_GRUP = 'BOŞ kalacak: grubu kullanan canavarlar o yuvadan hiçbir şey düşürmez. Yine de kaydedilsin mi?';

const pencere = bul<HTMLDialogElement>('pencere');
const istek = istekci('/__ganimet');

let canavarlar: Canavar[] = [];

/** "Moradon ×30, Delos ×5": sabit doğuş noktaları (aynı adlı bölgeler toplanır, çoktan aza). */
function yerYaz(saha: Saha[]): string {
  const t = new Map<string, number>();
  for (const s of saha) { const ad = s.ad.replace(' Castle', '') || `bölge ${s.bolge}`; t.set(ad, (t.get(ad) ?? 0) + s.adet); }
  return t.size ? [...t].sort((a, b) => b[1] - a[1]).map(([ad, n]) => `${ad} ×${n}`).join(', ') : 'sahada yok';
}
const yeri = (sid: number) => yerYaz(canavarlar.find((c) => c.sid === sid)?.saha ?? []);
/** Kullanıcı kararı: sahada toplam 5'ten az doğan canavar ailede gösterilmez, listede varsayılan gizlidir. */
const SLOT_ADEDI = 5;
const slotta = (c: Canavar) => c.saha.reduce((t, s) => t + s.adet, 0) >= SLOT_ADEDI;
const SAHADA_YOK_NOTU = 'Haritada sabit doğuş noktası yok (etkinlik, görev ya da çağırma ile çıkabilir)';
let detay: Detay | null = null;
let yuvalar: Yuva[] = []; // taslak (kaydedilmemiş hâl)
let temel: Yuva[] = []; // veritabanındaki yuvaların sayfadaki hâli ("Birini ver" grubu eşyalarına açılmış)
let bilinen: Record<number, Esya> = {};
let gruplar: Record<number, number[]> = {};
let grupAdlari: Record<number, string> = {};
let mesaj = '';
const fiyatTaslak: Record<Alan, Map<number, string>> = { alis: new Map(), satis: new Map() }; // yazılmış ama kaydedilmemiş fiyatlar (yeniden çizimde korunur)
const onizleme = new CanavarOnizleme();
(window as unknown as { keOnizleme: CanavarOnizleme }).keOnizleme = onizleme; // tarayıcı testi için

const bosYuvalar = (): Yuva[] => Array.from({ length: YUVA }, () => ({ no: 0, oran: 0 }));
const dususDegisti = () => !!detay && JSON.stringify(yuvalar) !== JSON.stringify(temel);
/** Kaydedilmemiş her şey: düşüş taslağı ile yazılmış fiyatlar. */
const bekleyen = () => dususDegisti() || fiyatTaslak.alis.size + fiyatTaslak.satis.size > 0;
const baslikGuncelle = kaydetDugmesiKur(bekleyen, hepsiniKaydet);
window.addEventListener('beforeunload', (e) => { if (bekleyen()) e.preventDefault(); });

// ---- Canavar listesi ----
// Küçük resimler yalnız görünen satırlar için çizilir (onizleme.ts: her model bir kez).
const resimGozcu = new IntersectionObserver((girdiler) => {
  for (const g of girdiler) {
    if (!g.isIntersecting) continue;
    resimGozcu.unobserve(g.target);
    const img = g.target as HTMLImageElement;
    void kucukResim(Number(img.dataset.model)).then((url) => { if (url) img.src = url; });
  }
}, { root: bul('liste'), rootMargin: '100px' });

const SAYFA_BOYU = 20; // liste sayfalıdır: yalnız açık sayfanın resimleri çizilir ve bellekte durur
let sayfa = 1;

function sayfayaGit(n: number): void { sayfa = n; listeCiz(); bul('liste').scrollTop = 0; }

/** Elle arama: adın bir parçası ya da numaranın başı (q: aramaBicimi). */
const eslesir = (c: Canavar, q: string) => aramaBicimi(c.ad).includes(q) || String(c.sid).startsWith(q);

function listeCiz(): void {
  const q = aramaBicimi(bul<HTMLInputElement>('ara').value), yalniz = bul<HTMLInputElement>('sahada').checked;
  const arananlar = canavarlar.filter((c) => !q || eslesir(c, q));
  // Listede ayrıca bizim eklediğimiz ve değiştirilen canavarlar (ozel) hep durur; aile kartları ve kopyalama yalnız slotta.
  const uygun = yalniz ? arananlar.filter((c) => slotta(c) || c.ozel) : arananlar;
  const sayfaAdedi = Math.max(1, Math.ceil(uygun.length / SAYFA_BOYU));
  sayfa = Math.min(sayfa, sayfaAdedi);
  const gorunen = uygun.slice((sayfa - 1) * SAYFA_BOYU, sayfa * SAYFA_BOYU);
  bul('sayac').textContent = `${uygun.length} canavar`;
  sayfaDugmeleriCiz(sayfa, sayfaAdedi, sayfayaGit);
  const kaydirma = bul('liste').scrollTop;
  resimGozcu.disconnect();
  resimleriSinirla(new Set(gorunen.flatMap((c) => (c.model ? [c.model] : []))));
  bul('liste').replaceChildren(...gorunen.map((c) => {
    const img = el('img', { className: 'kucuk-resim', alt: '' });
    if (c.model) { img.dataset.model = String(c.model); resimGozcu.observe(img); }
    return el('div', { className: `satir canavar${detay?.sid === c.sid ? ' secili' : ''}`, onclick: () => void sec(c.sid) }, img,
      el('div', {}, el('div', {}, `${c.ad} `, el('small', {}, `#${c.sid} · sv ${c.seviye}`)),
        el('small', {}, yerYaz(c.saha))));
  }));
  bul('liste').scrollTop = kaydirma;
}

async function sec(sid: number, sormadan = false): Promise<void> {
  if (!sormadan && bekleyen() && !confirm('Kaydedilmemiş değişiklikler silinecek. Devam edilsin mi?')) return;
  if (!sormadan) mesaj = '';
  const baskasi = detay?.sid !== sid;
  try { detay = await istek<Detay>(`canavar?sid=${sid}`); } catch (e) { return hataGoster(e); }
  bilinen = detay.esyalar; gruplar = detay.gruplar; grupAdlari = detay.grupAdlari ?? {};
  yuvalariKur(detay.yuvalar);
  acilanlar = [];
  // kopya grupların asılları: ayrılan eşyanın satırındaki düğme onu geri koyabilsin
  const asillar = new Set((detay.yuvalar ?? []).flatMap((y) => (y.no && y.no < GRUP_SINIRI && !gruplar[asilGrup(y.no)] ? [asilGrup(y.no)] : [])));
  try { for (const n of asillar) gruplar[n] = (await istek<GrupBilgisi>(`grup?no=${n}`)).icerik; } catch (e) { hataGoster(e); }
  if (baskasi) { fiyatTaslak.alis.clear(); fiyatTaslak.satis.clear(); }
  listeCiz(); detayCiz();
  if (baskasi) bul('detay').scrollTop = 0;
}

// ---- Eşya gösterimi ----
const esyaKutusu = (no: number): HTMLElement => esyaSatiri(bilinen[no], no);
const yuzdePay = (adet: number, toplam: number) => `%${(100 * adet / toplam).toFixed(1).replace('.', ',')}`;
const sayimlar = (icerik: number[]) => { const m = new Map<number, number>(); for (const n of icerik) m.set(n, (m.get(n) ?? 0) + 1); return [...m]; };
const grupIcerigi = (no: number) => gruplar[no] ?? [];
/** Gruptaki iki eşyanın yerini değiştirir; girdiler eşya eşya dizilir, pay değişmez (sunucu listeden eşit olasılıkla seçer: sıra şansı etkilemez). */
const grupTakas = (icerik: number[], a: number, b: number): number[] => {
  const s = sayimlar(icerik), i = s.findIndex(([n]) => n === a), j = s.findIndex(([n]) => n === b);
  if (i < 0 || j < 0) return icerik;
  [s[i], s[j]] = [s[j], s[i]];
  return s.flatMap(([n, adet]) => Array<number>(adet).fill(n));
};
/** Grubun yuva oranı × gruptan seçilme payı = eşyanın gerçek düşme oranı (10000 üzerinden). Premium ve etkinlik hariç. */
/** data-pay = eşyanın gruptan seçilme payı (0-1); grubun oranı yazılırken kutular yeniden hesaplanır. Ayrıntı ipucunda. */
const dususYaz = (k: HTMLElement, oran: number) => {
  const pay = Number(k.dataset.pay), p = oran * pay;
  k.textContent = p ? `düşme %${(p / 100).toLocaleString('tr-TR', { maximumSignificantDigits: 3 })}` : 'hiç düşmez';
  k.title = `gruptan ${yuzdePay(pay, 1)}${p ? ` · ${ortalama(p)}` : ''}`;
};
const dususKutusu = (oran: number, pay: number) => { const k = el('span'); k.dataset.pay = String(pay); dususYaz(k, oran); return k; };
const dususKutulari = (kap: Element, oran: number) => { for (const k of kap.querySelectorAll<HTMLElement>('[data-pay]')) dususYaz(k, oran); };

/** Grup satırı: adı düğmedir, düzenleme penceresini açar. */
function grupKutusu(i: number): HTMLElement {
  const no = yuvalar[i].no, icerik = grupIcerigi(no);
  const ayrilan = asilGrup(no) === no ? 0 : sayimlar(gruplar[asilGrup(no)] ?? []).filter(([n]) => !icerik.includes(n)).length;
  return el('div', { className: 'dugmeler grup' },
    el('button', { className: 'grup-dugme', disabled: no < 0, title: no < 0 ? 'Kaydedince açılır' : 'Grubu düzenle', onclick: () => void grupDuzenle(no) },
      grupAdi(no) || `Eşya grubu ${no}`, ' ', el('small', {}, `${sayimlar(icerik).length} eşya${ayrilan ? ` · ${ayrilan} ayrıldı` : ''}`)),
    biriniDugmesi(true, 'Açık: gruptan biri düşer. Kapatınca eşyalar ayrı satırlara açılır', () => void grubuDagit(i)));
}

// ---- Fiyat (kutu ve yazma: ./fiyat.ts) ----
let istenecek = new Set<number>(), fiyatBekleyen: Promise<void> | null = null;
/** Sayfaya yeni eklenen eşyaların fiyatı: aynı anda istenenler tek istekte toplanır. */
function fiyatIste(no: number): Promise<void> {
  istenecek.add(no);
  return (fiyatBekleyen ??= Promise.resolve().then(async () => {
    const nolar = [...istenecek], d = detay!; istenecek = new Set(); fiyatBekleyen = null;
    await fiyatOku(nolar, d.fiyatlar);
  }));
}

const esyaAdi = (no: number) => bilinen[no]?.ad ?? String(no);
/** Canavar sayfasının fiyat kutuları (grup penceresinin kendi FiyatYeri var, sid 0). */
const sayfaYeri = (): FiyatYeri => { const d = detay!; return { d, taslak: fiyatTaslak, ad: esyaAdi, yazildi: baslikGuncelle, bitti: (m) => { if (m) mesaj = m; if (detay === d) detayCiz(); } }; };

function fiyatHucresi(no: number, yer: FiyatYeri = sayfaYeri()): HTMLElement {
  const kutu = el('div', { className: 'fiyat' });
  const ciz = () => fiyatCiz(kutu, no, yer);
  if (yer.d !== detay || yer.d.fiyatlar[no]) ciz(); // grup penceresi fiyatları baştan okur
  else fiyatIste(no).then(ciz, () => kutu.replaceChildren(el('small', {}, 'fiyat okunamadı')));
  return kutu;
}

// ---- Sürükle-bırak: bir satırın eşyası başka satıra bırakılınca iki yuva yer değiştirir (taslak; "Değişiklikleri kaydet" yazar) ----
let suruklenen: { liste: string; i: number } | null = null;
/** tutamac = sürüklenen eşya (ya da grup başlığı), hucre = bırakılan yer; yalnız aynı listenin satırları arasında. */
function yuvaSurukle(tutamac: HTMLElement, hucre: HTMLElement, liste: string, i: number, takas: (kaynak: number) => void, yenile: () => void = detayCiz): void {
  tutamac.draggable = true; tutamac.classList.add('surukle');
  tutamac.ondragstart = (o) => { suruklenen = { liste, i }; o.dataTransfer!.setData('text/plain', ''); o.dataTransfer!.effectAllowed = 'move'; ipucuGizle(); }; // setData: Firefox onsuz sürüklemez
  tutamac.ondragend = () => { suruklenen = null; };
  const uygun = () => suruklenen?.liste === liste && suruklenen.i !== i;
  hucre.ondragover = (o) => { if (!uygun()) return; o.preventDefault(); hucre.classList.add('birakilacak'); };
  hucre.ondragleave = (o) => { if (!hucre.contains(o.relatedTarget as Node | null)) hucre.classList.remove('birakilacak'); };
  hucre.ondrop = (o) => { if (!uygun()) return; o.preventDefault(); const kaynak = suruklenen!.i; suruklenen = null; takas(kaynak); yenile(); };
}

/** Yüzde kutusu: geçerliyse degistir(oran) çağrılır, değilse kırmızı olur ve kaydetme kapanır. */
function yuzdeKutusu(oran: number, degistir: (oran: number) => void): HTMLInputElement {
  const k = el('input', { className: 'kisa', value: yuzdeYaz(oran), inputMode: 'decimal' });
  k.oninput = () => { const v = yuzdeOku(k.value); k.classList.toggle('hatali', v === null); if (v !== null) degistir(v); dugmeDurumu(); };
  return k;
}
function dugmeDurumu(): void {
  const d = document.getElementById('dususKaydet') as HTMLButtonElement | null;
  if (d) d.disabled = !dususDegisti() || !!document.querySelector('#detay input.hatali');
  baslikGuncelle();
}

// ---- Seçili canavar ----
function detayCiz(): void {
  const d = detay;
  if (!d) return; // grup penceresi canavar seçilmeden de açılır
  ipucuGizle();
  for (const [no, f] of Object.entries(d.fiyatlar)) { esyaFiyatiAyarla(Number(no), f.alis); esyaSatisAyarla(Number(no), f.kural === 'npc' ? f.satis : null); }
  // Listeden çıkan eşyanın fiyat taslağı da bırakılır: "kaydet" ekranda olmayan bir şeyi yazmasın.
  const sayfada = new Set(yuvalar.map((y) => y.no));
  for (const taslak of Object.values(fiyatTaslak)) for (const no of taslak.keys()) if (!sayfada.has(no)) taslak.delete(no);
  const aile = aileBolumu();
  bul('detay').replaceChildren(el('div', { className: 'sayfa' },
    el('div', { className: 'ust' }, onizleme.kap, el('div', {},
      el('h2', {}, d.ad, ' ', el('small', {}, `#${d.sid} · seviye ${d.seviye}`)),
      el('div', { id: 'dogusYeri', title: yeri(d.sid) === 'sahada yok' ? SAHADA_YOK_NOTU : '' }, yeri(d.sid)),
      el('div', { className: 'dugmeler' }, el('button', { onclick: () => kopyalaPenceresi() }, 'copy drops')))),
    mesaj ? el('div', { className: 'kutu tamam' }, mesaj) : null,
    d.paylasan.length ? el('div', { className: 'kutu' }, `⚠ Ortak liste, hepsi değişir: ${d.paylasan.map((p) => `${p.ad} #${p.sid}`).join(', ')}`) : null,
    d.satir > 1 ? el('div', { className: 'kutu' }, `⚠ Bu listeden ${d.satir} satır var; kaydedince hepsi aynı olur.`) : null,
    d.gorunumEksik.length ? el('div', { className: 'kutu' }, `⚠ ${d.gorunumEksik.length} yükseltmeli eşyanın oyun görünümü eksik. `, el('button', { onclick: (o) => void gorunumYenile(o.target as HTMLButtonElement) }, 'Görünümleri yenile (1-2 dk)')) : null,
    dususBolumu(), aile?.kutu));
  onizleme.kartlariAyarla(aile?.kareler ?? []);
  const serit = document.querySelector<HTMLElement>('.aile'), secili = serit?.querySelector<HTMLElement>('.secili');
  if (serit && secili) serit.scrollTop = Math.max(0, secili.offsetTop - 8);
  void onizleme.goster(d.model, d.bolge);
  dugmeDurumu();
}

/** Aynı modeli paylaşan canavarlar (K_MONSTER.sPid); kartlar büyük önizlemenin canlı karesini gösterir. */
function aileBolumu(): { kutu: HTMLElement; kareler: HTMLCanvasElement[] } | null {
  const d = detay!;
  const hepsi = canavarlar.filter((c) => d.model && c.model === d.model);
  if (hepsi.length < 2) return null;
  const uyeler = hepsi.filter(slotta).sort((a, b) => a.seviye - b.seviye || a.sid - b.sid);
  if (!uyeler.some((c) => c.sid !== d.sid)) return null;
  const adaslar = uyeler.filter((c) => c.ad === d.ad && c.sid !== d.sid).map((c) => c.sid);
  const kareler: HTMLCanvasElement[] = [];
  const kartlar = uyeler.map((c) => {
    const kare = el('canvas', { width: 192, height: 192 });
    kareler.push(kare);
    const yer = yerYaz(c.saha);
    return el('button', { className: `kart${c.sid === d.sid ? ' secili' : ''}`, title: `${c.ad} #${c.sid} · ${yer}`, onclick: () => { if (c.sid !== d.sid) void sec(c.sid); } },
      kare, el('span', {}, c.ad), el('small', {}, `#${c.sid} · sv ${c.seviye}`), el('small', { className: 'yer' }, yer));
  });
  return { kutu: el('div', {},
    el('h3', {}, `family (${uyeler.length})`),
    adaslar.length && d.yuvalar ? el('div', { className: 'dugmeler' }, el('button', { id: 'adaslaraKopyala', onclick: () => kopyalaPenceresi(new Set(adaslar)) }, `Aynı adlılara kopyala (${adaslar.length})`)) : null,
    el('div', { className: 'aile' }, ...kartlar)), kareler };
}

// ---- "Tek seferde birini ver": veritabanında tek grup yuvası, sayfada eşya eşya satır (birini: true) ----
const biriniGrubuMu = (no: number) => !!no && no < GRUP_SINIRI && !!grupAdlari[no]?.startsWith(BIRINI_AD) && !!gruplar[no]?.length;
/** Fazla boş satırları sondan atar (12'ye kadar). */
function onIkiyeIndir(l: Yuva[]): Yuva[] {
  for (let i = l.length - 1; l.length > YUVA && i >= 0; i--) if (!l[i].no) l.splice(i, 1);
  return l;
}
/** Veritabanındaki yuvalar → sayfadaki satırlar (ilk "Birini ver" grubu açılır; açılınca 12 satırı geçebilir). */
function yuvalariKur(db: Yuva[] | null): void {
  const l: Yuva[] = structuredClone(db ?? bosYuvalar()), i = l.findIndex((y) => biriniGrubuMu(y.no));
  if (i >= 0) {
    const { no, oran } = l[i], icerik = gruplar[no];
    l.splice(i, 1, ...sayimlar(icerik).map(([n, adet]) => ({ no: n, oran: Math.round((oran * adet) / icerik.length), birini: true })));
  }
  temel = onIkiyeIndir(l); yuvalar = structuredClone(temel);
}
/** İşaretli eşyaların oranı (aynı eşya iki satırdaysa toplanır). */
function isaretliler(satirlar: Yuva[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const y of satirlar) if (y.birini && y.no) m.set(y.no, (m.get(y.no) ?? 0) + y.oran);
  return m;
}
/** Veritabanında kaç yuva tutar: işaretliler (en az iki eşyaysa) tek yuva. */
function yuvaSayisi(): number {
  const dolu = yuvalar.filter((y) => y.no);
  return isaretliler(yuvalar).size < 2 ? dolu.length : dolu.filter((y) => !y.birini).length + 1;
}
function satirEkle(no: number, oran: number): void {
  const i = yuvalar.findIndex((y) => !y.no);
  if (i >= 0) yuvalar[i] = { no, oran }; else yuvalar.push({ no, oran });
}
/** İşaretlilerin grup yuvası: değişmediyse eldeki; aynı içerikli "Birini ver" grubu varsa o; yoksa yeni grup (mevcut grup-kaydet yolu). */
async function biriniGrubu(m: Map<number, number>): Promise<Yuva> {
  if ([...m.values()].some((r) => !r)) throw new Error('“Tek seferde birini ver” satırlarının yüzdesi 0 olamaz.');
  const anahtar = (x: Map<number, number>) => JSON.stringify([...x].sort((a, b) => a[0] - b[0]));
  const eski = detay!.yuvalar?.find((y) => biriniGrubuMu(y.no));
  if (eski && anahtar(isaretliler(temel)) === anahtar(m)) return { ...eski };
  const { oran, adetler } = birlestirme([...m.values()], GRUP_ESYA);
  const icerik = [...m.keys()].flatMap((no, i) => Array<number>(adetler[i]).fill(no));
  const ad = `${BIRINI_AD}${[...m.keys()].map(esyaAdi).join(', ')}`.slice(0, 60).trim();
  return { no: await grupBulYaDaAc(BIRINI_AD, ad, icerik), oran };
}
const ayniIcerik = (a: number[], b: number[]) => String([...a].sort((x, y) => x - y)) === String([...b].sort((x, y) => x - y));
/** Aynı başlangıçlı adı ve aynı içeriği olan grup varsa o; yoksa yenisi açılır (mevcut grup-kaydet yolu). */
async function grupBulYaDaAc(onek: string, ad: string, icerik: number[]): Promise<number> {
  for (const g of await istek<{ no: number; ad: string; adet: number }[]>('gruplar')) {
    if (!g.ad.startsWith(onek) || g.adet !== icerik.length) continue;
    const c = await istek<GrupBilgisi>(`grup?no=${g.no}`);
    if (!ayniIcerik(c.icerik, icerik)) continue;
    gruplar[g.no] = c.icerik; grupAdlari[g.no] = g.ad;
    return g.no;
  }
  const { no } = await istek<{ no: number }>('grup-kaydet', { no: 0, onceki: null, yeni: { ad, icerik } });
  gruplar[no] = icerik; grupAdlari[no] = ad;
  return no;
}
/** Sayfadaki satırlar → veritabanına yazılacak 12 yuva. */
async function dbYuvalari(satirlar: Yuva[]): Promise<Yuva[]> {
  for (const y of satirlar) if (y.no < 0) y.no = await grupBulYaDaAc(`Ayrık ${asilGrup(y.no)}:`, grupAdlari[y.no], gruplar[y.no]);
  const m = isaretliler(satirlar), grup = m.size < 2 ? null : await biriniGrubu(m);
  const l: Yuva[] = [];
  let kondu = false;
  for (const y of satirlar) {
    if (!y.birini || !grup) l.push({ no: y.no, oran: y.oran });
    else if (!kondu) { l.push({ no: grup.no, oran: grup.oran }); kondu = true; }
  }
  while (l.length < YUVA) l.push({ no: 0, oran: 0 });
  return onIkiyeIndir(l);
}
function biriniDegistir(i: number): void {
  const y = yuvalar[i];
  if (y.birini) {
    delete y.birini;
    if (yuvaSayisi() > YUVA) { y.birini = true; return alert(`Ayrılınca ${YUVA} yuvayı geçer: önce bir satır silin.`); }
  } else y.birini = true;
  detayCiz();
}
const biriniDugmesi = (acik: boolean, title: string, onclick: () => void, disabled = false) =>
  el('button', { className: `birini${acik ? ' secili' : ''}`, disabled, ariaPressed: String(acik), title, onclick }, acik ? '✓ Tek seferde birini ver' : 'Tek seferde birini ver');
function isaretDugmesi(i: number): HTMLElement {
  const y = yuvalar[i], ok = okMu(y.no), k = y.birini ? -1 : ayrildigiYuva(y.no);
  return el('div', { className: 'dugmeler' }, k >= 0 ? biriniDugmesi(false, `Gruptan ayrıldı: basınca “${grupAdi(yuvalar[k].no)}” grubuna geri döner`, () => esyayiKat(k, i))
    : biriniDugmesi(!!y.birini, ok ? 'Ok tek satırda 20’li, grupta 1’li düşer: birleştirilemez' : 'İşaretlenen eşyalardan bir kesimde en çok biri düşer', () => biriniDegistir(i), ok));
}

// ---- Grupta "Tek seferde birini ver" ----
// Açık (grubun olağan hâli): grup bir kez atılır, içinden biri düşer. Kapatılan eşya canavarın listesinde kendi satırına çıkar; kalanlar
// bu canavara özel bir kopya grupta toplanır (asıl grup ve onu kullanan öbür canavarlar değişmez). Eşyaların düşme oranı korunur.
// Henüz yazılmamış kopyanın numarası eksidir; "Kaydet" gerçek numarayı verir (dbYuvalari).
let geciciNo = 0;
/** Grubun tamamı ayrı satırlara açıldıysa geri toplayabilmek için (kaydedilene ya da canavar değişene kadar). */
let acilanlar: { no: number; satirlar: Yuva[] }[] = [];
const asilGrup = (no: number) => Number(AYRIK.exec(grupAdlari[no] ?? '')?.[1] ?? no);
const grupAdi = (no: number) => (grupAdlari[no] ?? '').replace(AYRIK, '');
/** eski grubun yerine geçecek yeni kopya (henüz yazılmadı). */
function geciciGrup(eski: number, icerik: number[]): number {
  const no = --geciciNo;
  gruplar[no] = icerik; grupAdlari[no] = ayrikAdi(asilGrup(eski), grupAdi(eski));
  return no;
}
/** Satırdaki eşya hangi grup yuvasından ayrılmış? (yoksa -1) */
const ayrildigiYuva = (esya: number) => yuvalar.findIndex((y) => y.no && y.no < GRUP_SINIRI && asilGrup(y.no) !== y.no && !!gruplar[asilGrup(y.no)]?.includes(esya) && !grupIcerigi(y.no).includes(esya));
const OK_UYARISI = 'Ok ayrı satırda 20’li düşer (grupta 1’li). Devam edilsin mi?';

/** Grup bölünebilir mi (kaydedilmemiş içerik değişikliği ve rastgele eşya tablosu engel). */
async function bolunebilir(no: number): Promise<boolean> {
  if (no < 0) return true;
  try {
    if (!(await istek<GrupBilgisi>(`grup?no=${no}`)).salt) return true;
    alert('Bu grup rastgele eşya tablosundan okunuyor; bölünemez.');
  } catch (e) { hataGoster(e); }
  return false;
}
async function esyayiAyir(i: number, esya: number): Promise<void> {
  const y = yuvalar[i];
  if (!(await bolunebilir(y.no)) || yuvalar[i] !== y) return;
  const icerik = grupIcerigi(y.no), kalan = icerik.filter((n) => n !== esya);
  if (okMu(esya) && !confirm(OK_UYARISI)) return;
  if (!kalan.length) { y.no = esya; return detayCiz(); }
  if (yuvaSayisi() >= YUVA) return alert(`Ayrılınca ${YUVA} yuvayı geçer: önce bir satır silin.`);
  const pay = paylastir(y.oran, [kalan.length, icerik.length - kalan.length]);
  if (!pay) return alert('Grubun yüzdesi bölünemeyecek kadar küçük.');
  y.no = geciciGrup(y.no, kalan); y.oran = pay[0];
  satirEkle(esya, pay[1]);
  detayCiz();
}
/** Ayrılan eşyayı (satır j) grubuna (yuva k) geri koyar; içerik asıl grupla aynı olunca asıl gruba dönülür. */
function esyayiKat(k: number, j: number): void {
  const g = yuvalar[k], esya = yuvalar[j].no, asil = asilGrup(g.no);
  const icerik = [...grupIcerigi(g.no), ...gruplar[asil].filter((n) => n === esya)];
  g.no = ayniIcerik(icerik, gruplar[asil]) ? asil : geciciGrup(g.no, icerik);
  g.oran = Math.min(10000, g.oran + yuvalar[j].oran);
  yuvalar[j] = { no: 0, oran: 0 };
  detayCiz();
}
async function grubuDagit(i: number): Promise<void> {
  const y = yuvalar[i];
  if (!(await bolunebilir(y.no)) || yuvalar[i] !== y) return;
  const s = sayimlar(grupIcerigi(y.no));
  if (!s.length) return;
  const gereken = yuvaSayisi() - 1 + s.length;
  if (gereken > YUVA) return alert(`Bu grupta ${s.length} farklı eşya var: ayrı satırlara açılınca ${gereken} yuva gerekir, en çok ${YUVA} olabilir. Grubu açıp eşyaları tek tek ayırabilirsiniz.`);
  const oranlar = paylastir(y.oran, s.map(([, adet]) => adet));
  if (!oranlar) return alert('Grubun yüzdesi bölünemeyecek kadar küçük.');
  if (s.some(([n]) => okMu(n)) && !confirm(OK_UYARISI)) return;
  const satirlar: Yuva[] = s.map(([n], k) => ({ no: n, oran: oranlar[k] }));
  acilanlar.push({ no: y.no, satirlar });
  yuvalar.splice(i, 1, ...satirlar);
  onIkiyeIndir(yuvalar);
  detayCiz();
}
function grubuTopla(a: (typeof acilanlar)[number]): void {
  const acilan = (y: Yuva) => a.satirlar.includes(y), yer = yuvalar.findIndex(acilan);
  const oran = Math.min(10000, yuvalar.filter(acilan).reduce((t, y) => t + y.oran, 0));
  yuvalar = yuvalar.filter((y, j) => j === yer || !acilan(y));
  yuvalar[yer] = { no: a.no, oran };
  while (yuvalar.length < YUVA) yuvalar.push({ no: 0, oran: 0 });
  acilanlar = acilanlar.filter((x) => x !== a);
  detayCiz();
}
/** İşaretlilerin birleşmiş hâli: her eşyanın payı ve toplam. */
function biriniOzeti(kutu: HTMLElement): void {
  const m = isaretliler(yuvalar), nolar = [...m.keys()];
  kutu.hidden = !m.size;
  if (m.size < 2) return kutu.replaceChildren('En az iki eşya işaretleyin.');
  if ([...m.values()].some((r) => !r)) return kutu.replaceChildren('İşaretli satırların yüzdesi 0 olamaz.');
  const { oran, paylar } = birlestirme([...m.values()], GRUP_ESYA), yaz = (r: number) => `%${yuzdeYaz(r)}`;
  const farkli = nolar.flatMap((no, i) => (paylar[i] !== m.get(no) ? [`${esyaAdi(no)} ${yaz(m.get(no)!)} yerine ${yaz(paylar[i])}`] : []));
  const asti = [...m.values()].reduce((a, b) => a + b, 0) > 10000;
  kutu.replaceChildren(el('div', {}, el('strong', {}, 'Birini ver: '), `${nolar.map((no, i) => `${esyaAdi(no)} ${yaz(paylar[i])}`).join(', ')} → toplam ${yaz(oran)}`),
    ...(farkli.length ? [el('div', { className: 'uyari' }, `⚠ Değişecek (${asti ? 'toplam %100’ü geçemez' : `en çok ${GRUP_ESYA} pay`}): ${farkli.join(', ')}`)] : []));
}

/** Tablodaki "Ortalama" sütunu: başlıktaki sözcük hücrede yinelenmez. */
const kacKesim = (oran: number) => ortalama(oran).replace(/^ortalama /, '');

function dususBolumu(): HTMLElement {
  const dolu = yuvalar.map((y, i) => ({ y, i })).filter(({ y }) => y.no), sayi = yuvaSayisi();
  const ekle = (no: number, oran = 100) => { satirEkle(no, oran); detayCiz(); };
  const ozet = el('div', { className: 'kutu birini-ozeti' });
  biriniOzeti(ozet);
  return el('div', {},
    ozet,
    ...acilanlar.filter((a) => a.satirlar.some((y) => yuvalar.includes(y))).map((a) => el('div', { className: 'kutu acilan-grup' },
      `${grupAdi(a.no) || `Eşya grubu ${a.no}`} ayrı satırlara açıldı `,
      biriniDugmesi(false, 'Basınca satırlar yeniden tek grup olur', () => grubuTopla(a)))),
    el('table', { id: 'dususTablosu' }, el('tr', {}, el('th', {}, `Eşya · ${sayi}/${YUVA}`), el('th', {}, 'Yüzde'), el('th', {}, 'Alış / satış'), el('th', {}, 'Ortalama'), el('th', {})),
      ...dolu.map(({ y, i }) => {
        const grup = y.no < GRUP_SINIRI, ort = el('td', { className: 'kucuk' }, kacKesim(y.oran));
        const kutu = grup ? grupKutusu(i) : esyaKutusu(y.no), hucre = el('td', {}, kutu, grup ? null : isaretDugmesi(i));
        yuvaSurukle(kutu, hucre, 'normal', i, (k) => { [yuvalar[k], yuvalar[i]] = [yuvalar[i], yuvalar[k]]; });
        return el('tr', { className: y.birini ? 'birini' : '' }, hucre,
          el('td', { className: 'tek' }, '% ', yuzdeKutusu(y.oran, (v) => { yuvalar[i].oran = v; ort.textContent = kacKesim(v); biriniOzeti(ozet); })),
          el('td', {}, grup ? null : fiyatHucresi(y.no)), ort,
          el('td', {}, el('button', { onclick: () => { yuvalar[i] = { no: 0, oran: 0 }; detayCiz(); } }, 'Sil')));
      })),
    el('div', { className: 'dugmeler' },
      el('button', { disabled: sayi >= YUVA, onclick: () => esyaPenceresi((e) => { bilinen[e.no] = e; ekle(e.no); }) }, '+ Eşya ekle'),
      el('button', { disabled: sayi >= YUVA, onclick: () => void grupPenceresi(ekle) }, '+ Grup ekle'),
      el('button', { onclick: yeniGrupPenceresi }, '+ Eşya grubu ekle'),
      el('button', { id: 'dususKaydet', className: 'ana', onclick: () => void kaydet(true) }, 'Kaydet'),
      el('button', { disabled: !dususDegisti(), onclick: () => { yuvalar = structuredClone(temel); detayCiz(); } }, 'Vazgeç')));
}

/** İstenenleri sırayla yazar, canavarı veritabanından yeniden okur; yazılmayan taslak korunur. Hata olursa durur (hiçbir şey yazılmadıysa sayfaya dokunulmaz). */
async function kaydet(dususYaz: boolean, fiyatlar: FiyatTaslagi[] = []): Promise<void> {
  const d = detay!, yer = sayfaYeri();
  let yuvaTaslagi = dususDegisti() ? structuredClone(yuvalar) : null;
  const eskiBilinen = bilinen, eskiGruplar = gruplar, eskiAdlar = grupAdlari;
  const notlar = new Set<string>(), yazilanFiyatlar: string[] = [];
  try {
    if (dususYaz) { await istek('dusus', { sid: d.sid, onceki: d.yuvalar, yeni: await dbYuvalari(yuvaTaslagi!) }); yuvaTaslagi = null; notlar.add(UYGULA); }
    for (const [alan, no, yazi] of fiyatlar) {
      const r = await fiyatYolla(yer, alan, no, Number(yazi));
      yazilanFiyatlar.push(r.ad); if (r.uyari) notlar.add(r.uyari);
    }
  } catch (e) {
    hataGoster(e);
    if (!notlar.size && !yazilanFiyatlar.length) return;
  }
  if (yazilanFiyatlar.length) notlar.add(`${yazilanFiyatlar.join(', ')} kaydedildi. ${FIYAT_UYGULA}`);
  mesaj = [...notlar].join(' ');
  await sec(d.sid, true);
  if (yuvaTaslagi) yuvalar = yuvaTaslagi;
  bilinen = { ...eskiBilinen, ...bilinen }; gruplar = { ...eskiGruplar, ...gruplar }; grupAdlari = { ...eskiAdlar, ...grupAdlari }; detayCiz();
}

/** Başlıktaki düğme: bekleyen her şey. Hatalı alan varsa hiçbiri yazılmaz; genel fiyat değişikliği ayrıca onaylatılır. */
async function hepsiniKaydet(): Promise<void> {
  const yer = sayfaYeri(), fiyatlar = taslakListesi(yer);
  if (document.querySelector('#detay input.hatali') || fiyatlar.some(([alan, , yazi]) => !fiyatGecerli(yazi, alan)))
    return alert('Önce kırmızı alanları düzeltin. Hiçbir şey kaydedilmedi.');
  if (fiyatlar.length && !confirm(fiyatOnayMetni(yer, fiyatlar))) return;
  await kaydet(dususDegisti(), fiyatlar);
}

async function gorunumYenile(dugme: HTMLButtonElement): Promise<void> {
  dugme.disabled = true; dugme.textContent = 'Yenileniyor, bekleyin…';
  try { await istek('gorunum-yenile', {}); mesaj = 'Eşya görünümleri yenilendi. Açık oyun sayfasını F5 ile yenileyin.'; } catch (e) { hataGoster(e); }
  if (dususDegisti()) detayCiz(); else await sec(detay!.sid, true);
}

const icGrup = (ad: string) => ad.startsWith(BIRINI_AD) || AYRIK.test(ad);

// ---- Pencereler ----
/** Ortak eşya araması; sonuçların adları bu sayfada saklanır. */
const aramaAlani = (secildi: (e: Esya) => void) => ortakArama<Esya>((sorgu) => istek(`esya-ara?${sorgu}`), (e) => { bilinen[e.no] ??= e; }, secildi);

function esyaPenceresi(secildi: (e: Esya) => void): void {
  const a = aramaAlani((e) => { pencere.close(); secildi(e); });
  pencereAc('Eşya seç', ...a.kutular);
  a.odak();
}

async function grupPenceresi(secildi: (no: number, oran?: number) => void): Promise<void> {
  let liste: { no: number; ad: string; adet: number; ornek: string }[];
  try { liste = await istek('gruplar'); } catch (e) { return hataGoster(e); }
  const sec = async (no: number, oran?: number) => {
    try { // satır içeriğiyle çizilsin
      const c = await istek<GrupBilgisi>(`grup?no=${no}`);
      gruplar[no] = c.icerik; if (c.ad) grupAdlari[no] = c.ad; Object.assign(bilinen, c.esyalar); pencere.close(); secildi(no, oran);
    } catch (e) { hataGoster(e); }
  };
  const duzenle = (no: number) => el('button', { onclick: (o) => { o.stopPropagation(); void grupDuzenle(no); } }, 'Düzenle');
  // Bizim adlandırdığımız gruplar üstte: yüzdesi yazılıp canavara eklenir.
  const ozel = liste.filter((g) => g.ad && !icGrup(g.ad)).map((g) => {
    let oran = 100;
    const yuzde = yuzdeKutusu(oran, (v) => { oran = v; });
    const engel = !g.adet ? 'Boş grup' : yuvalar.some((y) => y.no === g.no) ? 'Listede var' : '';
    return el('div', { className: 'grup-satiri ozel-ekle' },
      el('div', { className: 'ad' }, el('strong', {}, g.ad), ' ', el('small', {}, `Grup ${g.no} · ${g.adet} girdi${g.ornek ? ` · ${g.ornek}` : ''}`)),
      el('span', { className: 'dugmeler' }, el('label', {}, '% ', yuzde),
        el('button', { className: 'ana', disabled: !!engel, onclick: () => { if (!yuzde.classList.contains('hatali')) void sec(g.no, oran); } }, engel || 'Ekle'),
        duzenle(g.no)));
  });
  const ara = el('input', { placeholder: 'Grup adı, numarası ya da içindeki eşya', size: 36 });
  const sonuc = el('div', { className: 'sonuclar' });
  const ciz = () => {
    const q = ara.value.trim().toLocaleLowerCase('tr');
    sonuc.replaceChildren(...liste.filter((g) => !q || String(g.no).startsWith(q) || g.ad.toLocaleLowerCase('tr').includes(q) || g.ornek.toLowerCase().includes(q)).map((g) =>
      el('div', { className: 'satir', onclick: () => void sec(g.no) }, `Grup ${g.no}${g.ad ? ` · ${g.ad}` : ''} `, el('small', {}, `${g.adet} girdi · ${g.ornek}`), ' ', duzenle(g.no))));
  };
  ara.oninput = ciz; ciz();
  pencereAc('Eşya grubu seç',
    el('div', {}, el('strong', {}, 'Özel eşya gruplarım'), ozel.length ? null : el('small', {}, ' yok')),
    el('div', { className: 'sonuclar ozel-liste' }, ...ozel),
    el('div', {}, el('strong', {}, 'Bütün gruplar'), ' ', ara), sonuc);
}

// ---- Eşya grupları: yeni grup ve içerik düzenleme ----
function yeniGrupPenceresi(): void {
  const ad = el('input', { placeholder: 'Grubun adı (ör. Seviye 30 silahları)', size: 40, maxLength: 60 });
  const olustur = async () => {
    if (!ad.value.trim()) return ad.focus();
    try {
      const c = await istek<{ no: number }>('grup-kaydet', { no: 0, onceki: null, yeni: { ad: ad.value, icerik: [] } });
      await grupDuzenle(c.no);
    } catch (e) { hataGoster(e); }
  };
  ad.onkeydown = (o) => { if (o.key === 'Enter') void olustur(); };
  pencereAc('Yeni eşya grubu', el('div', { className: 'dugmeler' }, ad, el('button', { className: 'ana', onclick: () => void olustur() }, 'Grubu oluştur')));
  ad.focus();
}

/** Başlıktaki düğme: yalnız bizim adlandırdığımız gruplar. Satıra tıklayınca grup açılır (ad da orada değiştirilir). */
async function ozelGrupPenceresi(): Promise<void> {
  let liste: { no: number; ad: string; adet: number; kullanan: GrupBilgisi['kullanan'] }[];
  try { liste = await istek('ozel-gruplar'); } catch (e) { return hataGoster(e); }
  liste = liste.filter((g) => !icGrup(g.ad)); // "Birini ver" ve ayırma kopyaları canavar sayfasından yönetilir
  const canavarAdi = (c: { sid: number; ad: string }) => `${c.ad} #${c.sid}`;
  pencereAc('Özel eşya grupları', el('div', { className: 'sonuclar' }, ...(liste.length ? liste.map((g) =>
    el('div', { className: 'satir ozel-grup', tabIndex: 0, title: g.kullanan.map(canavarAdi).join(', '), onclick: () => void grupDuzenle(g.no), onkeydown: (o) => { if (o.key === 'Enter') void grupDuzenle(g.no); } },
      el('div', {}, el('strong', {}, g.ad), ' ', el('small', {}, `Grup ${g.no} · ${g.adet} eşya`)),
      el('small', {}, g.kullanan.length ? `${g.kullanan.length} canavarda` : 'kullanılmıyor'))) : [el('small', {}, 'Henüz adlandırılmış grup yok.')])),
    el('div', { className: 'dugmeler' }, el('button', { onclick: yeniGrupPenceresi }, '+ Yeni eşya grubu')));
}

/** Grubun adını ve içindeki eşyaları düzenleme penceresi. Kayıt grubun kendisini değiştirir (kullanan bütün canavarlar etkilenir). */
async function grupDuzenle(no: number): Promise<void> {
  let g: GrupBilgisi;
  try { g = await istek<GrupBilgisi>(`grup?no=${no}`); } catch (e) { return hataGoster(e); }
  Object.assign(bilinen, g.esyalar);
  let onceki = { ad: g.ad, icerik: g.icerik }, icerik = [...g.icerik], bilgi = '';
  // Hesabın yapıldığı canavar: açık canavar grubu kullanıyorsa o, değilse ilk kullanan. taslak = o canavarın yuvaları (yalnız grubun oranı yazılır).
  let hedef: Detay | null = null, taslak: Yuva[] = [];
  const grupOrani = () => taslak.reduce((t, y) => t + (y.no === no ? y.oran : 0), 0);
  const oranDegisti = () => !!hedef && JSON.stringify(taslak) !== JSON.stringify(hedef.yuvalar);
  const hedefOku = async (sid: number) => { hedef = await istek<Detay>(`canavar?sid=${sid}`); taslak = structuredClone(hedef.yuvalar ?? []); };
  // Fiyatlar pencereye ait: sayfadaki taslaklara karışmaz. Rastgele tablodan okunan (binlerce eşyalı) grupta fiyat gösterilmez.
  const yer: FiyatYeri = { d: { sid: 0, fiyatlar: {} }, taslak: { alis: new Map(), satis: new Map() }, ad: esyaAdi, yazildi: baslikGuncelle, bitti: (m) => void fiyatSonrasi(m) };
  const fiyatCek = async () => {
    const eksik = g.salt ? [] : [...new Set(icerik)].filter((n) => !yer.d.fiyatlar[n]);
    if (eksik.length) Object.assign(yer.d.fiyatlar, await istek<Record<number, Fiyat>>(`fiyatlar?nolar=${eksik.join(',')}`));
  };
  const fiyatSonrasi = async (m: string) => {
    bilgi = m;
    try { await fiyatCek(); } catch (e) { hataGoster(e); }
    for (const [n, f] of Object.entries(yer.d.fiyatlar)) { esyaFiyatiAyarla(Number(n), f.alis); esyaSatisAyarla(Number(n), f.kural === 'npc' ? f.satis : null); if (detay?.fiyatlar[Number(n)]) detay.fiyatlar[Number(n)] = f; }
    detayCiz(); ciz();
  };
  const ilk = g.kullanan.find((c) => c.sid === detay?.sid) ?? g.kullanan[0];
  try { await Promise.all([fiyatCek(), ilk ? hedefOku(ilk.sid) : null]); } catch (e) { return hataGoster(e); }
  const ad = el('input', { value: g.ad, placeholder: 'Grubun adı', size: 40, maxLength: 60, disabled: g.salt });
  const liste = el('div', { className: 'sonuclar grup-icerik' }), alt = el('div', { className: 'dugmeler' });
  const kirliMi = () => JSON.stringify({ ad: ad.value.trim(), icerik }) !== JSON.stringify(onceki);
  const dususteMi = () => yuvalar.some((y) => y.no === no);
  const oranKutusu = el('div', { className: 'grup-oran' });
  const oranKaydet = async () => {
    const h = hedef!;
    if (oranKutusu.querySelector('input.hatali')) return alert('Önce kırmızı yüzde alanını düzeltin.');
    try {
      await istek('dusus', { sid: h.sid, onceki: h.yuvalar, yeni: taslak });
      h.yuvalar = structuredClone(taslak);
      if (detay?.sIndex === h.sIndex) { detay.yuvalar = structuredClone(taslak); yuvalariKur(detay.yuvalar); detayCiz(); }
      bilgi = UYGULA; ciz();
    } catch (e) { hataGoster(e); }
  };
  const oranCiz = () => {
    if (!hedef) return oranKutusu.replaceChildren();
    const h = hedef, kilitli = detay?.sIndex === h.sIndex && dususDegisti(); // sIndex: drop listesi ortak olabilir
    const secim = el('select', { className: 'hedef' }, ...g.kullanan.map((c) => el('option', { value: String(c.sid), selected: c.sid === h.sid }, `${c.ad} #${c.sid}`)));
    secim.onchange = () => {
      if (oranDegisti() && !confirm('Yazdığınız yüzde kaydedilmedi. Yine de canavar değiştirilsin mi?')) { secim.value = String(h.sid); return; }
      void hedefOku(Number(secim.value)).then(ciz, hataGoster);
    };
    const dugme = el('button', { id: 'oranKaydet', className: 'ana', onclick: () => void oranKaydet() }, 'Yüzdeyi kaydet');
    const guncelle = () => { dugme.disabled = kilitli || !oranDegisti(); dususKutulari(liste, grupOrani()); };
    oranKutusu.replaceChildren(el('div', { className: 'dugmeler' }, secim, '%',
      ...taslak.flatMap((y, i) => (y.no === no ? [yuzdeKutusu(y.oran, (v) => { taslak[i].oran = v; guncelle(); })] : [])), dugme,
      h.paylasan.length ? el('span', { className: 'uyari', title: h.paylasan.map((p) => `${p.ad} #${p.sid}`).join(', ') }, '⚠ ortak drop listesi') : null,
      kilitli ? el('span', { className: 'uyari' }, '⚠ sayfada kaydedilmemiş drop değişikliği var') : null));
    for (const k of oranKutusu.querySelectorAll('input')) k.disabled = kilitli;
    guncelle();
  };
  /** Eşyanın girdi sayısını (payını) yazar; listedeki yeri korunur. */
  const payYaz = (n: number, adet: number) => { const i = icerik.indexOf(n); icerik = icerik.filter((x) => x !== n); icerik.splice(i, 0, ...Array<number>(adet).fill(n)); bilgi = ''; ciz(); };
  const ciz = () => {
    ipucuGizle();
    const satirlar = sayimlar(icerik), yuvaNo = g.salt ? -1 : yuvalar.findIndex((y) => y.no === no);
    liste.replaceChildren(...(satirlar.length ? satirlar.map(([n, adet], i) => {
      const kutu = esyaKutusu(n);
      const azami = GRUP_ESYA - (icerik.length - adet);
      const pay = el('input', { className: 'pay', type: 'number', min: '1', max: String(azami), value: String(adet), title: 'Girdi sayısı: çok girdi = gruptan daha sık seçilir' });
      pay.onchange = () => { const v = Number(pay.value); if (Number.isInteger(v) && v >= 1 && v <= azami) payYaz(n, v); else { pay.value = String(adet); alert(`Pay 1 ile ${azami} arasında tam sayı olmalı.`); } };
      const satir = el('div', { className: 'grup-satiri' }, yuvaNo < 0 ? kutu : el('div', {}, kutu, biriniDugmesi(true, `Kapatınca bu eşya ${detay!.ad} listesinde kendi satırına çıkar`, () => {
        if (kirliMi()) return alert('Önce grubu kaydedin.');
        pencere.close(); void esyayiAyir(yuvaNo, n);
      })),
        el('div', { className: 'bilgi-kutulari' }, hedef ? dususKutusu(grupOrani(), adet / icerik.length) : el('span', {}, `gruptan ${yuzdePay(adet, icerik.length)}`)),
        g.salt ? null : fiyatHucresi(n, yer),
        g.salt ? el('small', {}, `${adet} girdi`) : el('span', { className: 'dugmeler' }, el('label', {}, 'Pay ', pay),
          el('button', { disabled: icerik.length >= GRUP_ESYA, title: 'Payını artır', onclick: () => { icerik.splice(icerik.lastIndexOf(n) + 1, 0, n); bilgi = ''; ciz(); } }, '+1'),
          el('button', { disabled: adet < 2, title: 'Payını azalt', onclick: () => { icerik.splice(icerik.lastIndexOf(n), 1); bilgi = ''; ciz(); } }, '−1'),
          el('button', { className: 'tehlike', onclick: () => { icerik = icerik.filter((x) => x !== n); bilgi = ''; ciz(); } }, 'Çıkar')));
      if (!g.salt) yuvaSurukle(kutu, satir, 'grup-penceresi', i, (k) => { icerik = grupTakas(icerik, satirlar[k][0], n); bilgi = ''; }, ciz);
      return satir;
    }) : [el('small', {}, 'Grup boş.')]));
    alt.replaceChildren(...[
      g.salt ? null : el('button', { id: 'grupKaydet', className: 'ana', disabled: !kirliMi(), onclick: () => void kaydetGrup() }, 'Grubu kaydet'),
      detay && !dususteMi() && onceki.icerik.length ? el('button', { disabled: kirliMi() || yuvaSayisi() >= YUVA, onclick: () => { satirEkle(no, 100); pencere.close(); detayCiz(); } }, `${detay!.ad} drop listesine ekle`) : null,
      bilgi ? el('small', {}, bilgi) : null].filter((x): x is HTMLElement => !!x));
    oranCiz();
  };
  const kaydetGrup = async () => {
    if (!icerik.length && onceki.icerik.length && !confirm(`Grup ${BOS_GRUP}`)) return;
    try {
      const yeni = { ad: ad.value.trim(), icerik };
      await istek('grup-kaydet', { no, onceki, yeni });
      onceki = { ad: yeni.ad, icerik: [...icerik] };
      gruplar[no] = [...icerik]; grupAdlari[no] = yeni.ad;
      if (detay && !dususDegisti()) yuvalariKur(detay.yuvalar); // açık canavarın "Birini ver" satırları yeni içeriği göstersin
      bilgi = UYGULA;
      ciz(); detayCiz();
    } catch (e) { hataGoster(e); }
  };
  ad.oninput = () => { bilgi = ''; ciz(); };
  const ekle = aramaAlani((e) => {
    if (icerik.length >= GRUP_ESYA) return alert(`Bir grupta en çok ${GRUP_ESYA} girdi olabilir`);
    bilinen[e.no] = e; icerik = [...icerik, e.no]; bilgi = `${e.ad} eklendi (henüz kaydedilmedi).`; ciz();
    void fiyatCek().then(ciz, hataGoster);
  });
  const uyari = g.salt ? 'Rastgele eşya tablosu: düzenlenemez.' : g.kullanan.length > 1 ? `⚠ ${g.kullanan.length} canavarda ortak` : '';
  pencereAc(`Eşya grubu ${no}`, ...[
    el('div', { className: 'dugmeler' }, ad, uyari ? el('span', { className: 'uyari', title: g.kullanan.map((c) => `${c.ad} #${c.sid}`).join(', ') }, uyari) : null),
    oranKutusu, liste, alt,
    g.salt ? null : el('div', {}, ...ekle.kutular)].filter((x): x is HTMLDivElement => !!x));
  pencere.classList.add('genis');
  ciz();
  pencereKirliAyarla(() => (!g.salt && kirliMi()) || oranDegisti() || yer.taslak.alis.size + yer.taslak.satis.size > 0, 'Gruptaki değişiklikler kaydedilmedi. Yine de kapatılsın mı?');
  if (!g.salt) ekle.odak();
}

// ---- Birden çok canavara kopyalama: seç → özet → onayla ----
// shortcut: hedefler tek tek okunup yazılır (hedef başına ~1 sn); onlarca hedef sık kullanılırsa sunucuda toplu uç yapılır.
function kopyalaPenceresi(secili = new Set<number>()): void {
  if (dususDegisti()) return alert('Önce bu canavardaki değişiklikleri kaydedin ya da vazgeçin.');
  const kaynak = detay!;
  const ad = (sid: number) => canavarlar.find((c) => c.sid === sid)?.ad ?? `#${sid}`;
  const ara = el('input', { placeholder: 'Canavar adı ya da numarası', size: 36 });
  const sahada =el('input', { type: 'checkbox', checked: bul<HTMLInputElement>('sahada').checked });
  const liste = el('div', { className: 'sonuclar secim' }), sayac = el('div', { className: 'kucuk' });
  const ileri = el('button', { className: 'ana', id: 'kopyaIleri' }, 'Seçilenlere kopyala…');
  // Kullanıcı isteği 2026-12-06: boş aramada üstte aynı adlılar, altında DİĞER BÜTÜN canavarlar; arama hepsinde yapılır ("5 ve üzeri" süzgeci yalnız aynı adlı bölümdedir).
  const adaslar = canavarlar.filter((c) => c.sid !== kaynak.sid && adAnahtari(c.ad) === adAnahtari(kaynak.ad));
  const sona = (c: Canavar) => Number(!/^[a-z]/i.test(c.ad)); // adsız ve bozuk adlı kayıtlar listenin sonunda
  const digerleri = canavarlar.filter((c) => c.sid !== kaynak.sid && !adaslar.includes(c)).sort((a, b) => sona(a) - sona(b) || a.ad.localeCompare(b.ad, 'en') || a.seviye - b.seviye || a.sid - b.sid);
  const aranan = () => aramaBicimi(ara.value);
  const hepsiniSec = el('button', { id: 'kopyaHepsi', onclick: () => { for (const c of uygun()) secili.add(c.sid); ciz(); } });
  const uygun = () => {
    const q = aranan();
    return q ? canavarlar.filter((c) => c.sid !== kaynak.sid && eslesir(c, q)) : adaslar.filter((c) => !sahada.checked || slotta(c));
  };
  const durum = () => {
    sayac.textContent = `${secili.size} canavar seçili${secili.size ? `: ${[...secili].slice(0, 6).map((s) => `${ad(s)} #${s}`).join(', ')}${secili.size > 6 ? '…' : ''}` : ''}`;
    ileri.disabled = !secili.size || !kaynak.yuvalar;
  };
  const kopyaSatiri = (c: Canavar) => {
    const kutu = el('input', { type: 'checkbox', checked: secili.has(c.sid), value: String(c.sid) });
    kutu.onchange = () => { if (kutu.checked) secili.add(c.sid); else secili.delete(c.sid); durum(); };
    return el('label', { className: 'satir' }, kutu, `${c.ad} `, el('small', {}, `#${c.sid} · sv ${c.seviye} · ${yerYaz(c.saha)}`));
  };
  const ciz = () => {
    const q = aranan(), l = uygun();
    sahada.disabled = !!q;
    const baslik = q ? (l.length ? `${l.length} sonuç, bütün canavarlarda` : 'Eşleşen canavar yok.')
      : adaslar.length ? `Aynı adlı ${l.length} canavar` : 'Aynı adlı başka canavar yok.';
    liste.replaceChildren(el('small', {}, baslik), ...l.map(kopyaSatiri),
      ...(q ? [] : [el('small', { id: 'kopyaDigerBaslik' }, `Diğerleri (${digerleri.length})`), ...digerleri.map(kopyaSatiri)]));
    // toplu seçim yalnız aynı adlılarda ya da dar bir aramada: yüzlerce canavarın dropu yanlışlıkla ezilmesin
    hepsiniSec.textContent = q ? 'Sonuçların hepsini seç' : 'Aynı adlıların hepsini seç';
    hepsiniSec.disabled = !l.length || l.length > 200;
    hepsiniSec.title = l.length > 200 ? '200’den fazla sonuç: aramayı daraltın' : '';
    durum();
  };
  ara.oninput = ciz; sahada.onchange = ciz;
  ileri.onclick = async () => {
    ileri.disabled = true;
    const hedefler: Detay[] = [];
    try {
      for (const [i, sid] of [...secili].entries()) { ileri.textContent = `Okunuyor ${i + 1}/${secili.size}…`; hedefler.push(await istek<Detay>(`canavar?sid=${sid}`)); }
    } catch (e) { hataGoster(e); ileri.textContent = 'Seçilenlere kopyala…'; return durum(); }
    if (pencere.open) kopyaOzeti(kaynak, hedefler, secili);
  };
  pencereAc(`${kaynak.ad} droplarını kopyala`,
    el('div', { className: 'dugmeler' }, ara, el('label', {}, sahada, ' yalnız 5 ve üzeri doğanlar'),
      hepsiniSec,
      el('button', { onclick: () => { secili.clear(); ciz(); } }, 'Seçimi temizle')),
    liste, sayac,
    el('div', { className: 'dugmeler' }, ileri));
  ciz();
  ara.focus();
}

/** Yazmadan önce: hangi canavara kaç satır, üzerine mi yazılacak. */
function kopyaOzeti(kaynak: Detay, hedefler: Detay[], secili: Set<number>): void {
  const dolu = (y: Yuva[] | null) => (y ?? []).filter((x) => x.no).length;
  const normalNotu = (h: Detay) => (h.sIndex <= 0 ? 'yazılamaz (liste numarası yok)' : h.sIndex === kaynak.sIndex ? 'zaten aynı listeyi kullanıyor'
    : `${dolu(kaynak.yuvalar)} satır; ${dolu(h.yuvalar) ? `mevcut ${dolu(h.yuvalar)} satırın ÜZERİNE` : 'liste boş'}`);
  const onayla = el('button', { className: 'ana', id: 'kopyaOnayla' }, `Onayla: ${hedefler.length} canavara kopyala`);
  const geri = el('button', { onclick: () => kopyalaPenceresi(secili) }, 'Geri');
  let calisiyor = false;
  onayla.onclick = async () => {
    calisiyor = true; onayla.disabled = geri.disabled = true;
    const hatalar: string[] = [];
    for (const [i, h0] of hedefler.entries()) {
      onayla.textContent = `Kopyalanıyor ${i + 1}/${hedefler.length}…`;
      try {
        const h = await istek<Detay>(`canavar?sid=${h0.sid}`); // ortak listeler: önceki hedef bunu değiştirmiş olabilir
        await istek('dusus', { sid: h.sid, onceki: h.yuvalar, yeni: kaynak.yuvalar }); // her yazma geçmişe ayrı satır
      } catch (e) { hatalar.push(`${h0.ad} #${h0.sid}: ${(e as Error).message}`); }
    }
    calisiyor = false; pencere.close();
    mesaj = `${hedefler.length - hatalar.length} canavara kopyalandı. ${UYGULA}`;
    if (hatalar.length) alert(`Kopyalanamayanlar:\n${hatalar.join('\n')}`);
    await sec(kaynak.sid, true);
  };
  pencereAc('Kopyalama özeti', el('div', { className: 'sonuclar' }, el('table', {},
    el('tr', {}, el('th', {}, 'Canavar'), el('th', {}, 'Droplar')),
    ...hedefler.map((h) => el('tr', {},
      el('td', {}, `${h.ad} #${h.sid}`, el('div', { className: 'kucuk' }, yeri(h.sid)), h.paylasan.length ? el('div', { className: 'uyari' }, `Liste ortak: ${h.paylasan.map((p) => `${p.ad} #${p.sid}`).join(', ')} de değişir`) : null),
      el('td', {}, normalNotu(h)))))),
    el('div', { className: 'dugmeler' }, geri, onayla));
  pencereKirliAyarla(() => calisiyor, 'Kopyalama sürüyor; pencere kapansa da devam eder. Kapatılsın mı?');
}

// ---- Coin düşüşü (bütün oyun): +5 / +10 seçilir (yüzde), "coinarttır" uygular ----
let coin: { money: number; sonraki: Record<number, number> } | null = null, coinYuzde = 5;
const kat = (money: number) => `${((100 + money) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}x`;
function coinCiz(): void {
  for (const y of [5, 10]) {
    const d = bul(`coin${y}`), secili = y === coinYuzde;
    d.className = secili ? 'secili' : ''; d.ariaPressed = String(secili); d.textContent = secili ? `✓ +${y}` : `+${y}`;
  }
  const d = bul<HTMLButtonElement>('coinDugme');
  d.disabled = !coin || coin.sonraki[coinYuzde] === coin.money;
  if (!coin) return;
  d.title = `Oyundaki bütün coin düşüşünü %${coinYuzde} artırır: ${kat(coin.money)} → ${kat(coin.sonraki[coinYuzde])}`;
  bul('coinBilgi').textContent = `Coin: ${kat(coin.money)}`;
}
const coinOku = () => istek<NonNullable<typeof coin>>('coin').then((c) => { coin = c; coinCiz(); })
  .catch((e: Error) => { coin = null; coinCiz(); Object.assign(bul('coinBilgi'), { textContent: 'Coin: okunamadı', title: e.message }); });
for (const y of [5, 10]) bul(`coin${y}`).onclick = () => { coinYuzde = y; coinCiz(); };
bul('coinDugme').onclick = async () => {
  if (!coin || !confirm(`Oyundaki BÜTÜN coin düşüşü %${coinYuzde} artacak: ${kat(coin.money)} → ${kat(coin.sonraki[coinYuzde])}. Devam?`)) return;
  bul<HTMLButtonElement>('coinDugme').disabled = true;
  const once = coin.money;
  try {
    await istek('coin', { yuzde: coinYuzde, onceki: once });
    await coinOku();
    mesaj = `Coin düşüşü ${kat(once)} → ${coin ? kat(coin.money) : '?'}. ${UYGULA}`;
    if (detay) detayCiz(); else bul('detay').replaceChildren(el('div', { className: 'kutu tamam' }, mesaj));
  } catch (e) { hataGoster(e); await coinOku(); }
};
void coinOku();

// ---- Değişiklik geçmişi ----
interface GecmisSatiri { no: string; zaman: string; sid: number; ad: string; tur: string; esyaAdi?: string; geriAlma: boolean; once: string; sonra: string; bozuk?: number }
async function gecmisPenceresi(): Promise<void> {
  let kayitlar: GecmisSatiri[];
  try { kayitlar = await istek('gecmis'); } catch (e) { return hataGoster(e); }
  /** Satıra tıklanınca: grup kaydı grup penceresini, diğerleri canavarın sayfasını açar. */
  const git = async (k: GecmisSatiri) => {
    if (k.tur === 'grup') return grupDuzenle(k.sid);
    if (!k.sid) return; // grup penceresinden ya da Traveller'dan fiyat: gidilecek canavar sayfası yok
    if (bekleyen() && !confirm('Açık canavardaki kaydedilmemiş değişiklikler silinecek. Devam?')) return;
    pencere.close(); mesaj = ''; await sec(k.sid, true);
  };
  const baslik = (k: GecmisSatiri) => (k.tur === 'coin' ? 'Coin düşüşü (bütün oyun)' : k.tur === 'grup' ? `Eşya grubu ${k.sid} ${k.ad}`
    : k.tur === 'fiyat' || k.tur === 'satis' ? `Eşya ${k.tur === 'satis' ? 'satış ' : ''}fiyatı: ${k.esyaAdi} (${k.sid ? `${k.ad} #${k.sid} sayfasından` : 'eşya grubu penceresinden ya da Traveller’dan'})`
    : `${k.ad} #${k.sid} · ${k.tur === 'zar' ? 'zar mekaniği' : 'normal drop'}`);
  const satir = (k: GecmisSatiri) => (k.bozuk ? el('div', { className: 'uyari' }, `Geçmiş dosyasında ${k.bozuk} satır okunamadı; atlandı.`)
    : el('div', { className: 'satir', tabIndex: 0, title: k.tur === 'coin' ? '' : k.tur === 'grup' ? 'Grubu aç' : 'Canavarın sayfasına git', onclick: () => void git(k), onkeydown: (o) => { if (o.key === 'Enter' && o.target === o.currentTarget) void git(k); } },
      el('div', {}, `${new Date(k.zaman).toLocaleString('tr-TR')} · ${baslik(k)}${k.geriAlma ? ' (geri alma)' : ''} `,
        k.tur === 'zar' ? null : el('button', { onclick: async (o) => { // zar mekaniği kapalı: kaydı geri alınmaz (tabloya satır dönmesin)
          o.stopPropagation();
          if (bekleyen() && !confirm('Açık canavardaki kaydedilmemiş değişiklikler silinecek. Devam?')) return;
          try {
            const r = await istek<{ uyari?: string }>('geri-al', { no: k.no });
            mesaj = `Geri alındı. ${k.tur === 'fiyat' || k.tur === 'satis' ? (r.uyari ?? FIYAT_UYGULA) : UYGULA}`;
            const sid = k.tur === 'grup' ? detay?.sid : k.sid || detay?.sid; // grup kaydındaki numara canavar numarası değildir
            if (sid) await sec(sid, true);
            if (k.tur === 'coin') await coinOku();
            await gecmisPenceresi();
          } catch (e) { hataGoster(e); }
        } }, 'Geri al')),
      el('small', {}, `Önce: ${k.once}`), el('br'), el('small', {}, `Sonra: ${k.sonra}`)));
  pencereAc('Değişiklik geçmişi', el('div', { className: 'sonuclar' }, ...(kayitlar.length ? kayitlar.map(satir) : [el('small', {}, 'Henüz değişiklik yok.')])));
}

void ipucuVerisiYukle();
bul('ara').oninput = () => sayfayaGit(1);
bul('sahada').onchange = () => sayfayaGit(1);
bul('gecmisDugme').onclick = () => void gecmisPenceresi();
bul('ozelGrupDugme').onclick = () => void ozelGrupPenceresi();
istek<Canavar[]>('liste').then((l) => { canavarlar = adaGoreTopla(l); listeCiz(); }).catch((e) => { bul('liste').textContent = `Liste alınamadı: ${(e as Error).message}`; });
