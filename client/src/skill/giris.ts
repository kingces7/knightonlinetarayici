// Skill Editor sayfası (/skill-editor.html). Sunucu tarafı: client/vite.skill.ts + araclar/oyun/skill-duzenle.ts. Ortak parçalar: ../ganimet/ortak.ts
import { bul, el, hataGoster, istekci, kaydetDugmesiKur, pencereAc, pencereKapat, sayfaDugmeleriCiz } from '../ganimet/ortak';
import { kucukResim, resimleriSinirla } from '../ganimet/onizleme';
import { SkillOnizleme } from './onizleme';
import { ALANLAR, ALAN_SIRASI, BOLUM_ADI, ekranYazisi, hamDeger, kademe, kopyalar, sinifAilesi, yaziDegeri, type Alan, type Bolum, type Degerler, type SkillBilgisi } from './alanlar.ts';

/** beceriler.json kaydı (oyuncu skill'i). */
interface Beceri { no: number; ad: string; aciklama: string; seviye: number; sayfa: number; sira: number; simge: string | null }
/** Listedeki bir skill: oyuncu skill'inde b, canavar/eşya skill'inde yalnız s dolu. s yoksa veritabanında yok. */
interface Skill { no: number; ad: string; b?: Beceri; s?: SkillBilgisi }

const SAYFA_BOYU = 20, BECERI_EN_YUKSEK = 70;
const UYGULA = 'Oyunda geçerli olması için GM karakterle sohbete +reloadmagics yazın (ya da sunucuyu yeniden başlatın) ve açık oyun sayfasını F5 ile yenileyin.';
const SINIFLAR = ['Warrior', 'Rogue', 'Mage', 'Priest'];
const KADEMELER = ['Temel', 'Novice', 'Master'];
/** Skill penceresindeki sekme adları (co_skill_us): sayfanın son hanesi 5/6/7. */
const AGACLAR = [['Attack', 'Defense', 'Passion'], ['Archery', 'Assassin', 'Explore'], ['Flame', 'Glacier', 'Lightning'], ['Heal', 'Aura', 'Holy Spirit']];
const GRUPLAR = [['karus', 'Karus'], ['elmorad', 'El Morad'], ['canavar', 'Canavar'], ['esya', 'Eşya']] as const;
const istek = istekci('/__skill');
let skiller: Skill[] = [];
let beceriler: Beceri[] = [];
// açılışta Master: Temel kademede yalnız "Basic" ağacı var, sınıfa tıklayınca ağaçlar görünmezdi
const filtre = { grup: 'karus' as (typeof GRUPLAR)[number][0], sinif: 1, kademe: 2, agac: 0 };
let sayfa = 1;
let secili: Skill | null = null;
let taslak: Degerler = {}; // yalnız değiştirilen alanlar
let hatali = new Set<Alan>();
let kopyaIsaretli = true;
let mesaj = '';

const ulus = (sayfaKodu: number) => (sayfaKodu < 2000 ? 'Karus' : 'El Morad');
const agacAdi = (sinif: number, agac: number) => (agac === 0 ? 'Basic Skill' : agac === 8 ? 'Master' : agac === 9 ? 'Diğer' : AGACLAR[sinif - 1]?.[agac - 5] ?? `Ağaç ${agac}`);
const yer = (b: Beceri) => `${ulus(b.sayfa)} · ${SINIFLAR[sinifAilesi(b.sayfa) - 1]} · ${KADEMELER[kademe(b.sayfa)]} · ${agacAdi(sinifAilesi(b.sayfa), b.sayfa % 10)}`;
const gereken = (b: Beceri) => (b.sayfa % 10 >= 5 && b.sayfa % 10 <= 8 ? `puan ${b.seviye}` : `sv ${b.seviye}`);
const kisaYer = (x: Skill) => (x.b ? `${yer(x.b)} · ${gereken(x.b)}` : x.s?.grup === 'canavar' ? `Canavar: ${x.s.kullanan?.slice(0, 3).join(', ') ?? ''}` : `Eşya: ${x.s?.kullanan?.slice(0, 2).join(', ') ?? ''}`);

