// Item Editor'ün yazan tarafı: sütun düzenleme, fiyat, yeni eşya (kopya), bekleyenler + Uygula, geçmiş. Her şey önce BEKLEYENE yazılır;
// oyuna yalnız "Uygula" ile girer. Uç nokta ve biçimler: client/vite.esya.ts, araclar/oyun/esya-yaz.ts (Node'a bağlı olduğundan buradan alınamaz).
import { bul, el, hataGoster, istekci, pencereAc, pencereKapat, pencereKirliAyarla } from '../ganimet/ortak';

export const istek = istekci('/__esya');

type Deger = number | string | null;
type Tur = 'degisiklik' | 'yeni' | 'silme';
interface Ayrinti {
  bolumler: { ad: string; alanlar: [string, string][] }[]; fiyat: { alis: number; satis: number; kural: '' | 'tam' | 'npc' } | null; elde: boolean;
  durum: '' | 'yeni' | 'silme'; kaynak?: number; bekleyen: Record<string, Deger>; saltOkunur: string[]; riskli: string[];
}
interface Bekleyenler { ogeler: { no: number; ad: string; tur: Tur; kaynak?: number; alanlar: [string, Deger, Deger][] }[]; kuralDosyasi: boolean; oyundakiler: string[]; mesgul: boolean }
interface Gecmis { kayitlar: { no: string; zaman: string; ogeler: { esya: number; ad: string; tur: Tur; alanlar: Record<string, { once: Deger; sonra: Deger }> }[] }[]; bozuk: number }

const SORU = 'Kaydedilmemiş değişiklikler silinecek. Devam edilsin mi?';
const UYGULA_NOTU = 'Oyunda geçerli olması için "Bekleyenler" penceresinden Uygula.';
const FIYAT_SUTUNLARI = ['BuyPrice', 'SellPrice', 'SellNpcType', 'SellNpcPrice'];
const sayi = (n: number) => n.toLocaleString('tr-TR');
const yazi = (v: Deger | undefined) => String(v ?? '') || '(boş)';
/** NPC'ye satış fiyatı (araclar/oyun/ganimet-duzenle.ts satisHesapla ile aynı kural). */
const satisFiyati = (alis: number, sellPrice: number, tur: number, npc: number) => (tur === 1 && npc > 0 ? npc : sellPrice === 1 ? alis : Math.floor(alis / 6));

let bag: { esyaAc: (no: number) => void; idDugmesi: (no: number) => HTMLElement };
/** Açık eşya penceresinin sağ yanı (taslağı olan tek yer). */
let panel: { kirli: () => boolean; kaydet: () => void } | null = null;
const acikBolumler = new Set(['Genel', 'Fiyat']);
let uygulaniyor = false;

const anaPencere = bul<HTMLDialogElement>('pencere'), alt = bul<HTMLDialogElement>('alt');
export const kirli = (): boolean => anaPencere.open && !!panel?.kirli();
/** Kaydedilmemiş değişiklik varken başka numaraya geçmeden önce sorar. */
export const gecilebilir = (): boolean => !kirli() || confirm(SORU);
/** pencereAc'tan sonra: kapatırken de sorulsun. */
export const kapatirkenSor = (): void => pencereKirliAyarla(kirli, SORU);

/** Eşya penceresinin üstünde açılan ikinci küçük pencere. */
function altAc(baslik: string, ...icerik: Node[]): void {
  alt.replaceChildren(el('div', { className: 'dugmeler' }, el('strong', {}, baslik), uygulaniyor ? null : el('button', { type: 'button', className: 'sag', onclick: () => alt.close() }, 'Kapat')), ...icerik);
  if (!alt.open) alt.showModal();
}
const dolu = (...l: (Node | null)[]): Node[] => l.filter((x): x is Node => !!x);
const kutucuk = (kutu: HTMLInputElement, metin: string, ipucu = '') => el('label', { title: ipucu }, kutu, ` ${metin}`);

