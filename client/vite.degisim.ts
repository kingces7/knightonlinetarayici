// Exchange Editor uç noktası (yalnız Vite GELİŞTİRME sunucusunda). Sayfa: /exchange-editor.html. Veri işi: araclar/oyun/degisim-duzenle.ts
//   GET  /__degisim/{liste, esya-ara?q=&arti=&turler=, gecmis}
//   POST /__degisim/{kaydet, geri-al}   (JSON)   — güvenlik kuralları: vite.yerel.ts
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { takasListesiYenile } from './vite.uygula';
import { yerelJsonUcu } from './vite.yerel';

export function degisimUcNoktasi(kok: string): Plugin {
  // Veri modülü istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
  const modul = (): Promise<typeof import('../araclar/oyun/degisim-duzenle.ts')> => import(/* @vite-ignore */ pathToFileURL(path.join(kok, 'araclar', 'oyun', 'degisim-duzenle.ts')).href);
  return {
    name: 'ke-degisim',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__degisim', async (yol, p) => {
        const m = await modul();
        if (yol === '/liste') return m.liste();
        if (yol === '/esya-ara') { const arti = p.get('arti'); return m.ara((p.get('q') ?? '').slice(0, 60), arti ? Number(arti) : null, (p.get('turler') ?? '').split(',').filter(Boolean).map(Number)); }
        if (yol === '/gecmis') return m.gecmisOzet();
      }, async (yol, b) => {
        const m = await modul();
        const r = yol === '/kaydet' ? await m.degisimKaydet(b.no, b.onceki, b.yeni) : yol === '/geri-al' ? { kayit: m.geriAl(b.no) } : undefined;
        if (r !== undefined) takasListesiYenile(kok); // istenen eşya elde edilebiliyorsa verilen de takasa açılır
        return r;
      });
    },
  };
}
