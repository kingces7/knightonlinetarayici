// Genel test 3b: karakter tıklanınca kalkış animasyonu + oyuna giriş (temiz akış; tek tıklama).
import { sayfa, tarayici, hesap, sonuc, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1'); const s = await sayfa(ctx, 'q');
await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
await s.goto('http://localhost:5173/?giris=1&sessiz&harita=14th_oldmoradon'); await s.waitForSelector('input[type=password]'); await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 60000 }); await s.waitForFunction(() => globalThis.keSahne?.durum().klipler.slice(0, 1).every((k) => k)); await s.waitForTimeout(3000);
await s.mouse.click(640, 430); const izle = []; for (let i = 0; i < 12; i++) { await s.waitForTimeout(400); izle.push(await s.evaluate(() => { const d = globalThis.keSahne?.durum(); return d ? [d.kalkis ? 1 : 0, d.klipler[0] === 'sec_kalk' ? 1 : 0, +(+document.querySelector('canvas')?.style.opacity || 1).toFixed(2)] : null; }).catch(() => 'sayfa')); }
await s.screenshot({ path: process.env.KO_KLASOR + '/t3_kalk_temiz.png' }).catch(() => undefined);
let ad = ''; try { await s.waitForFunction(() => /^KoGen/.test(window.ke?.oyuncu?.ad ?? '') && !document.querySelector('input[type=password]'), null, { timeout: 120000 }); ad = await s.evaluate(() => window.ke.oyuncu.ad); } catch { /* yok */ }
const kalkti = izle.some((x) => Array.isArray(x) && x[0] === 1);
sonuc('3o karakter tıklanınca kalkış + oyuna giriş (temiz akış)', kalkti && ad ? 'GEÇTİ' : 'KALDI', `4.8 sn boyunca [kalkis, klip=sec_kalk, tuval opaklığı] örnekleri: ${JSON.stringify(izle)}; girilen karakter=${ad}`);
await s.close(); await b.close();
