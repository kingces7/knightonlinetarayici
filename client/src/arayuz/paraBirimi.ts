// Oyunda "Noah" diye bir para birimi yoktur: para birimi "Coin". Metinlerin çoğu koddan gelir ve doğrudan "Coin" yazar; oyun tablolarından (arayüz pencereleri,
// eşya/NPC açıklamaları) ve sunucu mesajlarından gelen "Noah" yazıları da ekranda Coin'e çevrilir. Yalnızca görünen metin değişir, veri dosyaları değişmez.
const KALIP = /\bNoah(s)?\b/g;
const duzelt = (t: string): string => t.replace(KALIP, (_m, s: string | undefined) => (s ? 'Coins' : 'Coin'));

function dugumDuzelt(d: Node): void {
  if (d.nodeType === Node.TEXT_NODE) {
    const t = d.nodeValue ?? '';
    // Yalnız değişince yaz: aynı değeri yazmak da yeni bir değişiklik sayılır ve gözlemci sonsuz döngüye girer ("Noahlar" gibi kalıba uymayan metinde sayfa donuyordu)
    const y = duzelt(t);
    if (y !== t) d.nodeValue = y;
    return;
  }
  if (d instanceof HTMLElement) { const y = duzelt(d.title); if (y !== d.title) d.title = y; }
  for (let c = d.firstChild; c; c = c.nextSibling) dugumDuzelt(c);
}

export function paraBirimiKur(): void {
  dugumDuzelt(document.body);
  new MutationObserver((kayitlar) => {
    for (const k of kayitlar) {
      if (k.type === 'characterData') dugumDuzelt(k.target);
      else for (const d of k.addedNodes) dugumDuzelt(d);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
}
