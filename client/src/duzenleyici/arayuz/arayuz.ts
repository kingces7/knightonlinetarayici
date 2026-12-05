// Düzenleyici arayüzü (ross): harita seçici, araç çubuğu, sol liste paneli (nesne kütüphanesi / NPC / canavar), sağ özellik paneli, kısayol yardımı.
// Çekirdeğe yalnız `DuzenleyiciCekirdegi` (sozlesme.ts) üzerinden bağlanır. Bütün metinler Türkçe; orijinal ad/nesne adları çevrilmez.
import '../stil.css';
import type { Arac, CanavarBolgesi, DuzenleyiciCekirdegi, ListeOgesi, OgeTuru, SeciliOge, TurOgesi, Vec3 } from './sozlesme';

const ARACLAR: { arac: Arac; ad: string; tus: string; kod: string; ipucu?: string }[] = [
  { arac: 'sec', ad: 'Seç', tus: '1', kod: 'Digit1' }, { arac: 'tasi', ad: 'Taşı', tus: '2', kod: 'Digit2' },
  { arac: 'dondur', ad: 'Döndür', tus: '3', kod: 'Digit3', ipucu: 'Döndür: NPC ve canavarı halkasından sürükle (Shift: 15° adım)' }, { arac: 'olcekle', ad: 'Ölçek', tus: '4', kod: 'Digit4', ipucu: 'Ölçek: nesneyi büyüt/küçült; canavarda halkayı dışa/içe sürükle (boy)' },
  { arac: 'yayilma', ad: '5G', tus: '5', kod: 'Digit5', ipucu: 'Ne kadar açık olursa canavarlar etrafa o kadar fazla yayılır' },
];
// W A S D Q E, Shift, sağ tuş ve tekerlek kameranındır (çekirdek dinler); burada yalnız anlatılır.
const KISAYOLLAR: [string, string][] = [
  ['W A S D', 'Haritada gez (Shift: hızlı)'], ['Q / E', 'Alçal / yüksel'], ['Sağ tuş + sürükle', 'Etrafa bak (fare kilitlenir; bırakınca ya da Esc ile çözülür)'], ['Fare tekerleği', 'Yakınlaş / uzaklaş'],
  ['1 / 2 / 3 / 4 / 5', 'Seç / Taşı / Döndür / Ölçek / 5G aracı'], ['5G + sürükle', 'Canavarların yayılma genişliği'],
  ['Döndür + halkayı sürükle', 'NPC/canavarı döndür (Shift: 15° adım)'], ['Ölçek + halkayı sürükle', 'Canavarın boyu: dışa büyür, içe küçülür (Shift: 10 adım)'], ['Ctrl+D (Çoğalt)', 'Tıkladığın yerlere kopya koy (Esc: bitir)'], ['Delete', 'Seçili öğeyi sil / kaldır'], ['Ctrl+Z / Ctrl+Y', 'Geri al / Yinele'],
  ['Ctrl+C / Ctrl+V', 'Seçili öğeyi kopyala / imlecin olduğu yere yapıştır'],
  ['F', 'Seçili öğenin yanına git'], ['T', 'Tam ekran aç / kapat'], ['Haritadakiler: tıkla', 'Öğeyi seç ve yanına git'],
  ['Ctrl+S', 'Kaydet'], ['F1', 'Bu yardım penceresi'], ['Esc', 'Yardımı kapat / Seç aracına dön'], ['Liste çift tık', 'Nesneyi ekle / NPC\'yi haritaya koy'],
  ['Listeden haritaya sürükle', 'Bırakılan yere ekle (nesne, NPC, canavar bölgesi)'],
  ['Haritadan sol panele sürükle', 'Öğeyi sil / kaldır (Ctrl+Z geri getirir)'],
];
/** Değişikliğin oyuna ne zaman yansıdığı; alt satır ve F1 yardımı aynısını gösterir. Sunucu çarpışmayı kullanmaz: duvar yalnız client dosyasına yazılır. */
const YANSIMA = [
  'Nesneler: oyun sayfası yenilenince.',
  'Duvarlar: "Oyuna uygula" deyince, oyun sayfası yenilenince.',
  'NPC/canavar, ad ve boy: "Oyuna uygula" deyince (oyun sunucusu yeniden başlar).',
];
const LISTE_SINIRI = 200;
const BOLGE_ALANLARI: [keyof CanavarBolgesi, string][] = [['x1', 'X1'], ['z1', 'Z1'], ['x2', 'X2'], ['z2', 'Z2'], ['adet', 'Adet'], ['dogma', 'Doğma (sn)']];
const BOLGE_VARSAYILAN: CanavarBolgesi = { x1: 0, z1: 0, x2: 0, z2: 0, adet: 1, dogma: 30 };
const DUVAR_AD: Record<NonNullable<SeciliOge['duvar']>, [string, string]> = {
  kesin: ['Kesin', 'Modelin kendi çarpışma ağıyla eşleşti; nesneyle birlikte taşınacak duvarlar bellidir.'],
  sablon: ['Şablon', 'Aynı modelin diğer örneklerinden çıkarılan ortak duvardır.'],
  yaklasik: ['Yaklaşık', 'Nesneyle birlikte taşınacak duvarlar tahminidir.'],
  yok: ['Yok', 'Bu nesneye ait duvar bulunamadı.'],
};

