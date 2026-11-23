// Giriş ve karakter seçme (taht salonu) ekranı müziği: orijinal client'ın Intro_Sound.ogg dosyası (araclar/oyun/ses.ts → /ses/ses.json "giris").
// Tarayıcı ilk kullanıcı etkileşimine kadar sesi engeller; o zaman başlatılır. Oyuna girince durdurulur ve o ana kadar bekleyen bölge müziği başlar
// (eskiden oyun giriş ekranının arkasında yüklenirken bölge müziği hemen çalıyordu: iki müzik üst üste biniyordu).
import { testOrtami } from './testOrtami';
let ses: HTMLAudioElement | null = null;
let istek = false;
let bitti = false; // giriş ekranı kapandı (ya da hiç açılmayacak)
const sonra: (() => void)[] = [];

/** Giriş ekranı açılacak mı (main.ts girisEkraniAc ile aynı koşul)? */
function girisBeklenir(): boolean {
  const g = new URLSearchParams(location.search).get('giris');
  return !(g === '0' || (g !== '1' && navigator.webdriver));
}
/** Giriş ekranı sürerken bölge müziği çalınmamalı: true ise `yap` giriş bitince çağrılır. */
export function girisBitinceCalistir(yap: () => void): boolean {
  if (bitti || !girisBeklenir()) return false;
  sonra.push(yap); return true;
}

function baslat(): void { void ses?.play().catch(() => { /* etkileşim bekleniyor */ }); }

export async function girisMuzigiBaslat(): Promise<void> {
  if (testOrtami()) return;
  istek = true;
  if (ses) { baslat(); return; }
  try {
    const d = (await (await fetch('/ses/ses.json')).json() as { giris?: string }).giris;
    if (!d || !istek) return;
    ses = new Audio(`/ses/${d}`); ses.loop = true; ses.volume = 0.35;
    baslat();
    const ac = () => { if (istek) baslat(); };
    addEventListener('pointerdown', ac, { once: true }); addEventListener('keydown', ac, { once: true });
  } catch { /* müzik olmadan devam */ }
}

export function girisMuzigiDurdur(): void {
  istek = false; bitti = true;
  if (ses) { ses.pause(); ses.currentTime = 0; }
  for (const f of sonra.splice(0)) f();
}
