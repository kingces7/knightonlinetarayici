// Harita düzenleme uç noktası (yalnız Vite GELİŞTİRME sunucusunda; derlemede/oyuncu sürümünde yok):
//   GET  /__duzenleme/<harita>  -> harita-duzenlemeleri/<harita>.json (dosya yoksa 204: tarayıcı konsolunda kırmızı 404 çıkmasın)
//   POST /__duzenleme/<harita>  -> aynı dosyayı yazar; eski dosya önce <ad>.json.bak olur (tek sürüm)
// Güvenlik: harita adı yalnız [a-z0-9_]+ ve donusturulmus/web/harita/<ad> klasörü var olmalı (yoksa 400; bozuk % kodlama da 400); yalnız yerel adresten ve yerel Host
// başlığıyla; POST yalnız application/json ve (varsa) yerel bir Origin ile (başka sitelerden tarayıcı üzerinden yazılamaz); gövde en çok 5 MB;
// gövde istemciyle AYNI denetimden (duzenlemeDenetle) geçer: istemcinin reddedeceği dosya diske yazılmaz (400 + neden).
// İki sekme: GET ve POST cevabı dosyanın sürümünü "X-Surum" / surum olarak verir; POST bunu X-Surum başlığıyla geri yollar, diskteki farklıysa 409 (hiçbir şey yazılmaz).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { canavarTabani, duzenlemeDenetle, haritaGenisligi, npcTabani, tabanEsit, type HaritaDuzenlemesi } from './src/duzenleyici/duzenlemeDenetle';

const AZAMI_BAYT = 5 * 1024 * 1024;
const YEREL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const YEREL_ADLAR = ['localhost', '127.0.0.1', '[::1]'];

// Beyaz liste (salt okunur): fast'in donusturulmus/duzenleyici/ altındaki tür listeleri ve çarpışma verisi (carpisma/<harita>.json = sahiplik; -s.bin / -o.bin = sunucu/client yüz koordinatları;
// -sablon.json = eklenen nesnenin duvar şablonları).
const VERI_YOLU = /^(npc-turleri\.json|canavar-turleri\.json|carpisma\/[a-z0-9_]+(\.json|-sablon\.json|-s\.bin|-o\.bin))$/;

/** Yalnız yerel adresten gelen ve Host başlığı yerel olan istekler (DNS yeniden bağlama saldırısına karşı). */
export function yerelIstek(istek: import('node:http').IncomingMessage): boolean {
  if (!YEREL.has(istek.socket.remoteAddress ?? '')) return false;
  try { return YEREL_ADLAR.includes(new URL('http://' + (istek.headers.host ?? '')).hostname); } catch { return false; }
}

const ozet = (x: unknown): string => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 12);
/** "<nesneler>.<NPC+canavar>"; dosya yoksa (ya da okunamıyorsa) boş düzenlemenin sürümü. */
const surumHesapla = (d: HaritaDuzenlemesi | null): string => `${ozet(d?.nesneler ?? { degisti: [], silindi: [], eklendi: [] })}.${ozet(d?.turler?.length ? [d.npc, d.canavar, d.turler] : [d?.npc ?? [], d?.canavar ?? []])}`;

