// Genel test turu 3: taht salonu (3 tahta, ◀ ▶, hover, tıklama, Esc/Back/Exit, Create boş tahtta, ırk/sınıf gösterimi). Hesap kotestg1 (El Morad: 2 karakter: erkek savaşçı + kadın rahip → boş 3. tahta).
import { sonuc, hesap, tarayici, sayfa, baglan, temizle, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1');
try { temizle(); } catch { /* temizlik başarısız: devam */ }
{ const s0 = await sayfa(ctx, 'hazir'); await baglan(s0, h, p, { olustur: [{ ad: 'KoGenA', irk: 12, sinif: 201 }, { ad: 'KoGenB', irk: 13, sinif: 204 }], karakter: 'KoGenA' }); await s0.close(); await bekle(6000); }
const KLASOR = process.env.KO_KLASOR;
const s = await sayfa(ctx, 'taht'); await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
await s.goto('http://localhost:5173/?giris=1&sessiz&harita=14th_oldmoradon'); await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(800);
const gorunur = (metin) => s.evaluate((m) => { const e = [...document.querySelectorAll('span,div,button')].filter((x) => x.children.length === 0 && x.textContent.trim() === m && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden'); const r = e.at(-1)?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, metin);
const tikla = async (metin) => { const k = await gorunur(metin); if (k) await s.mouse.click(k.x, k.y); return !!k; };
const yaz = () => s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].map((e) => e.textContent.trim()).filter(Boolean).join('|'));
const durum = () => s.evaluate(() => globalThis.keSahne?.durum());
const girisYap = async () => { await s.waitForSelector('input[type=password]', { timeout: 60000 }); await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1500); await s.dblclick('[data-sunucu]'); await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 60000 }); await s.waitForFunction(() => globalThis.keSahne?.durum().klipler.slice(0, 2).every((k) => k), null, { timeout: 60000 }); await s.waitForTimeout(2500); };
await girisYap();
let d = await durum();
sonuc('3a üç tahta: karakterler tahtlara dolar', d.irkler.join(',') === '12,13,0' ? 'GEÇTİ' : 'KALDI', `tahtlar [orta,sol,sağ] ırk=${d.irkler.join(',')} (beklenen 12,13,0: 2 karakter + boş tahta); klipler=${d.klipler.join(',')}`);
const bilgi = await yaz(); sonuc('3b ırk/sınıf/seviye gösterimi (orta tahta)', /KoGenA/.test(bilgi) && /Warrior/.test(bilgi) && /Level/.test(bilgi) ? 'GEÇTİ' : 'KALDI', `panel: ${bilgi}`);
await s.screenshot({ path: `${KLASOR}/t3_orta.png` });
await s.locator('[data-id=btn_left]').last().click(); await s.waitForTimeout(2300); d = await durum(); const solBilgi = await yaz();
sonuc('3c ◀ sol tahta', d.secili === 1 && d.aci < -0.3 && /KoGenB/.test(solBilgi) && /Priest/.test(solBilgi) ? 'GEÇTİ' : 'KALDI', `seçili=${d.secili}, kamera açısı=${d.aci.toFixed(2)}; panel: ${solBilgi}`); await s.screenshot({ path: `${KLASOR}/t3_sol.png` });
await s.locator('[data-id=btn_right]').last().click(); await s.waitForTimeout(2300); await s.locator('[data-id=btn_right]').last().click(); await s.waitForTimeout(2300); d = await durum(); const sagBilgi = await yaz();
sonuc('3d ▶ boş sağ tahta', d.secili === 2 && d.aci > 0.3 && /Empty slot/.test(sagBilgi) ? 'GEÇTİ' : 'KALDI', `seçili=${d.secili}, açı=${d.aci.toFixed(2)}; panel: ${sagBilgi}`); await s.screenshot({ path: `${KLASOR}/t3_bos.png` });
const olusturVar = await s.evaluate(() => { const e = [...document.querySelectorAll('[data-id=btn_yeni]')].find((x) => x.offsetWidth > 0); return !!e && getComputedStyle(e).display !== 'none'; });
sonuc('3e Create düğmesi boş tahtta görünür', olusturVar ? 'GEÇTİ' : 'KALDI', `btn_yeni görünür=${olusturVar}`);
await s.mouse.move(640, 430); await s.waitForTimeout(1500); d = await durum(); const isik = await s.evaluate(() => globalThis.keSahne.isik?.intensity ?? -1);
sonuc('3f boş tahtta hover ışığı', isik > 1 ? 'GEÇTİ' : 'KALDI', `hover bakis=${d.bakis.map((v) => v.toFixed(2))}, ışık şiddeti=${isik.toFixed(1)}`);
await s.mouse.click(640, 430); await s.waitForTimeout(2500); const olustur = (await gorunur('Create Character')) ? 1 : 0; await s.screenshot({ path: `${KLASOR}/t3_create.png` });
sonuc('3g boş tahta tıklayınca karakter oluşturma ekranı', olustur > 0 ? 'GEÇTİ' : 'KALDI', `"Create Character" düğmesi ${olustur > 0 ? 'görüldü' : 'görülmedi'}`);
if (olustur) { await tikla('Cancel'); await s.waitForTimeout(2500); }
await s.locator('[data-id=btn_yeni]').last().click().catch(() => undefined); await s.waitForTimeout(2000); const olustur2 = (await gorunur('Create Character')) ? 1 : 0;
sonuc('3h Create düğmesi', olustur2 > 0 ? 'GEÇTİ' : 'KALDI', `Create Character ekranı ${olustur2 > 0 ? 'açıldı' : 'açılmadı'}`); if (olustur2) { await tikla('Cancel'); await s.waitForTimeout(2500); }
await s.locator('[data-id=btn_left]').last().click(); await s.waitForTimeout(2300);
await s.mouse.move(640, 440); await s.waitForTimeout(1500); d = await durum(); const isik2 = await s.evaluate(() => globalThis.keSahne.isik.intensity);
sonuc('3i hover (dolu tahta: kafa kalkar + ışık)', d.bakis[d.secili] > 0.8 && isik2 > 1 ? 'GEÇTİ' : 'KALDI', `seçili=${d.secili}, bakis=${d.bakis.map((v) => v.toFixed(2))}, ışık=${isik2.toFixed(1)}`);
await s.mouse.move(100, 100); await s.waitForTimeout(1500); d = await durum(); sonuc('3j hover bitince karakter eski haline döner', d.bakis.every((v) => v < 0.1) ? 'GEÇTİ' : 'KALDI', `bakis=${d.bakis.map((v) => v.toFixed(2))}`);
await s.keyboard.press('Escape'); await s.waitForTimeout(3500); const girisDon = await s.locator('input[type=password]').count(); sonuc('3k Esc (seçim ekranından çıkış)', girisDon > 0 ? 'GEÇTİ' : 'KALDI', `giriş ekranı ${girisDon > 0 ? 'geri geldi' : 'gelmedi'}`);
await bekle(3000); await girisYap().catch(() => undefined); await tikla('Back'); await s.waitForTimeout(3500); const girisDon2 = await s.locator('input[type=password]').count(); sonuc('3l Back düğmesi', girisDon2 > 0 ? 'GEÇTİ' : 'KALDI', `giriş ekranı ${girisDon2 > 0 ? 'geri geldi' : 'gelmedi'}`);
await bekle(3000); await girisYap().catch(() => undefined); await tikla('Exit'); await s.waitForTimeout(3500); const girisDon3 = await s.locator('input[type=password]').count(); sonuc('3m Exit düğmesi', girisDon3 > 0 ? 'GEÇTİ' : 'KALDI', `Exit sonrası giriş ekranı ${girisDon3 > 0 ? 'geldi' : 'gelmedi'}`);
await bekle(3000); await girisYap().catch(() => undefined); await tikla('Delete'); await s.waitForTimeout(1200);
const m = await s.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.children.length === 0 && getComputedStyle(e).color === 'rgb(255, 228, 107)').map((e) => e.textContent.trim()).join(' | '));
sonuc('3n Delete düğmesi (karakter silme)', /not available/i.test(m) ? 'KALDI' : 'GEÇTİ', `mesaj: "${m}" — karakter silme henüz yok`);
await s.mouse.click(640, 430); await s.waitForTimeout(1200); d = await durum(); const kalk = d.kalkis; await s.screenshot({ path: `${KLASOR}/t3_kalk.png` });
let ad = ''; try { await s.waitForFunction(() => /^KoGen/.test(window.ke?.oyuncu?.ad ?? '') && !document.querySelector('input[type=password]'), null, { timeout: 120000 }); ad = await s.evaluate(() => window.ke.oyuncu.ad); } catch { /* girilemedi */ }
sonuc('3o karakter tıklanınca kalkış animasyonu + oyuna giriş', kalk && ad ? 'GEÇTİ' : 'KALDI', `kalkış başladı=${kalk}; girilen karakter=${ad}`);
await s.close(); await b.close();
