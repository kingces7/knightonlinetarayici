/**
 * bold — Yaşayan botlar: telemetri OKUYUCU ve öğrenme eğrisi raporu.
 *
 * Bu betik bot ÇAĞIRMAZ, sunucuya bağlanmaz, tarayıcı açmaz; yalnız botların (botlar/yonetmen.ts) yazdığı GERÇEK veriyi okur:
 *   olaylar    donusturulmus/botlar/kayit/olaylar-<gün>.jsonl
 *   anlık      donusturulmus/botlar/kayit/anlik-<gün>.jsonl
 *   canlı özet donusturulmus/web/botlar/durum.json
 * (kök `KE_DONUSTURULMUS` ortam değişkeniyle değiştirilebilir; botlar/ortak.ts ile aynı.)
 * Veri yoksa rapor üretmez ve nedenini söyler: hiçbir sayı uydurulmaz.
 *
 * Kullanım (depo kökünden ya da client/ içinden):
 *   node client/scripts/boldBotAstama1.mjs                 canlı özet + olay özeti (ekrana)
 *   node client/scripts/boldBotAstama1.mjs --rapor         öğrenme eğrisi raporunu docs/raporlar/<tarih>-bold-bot-egriler.md dosyasına yazar
 *   node client/scripts/boldBotAstama1.mjs --gun 2026-11-28  yalnız o günün dosyaları
 *   node client/scripts/boldBotAstama1.mjs --izle 10       canlı özeti her 10 sn'de yeniden yazar (Ctrl+C ile çık)
 *   node client/scripts/boldBotAstama1.mjs --json          hesaplanan eğrileri JSON olarak ekrana basar
 * Sunucu CPU/bellek ölçümü: araclar/performans/botlar-perf.ts. Tarayıcı FPS: client/scripts/boldBotFps.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { durumOku, durumOzeti, egriRaporuHesapla, egriRaporuMarkdown, kayitlariOku } from '../../araclar/performans/botlar-telemetri.ts';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DONUSTURULMUS = process.env.KE_DONUSTURULMUS ?? path.join(KOK, 'donusturulmus');
const KAYIT = path.join(DONUSTURULMUS, 'botlar', 'kayit');
const DURUM = path.join(DONUSTURULMUS, 'web', 'botlar', 'durum.json');

const arg = process.argv.slice(2);
const deger = (ad) => { const i = arg.indexOf(ad); return i >= 0 ? arg[i + 1] : undefined; };
const gun = deger('--gun');
const izleSn = arg.includes('--izle') ? Math.max(2, Number(deger('--izle')) || 10) : 0;

function canliOzet() {
  const d = durumOku(DURUM);
  if (!d) { console.log(`Canlı özet yok ya da bozuk: ${DURUM}\n  (yönetmen hiç çalışmadı ya da durum.json yazılamadı)`); return; }
  const o = durumOzeti(d);
  const eski = o.yasMs > 10000 ? `  ⚠ ÖZET ${Math.round(o.yasMs / 1000)} sn ÖNCE YAZILMIŞ: yönetmen çalışmıyor olabilir` : '';
  console.log(`Canlı: ${o.bagli}/${o.toplam} bot bağlı, ort. seviye ${o.ortSeviye.toFixed(1)}, sunucu CPU ${o.cpu ?? '—'}%${eski}`);
  console.log('  durumlar:', Object.entries(o.dagilim).map(([k, v]) => `${k} ${v}`).join(', ') || '—');
}

if (izleSn) {
  const dongu = () => { console.clear(); console.log(new Date().toLocaleTimeString('tr-TR')); canliOzet(); };
  dongu(); setInterval(dongu, izleSn * 1000);
} else {
  canliOzet();
  const olaylar = kayitlariOku(KAYIT, 'olaylar', gun);
  const anlik = kayitlariOku(KAYIT, 'anlik', gun);
  console.log(`Olay dosyaları: ${olaylar.dosyalar.join(', ') || 'YOK'} (${olaylar.satirlar.length} olay${olaylar.bozuk ? `, ${olaylar.bozuk} bozuk satır atlandı` : ''}); anlık: ${anlik.satirlar.length} satır`);
  const rapor = egriRaporuHesapla(olaylar.satirlar, anlik.satirlar);
  if (!rapor) {
    console.log('\nOlay verisi yok: rapor üretilmedi. Önce botları çalıştırın (cd kopru; npm run botlar) ve en az birkaç dakika bekleyin.');
    process.exit(arg.includes('--rapor') ? 1 : 0);
  }
  const s = rapor.birlesik[0];
  console.log(`Gözlenen ${rapor.botlar.length} bot; şimdiye kadar ort. seviye ${s.ortSeviye.toFixed(1)} (en hızlı ${s.enHizli?.ad} ${s.enHizli?.seviye}, en yavaş ${s.enYavas?.ad} ${s.enYavas?.seviye}), öldürme/ölüm ${s.oldurmeOlumBasina.toFixed(1)}, coin/saat ${Math.round(s.coinSaat)}`);
  if (arg.includes('--json')) console.log(JSON.stringify(rapor, null, 1));
  if (arg.includes('--rapor')) {
    const tarih = new Date().toISOString().slice(0, 10);
    const hedef = path.join(KOK, 'docs', 'raporlar', `${tarih}-bold-bot-egriler.md`);
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    fs.writeFileSync(hedef, egriRaporuMarkdown(rapor, tarih), 'utf8');
    console.log(`Rapor yazıldı: ${hedef}`);
  }
}
