// Düzenleyici uç noktalarının (/__ganimet, /__takas) ortak güvenlik ve JSON katmanı. Yalnız Vite GELİŞTİRME sunucusunda.
// Güvenlik /__duzenleme ile aynı, ek olarak sec-fetch-site: cross-site reddedilir: yalnız yerel adres + yerel Host; POST yalnız application/json ve (varsa) yerel Origin; gövde en çok 100 KB.
import type { ViteDevServer } from 'vite';
import { yerelIstek } from './vite.duzenleme';

const AZAMI_BAYT = 100 * 1024;
const YEREL_ADLAR = ['localhost', '127.0.0.1', '[::1]'];

/** JSON yerine dosya olarak indirilecek yanıt. */
export class Indirme {
  constructor(readonly govde: string, readonly tur: string, readonly ad: string) {}
}

/** getir/gonder: yanıt değeri (undefined = bilinmeyen adres). Fırlatılan hatanın `kod` alanı HTTP kodu olur. */
export function yerelJsonUcu(sunucu: ViteDevServer, onek: string, getir: (yol: string, p: URLSearchParams) => Promise<unknown>, gonder: (yol: string, govde: Record<string, unknown>) => Promise<unknown>): void {
  sunucu.middlewares.use(onek, (istek, yanit) => {
    const bitir = (kod: number, govde: string, tur = 'text/plain; charset=utf-8') => { yanit.statusCode = kod; yanit.setHeader('Content-Type', tur); yanit.end(govde); };
    const json = (v: unknown, kod = 200) => bitir(kod, JSON.stringify(v), 'application/json');
    const hataYaz = (e: unknown) => json({ hata: (e as Error).message }, (e as { kod?: number }).kod ?? 500);
    const sonuc = (v: unknown) => {
      if (v === undefined) return bitir(404, 'Bilinmeyen adres');
      if (!(v instanceof Indirme)) return json(v);
      yanit.setHeader('Content-Disposition', `attachment; filename="${v.ad}"`); bitir(200, v.govde, v.tur);
    };
    if (!yerelIstek(istek)) return bitir(403, 'Yalnız yerel adres');
    // Başka bir sitenin tetiklediği istek (okuyamasa da GET'ler sqlcmd çalıştırıp sunucuyu bekletirdi)
    if (istek.headers['sec-fetch-site'] === 'cross-site') return bitir(403, 'Siteler arası istek');
    const url = new URL(istek.url ?? '/', 'http://yerel');
    if (istek.method === 'GET') { void getir(url.pathname, url.searchParams).then(sonuc).catch(hataYaz); return; }
    if (istek.method !== 'POST') return bitir(405, 'Yalnız GET ve POST');
    if (!(istek.headers['content-type'] ?? '').startsWith('application/json')) return bitir(415, 'application/json bekleniyor');
    const kaynak = istek.headers.origin;
    if (kaynak) { try { if (!YEREL_ADLAR.includes(new URL(kaynak).hostname)) return bitir(403, 'Yabancı kaynak'); } catch { return bitir(403, 'Geçersiz kaynak'); } }
    const parcalar: Buffer[] = []; let toplam = 0, iptal = false;
    istek.on('data', (d: Buffer) => { toplam += d.length; if (toplam > AZAMI_BAYT) { iptal = true; bitir(413, 'Çok büyük'); istek.destroy(); } else parcalar.push(d); });
    istek.on('end', () => {
      if (iptal) return;
      let b: Record<string, unknown>;
      try { b = JSON.parse(Buffer.concat(parcalar).toString('utf8')) ?? {}; } catch { return bitir(400, 'Geçersiz JSON'); }
      void gonder(url.pathname, b).then(sonuc).catch(hataYaz);
    });
  });
}