// ---- Sağ yan: bütün sütunlar ----
/** Numaranın sütunlarını sag içine düzenlenebilir çizer; dönen işlev başka numarayla yeniden çizer. */
export function ayrintiPaneli(sag: HTMLElement): (no: number, ad: string, mesaj?: string) => Promise<void> {
  let sira = 0;
  panel = null;
  const goster = async (no: number, ad: string, mesaj = ''): Promise<void> => {
    const bu = ++sira, kaydirma = mesaj ? sag.scrollTop : 0;
    panel = null;
    sag.replaceChildren(el('p', { className: 'kucuk' }, 'Yükleniyor…'));
    try {
      const a = await istek<Ayrinti>(`esya?no=${no}`);
      if (bu !== sira) return;
      ciz(no, ad, a, mesaj);
      sag.scrollTop = kaydirma;
    } catch (e) {
      if (bu === sira) sag.replaceChildren(el('p', { className: 'uyari' }, (e as Error).message));
    }
  };

  function ciz(no: number, ad: string, a: Ayrinti, mesaj: string): void {
    const taslak = new Map<string, string>(), kayitli = new Map(a.bolumler.flatMap((b) => b.alanlar));
    /** Bekleyen varsa o, yoksa veritabanındaki (yeni eşyada kaynaktaki) değer. */
    const deger = (s: string) => (s in a.bekleyen ? String(a.bekleyen[s] ?? '') : kayitli.get(s) ?? '');
    const silinecek = a.durum === 'silme';
    const kaydetDugmesi = el('button', { type: 'button', className: 'ana', id: 'esyaKaydet', onclick: () => void kaydet() }, 'Kaydet');
    const vazgecDugmesi = el('button', { type: 'button', id: 'esyaVazgec', onclick: () => void goster(no, ad) }, 'Vazgeç');
    const aile = el('input', { type: 'checkbox', id: 'aileyeUygula' });
    const durum = () => { kaydetDugmesi.disabled = vazgecDugmesi.disabled = !taslak.size; kaydetDugmesi.classList.toggle('kirli', !!taslak.size); };
    const temiz = () => { if (!taslak.size) return true; alert('Önce alanlardaki değişikliği kaydedin ya da vazgeçin.'); return false; };

    async function kaydet(): Promise<void> {
      if (!taslak.size || sag.inert) return;
      const riskli = [...taslak.keys()].filter((s) => a.riskli.includes(s));
      if (riskli.length && !confirm(`${riskli.join(', ')}: riskli alan. Yanlış değer eşyayı bozabilir (yükseltme kuralları, çantadaki adetler, takılı eşya).\n\nYine de değiştirilsin mi?`)) return;
      sag.inert = true; // kayıt sürerken yazılan, yeniden çizimde kaybolmasın
      try {
        const r = await istek<{ adet: number }>('degistir', { no, alanlar: Object.fromEntries(taslak), aile: aile.checked, riskOnay: riskli.length > 0 });
        void bekleyenSayaci();
        await goster(no, ad, `Kaydedildi (${r.adet} eşya, bekleyenlere). ${UYGULA_NOTU}`);
      } catch (e) { hataGoster(e); } finally { sag.inert = false; }
    }

    const satir = ([sutun]: [string, string]) => {
      const ilk = deger(sutun), bekliyor = sutun in a.bekleyen;
      const adHucresi = el('td', {}, sutun, a.riskli.includes(sutun) ? el('span', { className: 'uyari', title: 'Riskli alan: yanlış değer eşyayı bozabilir' }, ' ⚠') : null);
      if (silinecek || a.saltOkunur.includes(sutun)) return el('tr', {}, adHucresi, el('td', {}, ilk));
      const girdi = el('input', { value: ilk, ariaLabel: sutun, autocomplete: 'off' });
      girdi.dataset.sutun = sutun;
      const tr = el('tr', { className: bekliyor ? 'bekliyor' : '' }, adHucresi,
        el('td', {}, girdi, bekliyor ? el('small', {}, `bekliyor · ${a.durum === 'yeni' ? 'kaynakta' : 'veritabanında'}: ${yazi(kayitli.get(sutun))}`) : null));
      girdi.oninput = () => { if (girdi.value === ilk) taslak.delete(sutun); else taslak.set(sutun, girdi.value); tr.classList.toggle('degisti', taslak.has(sutun)); durum(); };
      return tr;
    };

    const geriCek = el('button', { type: 'button', className: 'geri-cek', onclick: async () => {
      if (!temiz()) return;
      try {
        await istek('vazgec', { no });
        void bekleyenSayaci();
        if (a.durum === 'yeni') pencereKapat(); else await goster(no, ad, 'Bu eşyanın bekleyeni geri çekildi.');
      } catch (e) { hataGoster(e); }
    } }, 'Geri çek');
    const adet = Object.keys(a.bekleyen).length;
    const bekleyenYazisi = a.durum === 'yeni' ? `Henüz uygulanmamış yeni eşya (kaynak ${a.kaynak}).` : silinecek ? 'Bu eşya silinmeyi bekliyor.' : adet ? `Bu eşyada ${adet} bekleyen değişiklik var.` : '';

    let fiyatSatiri: HTMLElement | null = null;
    if (a.fiyat) {
      const kural = { '': '', tam: ' (tam fiyata satılır)', npc: ' (NPC sabit fiyat öder)' }[a.fiyat.kural];
      const [alis, sp, tur, npc] = FIYAT_SUTUNLARI.map((s) => Number(deger(s)));
      fiyatSatiri = el('p', { className: 'fiyat-satiri' }, `Alış: ${sayi(a.fiyat.alis)} · Satış: ${sayi(a.fiyat.satis)}${kural}`,
        FIYAT_SUTUNLARI.some((s) => s in a.bekleyen) ? el('span', { className: 'uyari' }, ` → bekleyen: Alış ${sayi(alis)} · Satış ${sayi(satisFiyati(alis, sp, tur, npc))}`) : null);
    }

    sag.replaceChildren(...dolu(
      el('div', { className: 'islem' },
        silinecek ? null : el('div', { className: 'dugmeler' }, kaydetDugmesi, vazgecDugmesi, kutucuk(aile, 'ailenin hepsine uygula', 'Aynı numara ailesinin bütün üyelerine yazılır; ad verilirse her üye kendi (+N) ekini korur.'),
          el('button', { type: 'button', id: 'fiyatDugme', className: 'sag', onclick: () => { if (temiz()) fiyatPenceresi(no, ad, deger, (m) => void goster(no, ad, m)); } }, 'Fiyat…'),
          a.durum === 'yeni' ? null : el('button', { type: 'button', id: 'kopyaDugme', onclick: () => { if (temiz()) void kopyaPenceresi(no, ad); } }, 'Yeni eşya olarak kopyala…'))),
      el('div', { className: 'dugmeler' }, el('strong', {}, `${ad} · ${no}`), bag.idDugmesi(no),
        a.durum === 'yeni' ? el('small', {}, 'henüz oyunda değil') : a.elde ? el('span', { className: 'elde' }, '● oyunda var') : el('small', {}, 'oyunda elde edilemiyor')),
      mesaj ? el('div', { className: 'kutu tamam' }, mesaj) : null,
      bekleyenYazisi ? el('div', { className: 'kutu bekleyen-kutusu' }, `${bekleyenYazisi} `, geriCek) : null,
      fiyatSatiri,
      ...a.bolumler.filter((b) => b.alanlar.length).map((b) => {
        const d = el('details', { className: 'katlanir', open: acikBolumler.has(b.ad) }, el('summary', {}, el('h3', {}, b.ad)), el('table', {}, ...b.alanlar.map(satir)));
        d.ontoggle = () => { if (d.open) acikBolumler.add(b.ad); else acikBolumler.delete(b.ad); };
        return d;
      }),
    ));
    durum();
    panel = { kirli: () => taslak.size > 0, kaydet: () => void kaydet() };
  }
  return goster;
}

