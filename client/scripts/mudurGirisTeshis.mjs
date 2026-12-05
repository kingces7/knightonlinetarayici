// müdür — "yükleme ekranında kalıyor" teşhisi: odin ile gerçek giriş akışı, konsol hataları ve yükleme durumu.
// Kullanım (PowerShell): $env:KO_SIFRE='<odin şifresi>'; node scripts/mudurGirisTeshis.mjs
import { edgeAc, bekle } from './_bold.mjs';
const p = process.env.KO_SIFRE; if (!p) throw new Error('KO_SIFRE gerekli');
const e = await edgeAc();
const s = await e.ctx.newPage();
const t0 = Date.now(); const z = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
s.on('pageerror', (x) => console.log(z(), 'PAGEERROR', x.message.slice(0, 400), (x.stack ?? '').split('\n').slice(1, 4).join(' | ')));
s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(z(), m.type(), m.text().slice(0, 300)); });
s.on('response', (r) => { if (r.status() >= 400) console.log(z(), 'HTTP', r.status(), r.url().slice(0, 160)); });
s.on('requestfailed', (r) => console.log(z(), 'İSTEK BAŞARISIZ', r.url().slice(0, 160), r.failure()?.errorText));
s.on('websocket', (w) => { console.log(z(), 'WS AÇILDI', w.url()); let g = 0, a = 0; w.on('framesent', (f) => { if (g++ < 6) console.log(z(), 'WS >', w.url().slice(-6), String(f.payload?.length ?? f.payload)); }); w.on('framereceived', (f) => { if (a++ < 6) console.log(z(), 'WS <', w.url().slice(-6), String(f.payload?.length ?? f.payload)); }); w.on('close', () => console.log(z(), 'WS KAPANDI', w.url(), g, a)); w.on('socketerror', (x) => console.log(z(), 'WS HATA', x)); });
try {
  await s.goto('http://localhost:5173/?giris=1&sessiz'); await s.waitForSelector('input[type=password]', { timeout: 180000 });
  console.log(z(), 'giriş formu açıldı');
  await s.fill('input[autocomplete=username]', 'odin'); await s.fill('input[type=password]', p); await s.keyboard.press('Enter');
  await bekle(3000);
  const sunucuSatiri = s.locator('[data-sunucu]').first(); await sunucuSatiri.waitFor({ state: 'visible', timeout: 20000 }).then(() => console.log(z(), 'sunucu listesi açıldı')).catch(() => console.log(z(), 'SUNUCU LİSTESİ GÖRÜNMEDİ', s.url()));
  await sunucuSatiri.click().catch((x) => console.log('tık', x.message.slice(0, 200))); console.log(z(), 'renk:', await sunucuSatiri.evaluate((e) => e.style.color).catch(() => '?'));
  await s.keyboard.press('Enter');
  await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 90000 }).then(() => console.log(z(), 'taht salonu açıldı')).catch(() => console.log(z(), 'TAHT SALONU AÇILMADI'));
  await bekle(3000);
  console.log(z(), 'görünür yazılar:', (await s.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 400));
  await s.keyboard.press('Enter');
  const ok = await s.waitForFunction(() => !document.body.dataset.girisAcik && window.ke?.oyuncu?.ad, null, { timeout: 90000 }).then(() => true).catch(() => false);
  console.log(z(), ok ? 'OYUNA GİRİLDİ' : 'OYUNA GİRİLEMEDİ');
  console.log(z(), 'durum:', JSON.stringify(await s.evaluate(() => ({ girisAcik: document.body.dataset.girisAcik, oyuncu: window.ke?.oyuncu?.ad, yazi: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }))));
  if (ok && process.env.KO_KOMUT) { // isteğe bağlı: girişten sonra sohbete bir GM komutu yaz (ör. +drop_add 40)
    await bekle(2000); await s.keyboard.press('Enter'); await bekle(300); await s.keyboard.type(process.env.KO_KOMUT); await s.keyboard.press('Enter'); await bekle(2500);
    console.log(z(), 'komut sonrası:', (await s.evaluate(() => document.body.innerText)).split('\n').filter((x) => new RegExp(process.env.KO_ARA ?? 'drop|event|bonus|%', 'i').test(x)).slice(-8).join(' | '));
  }
  await s.screenshot({ path: process.env.KO_GORSEL ?? 'mudur-teshis.png' });
  await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {});
  await bekle(1500);
} finally { await e.kapat(); }