function h<K extends keyof HTMLElementTagNameMap>(etiket: K, sinif = '', metin = '', ozellik: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] {
  const e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin) e.textContent = metin; Object.assign(e, ozellik); return e;
}
/** Erişime kapalı bölgeler listede çıkmaz: ZONE_INFO1098 Status=0 olanlar (Ardream'ler, Ronark Land Base 73), 73'ün kapısı olmayan aynı haritalı ikizi 108, oyundan kaldırılan Prison 92 ve hiçbir kapının gitmediği eski "Ronark Land" 113. */
const KAPALI_BOLGELER = new Set([72, 73, 77, 92, 108, 113, 115]);
/** Bir harita klasörünü birden çok bölge kullanır; ad en küçük açık bölge numarasınınkidir. 'moradon'da o "Kecoon Valley" olduğundan elle. */
const HARITA_ADLARI: Record<string, string> = { moradon: 'Moradon II', freezone_b_2012event: 'Clan War Colony Zone' };
/** bolgeler.json → seçicideki haritalar (bölge numarası sırasıyla, adlar orijinal İngilizce). */
async function haritalariOku(): Promise<{ klasor: string; ad: string }[]> {
  const bolgeler = (await (await fetch('/harita/bolgeler.json')).json()) as Record<string, { ad: string; bolgeAdi: string }>;
  const m = new Map<string, string>();
  for (const [no, b] of Object.entries(bolgeler)) if (!KAPALI_BOLGELER.has(Number(no)) && !m.has(b.ad)) m.set(b.ad, HARITA_ADLARI[b.ad] ?? b.bolgeAdi);
  return [...m].map(([klasor, ad]) => ({ klasor, ad }));
}
/** Bölge alanı geçerli mi: sayı; adet ≥ 1 tam sayı; doğma ≥ 0. */
function bolgeAlaniGecerli(alan: keyof CanavarBolgesi, n: number): boolean {
  return Number.isFinite(n) && (alan === 'adet' ? Number.isInteger(n) && n >= 1 : alan === 'dogma' ? n >= 0 : true);
}