/** Henüz uygulanmamış kopyanın penceresi: listede ve /grup'ta yoktur, yalnız alanları gösterilir. */
function yeniEsyaPenceresi(no: number, ad: string, mesaj = ''): void {
  const sag = el('div', { className: 'pencere-sag' }), goster = ayrintiPaneli(sag);
  pencereAc(`Yeni eşya · ${no} (henüz uygulanmadı)`, el('div', { className: 'pencere-govde' }, sag));
  kapatirkenSor();
  void goster(no, ad, mesaj);
}

// ---- Fiyat ----
function fiyatPenceresi(no: number, ad: string, deger: (sutun: string) => string, bitti: (mesaj: string) => void): void {
  const alisIlk = deger('BuyPrice') || '0';
  const sabitIlk = Number(deger('SellNpcType')) === 1 && Number(deger('SellNpcPrice')) > 0 ? deger('SellNpcPrice') : '';
  const tamFiyat = Number(deger('SellPrice')) === 1;
  const alis = el('input', { id: 'fiyatAlis', inputMode: 'numeric', value: alisIlk, autocomplete: 'off' });
  const otomatik = el('input', { type: 'radio', name: 'satisTuru', id: 'satisOtomatik', checked: !sabitIlk });
  const sabit = el('input', { type: 'radio', name: 'satisTuru', id: 'satisSabit', checked: !!sabitIlk });
  const satis = el('input', { id: 'fiyatSatis', inputMode: 'numeric', value: sabitIlk, autocomplete: 'off', ariaLabel: 'Sabit satış fiyatı' });
  const aile = el('input', { type: 'checkbox', id: 'fiyatAile' });
  const ozet = el('p', { className: 'kucuk' });
  const ciz = () => {
    satis.disabled = !sabit.checked;
    const a = Number(alis.value), s = sabit.checked ? Number(satis.value) : satisFiyati(a, tamFiyat ? 1 : 0, 0, 0);
    ozet.textContent = Number.isFinite(a) && Number.isFinite(s) ? `Oyuncu NPC'den ${sayi(a)} coine alır, ${sayi(s)} coine satar.` : '';
  };
  alis.oninput = satis.oninput = otomatik.onchange = sabit.onchange = ciz;
  const kaydet = el('button', { type: 'button', className: 'ana', id: 'fiyatKaydet' }, 'Kaydet');
  kaydet.onclick = async () => {
    const alanlar: Record<string, string> = {}, yeniSabit = sabit.checked ? satis.value.trim() : '';
    if (sabit.checked && !(Number(yeniSabit) >= 1)) return alert('Sabit satış fiyatı 1 ya da daha büyük bir sayı olmalı.');
    if (alis.value.trim() !== alisIlk) alanlar.BuyPrice = alis.value.trim();
    if (yeniSabit !== sabitIlk) Object.assign(alanlar, yeniSabit ? { SellNpcType: '1', SellNpcPrice: yeniSabit } : { SellNpcType: '0', SellNpcPrice: '0' });
    if (!Object.keys(alanlar).length) return alert('Değişen bir şey yok.');
    kaydet.disabled = true;
    try {
      const r = await istek<{ adet: number }>('degistir', { no, alanlar, aile: aile.checked });
      alt.close(); void bekleyenSayaci();
      bitti(`Fiyat kaydedildi (${r.adet} eşya, bekleyenlere). ${UYGULA_NOTU}`);
    } catch (e) { hataGoster(e); kaydet.disabled = false; }
  };
  altAc(`Fiyat · ${ad} · ${no}`,
    el('p', {}, el('label', {}, 'Alış fiyatı (coin) ', alis)),
    el('p', {}, kutucuk(otomatik, `Satış otomatik (${tamFiyat ? 'alışın tamamı' : 'alış ÷ 6'})`)),
    el('p', {}, kutucuk(sabit, 'Satış sabit: '), ' ', satis),
    ozet,
    el('p', {}, kutucuk(aile, 'ailenin hepsine uygula')),
    el('div', { className: 'dugmeler' }, kaydet));
  ciz();
}

