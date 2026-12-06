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
goster(location.hash.slice(1) || localStorage.getItem(ANAHTAR) || 'drop');