const degisti = () => (Object.keys(taslak) as Alan[]).length > 0 || hatali.size > 0;
const deger = (alan: Alan): number | null | undefined => (alan in taslak ? taslak[alan] : secili?.s?.degerler[alan]);
window.addEventListener('beforeunload', (e) => { if (degisti()) e.preventDefault(); });
const baslikGuncelle = kaydetDugmesiKur(degisti, kaydet);

// ---- Süzgeçler ve liste ----
function filtreDugmesi(ad: string, secilen: boolean, sec: () => void): HTMLButtonElement {
  return el('button', { className: secilen ? 'secili' : '', onclick: () => { sec(); sayfa = 1; bul<HTMLInputElement>('ara').value = ''; bul<HTMLInputElement>('bosSans').checked = false; suzgecCiz(); listeCiz(); } }, ad);
}
const oyuncuGrubu = () => filtre.grup === 'karus' || filtre.grup === 'elmorad';
/** Seçili ulus + sınıf + kademedeki oyuncu skill'leri. */
const kademedekiler = () => skiller.filter(({ b }) => b && (b.sayfa < 2000) === (filtre.grup === 'karus') && sinifAilesi(b.sayfa) === filtre.sinif && kademe(b.sayfa) === filtre.kademe);

function suzgecCiz(): void {
  // solda yalnız ulus/grup; sağda (önizlemenin üstünde) sınıf, altında kademe, onun altında o sınıfın ağaçları (oyundaki skill penceresinin sekmeleri)
  const sira = (...dugmeler: HTMLElement[]) => el('div', { className: 'dugmeler' }, ...dugmeler);
  const solda = [sira(...GRUPLAR.map(([g, ad]) => filtreDugmesi(ad, filtre.grup === g, () => { filtre.grup = g; })))];
  const sagda: HTMLElement[] = [];
  if (oyuncuGrubu()) {
    const agaclar = [...new Set(kademedekiler().map((x) => x.b!.sayfa % 10))].sort((a, b) => a - b);
    if (!agaclar.includes(filtre.agac)) filtre.agac = agaclar[0] ?? 0;
    sagda.push(
      sira(...SINIFLAR.map((ad, i) => filtreDugmesi(ad, filtre.sinif === i + 1, () => { filtre.sinif = i + 1; }))),
      sira(...KADEMELER.map((ad, i) => filtreDugmesi(ad, filtre.kademe === i, () => { filtre.kademe = i; }))),
      sira(...agaclar.map((a) => filtreDugmesi(agacAdi(filtre.sinif, a), filtre.agac === a, () => { filtre.agac = a; }))));
  }
  bul('suzgec').replaceChildren(...solda);
  bul('sinifSecimi').replaceChildren(...sagda);
}

/** Arama ya da "boş şans" açıksa bütün skill'lerde bakılır; yoksa seçili süzgeçte. */
function gorunecekler(): Skill[] {
  const q = bul<HTMLInputElement>('ara').value.trim().toLocaleLowerCase('en'), bos = bul<HTMLInputElement>('bosSans').checked;
  if (!q && !bos) return oyuncuGrubu() ? kademedekiler().filter((x) => x.b!.sayfa % 10 === filtre.agac) : skiller.filter((x) => !x.b && x.s?.grup === filtre.grup);
  return skiller.filter((x) => (!bos || (x.s && 'etkiSansi' in x.s.degerler && !x.s.degerler.etkiSansi))
    && (!q || x.ad.toLocaleLowerCase('en').includes(q) || String(x.no).startsWith(q) || !!x.s?.kullanan?.some((k) => k.toLocaleLowerCase('en').includes(q))));
}