// ---- Yeni eşya (kopya) ----
async function kopyaPenceresi(kaynak: number, kaynakAdi: string): Promise<void> {
  let oneri: number;
  try { oneri = (await istek<{ no: number }>(`numara-oner?kaynak=${kaynak}`)).no; } catch (e) { return hataGoster(e); }
  const numara = el('input', { id: 'kopyaNo', inputMode: 'numeric', value: String(oneri), maxLength: 9, autocomplete: 'off' });
  const ad = el('input', { id: 'kopyaAd', placeholder: kaynakAdi, size: 32, autocomplete: 'off' });
  const aile = el('input', { type: 'checkbox', id: 'kopyaAile' });
  aile.onchange = () => { numara.disabled = aile.checked; };
  const yap = el('button', { type: 'button', className: 'ana', id: 'kopyaYap' }, 'Kopyala');
  yap.onclick = async () => {
    yap.disabled = true;
    try {
      const r = await istek<{ numaralar: number[] }>('yeni', { kaynak, no: aile.checked ? undefined : numara.value.trim(), ad: ad.value.trim() || undefined, aile: aile.checked });
      alt.close(); void bekleyenSayaci();
      const ilk = r.numaralar.find((n) => n % 1000 === kaynak % 1000) ?? r.numaralar[0];
      yeniEsyaPenceresi(ilk, ad.value.trim() || kaynakAdi, `${r.numaralar.length} yeni eşya bekleyenlere eklendi (${r.numaralar[0]}${r.numaralar.length > 1 ? ` – ${r.numaralar.at(-1)}` : ''}). ${UYGULA_NOTU}`);
    } catch (e) { hataGoster(e); yap.disabled = false; }
  };
  altAc(`Yeni eşya: ${kaynakAdi} · ${kaynak} kopyası`,
    el('p', {}, el('label', {}, 'Yeni numara ', numara), el('br'), el('small', {}, `9 hane; ${String(kaynak).slice(0, 3)} ile başlamalı.`)),
    el('p', {}, el('label', {}, 'Ad (boşsa aynı kalır) ', ad), el('br'), el('small', {}, 'Veritabanı ş, ğ, ı, İ harflerini saklayamaz.')),
    el('p', {}, kutucuk(aile, 'bütün aileyi kopyala', 'Numaralar otomatik verilir; her kopya kendi (+N) ekini korur.')),
    el('div', { className: 'dugmeler' }, yap));
}

