/**
 * bold — İSTEĞE BAĞLI: botlar bağlıyken tarayıcı FPS ölçümü (sunucu CPU/bellek ölçümünden AYRI araç).
 *
 * Bot ÇAĞIRMAZ (sunucunun CBot komutları kullanılmaz): botlar zaten `node botlar/yonetmen.ts` ile çalışıyor olmalıdır.
 * Bu betik yalnız GM test hesabıyla (varuna) Moradon'a girer, botların göründüğü sahnede kare süresini ölçer ve çıkar.
 * Görünmez (headless) Edge, GPU açık, sessiz (bkz. _bold.mjs); bitince tarayıcıyı ve oturumu kapatır.
 *
 * Kullanım (PowerShell): $env:KO_HESAP='varuna'; $env:KO_SIFRE='...'   (şifre hiçbir dosyaya yazılmaz)
 *   node client/scripts/boldBotFps.mjs [--sure 120] [--aralik 20] [--olcum 8] [--cikti fps.json]
 *   sonra: node araclar/performans/botlar-perf.ts --fps fps.json  (sunucu ölçümüyle birleştirir)
 * Güvenlik: çevrimiçi hesaplardan varuna/tangaroa ve BOT hesapları dışında biri varsa (gerçek oyuncu) çalışmaz.
 * Çıktı JSON: { ortam, ornekler: [{ sn, fps, p95, p99, enUzun, gorunenBot, cagri, ucgen, yiginMB }] }
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { edgeAc, haritaAc, sunucuyaBaglan, olcEnjekte, bekle } from './_bold.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DONUSTURULMUS = process.env.KE_DONUSTURULMUS ?? path.join(KOK, 'donusturulmus');
const arg = process.argv.slice(2);
const deger = (ad, v) => { const i = arg.indexOf(ad); const n = i >= 0 ? Number(arg[i + 1]) : NaN; return Number.isFinite(n) && n > 0 ? n : v; };
const SURE = deger('--sure', 120), ARALIK = deger('--aralik', 20), OLCUM = deger('--olcum', 8);
const cikti = arg.includes('--cikti') ? arg[arg.indexOf('--cikti') + 1] : path.join(DONUSTURULMUS, 'botlar', 'kayit', `fps-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);

// Çevrimiçi güvenlik denetimi: bot hesapları (yalnız AD listesi; şifreye dokunulmaz) ve varuna/tangaroa dışında biri varsa dur.
let botHesaplari = [];
try { botHesaplari = JSON.parse(fs.readFileSync(path.join(DONUSTURULMUS, 'botlar', 'hesaplar.json'), 'utf8')).botlar.map((b) => b.hesap); } catch { console.error('Bot hesap listesi okunamadı (donusturulmus/botlar/hesaplar.json): bot yok sayılır.'); }
const sorgu = (q) => execFileSync('sqlcmd', ['-S', '.\\SQLEXPRESS', '-E', '-C', '-d', 'LILITH_MYKO', '-W', '-h', '-1', '-Q', `SET NOCOUNT ON; ${q}`], { encoding: 'utf8' }).trim();
const cevrimici = sorgu('SELECT RTRIM(strAccountID) FROM CURRENTUSER').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const yabanci = cevrimici.filter((h) => !['varuna', 'tangaroa'].includes(h) && !botHesaplari.includes(h));
if (yabanci.length) { console.error(`Gerçek oyuncu çevrimiçi olabilir (${yabanci.length} hesap bot/test listesinde değil): ölçüm yapılmadı.`); process.exit(2); }
const botOnline = cevrimici.filter((h) => botHesaplari.includes(h)).length;
if (!botOnline) console.error('UYARI: çevrimiçi bot yok; bu bir TABAN ölçümü olur (yonetmen çalışmıyor).');

const e = await edgeAc({ en: 1280, boy: 720 });
const sonuc = { ortam: { tarayici: 'Edge headless=new', bayraklar: e.bayraklar, pencere: '1280x720', botOnline, olcumSn: OLCUM }, ornekler: [] };
try {
  const { s } = await haritaAc(e.ctx, '14th_oldmoradon', { en: 1280, boy: 720 });
  const r = await sunucuyaBaglan(s, { karakter: 'varuna' }); await bekle(2500);
  console.log(`Giriş: ${r.ad}; ${SURE} sn boyunca her ${ARALIK} sn'de ${OLCUM} sn kare ölçümü (çevrimiçi bot ${botOnline})`);
  const t0 = Date.now();
  while (Date.now() - t0 < SURE * 1000) {
    const o = await s.evaluate(olcEnjekte, [OLCUM, null]);
    const gorunen = await s.evaluate(() => window.ke.digerOyuncular.length);
    const sn = Math.round((Date.now() - t0) / 1000);
    sonuc.ornekler.push({ sn, fps: o.fps, fps1: o.fps1, p95: o.p95, p99: o.p99, enUzun: o.enUzun, uzunGorev: o.uzunGorev, gorunenBot: gorunen, cagri: o.cagri, ucgen: o.ucgen, yiginMB: o.yiginMB });
    console.log(`  ${String(sn).padStart(4)} sn | FPS ${o.fps} (1% ${o.fps1}) | p99 ${o.p99} ms | en uzun ${o.enUzun} ms | görünen oyuncu ${gorunen} | yığın ${o.yiginMB} MB`);
    await bekle(Math.max(0, (ARALIK - OLCUM) * 1000));
  }
} finally { await e.kapat(); }
fs.mkdirSync(path.dirname(cikti), { recursive: true });
fs.writeFileSync(cikti, JSON.stringify(sonuc, null, 1), 'utf8');
console.log(`Yazıldı: ${cikti}`);
