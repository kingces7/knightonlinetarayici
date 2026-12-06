// Item Editor uç noktası (yalnız Vite GELİŞTİRME sunucusunda). Sayfa: /item-editor.html. Veri işi: araclar/oyun/esya-duzenle.ts
//   GET /__esya/liste                -> [{ ad, no, kind, simge, aile, adet, elde }]  (aynı ad tek satır; no = temsilci numara)
//   GET /__esya/grup?no=<numara>     -> { ad, aileler: [{ kok, etiket, numaralar: [{ no, arti, ad, tur, ozet, simge, elde }] }] }
//   GET /__esya/esya?no=<numara>     -> { no, bolumler: [{ ad, alanlar: [[sütun, değer]] }], fiyat: { alis, satis, kural } | null, elde }
// 2. adım salt okunur: POST yok. Güvenlik kuralları: vite.yerel.ts
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { yerelJsonUcu } from './vite.yerel';

export function esyaUcNoktasi(kok: string): Plugin {
  // Veri modülü istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
  const modul = (): Promise<typeof import('../araclar/oyun/esya-duzenle.ts')> => import(/* @vite-ignore */ pathToFileURL(path.join(kok, 'araclar', 'oyun', 'esya-duzenle.ts')).href);
  return {
    name: 'ke-esya',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__esya', async (yol, p) => {
        const m = await modul();
        if (yol === '/liste') return m.liste();
        if (yol === '/grup') return m.grup(p.get('no'));
        if (yol === '/esya') return m.ayrinti(p.get('no'));
      }, async () => undefined);
    },
  };
}