export function duzenlemeUcNoktasi(kok: string): Plugin {
  const veriKlasoru = path.join(kok, 'donusturulmus', 'duzenleyici');
  const haritalar = path.join(kok, 'donusturulmus', 'web', 'harita');
  const duzenlemeler = path.join(kok, 'harita-duzenlemeleri');
  return {
    name: 'ke-duzenleme',
    apply: 'serve',
    configureServer(sunucu) {
      // Salt okunur veri yolu (VERI_YOLU beyaz listesi: ad kalıbı '..' ve alt dizin kaçışına izin vermez); dosya yoksa 204 (istemci geri dönüş verisini kullanır / özelliği kapatır)
      sunucu.middlewares.use('/__duzenleyici-veri', (istek, yanit) => {
        const yol = (istek.url ?? '/').split('?')[0].replace(/^\//, '');
        if (!yerelIstek(istek)) { yanit.statusCode = 403; return yanit.end(); }
        if (istek.method !== 'GET' || !VERI_YOLU.test(yol)) { yanit.statusCode = 404; return yanit.end(); }
        const dosya = path.join(veriKlasoru, yol);
        if (!fs.existsSync(dosya)) { yanit.statusCode = 204; return yanit.end(); }
        yanit.setHeader('Content-Type', yol.endsWith('.bin') ? 'application/octet-stream' : 'application/json'); yanit.end(fs.readFileSync(dosya));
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
        const genislikOku = (): number => haritaGenisligi(JSON.parse(fs.readFileSync(path.join(harita, 'arazi.json'), 'utf8').replace(/^\uFEFF/, '')));
        const diskOku = (genislik: number): HaritaDuzenlemesi | null => { try { return fs.existsSync(dosya) ? duzenlemeDenetle(JSON.parse(fs.readFileSync(dosya, 'utf8')), ad, genislik) : null; } catch { return null; /* bozuk/eski dosya: korunacak bir şey yok */ } };
        if (istek.method === 'GET') {
          try { yanit.setHeader('X-Surum', surumHesapla(diskOku(genislikOku()))); } catch { /* arazi.json okunamadı: sürüm verilmez, kayıt da zaten reddedilir */ }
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
          try { genislik = genislikOku(); } catch { return bitir(400, 'Haritanın arazi.json dosyası okunamadı (harita genişliği bilinmiyor)'); }
          try { d = duzenlemeDenetle(JSON.parse(Buffer.concat(parcalar).toString('utf8')), ad, genislik); } catch (e) { return bitir(400, `Geçersiz düzenleme: ${(e as Error).message}`); }
          // Bayat editör koruması. Araç kayıtları veritabanına her uygulayışında diskteki dosyanın uygulamaNo'sunu artırır; eski sekme eski sayıyı gönderir.
          // (1) NPC/canavar işlemi içeren istek: uygulamaNo diskteki ile aynı VE taban (npc.json/canavar.json özeti) şimdiki dışa aktarımla aynı olmalı, değilse 409.
          // (2) İstek NPC/canavar işlemi içermiyor ama uygulamaNo diskteki ile aynı değil (bayat sekme yalnız nesne kaydediyor): yalnız nesneler yazılır; diskteki npc, canavar, npcTaban,
          //     canavarTaban ve uygulamaNo OLDUĞU GİBİ korunur (taze sekmenin/aracın verisi ezilmez). uygulamaNo her durumda sunucudan gelir, istemciden yazılmaz.
          const mevcutD = diskOku(genislik);
          const mevcutNo = mevcutD?.uygulamaNo ?? 0, islemVar = d.npc.length > 0 || d.canavar.length > 0 || !!d.turler, bayatSekme = (d.uygulamaNo ?? 0) !== mevcutNo;
          if (islemVar) {
            if (bayatSekme) return bitir(409, 'Veri değişti: NPC/canavar kayıtları bu sayfa açıkken veritabanına uygulandı. Sayfayı yenileyin (kaydedilmemiş NPC/canavar değişiklikleriniz yenilenince kaybolur).');
            const okuListe = (f: string, anahtar: string): Record<string, unknown>[] | null => { try { return (JSON.parse(fs.readFileSync(path.join(harita, f), 'utf8').replace(/^﻿/, '')) as Record<string, Record<string, unknown>[]>)[anahtar]; } catch { return null; } };
            const npcMevcut = okuListe('npc.json', 'npc'), canMevcut = okuListe('canavar.json', 'yerlesim');
            if (d.npc.length && (!npcMevcut || !tabanEsit(d.npcTaban, npcTabani(npcMevcut)))) return bitir(409, 'Veri değişti: haritanın NPC verisi (npc.json) düzenleyici açıldığından beri değişmiş ya da taban bilgisi yok. Sayfayı yenileyin.');
            if (d.canavar.length && (!canMevcut || !tabanEsit(d.canavarTaban, canavarTabani(canMevcut)))) return bitir(409, 'Veri değişti: haritanın canavar verisi (canavar.json) düzenleyici açıldığından beri değişmiş ya da taban bilgisi yok. Sayfayı yenileyin.');
          }
          // Başka sekme kaydettiyse yazma. NPC/canavar bölümü yalnız araç uygulaması yoksa karşılaştırılır (varsa aşağıda diskteki korunur).
          const [nesneSurumu, yerSurumu] = surumHesapla(mevcutD).split('.'), [gelenNesne, gelenYer] = String(istek.headers['x-surum'] ?? '').split('.');
          if (gelenNesne !== nesneSurumu || (!bayatSekme && gelenYer !== yerSurumu)) return bitir(409, 'Başka bir sekmede değişiklik var, yeniden yükleyin. Hiçbir şey yazılmadı (yenileyince bu sekmedeki kaydedilmemiş değişiklikler kaybolur).');
          let korundu = false;
          if (!islemVar && bayatSekme && mevcutD) { // bayat sekme yalnız nesne kaydediyor: diskteki NPC/canavar bölümü ve tabanlar korunur
            d = { ...d, npc: mevcutD.npc, canavar: mevcutD.canavar, turler: mevcutD.turler, npcTaban: mevcutD.npcTaban, canavarTaban: mevcutD.canavarTaban, bolge: mevcutD.bolge ?? d.bolge };
            korundu = true;
          }
          d = { ...d, uygulamaNo: mevcutNo, carpisma: mevcutD?.carpisma }; // çarpışma işaretini yalnız araç yazar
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
          bitir(200, JSON.stringify({ tamam: true, surum: surumHesapla(d), ...(korundu ? { bayat: true } : {}) }), 'application/json'); // bayat: NPC/canavar bölümü diskteki hâliyle korundu
        });
      });
    },
  };
}
