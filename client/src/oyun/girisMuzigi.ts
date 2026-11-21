// Giriş ve karakter seçme (taht salonu) ekranı müziği: orijinal client'ın Intro_Sound.ogg dosyası (araclar/oyun/ses.ts → /ses/ses.json "giris").
// Tarayıcı ilk kullanıcı etkileşimine kadar sesi engeller; o zaman başlatılır. Oyuna girince durdurulur (bölge müziğini Ses sınıfı çalar).
import { testOrtami } from './testOrtami';
let ses: HTMLAudioElement | null = null;
let istek = false;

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
  istek = false;
  if (ses) { ses.pause(); ses.currentTime = 0; }
}