const resimGozcu = new IntersectionObserver((girdiler) => {
  for (const g of girdiler) {
    if (!g.isIntersecting) continue;
    resimGozcu.unobserve(g.target);
    const img = g.target as HTMLImageElement;
    void kucukResim(Number(img.dataset.model)).then((url) => { if (url) img.src = url; });
  }
}, { rootMargin: '100px' });

/** Oyuncu skill'inde skill simgesi, eşyada eşya simgesi, canavarda canavarın küçük resmi. */
function simge(x: Skill, gozle = true): HTMLElement {
  const yol = x.b?.simge ? `/beceri/${x.b.simge}` : x.s?.simge ? `/esya/${x.s.simge}` : '';
  if (yol) return el('img', { className: 'beceri-simge', src: yol, alt: '' });
  if (!x.s?.model) return el('span', { className: 'beceri-simge' });
  const img = el('img', { className: 'beceri-simge', alt: '' });
  img.dataset.model = String(x.s.model);
  if (gozle) resimGozcu.observe(img); else void kucukResim(x.s.model).then((url) => { if (url) img.src = url; });
  return img;
}

function listeCiz(): void {
  const uygun = gorunecekler(), adet = Math.max(1, Math.ceil(uygun.length / SAYFA_BOYU));
  sayfa = Math.min(sayfa, adet);
  const gorunen = uygun.slice((sayfa - 1) * SAYFA_BOYU, sayfa * SAYFA_BOYU);
  bul('sayac').textContent = `${uygun.length} skill`;
  sayfaDugmeleriCiz(sayfa, adet, (n) => { sayfa = n; listeCiz(); bul('liste').scrollTop = 0; });
  const kaydirma = bul('liste').scrollTop;
  resimGozcu.disconnect();
  resimleriSinirla(new Set(gorunen.flatMap((x) => (x.s?.model ? [x.s.model] : []))));
  bul('liste').replaceChildren(...gorunen.map((x) => el('div', { className: `satir canavar${secili?.no === x.no ? ' secili' : ''}`, onclick: () => sec(x) }, simge(x),
    el('div', {}, el('div', {}, `${x.ad} `, el('small', {}, `#${x.no}`)), el('small', {}, kisaYer(x))))));
  bul('liste').scrollTop = kaydirma;
}

// ---- Seçili skill ----
function sec(x: Skill): void {
  if (x.no === secili?.no) return;
  if (degisti() && !confirm('Kaydedilmemiş değişiklikler silinecek. Devam edilsin mi?')) return;
  secili = x; taslak = {}; hatali = new Set(); mesaj = ''; kopyaIsaretli = true;
  listeCiz(); detayCiz(); bul('detay').scrollTop = 0;
}

// Karakter + animasyon + efekt önizlemesi (onizleme.ts, bold). Düzenlenen menzil/hazırlık kaydedilmeden de önizlemeye yansır.
const onizleme = new SkillOnizleme();
(window as unknown as { keSkillOnizleme: SkillOnizleme }).keSkillOnizleme = onizleme; // tarayıcı testi için
let onizlemeBekle = 0;
function onizlemeGoster(): void {
  clearTimeout(onizlemeBekle);
  onizlemeBekle = window.setTimeout(() => {
    const x = secili, s = x?.s;
    if (!x) return;
    const beceri = (x.b ?? s?.onizleme ?? { no: x.no, ad: x.ad }) as Parameters<SkillOnizleme['goster']>[0];
    void onizleme.goster(beceri, s ? { tip: s.tip, moral: s.moral, hazirlik: deger('hazirlik') ?? s.hazirlik, menzil: deger('menzil') ?? s.menzil, model: s.grup === 'canavar' ? s.model : undefined } : undefined);
  }, 150);
}

