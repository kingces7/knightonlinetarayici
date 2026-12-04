// Genel test 10: konsol hata/uyarı taraması — giriş ekranı → seçim → oyun → pencereler (I, K, C, M, sohbet) → yürüyüş → 30 sn bekle. Hesap kotestg1.
import { sonuc, hesap, tarayici, sayfa, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1'); const kayit = [];
const s = await sayfa(ctx, 'konsol');
s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) kayit.push(`${m.type()}: ${m.text().slice(0, 220)}`); });
s.on('pageerror', (e) => kayit.push(`pageerror: ${e.message.slice(0, 220)}`));
s.on('response', (r) => { if (r.status() >= 400) kayit.push(`HTTP ${r.status()}: ${r.url().replace('http://localhost:5173', '')}`); });
s.on('requestfailed', (r) => kayit.push(`istek başarısız: ${r.url().replace('http://localhost:5173', '')} (${r.failure()?.errorText})`));
await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
await s.goto('http://localhost:5173/?giris=1&sessiz&harita=14th_oldmoradon'); await s.waitForSelector('input[type=password]'); await s.waitForTimeout(1500);
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 60000 }); await s.waitForTimeout(3000); await s.keyboard.press('Enter');
await s.waitForFunction(() => /^KoGen/.test(window.ke?.oyuncu?.ad ?? '') && !document.querySelector('input[type=password]'), null, { timeout: 180000 }); await s.waitForTimeout(3000);
for (const t of ['KeyI', 'KeyK', 'KeyC', 'KeyM', 'Escape', 'Escape', 'Escape', 'Escape']) { await s.keyboard.press(t); await s.waitForTimeout(700); }
await s.keyboard.down('KeyW'); await s.waitForTimeout(3000); await s.keyboard.up('KeyW'); await s.keyboard.down('KeyD'); await s.waitForTimeout(1500); await s.keyboard.up('KeyD');
await s.waitForTimeout(30000);
const ozet = new Map(); for (const k of kayit) { const a = k.replace(/\d{5,}/g, '#'); ozet.set(a, (ozet.get(a) ?? 0) + 1); }
const liste = [...ozet].sort((a, c) => c[1] - a[1]).map(([k, n]) => `${n}× ${k}`);
sonuc('10 konsol hata/uyarı (giriş → seçim → oyun → pencereler → yürüyüş → 30 sn)', liste.some((x) => /pageerror|error:/i.test(x)) ? 'KALDI' : (liste.length ? 'BİLGİ' : 'GEÇTİ'), liste.length ? liste.slice(0, 25).join(' ¶ ') : 'hiç hata/uyarı yok');
await s.close(); await b.close();
