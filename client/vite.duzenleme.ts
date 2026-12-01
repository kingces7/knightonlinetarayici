// Harita düzenleme uç noktası (yalnız Vite GELİŞTİRME sunucusunda; derlemede/oyuncu sürümünde yok):
//   GET  /__duzenleme/<harita>  -> harita-duzenlemeleri/<harita>.json (dosya yoksa 204: tarayıcı konsolunda kırmızı 404 çıkmasın)
//   POST /__duzenleme/<harita>  -> aynı dosyayı yazar; eski dosya önce <ad>.json.bak olur (tek sürüm)
// Güvenlik: harita adı yalnız [a-z0-9_]+ ve donusturulmus/web/harita/<ad> klasörü var olmalı (yoksa 400; bozuk % kodlama da 400); yalnız yerel adresten ve yerel Host
// başlığıyla; POST yalnız application/json ve (varsa) yerel bir Origin ile (başka sitelerden tarayıcı üzerinden yazılamaz); gövde en çok 5 MB;
// gövde istemciyle AYNI denetimden (duzenlemeDenetle) geçer: istemcinin reddedeceği dosya diske yazılmaz (400 + neden).
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { duzenlemeDenetle, haritaGenisligi } from './src/duzenleyici/duzenlemeDenetle';

const AZAMI_BAYT = 5 * 1024 * 1024;
const YEREL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const YEREL_ADLAR = ['localhost', '127.0.0.1', '[::1]'];

const VERI_ADLARI = new Set(['npc-turleri', 'canavar-turleri']); // fast'in donusturulmus/duzenleyici/ altındaki tür listeleri

/** Yalnız yerel adresten gelen ve Host başlığı yerel olan istekler (DNS yeniden bağlama saldırısına karşı). */
function yerelIstek(istek: import('node:http').IncomingMessage): boolean {
  if (!YEREL.has(istek.socket.remoteAddress ?? '')) return false;
  try { return YEREL_ADLAR.includes(new URL('http://' + (istek.headers.host ?? '')).hostname); } catch { return false; }
}

export function duzenlemeUcNoktasi(kok: string): Plugin {
  const veriKlasoru = path.join(kok, 'donusturulmus', 'duzenleyici');
  const haritalar = path.join(kok, 'donusturulmus', 'web', 'harita');
  const duzenlemeler = path.join(kok, 'harita-duzenlemeleri');
  return {
    name: 'ke-duzenleme',
    apply: 'serve',
    configureServer(sunucu) {
      // Salt okunur: düzenleyicinin tür listeleri (npc-turleri.json, canavar-turleri.json); dosya yoksa 204 (istemci geri dönüş verisini kullanır)
      sunucu.middlewares.use('/__duzenleyici-veri', (istek, yanit) => {
        const ad = (istek.url ?? '/').split('?')[0].replace(/^\//, '').replace(/\.json$/, '');
        if (!yerelIstek(istek)) { yanit.statusCode = 403; return yanit.end(); }
        if (istek.method !== 'GET' || !VERI_ADLARI.has(ad)) { yanit.statusCode = 404; return yanit.end(); }
        const dosya = path.join(veriKlasoru, `${ad}.json`);
        if (!fs.existsSync(dosya)) { yanit.statusCode = 204; return yanit.end(); }
        yanit.setHeader('Content-Type', 'application/json'); yanit.end(fs.readFileSync(dosya));
      });
      sunucu.middlewares.use('/__duzenleme', (istek, yanit) => {
        const bitir = (kod: number, govde: string, tur = 'text/plain; charset=utf-8') => { yanit.statusCode = kod; yanit.setHeader('Content-Type', tur); yanit.end(govde); };
        let ad: string;
        try { ad = decodeURIComponent((istek.url ?? '/').split('?')[0].replace(/^\//, '')); } catch { return bitir(400, 'Geçersiz adres'); }
        if (!YEREL.has(istek.socket.remoteAddress ?? '')) return bitir(403, 'Yalnız yerel adres');
        try { if (!YEREL_ADLAR.includes(new URL('http://' + (istek.headers.host ?? '')).hostname)) return bitir(403, 'Yabancı Host'); } catch { return bitir(403, 'Geçersiz Host'); }
        if (!/^[a-z0-9_]+$/.test(ad)) return bitir(400, 'Geçersiz harita adı');
        const harita = path.join(haritalar, ad);
        if (!fs.existsSync(harita) || !fs.statSync(harita).isDirectory()) return bitir(400, 'Bilinmeyen harita');
        const dosya = path.join(duzenlemeler, `${ad}.json`);
        if (istek.method === 'GET') {
          if (!fs.existsSync(dosya)) return bitir(204, '');
          return bitir(200, fs.readFileSync(dosya, 'utf8'), 'application/json');
        }
        if (istek.method !== 'POST') return bitir(405, 'Yalnız GET ve POST');
        if (!(istek.headers['content-type'] ?? '').startsWith('application/json')) return bitir(415, 'application/json bekleniyor');
        const kaynak = istek.headers.origin;
        if (kaynak) { try { if (!YEREL_ADLAR.includes(new URL(kaynak).hostname)) return bitir(403, 'Yabancı kaynak'); } catch { return bitir(403, 'Geçersiz kaynak'); } }
        const parcalar: Buffer[] = []; let toplam = 0, iptal = false;
        istek.on('data', (p: Buffer) => { toplam += p.length; if (toplam > AZAMI_BAYT) { iptal = true; bitir(413, 'Çok büyük'); istek.destroy(); } else parcalar.push(p); });
        istek.on('end', () => {
          if (iptal) return;
          let d;
          let genislik: number;
          try { genislik = haritaGenisligi(JSON.parse(fs.readFileSync(path.join(harita, 'arazi.json'), 'utf8').replace(/^﻿/, ''))); } catch { return bitir(400, 'Haritanın arazi.json dosyası okunamadı (harita genişliği bilinmiyor)'); }
          try { d = duzenlemeDenetle(JSON.parse(Buffer.concat(parcalar).toString('utf8')), ad, genislik); } catch (e) { return bitir(400, `Geçersiz düzenleme: ${(e as Error).message}`); }
          const gecici = `${dosya}.${process.pid}.tmp`;
          try {
            fs.mkdirSync(duzenlemeler, { recursive: true });
            fs.writeFileSync(gecici, JSON.stringify(d, null, 2), 'utf8');
            if (fs.existsSync(dosya)) fs.copyFileSync(dosya, `${dosya}.bak`);
            fs.renameSync(gecici, dosya);
          } catch (e) { // disk dolu, izin yok vb.: Vite düşmesin, istemci nedenini görsün
            try { fs.rmSync(gecici, { force: true }); } catch { /* geçici dosya zaten yok */ }
            return bitir(500, `Dosya yazılamadı: ${(e as Error).message}`);
          }
          bitir(200, JSON.stringify({ tamam: true }), 'application/json');
        });
      });
    },
  };
}