function alanSatiri(alan: Alan, durum: () => void): HTMLElement {
  const s = secili!.s!, t = ALANLAR[alan], ilk = s.degerler[alan];
  const girdi = el('input', { className: `kisa${hatali.has(alan) ? ' hatali' : ''}`, inputMode: 'decimal', value: ekranYazisi(alan, deger(alan)), ariaLabel: t.ad, id: `alan-${alan}` });
  const eski = el('div', { className: 'uyari' });
  const eskiYaz = () => { eski.textContent = hatali.has(alan) ? `${yaziDegeri(alan, t.enAz)} – ${yaziDegeri(alan, t.enCok)} arası bir sayı yazın` : alan in taslak ? `Kayıtlı: ${yaziDegeri(alan, ilk)} → yeni: ${yaziDegeri(alan, taslak[alan])}` : ''; };
  girdi.oninput = () => {
    const yazi = girdi.value.trim(), v = hamDeger(alan, yazi);
    hatali.delete(alan); delete taslak[alan];
    // Dokunulmamış yazı değişiklik sayılmaz (yuvarlama ham değeri oynatmasın; aralık dışı eski değer hata vermesin).
    if (yazi !== ekranYazisi(alan, ilk)) {
      if (v === null) hatali.add(alan); else if (v !== ilk && !(alan === 'etkiSansi' && v === 0 && !ilk)) taslak[alan] = v;
    }
    girdi.classList.toggle('hatali', hatali.has(alan));
    eskiYaz(); durum();
    if (alan === 'menzil' || alan === 'hazirlik') onizlemeGoster();
  };
  eskiYaz();
  let ipucu = alan === 'isabet' ? (s.isabetTuru ? 'Tutma yüzdesi (ıskaların dörtte biri yine isabet sayılır).' : 'İsabet formülünün çarpanı: 100 = olağan.') : t.ipucu;
  // 400000 altı (sınıf ve çoğu canavar skill'i) eksi sayıyı formülle büyütüp küçültür; üstü olduğu gibi uygular.
  if (alan === 't3Ilk' || alan === 't3Sureli') {
    ipucu += secili!.no < 400000 ? ' Hasar oyunda karakterin gücü ve hedefin direnciyle değişir.' : ' Sayı olduğu gibi uygulanır.';
    if (s.mana) ipucu += ' Bu skill canı değil manayı değiştirir.';
  }
  return el('tr', {}, el('td', {}, t.ad, ipucu ? el('div', { className: 'kucuk' }, ipucu) : null), el('td', { className: 'tek' }, girdi, ` ${t.birim}`, eski));
}

/** "Diğer kopyalara da uygula": aynı skill'in Karus/El Morad × kademe kopyaları, şimdiki farklarıyla. */
function kopyaBolumu(): HTMLElement | null {
  const x = secili!;
  if (!x.b || !x.s) return null;
  const digerleri = kopyalar(x.b, beceriler).flatMap((b) => skiller.filter((y) => y.no === b.no && y.s));
  if (!digerleri.length) return null;
  const kutu = el('input', { type: 'checkbox', checked: kopyaIsaretli, id: 'kopyalaraUygula' });
  kutu.onchange = () => { kopyaIsaretli = kutu.checked; };
  const farklar = (y: Skill) => ALAN_SIRASI.filter((a) => a in x.s!.degerler && a in y.s!.degerler && y.s!.degerler[a] !== x.s!.degerler[a]).map((a) => `${ALANLAR[a].ad}: ${yaziDegeri(a, y.s!.degerler[a])}`).join(', ');
  return el('div', {},
    el('label', {}, kutu, ` Değişiklik diğer ${digerleri.length} kopyaya da uygulansın`),
    el('div', { className: 'kucuk' }, 'Yalnız burada değiştirdiğiniz alanlar yazılır.'),
    el('div', { className: 'kopya-listesi' }, ...digerleri.map((y) => el('div', { className: 'satir kucuk', onclick: () => sec(y) }, `${yer(y.b!)} · ${gereken(y.b!)} #${y.no} · ${farklar(y) ? `farklı → ${farklar(y)}` : 'aynı değerler'}`))));
}

