// Skill Editor (görünmez Edge): süzgeçler, 20'li sayfa, arama, bir yavaşlatma skill'inde mana + tutma şansını kopyalarıyla kaydet, geçmişten geri al.
// Yazılan skill'ler sonunda ilk hâline döner. Test sunucusu kullanıcının geçmişine ve oyuncu.json'una yazmasın diye ayrı dosyalarla başlatılır:
//   cd client && KE_SKILL_GECMIS=<geçici>/gecmis.jsonl KE_SKILL_OYUNCU=<geçici>/oyuncu.json npx vite --port 5194 --strictPort
//   sonra: KE_SKILL_OYUNCU=<aynı yol> node scripts/skillDuzenleyiciTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { edgeAc } from './_bold.mjs';
import { sqlSorgu } from '../../araclar/tarama/sql.ts';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const KLASOR = process.argv[2] ?? os.tmpdir();
const OYUNCU = process.env.KE_SKILL_OYUNCU;
assert.ok(OYUNCU && fs.existsSync(OYUNCU), 'KE_SKILL_OYUNCU test sunucusuna verilen oyuncu.json kopyasını göstermeli');
assert.equal((await (await fetch(`${ADRES}/__skill/gecmis`)).json()).length, 0, 'test sunucusu ayrı ve boş geçmiş dosyasıyla başlatılmalı');

