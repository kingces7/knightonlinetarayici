// Editör çatısı (/editor.html): her sekme mevcut editör sayfasını çerçevede açar. İlk tıklamada yüklenir, sonra yalnız gizlenir
// (kaydedilmemiş iş kaybolmaz). Editörlerin kendi kodu ve adresleri aynen çalışır.
const SAYFALAR: Record<string, string> = { map: '/map-editor.html', drop: '/drop-editor.html', item: '/item-editor.html', exchange: '/exchange-editor.html', skill: '/skill-editor.html' };
const ANAHTAR = 'ke-editor-sekme';

const alan = document.querySelector('main')!;
const dugmeler = [...document.querySelectorAll<HTMLButtonElement>('button[data-sekme]')];
const cerceveler = new Map<string, HTMLIFrameElement>();
let etkin: HTMLIFrameElement | undefined;

function goster(ad: string): void {
  if (!Object.hasOwn(SAYFALAR, ad)) ad = 'drop';
  let c = cerceveler.get(ad);
  if (!c) {
    c = document.createElement('iframe');
    c.name = ad; c.title = `${ad} editor`; c.src = SAYFALAR[ad];
    c.allow = 'fullscreen; clipboard-write'; // harita editörünün T tuşu; ileride "ID kopyala"
    c.addEventListener('load', () => { if (c === etkin) c!.contentWindow?.focus(); });
    cerceveler.set(ad, c); alan.append(c);
  }
  etkin = c;
  for (const d of cerceveler.values()) d.hidden = d !== c;
  for (const d of dugmeler) { const secili = d.dataset.sekme === ad; d.classList.toggle('secili', secili); d.setAttribute('aria-current', String(secili)); }
  document.title = `KnightEmpire — ${dugmeler.find((d) => d.dataset.sekme === ad)!.textContent}`;
  localStorage.setItem(ANAHTAR, ad);
  if (location.hash !== `#${ad}`) history.replaceState(null, '', `#${ad}`);
  c.contentWindow?.focus(); // klavye kısayolları editöre gitsin
}

for (const d of dugmeler) d.addEventListener('click', () => goster(d.dataset.sekme!));
addEventListener('hashchange', () => goster(location.hash.slice(1)));
// Odak sekme çubuğundayken Ctrl+S tarayıcının "sayfayı kaydet" penceresini açmasın; açık editöre geçsin.
addEventListener('keydown', (o) => {
  if (!(o.ctrlKey || o.metaKey) || o.code !== 'KeyS') return;
  o.preventDefault();
  const w = etkin?.contentWindow as (Window & typeof globalThis) | null | undefined;
  w?.focus();
  w?.dispatchEvent(new w.KeyboardEvent('keydown', { key: o.key, code: o.code, ctrlKey: o.ctrlKey, metaKey: o.metaKey, bubbles: true, cancelable: true }));
});

// ---- Oyunda uygula (uç nokta: vite.uygula.ts /__oyunda-uygula) ----
interface Durum { haritalar: { harita: string; npc: number; canavar: number; tur: number; duvar: boolean; uyarilar: string[] }[]; esya: number; oyundakiler: string[]; botlar: boolean; mesgul: boolean }
interface Sonuc { tamam: boolean; ozet: string; kayit: string; engel: string[] }

const uygulaDugme = document.querySelector<HTMLButtonElement>('#oyundaUygula')!;
const uyari = document.querySelector<HTMLElement>('#uyari')!;
const pencere = document.querySelector('dialog')!;
const kapatDugme = pencere.querySelector('button')!;
let calisiyor = false, izle = 0;
kapatDugme.onclick = () => pencere.close();
pencere.addEventListener('cancel', (o) => { if (calisiyor) o.preventDefault(); }); // Esc

function pencereGoster(baslik: string, kayit = ''): void {
  pencere.querySelector('h3')!.textContent = baslik;
  pencere.querySelector('pre')!.textContent = kayit;
  kapatDugme.hidden = calisiyor;
  if (!pencere.open) pencere.showModal();
}

/** Her editör kaydedilmemiş işini beforeunload ile bildirir: sayfa kapanıyormuş gibi sorulur. */
function kaydedilmemis(c: HTMLIFrameElement): boolean {
  const w = c.contentWindow as (Window & typeof globalThis) | null;
  return !!w && !w.dispatchEvent(new w.Event('beforeunload', { cancelable: true }));
}