function detayCiz(): void {
  const x = secili;
  if (!x) return;
  const s = x.s;
  const kaydetDugmesi = el('button', { className: 'ana', id: 'skillKaydet', onclick: () => void kaydet() }, 'Kaydet');
  const vazgec = el('button', { onclick: () => { taslak = {}; hatali = new Set(); detayCiz(); onizlemeGoster(); } }, 'Vazgeç');
  const durum = () => { kaydetDugmesi.disabled = !degisti() || hatali.size > 0; vazgec.disabled = !degisti(); baslikGuncelle(); };
  const satirlar = s ? (Object.keys(BOLUM_ADI) as Bolum[]).flatMap((bolum) => {
    const alanlar = ALAN_SIRASI.filter((a) => a in s.degerler && ALANLAR[a].bolum === bolum);
    return alanlar.length ? [el('tr', { className: 'bolum' }, el('th', { colSpan: 2 }, BOLUM_ADI[bolum])), ...alanlar.map((a) => alanSatiri(a, durum))] : [];
  }) : [];
  const etkisizler = s?.etkisiz.map(([ad, neden]) => el('tr', { className: 'etkisiz' }, el('td', {}, ad), el('td', {}, `oyunda etkisi yok: ${neden}`))) ?? [];
  const aciklama = x.b?.aciklama ?? (s?.onizleme?.aciklama as string | undefined);
  if (!onizleme.kap.isConnected) bul('onSutun').append(onizleme.kap);
  bul('ayrinti').replaceChildren(...[
    el('div', { className: 'ust' }, simge(x, false), el('div', {},
      el('h2', {}, x.ad, ' ', el('small', {}, `#${x.no}`)),
      el('div', {}, x.b ? `${yer(x.b)} · ${gereken(x.b)}` : s?.grup === 'canavar' ? 'Canavar skill’i' : 'Eşya (iksir/parşömen) skill’i'),
      s?.kullanan ? el('div', { className: 'kucuk' }, `${s.grup === 'esya' ? 'Eşyalar' : 'Kullananlar'}: ${s.kullanan.join(', ')}${s.kullananAdedi! > s.kullanan.length ? ` … (toplam ${s.kullananAdedi})` : ''}`) : null)),
    aciklama ? el('p', { className: 'aciklama-yazisi' }, aciklama) : null,
    mesaj ? el('div', { className: 'kutu tamam' }, mesaj) : null,
    s?.grup === 'canavar' && s.kullananAdedi! > 1 ? el('div', { className: 'kutu' }, `Bu skill’i ${s.kullananAdedi} farklı adda canavar/NPC kullanıyor: değişiklik hepsini etkiler.`) : null,
    x.b && x.b.seviye > BECERI_EN_YUKSEK ? el('div', { className: 'kutu' }, `Bu skill oyunda kapalı: skill’ler en çok ${BECERI_EN_YUKSEK}’e kadar açılır.`) : null,
    el('div', { className: 'alanlar' },
      s ? el('table', {}, ...satirlar, ...etkisizler) : el('div', { className: 'kutu' }, 'Bu skill sunucunun veritabanında yok: ayarlanamaz.'),
      satirlar.length ? kopyaBolumu() : null,
      satirlar.length ? el('div', { className: 'dugmeler' }, kaydetDugmesi, vazgec) : null),
  ].filter((c) => c !== null) as Node[]);
  durum();
  onizlemeGoster();
}

async function kaydet(): Promise<void> {
  const x = secili;
  if (!x?.s || !degisti()) return;
  if (hatali.size) return alert('Önce kırmızı alanları düzeltin. Hiçbir şey kaydedilmedi.');
  const yenidenBaslat = 't7Hasar' in taslak ? 'Dikkat: bu hasar değeri için sunucunun yeniden başlatılması gerekir.' : '';
  const digerleri = x.b && kopyaIsaretli ? kopyalar(x.b, beceriler).map((b) => b.no).filter((no) => skiller.some((y) => y.no === no && y.s)) : [];
  try {
    const r = await istek<{ kayit: { skiller: unknown[] } | null; uyari?: string }>('kaydet', { no: x.no, onceki: x.s.degerler, yeni: { ...x.s.degerler, ...taslak }, kopyalar: digerleri });
    mesaj = [r.kayit ? `Kaydedildi (${r.kayit.skiller.length} skill).` : 'Değişen bir şey yok.', r.uyari, r.kayit ? UYGULA : '', yenidenBaslat].filter(Boolean).join(' ');
    taslak = {};
    await yukle();
  } catch (e) { hataGoster(e); }
}