// ---- Bekleyenler ve Uygula ----
const bekleyenDugme = bul<HTMLButtonElement>('bekleyenDugme');
function sayacYaz(n: number): void {
  bekleyenDugme.textContent = n ? `Bekleyenler (${n})` : 'Bekleyenler';
  bekleyenDugme.classList.toggle('kirli', n > 0);
}
const bekleyenSayaci = () => istek<Bekleyenler>('bekleyen').then((b) => sayacYaz(b.ogeler.length), () => {});
const oyuncuUyarisi = (l: string[]) => `Oyunda ${l.length} kişi var: ${l.join(', ')}. Yeniden başlatma onları oyundan atar.`;
const TUR_ADI: Record<Tur, string> = { degisiklik: 'değişiklik', yeni: 'yeni eşya', silme: 'silinecek' };

async function bekleyenPenceresi(mesaj = ''): Promise<void> {
  let b: Bekleyenler;
  try { b = await istek('bekleyen'); } catch (e) { return hataGoster(e); }
  sayacYaz(b.ogeler.length);
  const vazgec = async (govde: { no?: number }) => {
    try { await istek('vazgec', govde); await bekleyenPenceresi(); } catch (e) { hataGoster(e); }
  };
  pencereAc('Bekleyen değişiklikler (henüz oyunda değil)', ...dolu(
    mesaj ? el('div', { className: 'kutu tamam' }, mesaj) : null,
    b.mesgul ? el('div', { className: 'kutu' }, 'Şu an bir uygulama sürüyor; bitmesini bekle.') : null,
    b.oyundakiler.length && b.ogeler.length ? el('div', { className: 'kutu' }, oyuncuUyarisi(b.oyundakiler)) : null,
    el('div', { className: 'sonuclar' }, ...(b.ogeler.length ? b.ogeler.map((o) => el('div', { className: 'kayit' },
      el('div', { className: 'dugmeler' }, el('strong', {}, `${o.ad} · ${o.no}`), el('small', {}, `${TUR_ADI[o.tur]}${o.kaynak ? ` (kaynak ${o.kaynak})` : ''}`),
        el('button', { type: 'button', className: 'sag ac', onclick: () => { if (o.tur === 'yeni') yeniEsyaPenceresi(o.no, o.ad); else bag.esyaAc(o.no); } }, 'Aç'),
        el('button', { type: 'button', className: 'geri-cek', onclick: () => void vazgec({ no: o.no }) }, 'Geri çek')),
      ...o.alanlar.map(([s, once, sonra]) => el('div', { className: 'kucuk' }, `${s}: ${yazi(once)} → ${yazi(sonra)}`))))
      : [el('p', { className: 'kucuk' }, 'Bekleyen değişiklik yok.')])),
    b.ogeler.length ? el('div', { className: 'dugmeler' },
      el('button', { type: 'button', className: 'ana', id: 'uygulaDugme', disabled: b.mesgul, onclick: () => void uygula() }, 'Uygula (veritabanına yaz, sunucuyu yeniden başlat)'),
      el('button', { type: 'button', id: 'hepsiniGeriCek', className: 'sag', onclick: () => { if (confirm('Bütün bekleyen değişiklikler silinsin mi?')) void vazgec({}); } }, 'Hepsini geri çek')) : null,
  ));
}

