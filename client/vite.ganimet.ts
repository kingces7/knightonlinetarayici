// Ganimet düzenleyicisi uç noktası (yalnız Vite GELİŞTİRME sunucusunda). Sayfa: /ganimet.html. Veri işi: araclar/oyun/ganimet-duzenle.ts
//   GET  /__ganimet/{liste, canavar?sid=, esya-ara?q=&arti=&hepsi=, gruplar, grup?no=, gecmis, csv}
//   POST /__ganimet/{dusus, zar, grup-kaydet, geri-al, gorunum-yenile}   (JSON)
// Güvenlik /__duzenleme ile aynı, ek olarak sec-fetch-site: cross-site reddedilir: yalnız yerel adres + yerel Host; POST yalnız application/json ve (varsa) yerel Origin; gövde en çok 100 KB.
// Veri modülü istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { yerelIstek } from './vite.duzenleme';

const AZAMI_BAYT = 100 * 1024;
const YEREL_ADLAR = ['localhost', '127.0.0.1', '[::1]'];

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
      sunucu.middlewares.use('/__ganimet', (istek, yanit) => {
        const bitir = (kod: number, govde: string, tur = 'text/plain; charset=utf-8') => { yanit.statusCode = kod; yanit.setHeader('Content-Type', tur); yanit.end(govde); };
        const json = (v: unknown, kod = 200) => bitir(kod, JSON.stringify(v), 'application/json');
        const hataYaz = (e: unknown) => json({ hata: (e as Error).message }, (e as { kod?: number }).kod ?? 500);
        if (!yerelIstek(istek)) return bitir(403, 'Yalnız yerel adres');
        // Başka bir sitenin tetiklediği istek (okuyamasa da GET'ler sqlcmd çalıştırıp sunucuyu bekletirdi)
        if (istek.headers['sec-fetch-site'] === 'cross-site') return bitir(403, 'Siteler arası istek');
        const url = new URL(istek.url ?? '/', 'http://yerel'), yol = url.pathname, p = url.searchParams;
        if (istek.method === 'GET') {
          void modul().then((m) => {
            if (yol === '/liste') return json(m.canavarListesi());
            if (yol === '/canavar') return json(m.canavarOku(Number(p.get('sid'))));
            if (yol === '/esya-ara') { const arti = p.get('arti'); return json(m.esyaAra((p.get('q') ?? '').slice(0, 60), arti ? Number(arti) : null, p.get('hepsi') === '1')); }
            if (yol === '/gruplar') return json(m.gruplar());
            if (yol === '/grup') return json(m.grupOku(Number(p.get('no'))));
            if (yol === '/gecmis') return json(m.gecmisOzet());
            if (yol === '/csv') { yanit.setHeader('Content-Disposition', 'attachment; filename="ganimet.csv"'); return bitir(200, m.csv(), 'text/csv; charset=utf-8'); }
            bitir(404, 'Bilinmeyen adres');
          }).catch(hataYaz);
          return;
        }
        if (istek.method !== 'POST') return bitir(405, 'Yalnız GET ve POST');
        if (!(istek.headers['content-type'] ?? '').startsWith('application/json')) return bitir(415, 'application/json bekleniyor');
        const kaynak = istek.headers.origin;
        if (kaynak) { try { if (!YEREL_ADLAR.includes(new URL(kaynak).hostname)) return bitir(403, 'Yabancı kaynak'); } catch { return bitir(403, 'Geçersiz kaynak'); } }
        const parcalar: Buffer[] = []; let toplam = 0, iptal = false;
        istek.on('data', (d: Buffer) => { toplam += d.length; if (toplam > AZAMI_BAYT) { iptal = true; bitir(413, 'Çok büyük'); istek.destroy(); } else parcalar.push(d); });
        istek.on('end', () => {
          if (iptal) return;
          void (async () => {
            let b: Record<string, unknown>;
            try { b = JSON.parse(Buffer.concat(parcalar).toString('utf8')) ?? {}; } catch { return bitir(400, 'Geçersiz JSON'); }
            const m = await modul();
            if (yol === '/dusus') return json({ kayit: m.dususKaydet(b.sid, b.onceki, b.yeni) });
            if (yol === '/zar') return json({ kayit: m.zarKaydet(b.sid, b.onceki, b.yeni) });
            if (yol === '/grup-kaydet') return json(m.grupKaydet(b.no, b.onceki, b.yeni));
            if (yol === '/geri-al') return json({ kayit: m.geriAl(b.no) });
            if (yol === '/gorunum-yenile') {
              if (yeniliyor) return json({ hata: 'Zaten yenileniyor' }, 409);
              yeniliyor = true;
              try { await betik('tumEsyalar.ts'); await betik('silahlar.ts'); } finally { yeniliyor = false; }
              return json({ tamam: true });
            }
            bitir(404, 'Bilinmeyen adres');
          })().catch(hataYaz);
        });
      });
    },
  };
}
