import { defineConfig, type Plugin } from 'vite';
import path from 'node:path';
import { duzenlemeUcNoktasi, yerelIstek } from './vite.duzenleme';

// /@fs/ ile yalnız bu iki klasör okunur; depo kökü açılırsa şifre dosyaları (gm-hesaplar.json, sunucu .ini'leri) dışarı verilir.
const IZINLI = [__dirname, path.resolve(__dirname, '../kopru/protokol')];
const icinde = (f: string): boolean => IZINLI.some((k) => (path.resolve(f) + path.sep).toLowerCase().startsWith(k.toLowerCase() + path.sep));

/** Vite 6.0.3'te ?raw??, ?import&?inline=… gibi sorgular fs.allow/deny'ı aşıyor; bu yüzden yol, sorgudan bağımsız burada da denetlenir. */
function yasakYol(url: string): boolean {
  const yol = decodeURIComponent(url.split('?')[0]).replaceAll('\\', '/');
  if (url.includes('#') || yol.includes('\0') || yol.split('/').some((p) => /^\.\.[. ]*$/.test(p))) return true;
  if (yol.startsWith('/@fs/')) return !icinde(yol.slice(5));
  const d = yol.replace(/^\/@id\/(__x00__)?/, '/').slice(1);
  return /^([a-z]:|\/)/i.test(d) && !icinde(d); // mutlak dosya yolu
}

// Geliştirme sunucusu yalnız bu bilgisayardan, yerel adla açılır (yabancı Host: DNS yeniden bağlama saldırısı).
const bekci: Plugin = {
  name: 'ke-bekci',
  apply: 'serve',
  configureServer(s) {
    s.middlewares.use((istek, yanit, sonraki) => {
      let kod = 0;
      try { if (!yerelIstek(istek) || yasakYol(istek.url ?? '/')) kod = 403; } catch { kod = 400; } // bozuk % kodlama
      if (!kod) return sonraki();
      yanit.statusCode = kod; yanit.end();
    });
  },
};

// Dönüştürülmüş oyun verileri (git'e girmez) web sunucusunun kökünden servis edilir:
//   donusturulmus/web/harita/<ad>/...  ->  http://localhost:5173/harita/<ad>/...
export default defineConfig({
  plugins: [bekci, duzenlemeUcNoktasi(path.resolve(__dirname, '..'))],
  publicDir: path.resolve(__dirname, '../donusturulmus/web'),
  // hmr kapalı: ekip dosya değiştirdiğinde ya da botlar durum.json yazdığında açık oyun sayfası kendiliğinden yenilenip taht odasına dönmesin; değişiklik F5 ile yüklenir.
  server: {
    port: 5173, open: false, hmr: false,
    cors: false, // başka siteler yanıtları okuyamaz
    fs: {
      strict: true,
      allow: IZINLI,
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/*.ini', '**/oyun-dosyalari/**', '**/gm-hesaplar.json', '**/hesaplar.json'], // ilk üçü Vite'ın varsayılanı
    },
  },
  build: { outDir: 'dist', chunkSizeWarningLimit: 2000 },
});
