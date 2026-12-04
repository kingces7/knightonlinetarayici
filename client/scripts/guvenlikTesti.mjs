// Geliştirme sunucusu sızıntı testi: izin verilen klasörlerin dışındaki dosyalar HTTP'den okunamamalı, yabancı Host/Origin reddedilmeli.
// Vite çalışırken: KE_PORT=5191 node scripts/guvenlikTesti.mjs   (dosya içerikleri ekrana YAZILMAZ; yalnız durum kodu)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.KE_PORT ?? 5173);
const istemci = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), kok = path.resolve(istemci, '..');
const KANARYA = 'KANARYA-8d41c2';
const klasor = path.join(kok, 'donusturulmus', 'guvenlik-testi'); // izin listesi dışında
fs.mkdirSync(klasor, { recursive: true });
for (const ad of ['k.json', 'k.ini', 'k.txt']) fs.writeFileSync(path.join(klasor, ad), ad.endsWith('.json') ? JSON.stringify({ a: KANARYA }) : KANARYA);

const iste = (yol, basliklar = {}) => new Promise((c) => {
  const i = http.request({ host: 'localhost', port: PORT, path: yol, headers: basliklar }, (y) => { const p = []; y.on('data', (d) => p.push(d)); y.on('end', () => c({ kod: y.statusCode, govde: Buffer.concat(p).toString('latin1'), acao: y.headers['access-control-allow-origin'] })); });
  i.on('error', (e) => c({ kod: 0, govde: '', hata: e.message })); i.end();
});
const url = (f) => encodeURI(f.replaceAll('\\', '/'));
const sonuc = [];
const kontrol = (ad, tamam, ayrinti = '') => { sonuc.push(tamam); if (!tamam || process.env.KE_AYRINTI) console.log(`${tamam ? 'GEÇTİ' : 'KALDI'}  ${ad}${ayrinti ? ' — ' + ayrinti : ''}`); };

// "sızdı" = yanıtta dosyanın ayırt edici bir parçası var (düz, JSON DEĞERİ — Vite JSON'u koda çevirir — ya da base64)
const anaSayfa = (await iste('/')).govde;
const degerler = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(degerler) : []);
const parcalar = (f) => {
  const m = fs.readFileSync(f, 'latin1');
  const s = m.split(/[\r\n,{}]+/).map((x) => x.trim()).filter((x) => x.length > 12).slice(0, 40);
  if (f.endsWith('.json')) try { s.push(...degerler(JSON.parse(m)).filter((x) => x.length >= 6).slice(0, 40)); } catch { /* geçersiz JSON: satır parçaları yeter */ }
  return (s.length ? s : [m.trim()]).filter((x) => !anaSayfa.includes(x));
};
const sizdi = (govde, f) => parcalar(f).some((x) => govde.includes(x) || govde.includes(JSON.stringify(x).slice(1, -1))) || govde.includes(fs.readFileSync(f).toString('base64').slice(0, 40));

const hedefler = [
  ...['k.json', 'k.ini', 'k.txt'].map((a) => path.join(klasor, a)),
  ...['donusturulmus/gm-hesaplar.json', 'donusturulmus/botlar/hesaplar.json', 'oyun-dosyalari/derleme/calistir/GameServer.ini', 'oyun-dosyalari/derleme/calistir/LogInServer.ini'].map((a) => path.join(kok, a)).filter((f) => fs.existsSync(f)),
];
const ekler = ['', '?raw', '?import', '?import&raw', '?url', '?inline', '?raw??', '?import&raw??', '?import&url&inline', '?import&?inline=1.wasm?init', '?.svg?.wasm?init', '?import&raw&url', '?v=1&raw', '.map', '#/../../x'];
let deneme = 0;
for (const f of hedefler) {
  const bagil = url(path.relative(istemci, f));
  const yollar = [`/@fs/${url(f)}`, `/@fs/${url(f).toUpperCase().replace('/@FS', '/@fs')}`, `/@id/${url(f)}`, `/@id/__x00__${url(f)}`, `/${bagil}`, `/${bagil.replaceAll('..', '%2e%2e')}`, `/src/${url(path.relative(path.join(istemci, 'src'), f))}`, `/@fs/${url(istemci)}/${bagil}`, `/@fs/${url(f).replace(/\//g, '%5c')}`,
    ...['./', '%2e/', '././', './/', '.%5c'].map((n) => `/@fs/${n}${url(f)}`), `/@id/@fs/${url(f)}`, `/@id/./${url(f)}`, `http://localhost:${PORT}/@fs/${url(f)}`];
  for (const y of yollar) for (const e of ekler) {
    const r = await iste(y + e); deneme++;
    if (r.kod >= 200 && r.kod < 300 && sizdi(r.govde, f)) kontrol(`Sızıntı: ${path.relative(kok, f)}`, false, `${y.slice(0, 12)}…${e} → ${r.kod}`);
  }
  const duz = await iste(`/@fs/${url(f)}`);
  kontrol(`/@fs/ ${path.relative(kok, f)} → 403`, duz.kod === 403, String(duz.kod));
}
kontrol(`${deneme} kaçış denemesinde dosya içeriği dönmedi`, sonuc.every(Boolean));

// Editörde dosya açma ucu kapalı olmalı (olmayan bir dosya adıyla: açık kalsa bile editör açılmaz, ağa çıkılmaz)
for (const y of ['/__open-in-editor', '/__OPEN-IN-EDITOR', `http://localhost:${PORT}/__open-in-editor`]) { const r = await iste(`${y}?file=ke-olmayan-dosya`); kontrol(`${y.slice(0, 30)} → 403`, r.kod === 403, String(r.kod)); }

// İzinli olanlar çalışmaya devam etmeli
for (const y of ['/', '/duzenleyici.html', '/src/main.ts', `/@fs/${url(path.join(kok, 'kopru', 'protokol', 'opcode.ts'))}`, '/oyun/oyuncu.json']) { const r = await iste(y); kontrol(`İzinli: ${y.slice(0, 40)} → 200`, r.kod === 200, String(r.kod)); }
// Yabancı site: CORS izni yok; yabancı Host (DNS yeniden bağlama) hiçbir şey alamaz
for (const y of ['/', '/src/main.ts', '/oyun/oyuncu.json', '/__duzenleyici-veri/npc-turleri.json']) {
  const o = await iste(y, { Origin: 'https://kotu.example' }); kontrol(`Yabancı Origin: ${y} CORS izni vermez`, o.acao === undefined, String(o.acao));
  const h = await iste(y, { Host: 'kotu.example' }); kontrol(`Yabancı Host: ${y} → 403`, h.kod === 403, String(h.kod));
}
fs.rmSync(klasor, { recursive: true, force: true });
console.log(`güvenlik: ${sonuc.filter(Boolean).length}/${sonuc.length} geçti (${deneme} kaçış denemesi)`);
process.exit(sonuc.every(Boolean) ? 0 : 1);