/** O sekmeye geçer, kaydet düğmesini kaydedilene kadar yanıp söndürür. */
function uyar(ad: string, c: HTMLIFrameElement): void {
  goster(ad);
  const d = c.contentDocument!;
  // önce açık penceredeki taslağın kendi Kaydet'i, yoksa sayfanın "Değişiklikleri kaydet"i (görünmeyen ve sönük düğmeler atlanır)
  const dugme = [
    ...d.querySelectorAll<HTMLButtonElement>('dialog[open] :is(#grupKaydet, #oranKaydet, .alisKaydet, .satisKaydet, #skillKaydet, #esyaKaydet, #fiyatKaydet)'),
    ...d.querySelectorAll<HTMLButtonElement>('#kaydetDugme.kirli, .dz-dugme.kirli'),
  ].find((x) => !x.disabled && x.checkVisibility());
  dugme?.classList.add('ke-uyari');
  uyari.textContent = `${dugmeler.find((x) => x.dataset.sekme === ad)!.textContent}: kaydedilmemiş değişiklik var. Önce kaydet, sonra yeniden “Oyunda uygula”ya bas.`;
  clearInterval(izle);
  izle = window.setInterval(() => {
    if (kaydedilmemis(c)) return;
    dugme?.classList.remove('ke-uyari'); uyari.textContent = ''; clearInterval(izle);
  }, 500);
}

async function istek<T>(govde?: object): Promise<T> {
  const y = await fetch('/__oyunda-uygula', govde && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  const v = await y.json().catch(() => null) as (T & { hata?: string }) | null;
  if (!y.ok || !v) throw new Error(v?.hata ?? 'Uygulama ucu yanıt vermedi: geliştirme sunucusunun yeniden başlatılması gerekiyor olabilir.');
  return v;
}

const kisalt = (l: string[]) => `${l.slice(0, 8).join(', ')}${l.length > 8 ? ` ve ${l.length - 8} tane daha` : ''}`;

function soru(d: Durum): string {
  const isler = d.haritalar.map((h) => `• Harita ${h.harita}: ${[h.npc && `${h.npc} NPC`, h.canavar && `${h.canavar} canavar`, h.tur && `${h.tur} ad/boy`, h.duvar && 'duvarlar'].filter(Boolean).join(', ')}`);
  if (d.esya) isler.push(`• ${d.esya} bekleyen eşya düzenlemesi`);
  const dikkat = d.haritalar.flatMap((h) => h.uyarilar);
  return [
    isler.length ? `Önce bunlar oyuna yazılacak:\n${isler.join('\n')}` : 'Bekleyen harita ya da eşya düzenlemesi yok; sunucu kaydettiklerini yeniden okuyacak.',
    dikkat.length ? `DİKKAT:\n${dikkat.slice(0, 8).join('\n')}${dikkat.length > 8 ? `\n… ve ${dikkat.length - 8} uyarı daha` : ''}` : '',
    `Oyundaki herkes oyundan atılacak, sunucu yeniden başlayacak.\n${d.oyundakiler.length ? `Şu an oyunda ${d.oyundakiler.length} karakter: ${kisalt(d.oyundakiler)}` : 'Şu an oyunda kimse yok.'}${d.botlar ? '\nBotlar durdurulup sonra yeniden açılacak.' : ''}`,
    'Devam edilsin mi?',
  ].filter(Boolean).join('\n\n');
}

async function calistir(zorla: boolean): Promise<Sonuc> {
  calisiyor = true;
  pencereGoster('Uygulanıyor… 1-2 dakika sürebilir; sayfayı kapatma.');
  try { return await istek<Sonuc>({ zorla }); } finally { calisiyor = false; }
}

async function oyundaUygula(): Promise<void> {
  const kirli = [...cerceveler].find(([, c]) => kaydedilmemis(c));
  if (kirli) return uyar(...kirli);
  uygulaDugme.disabled = true;
  let basladi = false;
  try {
    const d = await istek<Durum>();
    if (d.mesgul) throw new Error('Şu an bir uygulama sürüyor; bitmesini bekle.');
    if (!confirm(soru(d))) return;
    basladi = true;
    let s = await calistir(false);
    if (s.engel.length && confirm(`Şu karakterlerin kaydedildiği doğrulanamadı: ${kisalt(s.engel)}.\n\nSunucu yine de yeniden başlatılsın mı? Son 10 dakikalık ilerlemeleri kaybolabilir.`)) s = await calistir(true);
    pencereGoster(s.ozet, s.kayit);
  } catch (e) {
    pencereGoster('Oyunda uygulanamadı', (e as Error).message);
  } finally {
    uygulaDugme.disabled = false;
    // bekleyen sayaçları eskidi (ikisi de başta kayıtlıydı, çalışırken pencere açık olduğundan yeni taslak yok)
    if (basladi) for (const ad of ['map', 'item']) cerceveler.get(ad)?.contentWindow?.location.reload();
  }
}
uygulaDugme.addEventListener('click', () => void oyundaUygula());

goster(location.hash.slice(1) || localStorage.getItem(ANAHTAR) || 'drop');
