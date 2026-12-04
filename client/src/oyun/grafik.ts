// "Düşük grafik" ayarı (zayıf ekran kartı; docs/raporlar/2026-12-05-bold-zayif-ekran-karti.md). Seçim localStorage'da kalır.
// Ayar menüsünün giriş noktası: grafikAyari('yuksek' | 'dusuk'); şu anki seçim: grafikDuzeyi().
import type { Texture } from 'three';

export type GrafikDuzeyi = 'yuksek' | 'dusuk';
type SuzmeTuru = 'arazi' | 'nesne';
const ANAHTAR = 'ke_grafik';
/** `arazi` ve `nesne`: doku eğik süzmesinin üst sınırı. Yüksekte sınır yok (her doku kendi değerinde). */
const AYARLAR = {
  yuksek: { cozunurluk: 1, msaa: true, arazi: Infinity, nesne: Infinity },
  dusuk: { cozunurluk: 0.75, msaa: false, arazi: 2, nesne: 4 },
};
const kayitli = (): GrafikDuzeyi => { try { return localStorage.getItem(ANAHTAR) === 'dusuk' ? 'dusuk' : 'yuksek'; } catch { return 'yuksek'; } };

let duzey = kayitli();
/** Kenar yumuşatma (MSAA) çizici kurulurken belirlenir; sonradan değişmez. */
const acilisMsaa = AYARLAR[duzey].msaa;
const dokular = new Map<Texture, { tur: SuzmeTuru; asil: number }>();
const dinleyiciler: (() => void)[] = [];

export const grafik = () => AYARLAR[duzey];
export const grafikDuzeyi = () => duzey;
export const grafikDegisince = (f: () => void): void => { dinleyiciler.push(f); };

/** Dokunun süzmesini ayara göre kurar ve ayar değişince güncellenmek üzere kaydeder. `asil`: yüksek grafikteki değer. */
export function suzme(t: Texture, tur: SuzmeTuru, asil: number): void {
  dokular.set(t, { tur, asil });
  t.anisotropy = Math.min(asil, AYARLAR[duzey][tur]);
}

/** Ayarı değiştirir ve kaydeder; çözünürlük ile süzme hemen uygulanır. Dönüş true: kenar yumuşatma için sayfa yeniden yüklenmeli. */
export function grafikAyari(yeni: GrafikDuzeyi): boolean {
  duzey = yeni;
  try { localStorage.setItem(ANAHTAR, yeni); } catch { /* depolama kapalı: yalnız bu oturumda geçerli */ }
  for (const [t, d] of dokular) {
    const deger = Math.min(d.asil, AYARLAR[yeni][d.tur]);
    if (t.anisotropy !== deger) { t.anisotropy = deger; t.needsUpdate = true; } // three süzmeyi yalnız doku yeniden yüklenirken uygular
  }
  for (const f of dinleyiciler) f();
  return AYARLAR[yeni].msaa !== acilisMsaa;
}