async function uygula(): Promise<void> {
  if (uygulaniyor) return;
  let b: Bekleyenler;
  try { b = await istek('bekleyen'); } catch (e) { return hataGoster(e); } // oyundakiler listesi güncel olsun
  if (b.mesgul) return alert('Şu an bir uygulama sürüyor; bitmesini bekle.');
  if (!b.ogeler.length) return bekleyenPenceresi();
  const kim = b.oyundakiler.length ? oyuncuUyarisi(b.oyundakiler) : 'Şu an oyunda kimse yok.';
  if (!confirm(`${b.ogeler.length} eşya veritabanına yazılacak ve oyun sunucusu yeniden başlatılacak.\n\n${kim}\n\nDevam edilsin mi?`)) return;
  uygulaniyor = true;
  altAc('Uygulanıyor… 1-2 dakika sürebilir; sayfayı kapatma.');
  let baslik: string, sonuc: Node[];
  try {
    const r = await istek<{ tamam: boolean; ozet: string; kayit: string }>('uygula', { oyunculariOnayla: b.oyundakiler.length > 0 });
    baslik = r.tamam ? 'Uygulandı' : 'Uygulama sorunlu';
    sonuc = [el('div', { className: r.tamam ? 'kutu tamam' : 'kutu' }, r.ozet), el('pre', {}, r.kayit)];
  } catch (e) { baslik = 'Uygulanamadı'; sonuc = [el('div', { className: 'kutu' }, (e as Error).message)]; }
  uygulaniyor = false;
  altAc(baslik, ...sonuc);
  // eşya verisi sayfa başına bir kez yükleniyor
  alt.addEventListener('close', () => location.reload(), { once: true });
}

// ---- Geçmiş ----
async function gecmisPenceresi(): Promise<void> {
  let g: Gecmis;
  try { g = await istek('gecmis'); } catch (e) { return hataGoster(e); }
  const geriAl = async (no: string) => {
    try {
      const r = await istek<{ adet: number }>('geri-al', { no });
      await bekleyenPenceresi(`${r.adet} eşyanın eski hâli bekleyenlere eklendi. Yazılması için Uygula.`);
    } catch (e) { hataGoster(e); }
  };
  const NE: Record<Tur, string> = { degisiklik: 'değişti', yeni: 'yeni eşya', silme: 'silindi' };
  pencereAc('Geçmiş (en yeni üstte)', ...dolu(
    g.bozuk ? el('div', { className: 'uyari' }, `Geçmiş dosyasında ${g.bozuk} satır okunamadı; atlandı.`) : null,
    el('div', { className: 'sonuclar' }, ...(g.kayitlar.length ? g.kayitlar.map((k) => el('div', { className: 'kayit' },
      el('div', { className: 'dugmeler' }, el('strong', {}, `${new Date(k.zaman).toLocaleString('tr-TR')} · ${k.ogeler.length} eşya`),
        el('button', { type: 'button', className: 'sag geri-al', onclick: () => void geriAl(k.no) }, 'Geri al')),
      // silmede alanlar satırın tamamıdır: listelenmez
      ...k.ogeler.slice(0, 50).map((o) => el('div', { className: 'kucuk' }, `${o.ad} · ${o.esya} (${NE[o.tur]})`,
        o.tur === 'silme' ? '' : ` ${Object.entries(o.alanlar).map(([s, d]) => `${s}: ${yazi(d.once)} → ${yazi(d.sonra)}`).join(', ')}`)),
      k.ogeler.length > 50 ? el('small', {}, `… ve ${k.ogeler.length - 50} eşya daha`) : null))
      : [el('p', { className: 'kucuk' }, 'Henüz uygulanmış değişiklik yok.')])),
  ));
}

export function yazmaKur(b: typeof bag): void {
  bag = b;
  bekleyenDugme.onclick = () => void bekleyenPenceresi();
  bul('gecmisDugme').onclick = () => void gecmisPenceresi();
  alt.addEventListener('cancel', (o) => { if (uygulaniyor) o.preventDefault(); });
  window.addEventListener('beforeunload', (o) => { if (uygulaniyor || kirli()) o.preventDefault(); });
  window.addEventListener('keydown', (o) => {
    if (!(o.ctrlKey || o.metaKey) || o.key.toLowerCase() !== 's') return;
    o.preventDefault(); // tarayıcının "sayfayı kaydet" penceresi açılmasın
    if (alt.open) alt.querySelector<HTMLButtonElement>('button.ana')?.click(); else if (anaPencere.open) panel?.kaydet();
  });
  void bekleyenSayaci();
}
