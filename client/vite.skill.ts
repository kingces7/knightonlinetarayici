// Skill Editor uç noktası (yalnız Vite GELİŞTİRME sunucusunda). Sayfa: /skill-editor.html. Veri işi: araclar/oyun/skill-duzenle.ts
//   GET  /__skill/{liste, gecmis, csv}
//   POST /__skill/{kaydet, geri-al}   (JSON)   — güvenlik kuralları: vite.yerel.ts
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { Indirme, yerelJsonUcu } from './vite.yerel';

export function skillUcNoktasi(kok: string): Plugin {
  // Veri modülü istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
  const modul = (): Promise<typeof import('../araclar/oyun/skill-duzenle.ts')> => import(/* @vite-ignore */ pathToFileURL(path.join(kok, 'araclar', 'oyun', 'skill-duzenle.ts')).href);
  return {
    name: 'ke-skill',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__skill', async (yol) => {
        const m = await modul();
        if (yol === '/liste') return m.liste();
        if (yol === '/gecmis') return m.gecmisOzet();
        if (yol === '/csv') return new Indirme(m.csv(), 'text/csv; charset=utf-8', 'skiller.csv');
      }, async (yol, b) => {
        const m = await modul();
        if (yol === '/kaydet') return m.skillKaydet(b.no, b.onceki, b.yeni, b.kopyalar);
        if (yol === '/geri-al') return m.geriAl(b.no);
      });
    },
  };
}
