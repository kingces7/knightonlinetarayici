// Map Editor "Oyuna uygula" düğmesi (görünmez Edge). Uygulama isteği TAKLİT edilir: veritabanına ve oyun sunucusuna dokunulmaz, hiçbir şey kaydedilmez.
//   cd client && npx vite --port 5194 --strictPort    sonra: node scripts/uygulaDugmesiTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const KLASOR = process.argv[2] ?? os.tmpdir();

// gerçek uç yalnız okunur: biçim ve ad denetimi
const gercek = await (await fetch(`${ADRES}/__uygula/14th_oldmoradon`)).json();
console.log('gerçek durum:', JSON.stringify(gercek));
assert.deepEqual(Object.keys(gercek).sort(), ['canavar', 'duvar', 'mesgul', 'npc', 'oyundakiler', 'tur', 'uyarilar']);
for (const ad of ['yok_boyle_harita', 'Moradon;x']) assert.equal((await fetch(`${ADRES}/__uygula/${ad}`)).status, 400, 'geçersiz harita adı');
assert.equal((await fetch(`${ADRES}/__uygula/14th_oldmoradon`, { method: 'POST', body: '{}' })).status, 415, 'JSON olmayan istek');
assert.equal((await fetch(`${ADRES}/__uygula/14th_oldmoradon`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://baska.site' }, body: '{}' })).status, 403, 'yabancı kaynak');

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  let postSayisi = 0, onay = '';
  await s.route('**/__uygula/**', async (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ json: { npc: 5, canavar: 12, duvar: true, mesgul: false, oyundakiler: ['DenemeOyuncu'], uyarilar: ['"Deneme" (1,2) bu bölgede Karus oyuncularına saldırır.'] } });
    postSayisi++;
    await new Promise((c) => setTimeout(c, 1500));
    // uydurma kayıt: gerçek bir uygulamayla karışmasın
    return r.fulfill({ json: { tamam: true, ozet: 'Uygulandı ve oyun sunucusu yeniden başlatıldı. Oyuna tekrar giriş yap.', kayit: `TAKLİT TEST (veritabanına dokunulmadı)\n${Array.from({ length: 40 }, (_, i) => `  deneme satırı ${i + 1}`).join('\n')}` } });
  });
  let kabul = false;
  s.on('dialog', (d) => { onay = d.message(); void (kabul ? d.accept() : d.dismiss()); });
  // editöre bekleyen bir işlem varmış gibi gösterilir (alt satırdaki sayaç için); dosyaya hiçbir şey yazılmaz
  const dosya = await (await fetch(`${ADRES}/__duzenleme/14th_oldmoradon`)).json();
  dosya.canavar = [{ islem: 'ekle', sid: 500, x: 10, z: 10, alan: 5, adet: 1, dogus: 30 }];
  await s.route('**/__duzenleme/14th_oldmoradon', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: dosya }) : r.abort()));
  await s.goto(`${ADRES}/map-editor.html?harita=14th_oldmoradon`);
  const dugme = s.locator('.dz-cubuk button', { hasText: 'Oyuna uygula' });
  await dugme.waitFor();
  assert.ok(await dugme.isEnabled(), 'kayıtlıyken düğme açık');
  await s.locator('.dz-bilgi', { hasText: 'uygulanmayı bekleyen' }).waitFor();

  // vazgeçince hiçbir istek gitmez
  await dugme.click();
  await s.waitForTimeout(800);
  assert.match(onay, /Oyun sunucusu yeniden başlayacak, oyundakiler düşer\.\nŞu an oyunda: DenemeOyuncu/);
  assert.match(onay, /5 NPC işlemi, 12 canavar işlemi, duvarlar/);
  assert.match(onay, /DİKKAT:\n"Deneme" \(1,2\) bu bölgede Karus oyuncularına saldırır\.\n\nDevam edilsin mi\?/);
  assert.equal(postSayisi, 0);

  kabul = true;
  await dugme.click();
  await s.locator('.dz-uygula', { hasText: 'Uygulanıyor' }).waitFor();
  await s.screenshot({ path: path.join(KLASOR, 'uygula-suruyor.png') });
  await s.keyboard.press('Delete'); // pencere açıkken kısayollar kapalı
  await s.locator('.dz-uygula', { hasText: 'yeniden başlatıldı' }).waitFor();
  assert.ok(await s.locator('.dz-bilgi').isHidden(), 'sonuç penceresinin arkasında eski "bekleyen" sayacı görünmez');
  await s.screenshot({ path: path.join(KLASOR, 'uygula-sonuc.png') });
  assert.equal(postSayisi, 1);
  await Promise.all([s.waitForEvent('load'), s.locator('.dz-uygula button', { hasText: 'Kapat' }).click()]);
  await dugme.waitFor();
  assert.deepEqual(hatalar, []);
  console.log('TAMAM');
} finally {
  await kapat();
}