const NO = 109009, KOPYALAR = [109009, 110009, 209009, 210009]; // Spark: Karus/El Morad × novice/master
const sorgu = (nerede) => sqlSorgu(`SELECT MagicNum, Msp, icelightrate FROM MAGIC WHERE ${nerede} ORDER BY MagicNum`).map((r) => r.join('|'));
const satirlar = () => sorgu(`MagicNum IN (${KOPYALAR})`);
// güvence için bütün Spark'lar (temel sınıfınkiler dahil): kopya kuralı yanlışlıkla genişlerse test düşer ve hepsi geri yazılır
const hepsi = () => sorgu('MagicNum % 1000 = 9 AND MagicNum BETWEEN 100000 AND 299999');
const ilkHepsi = hepsi();
const once = satirlar();
assert.equal(once.length, 4);

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(60_000);
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split(String.fromCharCode(10))[0]));
  s.on('response', (y) => { if (y.status() >= 400) hatalar.push(`${y.status()} ${y.url()}`); });
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text()); });
  s.on('dialog', (d) => { if (d.type() === 'alert') hatalar.push(`uyarı penceresi: ${d.message()}`); void d.accept(); });
  await s.goto(`${ADRES}/skill-editor.html`);
  await s.locator('#liste .satir').first().waitFor();
  const satirSayisi = () => s.locator('#liste .satir').count();
  // önizleme paneli seçili skill'i yüklesin (kap.dataset.skill) ve kare çizsin
  const onizlendi = async () => { const no = (await s.locator('#detay h2 small').innerText()).slice(1); await s.waitForFunction((n) => document.querySelector('#skillOnizleme')?.dataset.skill === n && !!document.querySelector('#skillOnizleme canvas'), no, { timeout: 60_000 }); await s.waitForTimeout(700); };
  const dugme = (kap, ad) => s.locator(kap + ' button', { hasText: ad }).first();

  // süzgeç: Karus Mage Master Glacier
  await dugme('#sinifSecimi', 'Mage').click(); await dugme('#sinifSecimi', 'Master').first().click(); await dugme('#sinifSecimi', 'Glacier').click();
  assert.ok(await satirSayisi() > 0 && await satirSayisi() <= 20, 'sayfada en çok 20');
  await s.locator('#liste .satir').first().click();
  // listedeki skill simgeleri gerçekten yüklensin (görüntü de ondan sonra alınır)
  await s.waitForFunction(() => [...document.querySelectorAll('#liste img.beceri-simge, #detay img.beceri-simge')].every((i) => i.naturalWidth > 0), null, { timeout: 20_000 });
  await onizlendi();
  await goruntu('skill-glacier.png');
  assert.ok(await s.locator('#detay tr.bolum').count() >= 2, 'bölüm başlıkları');

  // boş tutma şansı süzgeci
  await s.check('#bosSans');
  const sayac = await s.locator('#sayac').innerText();
  console.log('boş şans:', sayac, 'sayfa düğmesi', await s.locator('#sayfalar button').count());
  await s.uncheck('#bosSans');

  // kaydet: mana ve tutma şansı, 4 kopyaya
  await s.fill('#ara', String(NO));
  await s.locator('#liste .satir', { hasText: `#${NO}` }).first().click();
  await s.locator('#detay h2', { hasText: `#${NO}` }).waitFor();
  assert.ok(await s.locator('#kopyalaraUygula').isChecked(), 'kopya kutusu işaretli gelmeli');
  const mana = Number(await s.inputValue('#alan-mana'));
  await s.fill('#alan-mana', String(mana + 1));
  await s.fill('#alan-etkiSansi', '25');
  // hasar alanı: eksi sayı kabul edilir, aralık dışı kırmızı olur ve kaydetmeyi kapatır; boş bırakılan eski yazı değişiklik sayılmaz
  const ilkHasar = await s.inputValue('#alan-t3Ilk');
  await s.fill('#alan-t3Ilk', '-40000'); assert.ok(await s.locator('#skillKaydet').isDisabled(), 'aralık dışı hasarla kaydedilemez');
  await s.fill('#alan-t3Ilk', '-123'); assert.ok(await s.locator('#skillKaydet').isEnabled());
  await s.fill('#alan-t3Ilk', ilkHasar);
  await goruntu('skill-duzenleme.png');
  await s.click('#skillKaydet');
  await s.locator('#detay .kutu.tamam').waitFor();
  const sonra = satirlar();
  assert.deepEqual(sonra.map((r) => r.split('|').slice(1).join('|')), Array(4).fill(`${mana + 1}|2500`), `DB: ${sonra}`);
  assert.equal(hepsi().filter((r) => !ilkHepsi.includes(r)).length, 4, 'yalnız 4 kopya değişmeli (temel sınıf sürümü değil)');
  const oyuncu = JSON.parse(fs.readFileSync(OYUNCU, 'utf8'));
  assert.deepEqual(KOPYALAR.map((n) => oyuncu.beceri[n].msp), Array(4).fill(mana + 1), 'oyuncu.json mana');
  assert.equal(await s.inputValue('#alan-etkiSansi'), '25');
  await goruntu('skill-kaydedildi.png');

  // geçmiş → geri al
  await s.click('#gecmisDugme');
  await s.locator('#pencere .satir button', { hasText: 'Geri al' }).first().waitFor();
  assert.match(await s.locator('#pencere .satir').first().innerText(), /\+3 kopya/);
  await goruntu('skill-gecmis.png');
  await s.locator('#pencere .satir button', { hasText: 'Geri al' }).first().click();
  await s.locator('#pencere .satir', { hasText: 'geri alma' }).first().waitFor();
  assert.deepEqual(hepsi(), ilkHepsi, 'geri alınca ilk hâl');
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();

  // yakın dövüş: gri satırlar; canavar ve eşya grupları
  await s.fill('#ara', '106520');
  await s.locator('#liste .satir', { hasText: '#106520' }).first().click();
  await s.locator('#detay h2', { hasText: '#106520' }).waitFor();
  console.log('Leg cutting gri satırlar:', await s.locator('#detay tr.etkisiz').allInnerTexts());
  assert.equal(await s.locator('#alan-t1Vurus').count(), 1, 'yakın dövüşte vuruş gücü ayarlanır');
  await onizlendi();
  await goruntu('skill-yakin.png');
  for (const grup of ['Canavar', 'Eşya']) {
    await dugme('#suzgec', grup).click();
    console.log(grup, await s.locator('#sayac').innerText());
    assert.equal(await s.locator('#liste span.beceri-simge').count(), 0, `${grup} listesinde resimsiz satır yok`);
    await s.locator('#liste .satir').first().click();
    await onizlendi(); await s.waitForTimeout(1500); // küçük resimler
    await goruntu(`skill-${grup === 'Eşya' ? 'esya' : 'canavar'}.png`);
    assert.equal(await s.locator('#alan-mana, #alan-bekleme').count(), 0, `${grup} skill’inde mana/bekleme yok`);
  }
  // çok kullanılan canavar skill'i: uyarı kutusu
  await s.fill('#ara', '300113');
  await s.locator('#liste .satir', { hasText: '#300113' }).first().click();
  await s.locator('#detay .kutu', { hasText: 'hepsini etkiler' }).waitFor();
  await onizlendi();
  await goruntu('skill-canavar-bach.png');
  // iksir
  await s.fill('#ara', '490014');
  await s.locator('#liste .satir', { hasText: '#490014' }).first().click();
  await s.locator('#detay tr.etkisiz', { hasText: 'Tekrar kullanım' }).waitFor();
  assert.equal(await s.inputValue('#alan-t3Ilk'), '720');
  await onizlendi();
  await goruntu('skill-iksir.png');
  const csv = await (await fetch(`${ADRES}/__skill/csv`)).text();
  const basliklar = csv.split('\r\n')[0].split(',');
  console.log('CSV satır:', csv.trim().split('\r\n').length, '|', basliklar.length, 'sütun');
  assert.equal(new Set(basliklar).size, basliklar.length, 'CSV sütun adları tekil');
  assert.deepEqual(hatalar, []);
  console.log('TAMAM');
} finally {
  await kapat();
  // güvence: test yarıda kalırsa değerler elle geri yazılır
  if (JSON.stringify(hepsi()) !== JSON.stringify(ilkHepsi)) {
    for (const r of ilkHepsi.filter((x) => !hepsi().includes(x))) { const [no, msp, ice] = r.split('|'); sqlSorgu(`UPDATE MAGIC SET Msp=${Number(msp)}, icelightrate=${ice === '' ? 'NULL' : Number(ice)} WHERE MagicNum=${Number(no)}`); }
    console.warn('değerler elle geri yazıldı');
  }
}
