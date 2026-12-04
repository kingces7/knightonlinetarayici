// Ganimet düzenleyicisi uç noktası (yalnız Vite GELİŞTİRME sunucusunda). Sayfa: /drop-editor.html. Veri işi: araclar/oyun/ganimet-duzenle.ts
//   GET  /__ganimet/{liste, canavar?sid=, esya-ara?q=&arti=&hepsi=, gruplar, grup?no=, gecmis, csv}
//   POST /__ganimet/{dusus, zar, grup-kaydet, geri-al, gorunum-yenile}   (JSON)   — güvenlik kuralları: vite.yerel.ts
// Veri modülü istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { Indirme, yerelJsonUcu } from './vite.yerel';

export function ganimetUcNoktasi(kok: string): Plugin {
  const modul = (): Promise<typeof import('../araclar/oyun/ganimet-duzenle.ts')> => import(/* @vite-ignore */ pathToFileURL(path.join(kok, 'araclar', 'oyun', 'ganimet-duzenle.ts')).href);
  let yeniliyor = false;
  /** +N eşyaların client'ta adı ve el modeli görünsün diye eşya listesini ve silah modellerini yeniden üretir (sabit komutlar). */
  const betik = (ad: string) => new Promise<void>((tamam, hata) => {
    let cikti = '';
    const p = spawn(process.execPath, [path.join('oyun', ad)], { cwd: path.join(kok, 'araclar') });
    p.stdout.on('data', (d) => { cikti += d; }); p.stderr.on('data', (d) => { cikti += d; });
    p.on('error', hata);
    p.on('close', (kod) => (kod === 0 ? tamam() : hata(new Error(`${ad} hata verdi: ${cikti.slice(-300)}`))));
  });
  return {
    name: 'ke-ganimet',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__ganimet', async (yol, p) => {
        const m = await modul();
        if (yol === '/liste') return m.canavarListesi();
        if (yol === '/canavar') return m.canavarOku(Number(p.get('sid')));
        if (yol === '/esya-ara') { const arti = p.get('arti'); return m.esyaAra((p.get('q') ?? '').slice(0, 60), arti ? Number(arti) : null, p.get('hepsi') === '1'); }
        if (yol === '/gruplar') return m.gruplar();
        if (yol === '/grup') return m.grupOku(Number(p.get('no')));
        if (yol === '/gecmis') return m.gecmisOzet();
        if (yol === '/csv') return new Indirme(m.csv(), 'text/csv; charset=utf-8', 'ganimet.csv');
      }, async (yol, b) => {
        const m = await modul();
        if (yol === '/dusus') return { kayit: m.dususKaydet(b.sid, b.onceki, b.yeni) };
        if (yol === '/zar') return { kayit: m.zarKaydet(b.sid, b.onceki, b.yeni) };
        if (yol === '/grup-kaydet') return m.grupKaydet(b.no, b.onceki, b.yeni);
        if (yol === '/geri-al') return { kayit: m.geriAl(b.no) };
        if (yol === '/gorunum-yenile') {
          if (yeniliyor) throw Object.assign(new Error('Zaten yenileniyor'), { kod: 409 });
          yeniliyor = true;
          try { await betik('tumEsyalar.ts'); await betik('silahlar.ts'); } finally { yeniliyor = false; }
          return { tamam: true };
        }
      });
    },
  };
}