// ---- Değişiklik geçmişi ----
interface GecmisSatiri { no: string; zaman: string; geriAlma: boolean; skill: number; ad: string; diger: number; once: string; sonra: string; bozuk?: number }
async function gecmisPenceresi(): Promise<void> {
  let kayitlar: GecmisSatiri[];
  try { kayitlar = await istek('gecmis'); } catch (e) { return hataGoster(e); }
  const git = (k: GecmisSatiri) => { const x = skiller.find((y) => y.no === k.skill); if (x) { pencereKapat(); sec(x); } };
  pencereAc('Değişiklik geçmişi (en yeni üstte; satıra tıklayınca skill açılır)', el('div', { className: 'sonuclar' }, ...(kayitlar.length ? kayitlar.map((k) => (k.bozuk ? el('div', { className: 'uyari' }, `Geçmiş dosyasında ${k.bozuk} satır okunamadı; atlandı.`)
    : el('div', { className: 'satir', tabIndex: 0, onclick: () => git(k), onkeydown: (o) => { if (o.key === 'Enter' && o.target === o.currentTarget) git(k); } },
      el('div', {}, `${new Date(k.zaman).toLocaleString('tr-TR')} · ${k.ad} #${k.skill}${k.diger ? ` (+${k.diger} kopya)` : ''}${k.geriAlma ? ' (geri alma)' : ''} `,
        el('button', { onclick: async (o) => {
          o.stopPropagation();
          if (degisti() && !confirm('Açık skill’deki kaydedilmemiş değişiklikler silinecek. Devam?')) return;
          try {
            const r = await istek<{ uyari?: string }>('geri-al', { no: k.no });
            mesaj = ['Geri alındı.', r.uyari, UYGULA].filter(Boolean).join(' '); taslak = {}; hatali = new Set();
            await yukle(); await gecmisPenceresi();
          } catch (e) { hataGoster(e); }
        } }, 'Geri al')),
      el('small', {}, `Önce: ${k.once}`), el('br'), el('small', {}, `Sonra: ${k.sonra}`)))) : [el('small', {}, 'Henüz değişiklik yok.')])));
}

async function yukle(): Promise<void> {
  const [liste, bilgiler] = await Promise.all([
    fetch('/beceri/beceriler.json').then((r) => r.json() as Promise<Beceri[]>),
    istek<SkillBilgisi[]>('liste'),
  ]);
  beceriler = liste;
  const bilgi = new Map(bilgiler.map((s) => [s.no, s])), oyuncu = new Set(liste.map((b) => b.no));
  skiller = [
    ...liste.map((b) => ({ no: b.no, ad: b.ad, b, s: bilgi.get(b.no) })),
    ...bilgiler.filter((s) => !oyuncu.has(s.no)).map((s) => ({ no: s.no, ad: s.ad!, s })).sort((a, b) => a.ad.localeCompare(b.ad, 'en') || a.no - b.no),
  ];
  if (secili) secili = skiller.find((x) => x.no === secili!.no) ?? null;
  suzgecCiz(); listeCiz(); detayCiz();
}

bul('ara').oninput = () => { sayfa = 1; listeCiz(); };
bul('bosSans').onchange = () => { sayfa = 1; listeCiz(); };
bul('gecmisDugme').onclick = () => void gecmisPenceresi();
yukle().catch((e) => { bul('liste').textContent = `Liste alınamadı: ${(e as Error).message}`; });
