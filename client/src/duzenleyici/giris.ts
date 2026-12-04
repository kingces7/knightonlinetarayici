// Harita düzenleyici sayfasının giriş noktası (duzenleyici.html): çekirdeği (harita, kamera, seçme, araçlar) ve ross'un arayüzünü birleştirir.
// Açılış: http://localhost:5173/duzenleyici.html  (son kalınan harita; başkası: ?harita=<ad>; başlangıç noktası: &x=264&z=302)
import { Duzenleyici } from './cekirdek';
import { arayuzKur } from './arayuz/arayuz';

const yukleme = document.getElementById('yukleme')!;
const SON_HARITA = 'ke-duzenleyici-harita';
const harita = new URLSearchParams(location.search).get('harita') ?? localStorage.getItem(SON_HARITA) ?? '14th_oldmoradon';
try {
  const cekirdek = await Duzenleyici.ac(document.getElementById('gorunum')!, harita);
  arayuzKur(document.getElementById('kok')!, cekirdek, harita);
  localStorage.setItem(SON_HARITA, harita); // yalnız açılabilen harita hatırlanır
  addEventListener('beforeunload', (e) => { if (cekirdek.kirli) e.preventDefault(); }); // kaydedilmemiş değişiklik varken sekme kapanmasın
  (window as unknown as { duzenleyici: Duzenleyici }).duzenleyici = cekirdek; // hata ayıklama / otomatik test
  yukleme.remove();
} catch (e) {
  if (localStorage.getItem(SON_HARITA) === harita) localStorage.removeItem(SON_HARITA); // bozulan harita her açılışta yeniden denenmesin
  yukleme.textContent = `Harita açılamadı: ${(e as Error).message}. Sayfayı yenileyin.`;
}