/** `kok` içine arayüzü kurar; dönen işlev arayüzü söker. `harita`: açık harita klasörü (harita seçici). */
export function arayuzKur(kok: HTMLElement, c: DuzenleyiciCekirdegi, harita: string): () => void {
  const abonelik: (() => void)[] = [];
  const kapsayici = h('div', 'dz'); kok.appendChild(kapsayici);

  // ---- Araç çubuğu ----
  const cubuk = h('div', 'dz-cubuk'); kapsayici.appendChild(cubuk);
  const dugme = (metin: string, ipucu: string, tikla: () => void) => { const d = h('button', 'dz-dugme', metin, { title: ipucu, type: 'button' }); d.onclick = tikla; cubuk.appendChild(d); return d; };
  const ayrac = () => cubuk.appendChild(h('span', 'dz-ayrac'));
  // Harita seçici: düğmede açık haritanın adı; altına açılan listede diğerleri. Kaydedilmemiş değişiklik varsa tarayıcı sorar (giris.ts beforeunload).
  const haritalar = h('div', 'dz-haritalar'); kapsayici.appendChild(haritalar);
  const haritaD = dugme(`${harita} ▾`, 'Başka haritaya geç', () => haritalar.classList.toggle('acik'));
  haritaD.classList.add('dz-harita-dugme'); ayrac();
  const disari = (e: PointerEvent) => { if (!haritalar.contains(e.target as Node) && e.target !== haritaD) haritalar.classList.remove('acik'); };
  document.addEventListener('pointerdown', disari, true);
  haritalariOku().then((liste) => {
    haritaD.textContent = `${liste.find((x) => x.klasor === harita)?.ad ?? harita} ▾`;
    for (const m of liste) {
      if (m.klasor === harita) continue;
      const d = h('button', 'dz-sekme', m.ad, { type: 'button', title: m.klasor });
      d.onclick = () => { haritalar.classList.remove('acik'); location.search = `?harita=${m.klasor}`; };
      haritalar.appendChild(d);
    }
  }).catch((e) => { console.warn('Harita listesi okunamadı', e); haritalar.textContent = 'Harita listesi okunamadı.'; });
  const aracDugmeleri = ARACLAR.map((a) => ({ a, d: dugme(a.ad, `${a.ipucu ?? a.ad} (${a.tus})`, () => c.aracSec(a.arac)) }));
  ayrac();
  const silD = dugme('Sil', 'Seçili öğeyi sil / kaldır (Delete)', () => c.sil());
  const cogaltD = dugme('Çoğalt', 'Seçili öğenin kopyasını haritada tıkladığın yerlere koy (Ctrl+D; Esc: bitir)', () => cogalt());
  ayrac();
  const geriD = dugme('Geri al', 'Geri al (Ctrl+Z)', () => c.geriAl());
  const yineleD = dugme('Yinele', 'Yinele (Ctrl+Y)', () => c.yinele());
  ayrac();
  const kaydetD = dugme('Kaydet', 'Değişiklikleri kaydet (Ctrl+S)', () => kaydet());
  const uygulaD = dugme('Oyuna uygula', '', () => void oyunaUygula());
  const sahipsizAyrac = ayrac();
  const sahipsizD = dugme('', '', () => c.sahipsizGoster?.(!c.sahipsizAcik));
  cubuk.appendChild(h('span', 'dz-bosluk'));
  const durum = h('span', 'dz-durum'); cubuk.appendChild(durum);
  const tamEkran = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => console.warn('Tam ekran açılamadı', e));
  dugme('⛶ Tam ekran', 'Tam ekran aç/kapat (T)', tamEkran);
  dugme('? Kısayollar', 'Kısayol yardımı (F1)', () => yardim.classList.toggle('acik'));

  // ---- Sol panel: kütüphane / NPC / canavar ----
  const sol = h('div', 'dz-panel dz-sol'); kapsayici.appendChild(sol);
  const sekmeler = h('div', 'dz-sekmeler'); sol.appendChild(sekmeler);
  const altSekmeler = h('div', 'dz-sekmeler dz-alt'); sol.appendChild(altSekmeler);
  const arama = h('input', 'dz-arama', '', { type: 'search', placeholder: 'Ara…' }); sol.appendChild(arama);
  const onizleme = h('div', 'dz-onizleme'); sol.appendChild(onizleme);
  const liste = h('div', 'dz-liste'); sol.appendChild(liste);
  const bolgeFormu = h('div', 'dz-bolge-formu'); sol.appendChild(bolgeFormu);
  const eylemD = h('button', 'dz-dugme dz-ekle', '', { type: 'button' }); sol.appendChild(eylemD);
  const sayac = h('div', 'dz-sayac'); sol.appendChild(sayac);
  const ipucu = h('div', 'dz-ipucu'); sol.appendChild(ipucu); // sürükle-bırak keşfedilsin diye sekmeye göre tek satır

  type Sekme = 'kutuphane' | 'npc' | 'canavar';
  type Gorunum = 'tur' | 'harita';
  let sekme: Sekme = 'kutuphane', gorunum: Gorunum = 'tur', secilenId = '';
  const SEKMELER: [Sekme, string][] = [['kutuphane', 'Nesneler'], ['npc', 'NPC'], ['canavar', 'Canavar']];
  const sekmeD = SEKMELER.map(([s, ad]) => { const d = h('button', 'dz-sekme', ad, { type: 'button' }); d.onclick = () => { sekme = s; gorunum = 'tur'; secilenId = ''; arama.value = ''; listeyiCiz(); }; sekmeler.appendChild(d); return { s, d }; });
  const altD = ([['tur', 'Türler'], ['harita', 'Haritadakiler']] as [Gorunum, string][]).map(([g, ad]) => { const d = h('button', 'dz-sekme', ad, { type: 'button' }); d.onclick = () => { gorunum = g; secilenId = ''; arama.value = ''; listeyiCiz(); }; altSekmeler.appendChild(d); return { g, d }; });

  /** Tür listesinde mi (yeni koymak için seçim), yoksa haritadaki öğelerde mi? Nesneler sekmesi hep tür listesi. */
  const turMu = () => sekme === 'kutuphane' || gorunum === 'tur';
  const turSatiri = (t: TurOgesi): ListeOgesi => ({ id: String(t.sid), ad: t.ad, ayrinti: sekme === 'canavar' && t.seviye !== undefined ? `sid ${t.sid} · Sv ${t.seviye}` : `sid ${t.sid}` });
  const kayitlar = (): ListeOgesi[] => sekme === 'kutuphane' ? c.kutuphane().map((k) => ({ id: k.ornek, ad: k.ad ?? k.ornek }))
    : sekme === 'npc' ? (gorunum === 'tur' ? c.npcTurleri().map(turSatiri) : c.npcler())
    : (gorunum === 'tur' ? c.canavarTurleri().map(turSatiri) : c.canavarlar());
  const eylemYazisi = () => sekme === 'kutuphane' ? 'Haritaya ekle' : turMu() ? (sekme === 'npc' ? 'Haritaya koy' : 'Bölge ekle') : 'Seçiliyi kaldır';

  // Nesne küçük resimleri: yalnız görünen satırlar, kare başına bir tane çizilir (liste açılırken takılma olmaz)
  const resimKuyrugu: HTMLImageElement[] = [];
  let resimKare = 0;
  const resimCiz = () => {
    resimKare = 0;
    const img = resimKuyrugu.shift(); if (img?.isConnected) { const url = c.onizlemeUrl?.(img.dataset.ornek!); if (url) img.src = url; }
    if (resimKuyrugu.length) resimKare = requestAnimationFrame(resimCiz);
  };
  const gozcu = new IntersectionObserver((girdiler) => {
    for (const g of girdiler) if (g.isIntersecting) { gozcu.unobserve(g.target); resimKuyrugu.push(g.target as HTMLImageElement); }
    if (resimKuyrugu.length && !resimKare) resimKare = requestAnimationFrame(resimCiz);
  }, { root: liste });

  function listeyiCiz(): void {
    gozcu.disconnect(); resimKuyrugu.length = 0;
    sekmeD.forEach(({ s, d }) => d.classList.toggle('secili', s === sekme));
    altD.forEach(({ g, d }) => d.classList.toggle('secili', g === gorunum));
    altSekmeler.style.display = sekme === 'kutuphane' ? 'none' : '';
    const q = arama.value.trim().toLowerCase();
    const hepsi = kayitlar().filter((k) => !q || k.ad.toLowerCase().includes(q) || (k.ayrinti ?? '').toLowerCase().includes(q));
    liste.replaceChildren();
    for (const k of hepsi.slice(0, LISTE_SINIRI)) {
      const sat = h('div', 'dz-satir'); sat.dataset.id = k.id;
      if (sekme === 'kutuphane' && c.onizlemeUrl) { const img = h('img', 'dz-kucuk', '', { alt: '', draggable: false }); img.dataset.ornek = k.id; sat.appendChild(img); gozcu.observe(img); }
      sat.append(h('span', 'dz-satir-ad', k.ad), ...(k.ayrinti ? [h('span', 'dz-satir-ayrinti', k.ayrinti)] : []));
      sat.onclick = () => { if (turMu()) { secilenId = k.id; onizlemeyiCiz(); isaretle(); } else { c.sec(sekme as OgeTuru, k.id); c.odakla?.(); } };
      if (sekme === 'kutuphane') sat.ondblclick = () => c.ekle(k.id); else if (sekme === 'npc' && gorunum === 'tur') sat.ondblclick = () => c.npcKoy(Number(k.id));
      if (turMu()) { // yeni koyulacak türler sürüklenebilir (haritadakiler değil)
        sat.draggable = true;
        sat.ondragstart = (e) => { suruklenen = { sekme, id: k.id }; e.dataTransfer!.setData('text/plain', k.ad); e.dataTransfer!.effectAllowed = 'copy'; };
        sat.ondragend = () => { suruklenen = null; c.onizle(null); };
      }
      liste.appendChild(sat);
    }
    sayac.textContent = hepsi.length === 0 ? 'Sonuç yok' : hepsi.length > LISTE_SINIRI ? `İlk ${LISTE_SINIRI} / ${hepsi.length} sonuç gösteriliyor; aramayı daralt` : `${hepsi.length} sonuç`;
    onizleme.style.display = sekme === 'kutuphane' ? '' : 'none';
    bolgeFormu.style.display = sekme === 'canavar' && gorunum === 'tur' ? '' : 'none';
    eylemD.textContent = eylemYazisi();
    ipucu.textContent = !turMu() ? 'Tıkla: seçip yanına git. Haritadan bu panele sürüklersen silinir.' : sekme === 'canavar' ? 'Bir türü haritaya sürükle: formdaki boyutta bölge eklenir.' : 'Haritaya sürükle ya da çift tıkla.';
    onizlemeyiCiz(); isaretle();
  }
  function isaretle(): void {
    const aktif = turMu() ? secilenId : c.secili?.tur === sekme ? c.secili.id : '';
    for (const s of Array.from(liste.children) as HTMLElement[]) s.classList.toggle('secili', s.dataset.id === aktif && aktif !== '');
    eylemD.disabled = turMu() ? !secilenId || (sekme === 'canavar' && !bolgeFormundanOku()) : c.secili?.tur !== sekme;
  }
  function onizlemeyiCiz(): void {
    onizleme.replaceChildren();
    if (!secilenId) { onizleme.appendChild(h('span', 'dz-onizleme-bos', 'Önizleme için listeden bir nesne seç')); return; }
    const url = c.onizlemeUrl?.(secilenId);
    onizleme.appendChild(url ? h('img', '', '', { src: url, alt: secilenId }) : h('span', 'dz-onizleme-bos', 'Önizleme yok'));
    onizleme.appendChild(h('div', 'dz-onizleme-ad', secilenId));
  }

  // Yeni canavar bölgesi formu (Canavar > Türler)
  const bolgeKutulari = new Map<keyof CanavarBolgesi, HTMLInputElement>();
  const bolgeIzgara = h('div', 'dz-bolge-izgara'); bolgeFormu.appendChild(bolgeIzgara);
  for (const [alan, ad] of BOLGE_ALANLARI) {
    const et = h('label', 'dz-eksen'); et.appendChild(h('span', '', ad));
    const k = h('input', '', '', { type: 'number', step: alan === 'adet' ? '1' : alan === 'dogma' ? '5' : '1', value: String(BOLGE_VARSAYILAN[alan]) }); k.oninput = isaretle;
    et.appendChild(k); bolgeIzgara.appendChild(et); bolgeKutulari.set(alan, k);
  }
  const noktaD = h('button', 'dz-dugme', 'Bakılan noktayı kullan (20×20 m)', { type: 'button', title: 'Kameranın baktığı zemin noktasının çevresini bölge yapar' }); bolgeFormu.appendChild(noktaD);
  noktaD.onclick = () => {
    const n = c.bakilanNokta?.(); if (!n) { sayac.textContent = 'Bakılan nokta bulunamadı; koordinatları elle yaz'; return; }
    const [x, z] = n; const d = { x1: x - 10, z1: z - 10, x2: x + 10, z2: z + 10 };
    for (const [alan, v] of Object.entries(d)) bolgeKutulari.get(alan as keyof CanavarBolgesi)!.value = String(Math.round(v * 10) / 10);
    isaretle();
  };
  /** Formdaki değerler geçerliyse bölge, değilse null. Köşeler aynıysa çekirdek bölgeyi bakılan noktaya koyar. */
  function bolgeFormundanOku(): CanavarBolgesi | null {
    const b = { ...BOLGE_VARSAYILAN };
    for (const [alan, k] of bolgeKutulari) { const n = k.valueAsNumber; if (!bolgeAlaniGecerli(alan, n)) return null; b[alan] = n; }
    return b;
  }

  arama.oninput = listeyiCiz;
  eylemD.onclick = () => {
    if (sekme === 'kutuphane') { if (secilenId) c.ekle(secilenId); }
    else if (turMu()) { if (!secilenId) return; if (sekme === 'npc') c.npcKoy(Number(secilenId)); else { const b = bolgeFormundanOku(); if (b) c.canavarBolgeEkle(Number(secilenId), b); } }
    else c.sil();
  };

  // ---- Listeden haritaya sürükle-bırak ----
  let suruklenen: { sekme: Sekme; id: string } | null = null;
  /** Bırakılacak zemin noktası: imleç panellerin dışında ve zemin üstündeyse. */
  const birakmaYeri = (e: DragEvent) => suruklenen && !kapsayici.contains(e.target as Node) ? c.zeminNoktasi(e.clientX, e.clientY) : null;
  const ustunde = (e: DragEvent) => {
    if (!suruklenen) return;
    const yer = birakmaYeri(e);
    if (suruklenen.sekme === 'kutuphane') c.onizle(suruklenen.id, yer);
    if (yer) { e.preventDefault(); e.dataTransfer!.dropEffect = 'copy'; } // preventDefault = "buraya bırakılabilir"
  };
  const birak = (e: DragEvent) => {
    const s = suruklenen, yer = birakmaYeri(e); if (!s || !yer) return;
    e.preventDefault(); suruklenen = null; c.onizle(null);
    if (s.sekme === 'kutuphane') c.ekle(s.id, yer);
    else if (s.sekme === 'npc') c.npcKoy(Number(s.id), yer);
    else {
      const b = bolgeFormundanOku(); if (!b) { sayac.textContent = 'Bölge formundaki sayıları düzelt'; return; }
      const yari = Math.max(Math.abs(b.x2 - b.x1), Math.abs(b.z2 - b.z1)) / 2 || 10; // formdaki boyut, bırakılan noktaya ortalanır
      c.canavarBolgeEkle(Number(s.id), { ...b, x1: yer[0] - yari, z1: yer[1] - yari, x2: yer[0] + yari, z2: yer[1] + yari });
    }
  };
  document.addEventListener('dragover', ustunde); document.addEventListener('drop', birak);

  // ---- Haritadan sol panele sürükle: sil ----
  const copYazisi = h('div', 'dz-cop-yazi', 'Silmek için buraya bırak'); sol.appendChild(copYazisi);
  c.silmeAlani = {
    icinde: (x, y) => { const r = sol.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; },
    durum: (surukleniyor, icinde) => { sol.classList.toggle('dz-cop', surukleniyor); sol.classList.toggle('dz-cop-ustunde', icinde); document.body.style.cursor = surukleniyor ? 'grabbing' : ''; },
  };

  // ---- Sağ panel: özellikler ----
  const sag = h('div', 'dz-panel dz-sag'); kapsayici.appendChild(sag);
  sag.appendChild(h('div', 'dz-baslik', 'Özellikler'));
  const ozetAd = h('div', 'dz-ozet'); sag.appendChild(ozetAd);
  const gitD = h('button', 'dz-dugme', 'Yanına git (F)', { type: 'button', title: 'Kamerayı seçili öğeye götürür' }); gitD.onclick = () => c.odakla?.(); sag.appendChild(gitD);
  const alanlar = h('div', 'dz-alanlar'); sag.appendChild(alanlar);
  type Grup = 'konum' | 'donus' | 'olcek';
  const kutular = new Map<Grup, HTMLInputElement[]>();
  const GRUPLAR: [Grup, string, string][] = [['konum', 'Konum (m)', '0.1'], ['donus', 'Dönüş (derece)', '1'], ['olcek', 'Ölçek', '0.05']];
  const grupSatirlari = new Map<Grup, HTMLElement>();
  for (const [g, baslik, adim] of GRUPLAR) {
    const satir = h('div', 'dz-grup'); satir.appendChild(h('div', 'dz-grup-baslik', baslik));
    const kutuSatiri = h('div', 'dz-xyz'); const dizi: HTMLInputElement[] = [];
    (['X', 'Y', 'Z'] as const).forEach((eksen, i) => {
      const etiket = h('label', 'dz-eksen'); etiket.appendChild(h('span', '', eksen));
      const k = h('input', '', '', { type: 'number', step: adim }); k.onchange = () => {
        const s = c.secili; if (!s || !Number.isFinite(k.valueAsNumber)) { degerleriDoldur(); return; }
        const yeni = [...s[g]] as Vec3; yeni[i] = k.valueAsNumber; c.uygula({ [g]: yeni });
      };
      etiket.appendChild(k); kutuSatiri.appendChild(etiket); dizi.push(k);
    });
    satir.appendChild(kutuSatiri); alanlar.appendChild(satir); kutular.set(g, dizi); grupSatirlari.set(g, satir);
  }
  // Seçili canavar bölgesinin alanları
  const bolgeGrubu = h('div', 'dz-grup'); bolgeGrubu.appendChild(h('div', 'dz-grup-baslik', 'Bölge'));
  const bolgeSecili = new Map<keyof CanavarBolgesi, HTMLInputElement>(); const bolgeSecIzgara = h('div', 'dz-bolge-izgara'); bolgeGrubu.appendChild(bolgeSecIzgara);
  for (const [alan, ad] of BOLGE_ALANLARI) {
    const et = h('label', 'dz-eksen'); et.appendChild(h('span', '', ad));
    const k = h('input', '', '', { type: 'number', step: alan === 'adet' ? '1' : alan === 'dogma' ? '5' : '1' });
    k.onchange = () => { const s = c.secili; if (!s?.bolge || !bolgeAlaniGecerli(alan, k.valueAsNumber)) { degerleriDoldur(); return; } c.uygula({ bolge: { ...s.bolge, [alan]: k.valueAsNumber } }); };
    et.appendChild(k); bolgeSecIzgara.appendChild(et); bolgeSecili.set(alan, k);
  }
  alanlar.appendChild(bolgeGrubu);
  const yonNotu = h('div', 'dz-bos', 'Dolaşan canavar yürümeye başlayınca yürüdüğü yöne döner.'); grupSatirlari.get('donus')!.appendChild(yonNotu);
  // Seçili NPC/canavarın türü: ad ve boy bütün haritalardaki eşlerini etkiler
  const turGrubu = h('div', 'dz-grup'); turGrubu.appendChild(h('div', 'dz-grup-baslik', 'Tür (bütün haritalar)'));
  const turKutusu = (ad: string, ozellik: Partial<HTMLInputElement>, yolla: (k: HTMLInputElement) => void) => {
    const et = h('label', 'dz-eksen dz-tur-alani'); et.appendChild(h('span', '', ad));
    const k = h('input', '', '', ozellik); k.onchange = () => { yolla(k); degerleriDoldur(); }; k.onkeydown = (e) => { if (e.key === 'Enter') k.blur(); };
    et.appendChild(k); turGrubu.appendChild(et); return { et, k };
  };
  const turAdi = turKutusu('Ad', { type: 'text', maxLength: 40, spellcheck: false }, (k) => { if (k.value.trim()) c.turDegistir?.({ ad: k.value.trim() }); k.blur(); });
  const turBoyu = turKutusu('Boy %', { type: 'number', step: '5', min: '10', max: '1000', title: '100 = normal boy' }, (k) => { if (Number.isFinite(k.valueAsNumber)) c.turDegistir?.({ boyut: k.valueAsNumber }); });
  const turEtkisi = h('div', 'dz-bos'); turGrubu.appendChild(turEtkisi);
  alanlar.appendChild(turGrubu);
  // Seçili nesnenin duvarı (çarpışma); secili.duvar yalnız çarpışma verisi yüklüyse dolu
  const duvarGrubu = h('div', 'dz-grup'); alanlar.appendChild(duvarGrubu);
  const duvarAdi = h('div', 'dz-duvar-ad'); const duvarYuzu = h('span');
  const duvarSayilari = h('div', 'dz-duvar-sayi'); duvarSayilari.append(h('i', 'dz-cizgi'), duvarYuzu); // yalnız client duvarı: sunucu çarpışmayı kullanmıyor
  duvarGrubu.append(duvarAdi, duvarSayilari);
  const bos = h('div', 'dz-bos', 'Hiçbir şey seçili değil. Haritada ya da listede bir öğeye tıkla.'); sag.appendChild(bos);
  if (c.kameraHiziAyarla && c.kameraHizi !== undefined) {
    const satir = h('label', 'dz-hiz', 'Kamera hızı');
    const k = h('input', '', '', { type: 'range', min: '5', max: '200', step: '5', value: String(c.kameraHizi) });
    const yazi = h('span', '', `${Math.round(c.kameraHizi)} m/sn`);
    k.oninput = () => { c.kameraHiziAyarla!(k.valueAsNumber); yazi.textContent = `${k.value} m/sn`; };
    satir.append(k, yazi); sag.appendChild(satir);
  }

  const TUR_AD: Record<OgeTuru, string> = { nesne: 'Nesne', npc: 'NPC', canavar: 'Canavar bölgesi' };
  const yuvarla = (n: number) => String(Math.round(n * 1000) / 1000);
  function degerleriDoldur(): void {
    const s: SeciliOge | null = c.secili; if (!s) return;
    for (const [g, dizi] of kutular) dizi.forEach((k, i) => { if (document.activeElement !== k && s[g]) k.value = yuvarla(s[g][i]); });
    if (s.bolge) for (const [alan, k] of bolgeSecili) if (document.activeElement !== k) k.value = yuvarla(s.bolge[alan]);
    const t = s.turBilgi;
    turGrubu.style.display = t ? '' : 'none';
    if (t) {
      if (document.activeElement !== turAdi.k) turAdi.k.value = t.ad;
      turBoyu.et.style.display = t.boyut === undefined ? 'none' : '';
      if (t.boyut !== undefined && document.activeElement !== turBoyu.k) turBoyu.k.value = String(t.boyut);
      turAdi.k.disabled = turBoyu.k.disabled = !!t.cift;
      turEtkisi.textContent = t.cift ? `sid ${t.sid} veritabanında iki ayrı kayıtta duruyor: önce veritabanı düzeltilmeli, adı ve boyu buradan değiştirilemez.` : [
        `${t.boyut === undefined ? 'Bu ad' : 'Bu ad ve boy'} ${!t.yer ? 'bu türün bütün doğuşlarında' : `bütün haritalardaki ${t.yer} doğuş noktasında${t.adet ? ` (${t.adet} canavar)` : ''}`} değişir (sid ${t.sid}).`,
        t.ayniAdli ? `Aynı adlı ${t.ayniAdli} başka tür var; onlar değişmez.` : '',
        t.degisti ? 'Henüz oyunda değil: Kaydet, sonra Oyuna uygula.' : '',
      ].filter(Boolean).join(' ');
    }
    duvarGrubu.style.display = s.duvar ? '' : 'none';
    if (s.duvar) {
      const [ad, aciklama] = DUVAR_AD[s.duvar];
      // yeni eklenen nesnenin kimliği "e1", "e2"…; "ek_0" haritanın kendi ek nesnesidir
      duvarAdi.textContent = `Duvar: ${ad}${s.duvar === 'sablon' && /^e\d+$/.test(s.id) ? ' (yeni)' : ''}`; duvarGrubu.title = aciklama;
      duvarSayilari.style.display = s.duvarYuz ? '' : 'none';
      duvarYuzu.textContent = `${s.duvarYuz?.o ?? 0} yüz`;
    }
  }
  function ozelligiCiz(): void {
    const s = c.secili;
    alanlar.style.display = s ? '' : 'none'; ozetAd.style.display = s ? '' : 'none'; gitD.style.display = s && c.odakla ? '' : 'none'; bos.style.display = s ? 'none' : '';
    if (s) {
      ozetAd.replaceChildren(h('span', 'dz-tur', TUR_AD[s.tur]), h('span', 'dz-ozet-ad', s.ad));
      // NPC ve canavarda yalnız yön (y dönüşü) anlamlı; canavar bölgesinde konum/ölçek yerine bölge alanları var
      const bolgeMi = s.tur === 'canavar';
      grupSatirlari.get('konum')!.style.display = bolgeMi ? 'none' : '';
      yonNotu.style.display = bolgeMi ? '' : 'none';
      grupSatirlari.get('olcek')!.style.display = s.tur === 'nesne' ? '' : 'none';
      bolgeGrubu.style.display = bolgeMi ? '' : 'none';
      kutular.get('donus')!.forEach((k, i) => { k.parentElement!.style.display = s.tur !== 'nesne' && i !== 1 ? 'none' : ''; });
    }
    degerleriDoldur(); isaretle();
  }

  // ---- Durum / düğme durumları ----
  // Alt bilgi satırı: hata (tam metin) ya da "neyin oyuna yansıdığı" bilgisi
  const bilgi = h('div', 'dz-bilgi'); bilgi.setAttribute('role', 'status'); kapsayici.appendChild(bilgi);
  let kayitYapildi = false;
  function durumuCiz(): void {
    const kirli = c.kirli;
    aracDugmeleri.forEach(({ a, d }) => d.classList.toggle('secili', c.arac === a.arac));
    cogaltD.disabled = !c.secili && !c.cogaltmaAcik; cogaltD.classList.toggle('secili', !!c.cogaltmaAcik);
    silD.disabled = !c.secili; geriD.disabled = !c.geriAlinabilir; yineleD.disabled = !c.yinelenebilir;
    kaydetD.classList.toggle('kirli', kirli); kaydetD.disabled = !kirli;
    uygulaD.disabled = kirli; uygulaD.title = kirli ? 'Önce kaydet (Ctrl+S)' : 'Kayıtlı değişiklikleri oyuna yazar; oyun sunucusu yeniden başlar';
    // sahipsizGoster çekirdekte veri olmasa da tanımlı; düğme yalnız gösterilecek duvar varsa görünür
    const y = c.sahipsizGoster ? c.sahipsizYuz : undefined;
    sahipsizD.hidden = sahipsizAyrac.hidden = !y?.o;
    if (y) {
      sahipsizD.textContent = `Sahipsiz duvarlar (${y.o})`;
      sahipsizD.title = `Hiçbir nesneye ait olmayan duvarları gri göster (${y.o} yüz)`;
    }
    sahipsizD.classList.toggle('secili', !!c.sahipsizAcik); sahipsizD.setAttribute('aria-pressed', String(!!c.sahipsizAcik));
    durum.textContent = kirli ? '● Kaydedilmemiş değişiklik var' : 'Kayıtlı';
    const b = c.bekleyen;
    bilgi.textContent = hataMetni || geciciMetin || [
      kayitYapildi && !kirli ? `Kaydedildi. ${YANSIMA.join(' ')}` : '',
      b && b.npc + b.canavar + (b.tur ?? 0) > 0 ? `Oyuna uygulanmayı bekleyen: ${b.npc} NPC, ${b.canavar} canavar işlemi${b.tur ? `, ${b.tur} ad/boy değişikliği` : ''}.` : '',
    ].filter(Boolean).join('\n');
    bilgi.hidden = !bilgi.textContent; bilgi.classList.toggle('hata', hataMetni !== '');
  }
  let hataMetni = '', hataZamani = 0, geciciMetin = '', geciciZaman = 0;
  const bildir = (m: string) => { geciciMetin = m; durumuCiz(); window.clearTimeout(geciciZaman); geciciZaman = window.setTimeout(() => { geciciMetin = ''; durumuCiz(); }, 3000); };
  // uzun iletiler (ör. "NPC/canavar yazılmadı, sayfayı yenileyin") okunacak kadar kalır
  const hataGoster = () => { hataMetni = c.sonHata ?? 'Bir hata oluştu'; kayitYapildi = false; durumuCiz(); window.clearTimeout(hataZamani); hataZamani = window.setTimeout(() => { hataMetni = ''; durumuCiz(); }, Math.max(6000, hataMetni.length * 60)); };
  /** Kayıt başarısızsa çekirdek hem 'hata' yayınlar hem istisna fırlatır; mesaj zaten gösterildi. */
  const kaydet = () => { c.kaydet().catch(() => undefined); };
  /** Haritadakiler listesi öğe eklenince/silinince değişir; tür listeleri değişmez. */
  const degisti = () => { degerleriDoldur(); durumuCiz(); if (!turMu()) listeyiCiz(); };

  // ---- Kısayol yardımı ----
  const yardim = h('div', 'dz-yardim'); kapsayici.appendChild(yardim);
  const kutu = h('div', 'dz-yardim-kutu'); yardim.appendChild(kutu);
  kutu.appendChild(h('div', 'dz-baslik', 'Kısayollar'));
  for (const [tus, ac] of KISAYOLLAR) { const s = h('div', 'dz-kisayol'); s.append(h('kbd', '', tus), h('span', '', ac)); kutu.appendChild(s); }
  kutu.append(h('div', 'dz-baslik', 'Değişiklikler oyuna nasıl yansır'), ...['Önce Ctrl+S ile kaydet; kaydedilmeyen değişiklik oyuna gitmez.', ...YANSIMA].map((m) => h('div', '', m)));
  const kapat = h('button', 'dz-dugme', 'Kapat', { type: 'button' }); kapat.onclick = () => yardim.classList.remove('acik'); kutu.appendChild(kapat);
  yardim.onclick = (e) => { if (e.target === yardim) yardim.classList.remove('acik'); };

  // ---- Oyuna uygula (client/vite.uygula.ts) ----
  // Pencere açıkken haritaya tıklanamaz ve kısayollar kapalıdır; uygulama sonrası sayfa yenilenir (editör eski veriyle kalmasın).
  const uygulaPencere = h('div', 'dz-yardim'); kapsayici.appendChild(uygulaPencere);
  const uygulaKutu = h('div', 'dz-yardim-kutu dz-uygula'); uygulaPencere.appendChild(uygulaKutu);
  const pencere = (baslik: string, kayit: string, kapat?: () => void) => {
    uygulaKutu.replaceChildren(h('div', 'dz-baslik', baslik));
    if (kayit) uygulaKutu.appendChild(h('pre', '', kayit));
    if (kapat) { const d = h('button', 'dz-dugme', 'Kapat', { type: 'button' }); d.onclick = kapat; uygulaKutu.appendChild(d); }
    uygulaPencere.classList.add('acik');
    bilgi.hidden = true; // alttaki "uygulanmayı bekleyen" sayacı sayfa yenilenene kadar eskidir
  };
  const uygulaIste = async <T>(init?: RequestInit): Promise<T> => {
    const y = await fetch(`/__uygula/${harita}`, init);
    const v = await y.json().catch(() => null) as (T & { hata?: string }) | null;
    if (!y.ok || !v) throw new Error(v?.hata ?? 'Uygulama ucu yanıt vermedi: geliştirme sunucusunun yeniden başlatılması gerekiyor olabilir.');
    return v;
  };
  let uygulaniyor = false;
  async function oyunaUygula(): Promise<void> {
    if (c.kirli || uygulaniyor) return;
    uygulaniyor = true;
    let basladi = false;
    try {
      const d = await uygulaIste<{ npc: number; canavar: number; tur?: number; duvar: boolean; uyarilar?: string[]; oyundakiler: string[]; mesgul: boolean }>();
      if (d.mesgul) return bildir('Şu an bir uygulama sürüyor; bitmesini bekle.');
      if (!d.npc && !d.canavar && !d.tur && !d.duvar) return bildir('Oyuna uygulanacak bekleyen değişiklik yok.');
      const ne = [d.npc && `${d.npc} NPC işlemi`, d.canavar && `${d.canavar} canavar işlemi`, d.tur && `${d.tur} ad/boy değişikliği (bütün haritalarda)`, d.duvar && 'duvarlar'].filter(Boolean).join(', ');
      const kim = d.oyundakiler.length ? `Şu an oyunda: ${d.oyundakiler.join(', ')}` : 'Şu an oyunda kimse yok.';
      const u = d.uyarilar ?? [];
      const dikkat = u.length ? `\n\nDİKKAT:\n${u.slice(0, 8).join('\n')}${u.length > 8 ? `\n… ve ${u.length - 8} uyarı daha` : ''}` : '';
      if (!confirm(`Oyuna uygulanacak: ${ne}.\n\nOyun sunucusu yeniden başlayacak, oyundakiler düşer.\n${kim}${dikkat}\n\nDevam edilsin mi?`)) return;
      basladi = true;
      pencere('Uygulanıyor… 1-2 dakika sürebilir; sayfayı kapatma.', '');
      const s = await uygulaIste<{ tamam: boolean; ozet: string; kayit: string }>({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      pencere(s.ozet, s.kayit, () => location.reload());
    } catch (e) {
      pencere('Oyuna uygulanamadı', (e as Error).message, () => { if (basladi) return location.reload(); uygulaPencere.classList.remove('acik'); durumuCiz(); });
    } finally { uygulaniyor = false; }
  }

  // ---- Kopyala / yapıştır ----
  /** İmleç haritanın üstündeyse ekran noktası (panellerin üstündeyse yapıştırma kameranın baktığı yere gider). */
  let imlec: [number, number] | null = null;
  const imlecIzle = (e: PointerEvent) => { imlec = kapsayici.contains(e.target as Node) ? null : [e.clientX, e.clientY]; };
  document.addEventListener('pointermove', imlecIzle);
  const kopyala = () => { const ad = c.kopyala?.(); bildir(ad ? `Kopyalandı: ${ad}. Ctrl+V ile imlecin olduğu yere yapıştır.` : 'Kopyalamak için önce bir öğe seç.'); };
  const cogalt = () => { const acikti = c.cogaltmaAcik, ad = c.cogalt?.(); if (ad) bildir(`Çoğaltma: ${ad}. Haritada tıkladığın her yere kopyası konur; bitirmek için Esc.`); else if (!acikti) bildir('Çoğaltmak için önce bir öğe seç.'); };
  const yapistir = () => { if (!c.yapistir?.((imlec && c.zeminNoktasi(imlec[0], imlec[1])) ?? undefined)) bildir('Önce bir öğe seçip Ctrl+C ile kopyala.'); };

  // ---- Klavye ----
  const tus = (e: KeyboardEvent) => {
    // yazı alanına gidiyorsa karışma; kaydırıcı yazı alanı değildir (kamera da orada açık)
    const t = e.target as HTMLInputElement | null; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'range' && e.key !== 'Escape') return;
    if (uygulaPencere.classList.contains('acik')) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.code === 'KeyZ') { c.geriAl(); } else if (ctrl && e.code === 'KeyY') { c.yinele(); } else if (ctrl && e.code === 'KeyS') { kaydet(); } else if (ctrl && e.code === 'KeyC') { kopyala(); } else if (ctrl && e.code === 'KeyV') { yapistir(); } else if (ctrl && e.code === 'KeyD') { if (!e.repeat) cogalt(); }
    else if (ctrl || e.altKey) return;
    else if (e.key === 'Delete') c.sil(); else if (e.key === 'F1') yardim.classList.toggle('acik');
    else if (e.code === 'KeyF') c.odakla?.();
    else if (e.code === 'KeyT') { if (!e.repeat) tamEkran(); }
    else if (e.key === 'Escape') { if (c.cogaltmaAcik) c.cogaltmaBitir?.(); else if (haritalar.classList.contains('acik')) haritalar.classList.remove('acik'); else if (yardim.classList.contains('acik')) yardim.classList.remove('acik'); else c.aracSec('sec'); }
    else { const a = ARACLAR.find((x) => x.kod === e.code); if (!a) return; c.aracSec(a.arac); }
    e.preventDefault();
  };
  window.addEventListener('keydown', tus);

  // seçim değişince araç çubuğu da yenilenmeli (Sil düğmesi seçime bağlı)
  abonelik.push(c.ac('secimDegisti', () => { ozelligiCiz(); durumuCiz(); }), c.ac('degisti', degisti), c.ac('aracDegisti', durumuCiz), c.ac('kaydedildi', () => { kayitYapildi = true; durumuCiz(); }), c.ac('hata', hataGoster));
  listeyiCiz(); ozelligiCiz(); durumuCiz();
  return () => {
    window.removeEventListener('keydown', tus); document.removeEventListener('pointerdown', disari, true);
    document.removeEventListener('dragover', ustunde); document.removeEventListener('drop', birak); document.removeEventListener('pointermove', imlecIzle);
    c.silmeAlani = null;
    gozcu.disconnect(); cancelAnimationFrame(resimKare); abonelik.forEach((f) => f()); kapsayici.remove();
  };
}
