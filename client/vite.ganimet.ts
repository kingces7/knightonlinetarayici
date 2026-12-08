// Ganimet düzenleyicisi uç noktası (yalnız Vite GELİŞTİRME sunucusunda). Sayfa: /drop-editor.html. Veri işi: araclar/oyun/ganimet-duzenle.ts
//   GET  /__ganimet/{liste, canavar?sid=, esya-ara?q=&arti=&turler=, fiyatlar?nolar=, gruplar, ozel-gruplar, grup?no=, gecmis, csv, coin}
//   POST /__ganimet/{dusus, fiyat, satis-fiyati, grup-kaydet, geri-al, gorunum-yenile, coin}   (JSON)   — güvenlik kuralları: vite.yerel.ts
// Veri modülü istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { kilit, takasListesiYenile } from './vite.uygula';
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
  let fiyatKuyrugu: Promise<unknown> = Promise.resolve();
  /** Fiyat değişince oyun ekranının eşya dosyası (ek.json) yenilenir; olmazsa veritabanı değişmiş kalır, sayfa uyarır. */
  const fiyatYansit = (): Promise<string | undefined> => {
    const is = fiyatKuyrugu.catch(() => {}).then(() => betik('esya-ek.ts'));
    fiyatKuyrugu = is;
    return is.then(() => undefined, (e: Error) => `Fiyat veritabanında değişti ama oyun ekranı dosyası yenilenemedi (${e.message}). araclar klasöründe "npm run esya-ek" çalıştırılmalı.`);
  };
  const yaz = async (yol: string, b: Record<string, unknown>): Promise<unknown> => {
    const m = await modul();
    // Fiyat ITEM tablosuna yazar: Item Editor / Map Editor "Uygula" sürerken araya girmesin (ortak kilit).
    if (kilit.mesgul && ['/fiyat', '/satis-fiyati', '/geri-al', '/coin'].includes(yol)) throw Object.assign(new Error('Şu an bir uygulama sürüyor; bitmesini bekle.'), { kod: 409 });
    if (yol === '/dusus') return { kayit: m.dususKaydet(b.sid, b.onceki, b.yeni) };
    if (yol === '/coin') return { kayit: m.coinKaydet(b.yuzde, b.onceki) };
    if (yol === '/grup-kaydet') return m.grupKaydet(b.no, b.onceki, b.yeni);
    if (yol === '/fiyat' || yol === '/satis-fiyati') { const r = (yol === '/fiyat' ? m.fiyatKaydet : m.satisKaydet)(b.sid, b.esya, b.onceki, b.yeni); return { ...r, uyari: r.kayit ? await fiyatYansit() : undefined }; }
    if (yol === '/geri-al') { const kayit = m.geriAl(b.no); return { kayit, uyari: kayit.tur === 'fiyat' || kayit.tur === 'satis' ? await fiyatYansit() : undefined }; }
    if (yol === '/gorunum-yenile') {
      if (yeniliyor) throw Object.assign(new Error('Zaten yenileniyor'), { kod: 409 });
      yeniliyor = true;
      try { await betik('tumEsyalar.ts'); await betik('silahlar.ts'); } finally { yeniliyor = false; }
      return { tamam: true };
    }
  };
  return {
    name: 'ke-ganimet',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__ganimet', async (yol, p) => {
        const m = await modul();
        // Eşya kataloğu (~1 sn) liste gönderildikten sonra hazırlanır: ilk canavar seçimi beklemesin. Hata olursa seçim sırasında görünür.
        if (yol === '/liste') { setImmediate(() => { try { m.esyaKatalogu(); } catch { /* seçimde yeniden denenir */ } }); return m.canavarListesi(); }
        if (yol === '/canavar') return m.canavarOku(Number(p.get('sid')));
        if (yol === '/esya-ara') { const arti = p.get('arti'); return m.esyaAra((p.get('q') ?? '').slice(0, 60), arti ? Number(arti) : null, (p.get('turler') ?? '').split(',').filter(Boolean).map(Number)); }
        if (yol === '/fiyatlar') return m.fiyatlar((p.get('nolar') ?? '').split(',').slice(0, 500).map(Number));
        if (yol === '/gruplar') return m.gruplar();
        if (yol === '/ozel-gruplar') return m.ozelGruplar();
        if (yol === '/grup') return m.grupOku(Number(p.get('no')));
        if (yol === '/gecmis') return m.gecmisOzet();
        if (yol === '/coin') return m.coin();
        if (yol === '/csv') return new Indirme(m.csv(), 'text/csv; charset=utf-8', 'ganimet.csv');
      }, async (yol, b) => {
        const r = await yaz(yol, b);
        if (r !== undefined && yol !== '/coin') takasListesiYenile(kok); // düşüş değişince takasa açılanlar da değişir
        return r;
      });
    },
  };
}
