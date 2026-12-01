// Harita düzenleyici sayfasının giriş noktası (duzenleyici.html): çekirdeği (harita, kamera, seçme, araçlar) ve ross'un arayüzünü birleştirir.
// Açılış: http://localhost:5173/duzenleyici.html  (başka harita: ?harita=<ad>; başlangıç noktası: &x=264&z=302)
import { Duzenleyici } from './cekirdek';
import { arayuzKur } from './arayuz/arayuz';

const yukleme = document.getElementById('yukleme')!;
const harita = new URLSearchParams(location.search).get('harita') ?? '14th_oldmoradon';
try {
  const cekirdek = await Duzenleyici.ac(document.getElementById('gorunum')!, harita);
  arayuzKur(document.getElementById('kok')!, cekirdek);
  addEventListener('beforeunload', (e) => { if (cekirdek.kirli) e.preventDefault(); }); // kaydedilmemiş değişiklik varken sekme kapanmasın
  (window as unknown as { duzenleyici: Duzenleyici }).duzenleyici = cekirdek; // hata ayıklama / otomatik test
  yukleme.remove();
} catch (e) {
  yukleme.textContent = `Harita açılamadı: ${(e as Error).message}`;
}
