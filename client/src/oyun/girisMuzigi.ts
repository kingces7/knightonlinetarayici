// Giriş ve karakter seçme (taht salonu) ekranı müziği. Orijinal giriş sahnesi dönüştürülmüşse parçalar oradan gelir (bgm_login, bgm_el_battle; arayuz/girisCanavari.ts),
// yoksa client'ın Intro_Sound.ogg dosyası (araclar/oyun/ses.ts → /ses/ses.json "giris").
// Tarayıcı ilk kullanıcı etkileşimine kadar sesi engeller; o zaman başlatılır. Oyuna girince durdurulur ve o ana kadar bekleyen bölge müziği başlar
// (eskiden oyun giriş ekranının arkasında yüklenirken bölge müziği hemen çalıyordu: iki müzik üst üste biniyordu).
import { testOrtami } from './testOrtami';
let ses: HTMLAudioElement | null = null;
let istek = false;
let istekNo = 0;
let bitti = false; // giriş ekranı kapandı (ya da hiç açılmayacak)
const sonra: (() => void)[] = [];

/** Giriş ekranı açılacak mı? Otomatik tarayıcılarda (testler) kapalı; ?giris=1 zorla açar, ?giris=0 kapatır. */
export function girisBeklenir(): boolean {
  const g = new URLSearchParams(location.search).get('giris');
  return !(g === '0' || (g !== '1' && navigator.webdriver));
}
/** Giriş ekranı sürerken bölge müziği çalınmamalı: true ise `yap` giriş bitince çağrılır. */
export function girisBitinceCalistir(yap: () => void): boolean {
  if (bitti || !girisBeklenir()) return false;
  sonra.push(yap); return true;
}

function baslat(): void { void ses?.play().catch(() => { /* etkileşim bekleniyor */ }); }
function etkilesim(): void { if (istek && ses?.paused) baslat(); }

/** `yol` verilirse o parça, verilmezse Intro_Sound. Parça değişirse öncekisi susar. */
export async function girisMuzigiBaslat(yol?: string): Promise<void> {
  if (testOrtami()) return;
  istek = true; const no = ++istekNo;
  try {
    if (!yol) { const d = (await (await fetch('/ses/ses.json')).json() as { giris?: string }).giris; if (d) yol = `/ses/${d}`; }
    if (!yol || !istek || no !== istekNo) return;
    if (ses?.getAttribute('src') !== yol) { ses?.pause(); ses = new Audio(yol); ses.loop = true; ses.volume = 0.35; }
    // capture (true): giriş penceresi (UiPencere) pointerdown olayını durdurur; normal dinleyici pencereye tıklanınca hiç duymuyordu
    addEventListener('pointerdown', etkilesim, true); addEventListener('keydown', etkilesim, true);
    baslat();
  } catch { /* müzik olmadan devam */ }
}

/** Çalan parçanın saniyesi; çalmıyorsa null. */
export const girisMuzigiAni = (): number | null => (ses && !ses.paused ? ses.currentTime : null);

export function girisMuzigiDurdur(): void {
  istek = false; istekNo++; bitti = true;
  removeEventListener('pointerdown', etkilesim, true); removeEventListener('keydown', etkilesim, true);
  if (ses) { ses.pause(); ses.currentTime = 0; }
  for (const f of sonra.splice(0)) f();
}
