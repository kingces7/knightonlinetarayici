// Item Editor uç noktası (yalnız Vite GELİŞTİRME sunucusunda). Sayfa: /item-editor.html. Veri işi: araclar/oyun/esya-duzenle.ts (okuma), esya-yaz.ts (yazma). Güvenlik: vite.yerel.ts
//   GET  /__esya/liste                -> [{ ad, no, kind, simge, aile, adet, elde }]  (aynı ad tek satır; no = temsilci numara)
//   GET  /__esya/grup?no=<numara>     -> { ad, aileler: [{ kok, etiket, numaralar: [{ no, arti, ad, tur, ozet, simge, elde }] }] }
//   GET  /__esya/esya?no=<numara>     -> { no, bolumler: [{ ad, alanlar: [[sütun, değer]] }], fiyat, elde, durum: ''|'yeni'|'silme', kaynak?, bekleyen: { sütun: yeni değer }, saltOkunur: [...], riskli: [...] }
//   GET  /__esya/bekleyen             -> { ogeler: [{ no, ad, tur: 'degisiklik'|'yeni'|'silme', kaynak?, alanlar: [[sütun, önce, sonra]] }], kuralDosyasi, mesgul }
//   GET  /__esya/numara-oner?kaynak=  -> { no }   (kopyalanamayan eşyada 400 + hata yazısı)
//   GET  /__esya/gecmis               -> { kayitlar: [{ no, zaman, ogeler: [{ esya, ad, tur, kaynak?, alanlar: { sütun: { once, sonra } } }] }], bozuk }
//   POST /__esya/degistir  { no, alanlar: { sütun: "değer" }, aile?: true, riskOnay?: true } -> { adet }   (yalnız bekleyene yazar; riskli sütun riskOnay ister)
//   POST /__esya/yeni      { kaynak, no?, ad?, aile?: true }   -> { numaralar }      (yalnız bekleyene)
//   POST /__esya/vazgec    { no? }                             -> { tamam }          (no yoksa bütün bekleyenler)
//   POST /__esya/geri-al   { no: geçmiş kaydı }                -> { adet }           (tersini bekleyene ekler)
//   POST /__esya/uygula    {}                                  -> { tamam, ozet, kayit }  (veritabanı + ek.json; oyuna GM'in +reloaddrops'u ile gelir, sunucu yeniden başlamaz)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { calistir, esyaIsi, kilit, takasListesiYenile } from './vite.uygula';
import { yerelJsonUcu } from './vite.yerel';

const hata = (m: string, kod: number) => Object.assign(new Error(m), { kod });

export function esyaUcNoktasi(kok: string): Plugin {
  // Veri modülleri istek anında yüklenir: oradaki bir hata oyunun geliştirme sunucusunu düşürmez.
  const modul = <T>(...p: string[]): Promise<T> => import(/* @vite-ignore */ pathToFileURL(path.join(kok, ...p)).href) as Promise<T>;
  const okuma = () => modul<typeof import('../araclar/oyun/esya-duzenle.ts')>('araclar', 'oyun', 'esya-duzenle.ts');
  const yazma = () => modul<typeof import('../araclar/oyun/esya-yaz.ts')>('araclar', 'oyun', 'esya-yaz.ts');
  // Yazma istekleri sırayla: bekleyen dosyasını iki istek aynı anda okuyup birbirinin değişikliğini silmesin.
  let sira: Promise<unknown> = Promise.resolve();
  const siraya = <T>(is: () => Promise<T>): Promise<T> => { const s = sira.then(is); sira = s.catch(() => {}); return s; };

  async function uygula() {
    const m = await yazma();
    const { kayit, kuralDosyasi } = await m.uygula();
    const satirlar = [`${kayit.ogeler.length} eşya veritabanına yazıldı (yedek ve geçmiş alındı).`];
    const sorunlar: string[] = [];
    const adim = async (ad: string, dosya: string, arg: string[]) => {
      const r = await calistir(dosya, arg, path.join(kok, 'araclar'));
      satirlar.push(`----- ${ad} -----`, r.cikti);
      if (!r.tamam) sorunlar.push(ad);
    };
    await adim('Oyun ekranının eşya dosyası (ek.json)', process.execPath, [path.join('oyun', 'esya-ek.ts')]);
    if (kuralDosyasi) await adim('Örs ve oyuncu kuralları', 'powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join('sunucu', 'oyuncu-disa-aktar.ps1')]);
    (await okuma()).katalogSifirla(); // ek.json yenilendikten sonra: adlar yeniden okunsun
    takasListesiYenile(kok);
    const silme = kayit.ogeler.some((o) => o.tur === 'silme') ? ' Silinen eşya sunucu yeniden başlayana kadar oyunda kalır.' : '';
    return {
      tamam: !sorunlar.length,
      ozet: sorunlar.length ? `Veritabanı yazıldı, ama şu adım hata verdi: ${sorunlar.join(', ')}. Müdür'e aşağıdaki kaydı ilet.` : `Veritabanına yazıldı. Oyuna gelmesi için GM karakterle sohbete +reloaddrops yazın, sonra oyun sayfasını yenileyin (F5).${silme}`,
      kayit: satirlar.join('\n'),
    };
  }

  // editör çatısının "Oyunda uygula"sı (vite.uygula.ts) bekleyen eşyaları da yazar
  esyaIsi.is = { bekleyen: async () => (await (await yazma()).bekleyenOzet()).ogeler.length, uygula: () => siraya(uygula) };

  return {
    name: 'ke-esya',
    apply: 'serve',
    configureServer(sunucu) {
      yerelJsonUcu(sunucu, '/__esya', async (yol, p) => {
        if (yol === '/liste') return (await okuma()).liste();
        if (yol === '/grup') return (await okuma()).grup(p.get('no'));
        if (yol === '/esya') return (await yazma()).esyaSayfasi(p.get('no'));
        if (yol === '/bekleyen') return { ...(await (await yazma()).bekleyenOzet()), mesgul: kilit.mesgul };
        if (yol === '/numara-oner') return { no: await (await yazma()).numaraOner(p.get('kaynak')) };
        if (yol === '/gecmis') return (await yazma()).gecmisOku();
      }, async (yol, b) => {
        if (!['/degistir', '/yeni', '/vazgec', '/geri-al', '/uygula'].includes(yol)) return undefined;
        if (kilit.mesgul) throw hata('Şu an bir uygulama sürüyor; bitmesini bekle.', 409);
        if (yol === '/uygula') {
          kilit.mesgul = true;
          try { return await siraya(uygula); } finally { kilit.mesgul = false; }
        }
        return siraya(async () => {
          const m = await yazma();
          if (yol === '/degistir') return { adet: await m.degistir(b.no, b.alanlar, b.aile, b.riskOnay) };
          if (yol === '/yeni') return { numaralar: await m.yeniEsya(b.kaynak, b.no, b.ad, b.aile) };
          if (yol === '/geri-al') return { adet: await m.geriAl(b.no) };
          m.vazgec(b.no);
          return { tamam: true };
        });
      });
    },
  };
}
