// Düzenleyici sayfalarının (drop-editor.html, exchange-editor.html) ortak parçaları: eleman kurucu, istek, oyun ipuçlu eşya satırı, eşya arama, açılır pencere.
// Sayfada <dialog id="pencere"> bulunmalı. Görünüm: ./stil.css
import { esyaBilgisiOlustur } from '../arayuz/esyaBilgisi';
import { esyaBulSunucu, esyaEkYukle, esyalariYukle, tumEsyalariYukle } from '../oyun/veri';

export interface Esya { no: number; ad: string; simge: string; tur: number; arti: number; bilgi: string; uyari: string[] }

type Cocuk = Node | string | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(etiket: K, ozellik: Partial<HTMLElementTagNameMap[K]> = {}, ...cocuk: Cocuk[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(etiket), ozellik);
  e.append(...cocuk.filter((c): c is Node | string => !!c));
  return e;
}
export const bul = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** kok: uç noktanın başı (ör. '/__ganimet'). govde verilirse POST. */
export const istekci = (kok: string) => async <T>(yol: string, govde?: unknown): Promise<T> => {
  const y = await fetch(`${kok}/${yol}`, govde === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  const metin = await y.text();
  let v: unknown; try { v = JSON.parse(metin); } catch { throw new Error(metin.startsWith('<') ? 'Düzenleyicinin sunucu tarafı yüklü değil: geliştirme sunucusunu (npm run dev) kapatıp yeniden başlatın.' : metin || `Sunucu hatası (${y.status})`); }
  if (!y.ok) throw new Error((v as { hata?: string }).hata ?? `Sunucu hatası (${y.status})`);
  return v as T;
};
export const hataGoster = (e: unknown) => alert((e as Error).message);

// ---- Eşya ipucu: oyundakiyle aynı pencere (arayuz/esyaBilgisi.ts), oyunun kullandığı eşya listesinden ----
export const ipucuVerisiYukle = () => Promise.all([esyaEkYukle(), tumEsyalariYukle(), esyalariYukle()]);
const ipucu = el('div', { id: 'ipucu', className: 'ipucu', hidden: true });
export const ipucuGizle = () => { ipucu.hidden = true; };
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

/** Liste altındaki sayfa düğmeleri (#sayfalar): ilk, son ve açık sayfanın ikişer komşusu; atlanan yerde "…". */
export function sayfaDugmeleriCiz(sayfa: number, adet: number, git: (n: number) => void): void {
  const nolar = Array.from({ length: adet }, (_, i) => i + 1).filter((n) => n === 1 || n === adet || Math.abs(n - sayfa) <= 2);
  bul('sayfalar').replaceChildren(...(adet < 2 ? [] : nolar.flatMap((n, i) => [
    ...(i && n - nolar[i - 1] > 1 ? [el('small', {}, '…')] : []),
    el('button', { className: n === sayfa ? 'secili' : '', onclick: () => git(n) }, String(n)),
  ])));
}

// ---- Eşya gösterimi ----
const renk = (e: Esya) => (e.tur === 4 ? 'sari' : e.arti > 0 ? 'mor' : '');
/** Simge + ad + numara. e yoksa numara eşya tablosunda yok demektir. */
export function esyaSatiri(e: Esya | undefined, no: number): HTMLElement {
  if (!e) return el('div', {}, `Eşya ${no}`, el('div', { className: 'uyari' }, 'Bu numara eşya tablosunda yok'));
  // İpucu yalnız simgenin üzerinde açılır (satırın geri kalanında değil); simgesi olmayan eşyada boş kutu simge yerine geçer.
  const simge = e.simge ? el('img', { className: 'ikon', src: `/esya/${e.simge}`, alt: '' }) : el('span', { className: 'ikon bos' });
  Object.assign(simge, { onmouseenter: (ev: MouseEvent) => ipucuGoster(no, ev), onmousemove: ipucuYerlestir, onmouseleave: ipucuGizle });
  return el('div', { className: 'esya' }, simge,
    el('div', {}, el('span', { className: renk(e) }, e.ad), ' ', el('small', {}, `${no}${e.bilgi ? ` · ${e.bilgi}` : ''}`),
      ...e.uyari.map((u) => el('div', { className: 'uyari' }, u))));
}

// ---- Açılır pencere ----
const pencere = bul<HTMLDialogElement>('pencere');
let kirliSorusu: { kirli: () => boolean; soru: string } | null = null; // açık pencerede kaydedilmemiş değişiklik var mı (kapatırken sorulur)
export const pencereKirliAyarla = (kirli: () => boolean, soru: string) => { kirliSorusu = { kirli, soru }; };
export function pencereKapat(): void {
  if (kirliSorusu?.kirli() && !confirm(kirliSorusu.soru)) return;
  kirliSorusu = null; pencere.close();
}
pencere.addEventListener('cancel', (o) => { o.preventDefault(); pencereKapat(); }); // Esc tuşu
pencere.addEventListener('close', ipucuGizle);
// penceredeki taslak da "kaydedilmemiş iş" sayılır: sekme kapanırken ve editör çatısının "Oyunda uygula"sında
window.addEventListener('beforeunload', (o) => { if (pencere.open && kirliSorusu?.kirli()) o.preventDefault(); });
export function pencereAc(baslik: string, ...icerik: Node[]): void {
  ipucuGizle();
  kirliSorusu = null;
  pencere.classList.remove('genis'); // geniş görünümü isteyen pencere kendisi ekler
  pencere.replaceChildren(el('div', { className: 'dugmeler' }, el('strong', {}, baslik), el('button', { className: 'sag', onclick: pencereKapat }, 'Kapat')), ...icerik);
  if (!pencere.open) pencere.showModal();
}

/**
 * Başlıktaki "Değişiklikleri kaydet" düğmesi ve Ctrl+S. Dönen işlevi taslak her değiştiğinde çağır.
 * Açık pencere varken Ctrl+S arkadaki sayfayı değil, pencerenin kendi Kaydet düğmesini (#grupKaydet) çalıştırır.
 */
export function kaydetDugmesiKur(bekleyen: () => boolean, kaydet: () => Promise<void>): () => void {
  const dugme = bul<HTMLButtonElement>('kaydetDugme'), durum = bul('kayitDurumu');
  let suruyor = false;
  const guncelle = () => {
    const kirli = bekleyen();
    dugme.classList.toggle('kirli', kirli); dugme.disabled = !kirli || suruyor;
    durum.textContent = kirli ? '● Kaydedilmemiş değişiklik var' : 'Kayıtlı';
  };
  const bas = async () => {
    if (suruyor || !bekleyen()) return;
    suruyor = true; guncelle();
    try { await kaydet(); } catch (e) { hataGoster(e); } finally { suruyor = false; guncelle(); }
  };
  dugme.onclick = () => void bas();
  window.addEventListener('keydown', (o) => {
    if (!(o.ctrlKey || o.metaKey) || o.key.toLowerCase() !== 's') return;
    o.preventDefault(); // tarayıcının "sayfayı kaydet" penceresi açılmasın
    if (pencere.open) pencere.querySelector<HTMLButtonElement>('#grupKaydet')?.click(); else void bas();
  });
  return guncelle;
}

/** Tür düğmeleri (ITEM.ItemType): tikli varsa ad araması yalnız onları getirir, hiçbiri tikli değilse hepsini. Seçim tarayıcıda hatırlanır. */
const TURLER: [string, number[]][] = [['Rare item', [2]], ['Magic item', [1]], ['Upgrade item', [5, 11, 12]], ['Unique item', [4]]];
const TUR_ANAHTARI = 'ke.editor.turler';

/** Eşya arama alanı: sonuçlarda ad, simge ve numara; tıklanınca (uyarılıysa onaydan sonra) secildi. goruldu: her sonuç (adını saklamak için). */
export function aramaAlani<E extends Esya>(ara: (sorgu: string) => Promise<{ toplam: number; sonuc: E[] }>, goruldu: (e: E) => void, secildi: (e: E) => void): { kutular: HTMLElement[]; odak: () => void } {
  const yazi = el('input', { placeholder: 'Eşya adı ya da numarası', size: 36, className: 'esya-ara' });
  const arti = el('select', {}, el('option', { value: '' }, '+N: hepsi'), ...Array.from({ length: 11 }, (_, i) => el('option', { value: String(i) }, i ? `+${i}` : 'artısız')));
  const tikli = new Set(localStorage.getItem(TUR_ANAHTARI)?.split(','));
  const turDugmeleri = TURLER.map(([ad]) => {
    const d = el('button', { type: 'button' });
    const ciz = () => { const acik = tikli.has(ad); d.className = acik ? 'secili' : ''; d.ariaPressed = String(acik); d.textContent = acik ? `✓ ${ad}` : ad; };
    d.onclick = () => { if (!tikli.delete(ad)) tikli.add(ad); localStorage.setItem(TUR_ANAHTARI, [...tikli].join(',')); ciz(); if (yazi.value.trim()) calis(); };
    ciz();
    return d;
  });
  const sonuc = el('div', { className: 'sonuclar' });
  let sira = 0, bekle = 0;
  const calis = () => {
    clearTimeout(bekle);
    bekle = window.setTimeout(async () => {
      const bu = ++sira;
      try {
        const c = await ara(`q=${encodeURIComponent(yazi.value)}&arti=${arti.value}&turler=${TURLER.flatMap(([ad, nolar]) => (tikli.has(ad) ? nolar : [])).join(',')}`);
        if (bu !== sira) return;
        sonuc.replaceChildren(el('small', {}, `${c.toplam} sonuç${c.toplam > c.sonuc.length ? ` (ilk ${c.sonuc.length})` : ''}`), ...c.sonuc.map((e) => {
          goruldu(e);
          return el('div', { className: 'satir', onclick: () => { if (e.uyari.length && !confirm(`${e.ad}\n\n${e.uyari.join('\n')}\n\nYine de eklensin mi?`)) return; ipucuGizle(); secildi(e); } }, esyaSatiri(e, e.no));
        }));
      } catch (e) { hataGoster(e); }
    }, 300);
  };
  yazi.oninput = calis; arti.onchange = calis;
  return { kutular: [el('div', { className: 'dugmeler tur-dugmeleri' }, ...turDugmeleri), el('div', { className: 'dugmeler' }, yazi, arti), sonuc], odak: () => yazi.focus() };
}
