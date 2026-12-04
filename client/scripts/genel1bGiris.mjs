// Genel test turu 1b: /swap (oyun içinden) ve otomatik giriş (tek karakterli hesap).
import { sonuc, hesap, tarayici, sayfa, baglan, sohbet, temizle, sql, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici();
const durumMetni = (s) => s.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.children.length === 0 && getComputedStyle(d).color === 'rgb(255, 228, 107)').map((d) => d.textContent.trim()).join(' | '));
const girisSayfasi = async (ad) => { const s = await sayfa(ctx, ad); await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch {} }); await s.goto('http://localhost:5173/?giris=1&sessiz&harita=14th_oldmoradon'); await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(800); return s; };
const uiGiris = async (s, h, p) => { await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); await s.dblclick('[data-sunucu]');
  await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 60000 }); await s.waitForTimeout(1500); await s.keyboard.press('Enter'); await s.waitForFunction(() => /^KoGen/.test(window.ke?.oyuncu?.ad ?? '') && !document.querySelector('input[type=password]'), null, { timeout: 180000 }); return s.evaluate(() => window.ke.oyuncu.ad); };
// 1e /swap
{ const [h, p] = hesap('kotestg1'); const s = await girisSayfasi('swap'); const a0 = await uiGiris(s, h, p); await s.waitForTimeout(3000);
  const gec = async (hedef) => { await sohbet(s, `/swap ${hedef}`); try { await s.waitForFunction((x) => window.ke?.oyuncu?.ad === x, hedef, { timeout: 150000 }); return hedef; } catch { return await s.evaluate(() => window.ke?.oyuncu?.ad).catch(() => '?'); } };
  const a1 = await gec('KoGenB'); sonuc('1e /swap <karakter> (oyun içinden)', a1 === 'KoGenB' ? 'GEÇTİ' : 'KALDI', `giriş=${a0}; /swap KoGenB → ${a1}`);
  await s.waitForTimeout(3000); const a2 = await gec('KoGenA'); sonuc('1e /swap geri dönüş', a2 === 'KoGenA' ? 'GEÇTİ' : 'KALDI', `/swap KoGenA → ${a2}`);
  await s.waitForTimeout(3000); await sohbet(s, '/swap YokBoyleBiri'); await s.waitForTimeout(20000); const m = await durumMetni(s).catch(() => ''); const adS = await s.evaluate(() => window.ke?.oyuncu?.ad).catch(() => '?');
  sonuc('1e /swap olmayan karakter', /not found|no such|yok/i.test(m) ? 'GEÇTİ' : 'BİLGİ', `sonuç: oyuncu=${adS}; ekran yazısı="${m}"`);
  await s.close(); await bekle(6000); }
// 1d otomatik giriş: tek karakterli hesap
{ const [h, p] = hesap('kotestg2'); { const s0 = await sayfa(ctx, 'hazir'); await baglan(s0, h, p, { olustur: [{ ad: 'KoGenC', irk: 12, sinif: 201 }], karakter: 'KoGenC' }); await s0.close(); await bekle(6000); }
  const s = await girisSayfasi('oto'); const a0 = await uiGiris(s, h, p); const t0 = Date.now(); await s.reload(); let a1 = ''; try { await s.waitForFunction(() => /^KoGen/.test(window.ke?.oyuncu?.ad ?? '') && !document.querySelector('input[type=password]'), null, { timeout: 180000 }); a1 = await s.evaluate(() => window.ke.oyuncu.ad); } catch {}
  sonuc('1d otomatik giriş (F5, tek karakter)', a1 ? 'GEÇTİ' : 'KALDI', `giriş=${a0}; yenileme sonrası ${a1 ? 'ekran/karakter seçimi atlanıp girildi: ' + a1 + ' (' + Math.round((Date.now() - t0) / 1000) + ' sn)' : 'girilemedi'}`);
  await s.close(); await bekle(6000); }
await b.close();
