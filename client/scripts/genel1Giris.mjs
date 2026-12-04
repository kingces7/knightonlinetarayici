// Genel test turu 1: giriş (yanlış şifre, boş ID, aynı hesap ikinci giriş, otomatik giriş, /swap). Hesap: kotestg1 (El Morad).
import { sonuc, hesap, tarayici, sayfa, baglan, sohbet, sohbetSatirlari, temizle, sql, bekle, konsolTopla } from './_genel.mjs';
const [h, p] = hesap('kotestg1');
const [b, ctx] = await tarayici();
const KARAKTERLER = [{ ad: 'KoGenA', irk: 12, sinif: 201 }, { ad: 'KoGenB', irk: 12, sinif: 202 }];
// hazırlık: iki karakter
{ const s = await sayfa(ctx, 'hazirlik'); await baglan(s, h, p, { olustur: KARAKTERLER, karakter: 'KoGenA' }); await s.close(); await bekle(6000); }

const girisSayfasi = async (ad) => { const s = await sayfa(ctx, ad); await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch {} }); await s.goto('http://localhost:5173/?giris=1&sessiz&harita=14th_oldmoradon'); await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(800); return s; };
const durumMetni = (s) => s.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.children.length === 0 && /[A-Za-z]/.test(d.textContent) && getComputedStyle(d).color === 'rgb(255, 228, 107)').map((d) => d.textContent.trim()).join(' | '));

// 1a yanlış şifre
{ const s = await girisSayfasi('yanlis'); await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', 'yanlissifre123'); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); await s.dblclick('[data-sunucu]'); await s.waitForTimeout(5000);
  const m = await durumMetni(s); const formda = await s.locator('input[type=password]').count();
  sonuc('1a yanlış şifre', m && formda ? 'GEÇTİ' : 'KALDI', `ekranda yazı: "${m}"; giriş formu hâlâ açık=${formda > 0}`); await s.screenshot({ path: process.env.KO_KLASOR + '/g1a.png' }).catch(() => {}); await s.close(); }
// 1b boş ID / boş şifre
{ const s = await girisSayfasi('bos'); await s.keyboard.press('Enter'); await s.waitForTimeout(800); const m1 = await durumMetni(s);
  await s.fill('input[autocomplete=username]', h); await s.keyboard.press('Enter'); await s.waitForTimeout(800); const m2 = await durumMetni(s);
  sonuc('1b ID/şifre boş', /Enter your ID/i.test(m1) && /Enter your ID/i.test(m2) ? 'GEÇTİ' : 'KALDI', `ikisi boş: "${m1}"; yalnız ID: "${m2}"`); await s.close(); }
const uiGiris = async (s, ad) => { await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); await s.dblclick('[data-sunucu]');
  await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 60000 }); await s.waitForTimeout(1500); await s.keyboard.press('Enter'); await s.waitForFunction(() => /^KoGen/.test(window.ke?.oyuncu?.ad ?? '') && !document.querySelector('input[type=password]'), null, { timeout: 180000 }); return s.evaluate(() => window.ke.oyuncu.ad); };
// 1c aynı hesap ikinci giriş: sayfa 1 oyunda (arayüzle), sayfa 2 giriş denemesi
const s1 = await girisSayfasi('ilk'); const ilkAd = await uiGiris(s1);
{ const s2 = await girisSayfasi('ikinci'); await s2.fill('input[autocomplete=username]', h); await s2.fill('input[type=password]', p); await s2.keyboard.press('Enter'); await s2.waitForTimeout(1500); await s2.dblclick('[data-sunucu]'); await s2.waitForTimeout(8000);
  const m = await durumMetni(s2); const cu = sql("SELECT strCharID FROM CURRENTUSER WHERE strAccountID='kotestg1'").split(/s+/).join(',');
  const ilkHala = await s1.evaluate(() => window.ke.oyuncu.ad).catch(() => '?');
  sonuc('1c aynı hesap ikinci giriş', /already|in the game|online/i.test(m) ? 'GEÇTİ' : 'KALDI', `ilk sayfa karakteri=${ilkAd} (hâlâ ${ilkHala}); ikinci sayfa yazısı: "${m}"; CURRENTUSER=${cu}`); await s2.close(); }
// 1d otomatik giriş (şifre kayıtlı): sayfayı yenile
{ const s = s1; const t0 = Date.now(); await s.reload(); let ad2 = ''; try { await s.waitForFunction(() => /^KoGen/.test(window.ke?.oyuncu?.ad ?? '') && !document.querySelector('input[type=password]'), null, { timeout: 180000 }); ad2 = await s.evaluate(() => window.ke.oyuncu.ad); } catch {}
  sonuc('1d otomatik giriş (F5, şifre kayıtlı)', ad2 ? 'GEÇTİ' : 'KALDI', `ilk giriş=${ilkAd}; yenileme sonrası ${ad2 ? 'otomatik girildi: ' + ad2 + ' (' + Math.round((Date.now() - t0) / 1000) + ' sn; 2 karakterli hesapta seçim ekranı atlanmadıysa Enter gerekirdi)' : 'girilemedi'}`);
  // 1e /swap
  await s.waitForTimeout(3000); await sohbet(s, '/swap KoGenB'); let ad3 = ''; try { await s.waitForFunction(() => window.ke?.oyuncu?.ad === 'KoGenB', null, { timeout: 180000 }); ad3 = 'KoGenB'; } catch { ad3 = await s.evaluate(() => window.ke?.oyuncu?.ad).catch(() => '?'); }
  sonuc('1e /swap <karakter>', ad3 === 'KoGenB' ? 'GEÇTİ' : 'KALDI', `/swap KoGenB sonrası karakter=${ad3}`);
  await s.waitForTimeout(3000); await sohbet(s, '/swap KoGenA'); let ad4 = ''; try { await s.waitForFunction(() => window.ke?.oyuncu?.ad === 'KoGenA', null, { timeout: 180000 }); ad4 = 'KoGenA'; } catch { ad4 = '?'; }
  sonuc('1e /swap geri dönüş', ad4 === 'KoGenA' ? 'GEÇTİ' : 'KALDI', `/swap KoGenA sonrası karakter=${ad4}`);
  await s.waitForTimeout(3000); await sohbet(s, '/swap YokBoyleBiri'); await s.waitForTimeout(15000); const m = await durumMetni(s).catch(() => ''); const adS = await s.evaluate(() => window.ke?.oyuncu?.ad).catch(() => '?');
  sonuc('1e /swap olmayan karakter', 'BİLGİ', `sonuç: oyuncu=${adS}, ekran yazısı="${m}"`);
  await s.close(); }
await b.close();
