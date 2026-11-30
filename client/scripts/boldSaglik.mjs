// bold — hızlı sağlık kontrolü (hesapsız, sunucusuz): Edge headless + Playwright açılıyor mu, oyun sayfası haritayı yükleyip çiziyor mu?
// Önkoşul: Vite 5173 açık. Kullanım (client/ içinde): node scripts/boldSaglik.mjs [harita=14th_oldmoradon]
import { edgeAc, haritaAc, bekle } from './_bold.mjs';

const harita = process.argv[2] ?? '14th_oldmoradon';
const { ctx, kapat, bayraklar } = await edgeAc({ port: 9559 });
let cikis = 0;
try {
  const hatalar = [];
  const { s, yuklemeSn } = await haritaAc(ctx, harita);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await bekle(3000);
  const kare = await s.evaluate(() => new Promise((coz) => { let n = 0; const b = performance.now(); const d = () => { n++; performance.now() - b < 3000 ? requestAnimationFrame(d) : coz(n / 3); }; requestAnimationFrame(d); }));
  const bilgi = await s.evaluate(() => { const i = window.ke.cizici.info; return { cizim: i.render.calls, ucgen: i.render.triangles, doku: i.memory.textures, geometri: i.memory.geometries, oyuncu: !!window.ke.oyuncu }; });
  console.log(JSON.stringify({ harita, yuklemeSn: Number(yuklemeSn.toFixed(1)), fps: Math.round(kare), ...bilgi, sayfaHatasi: hatalar.length, bayraklar }, null, 1));
  if (!bilgi.oyuncu || bilgi.cizim < 10) cikis = 1;
} catch (e) { console.error('SAĞLIK HATASI:', e.message); cikis = 1; }
await kapat();
process.exit(cikis);
