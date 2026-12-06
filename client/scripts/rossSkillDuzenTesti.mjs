// Skill Editor yerleşimi (görünmez Edge): grup sekmeleri tek satırda ve "Eşya"; sağda sınıf düğmeleri → altında ağaç düğmeleri → altında önizleme;
// ağaca tıklayınca listede yalnız o ağacın skill'leri; dar pencere ve editor.html çatısı. HİÇBİR ŞEY YAZMAZ (yalnız GET istekleri).
//   cd client && npx vite --port 5193 --strictPort   sonra: node scripts/rossSkillDuzenTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';
import { kademe, sinifAilesi } from '../src/skill/alanlar.ts';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [], yazanlar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(60_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('response', (y) => { if (y.status() >= 400) hatalar.push(`${y.status()} ${y.url()}`); });
  s.on('request', (i) => { if (i.method() !== 'GET') yazanlar.push(`${i.method()} ${i.url()}`); });
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split('\n')[0]));
  const kutu = (q) => s.locator(q).first().boundingBox();
  const yazilar = (q) => s.locator(q).allInnerTexts();
  const dugme = (kap, ad) => s.locator(`${kap} button`, { hasText: new RegExp(`^${ad}$`) });
  const SINIF = '#sinifSecimi .dugmeler:nth-child(1)', KADEME = '#sinifSecimi .dugmeler:nth-child(2)', AGAC = '#sinifSecimi .dugmeler:nth-child(3)';

  await s.goto(`${ADRES}/skill-editor.html`);
  await s.locator('#liste .satir').first().waitFor();
  const beceriler = await s.evaluate(() => fetch('/beceri/beceriler.json').then((r) => r.json()));

  const gruplar = s.locator('#suzgec .dugmeler').first().locator('button');
  assert.deepEqual(await gruplar.allInnerTexts(), ['Karus', 'El Morad', 'Canavar', 'Eşya']);
  const [canavar, esya] = [await gruplar.nth(2).boundingBox(), await gruplar.nth(3).boundingBox()];
  assert.ok(Math.abs(canavar.y - esya.y) < 1 && esya.x >= canavar.x + canavar.width && esya.x - (canavar.x + canavar.width) < 12, `Eşya, Canavar'ın hemen sağında değil: ${JSON.stringify([canavar, esya])}`);
  gecti('sekmeler: Karus, El Morad, Canavar, Eşya aynı satırda');
  assert.deepEqual(await yazilar(`${KADEME} button`), ['Temel', 'Novice', 'Master']);
  assert.deepEqual(await yazilar(`${SINIF} button`), ['Warrior', 'Rogue', 'Mage', 'Priest']);
  assert.equal(await s.locator('#suzgec .dugmeler').count(), 1, 'solda yalnız grup satırı');
  const ilkSinif = await kutu(SINIF);
  assert.ok(ilkSinif.x > 750 && ilkSinif.y < 80, `sınıf düğmeleri sağ üstte değil: ${JSON.stringify(ilkSinif)}`);
  const kademeK = await kutu(KADEME);
  assert.ok(Math.abs(kademeK.x - ilkSinif.x) < 1 && kademeK.y >= ilkSinif.y + ilkSinif.height && kademeK.y - (ilkSinif.y + ilkSinif.height) < 20, `kademe satırı sınıf düğmelerinin hemen altında değil: ${JSON.stringify([ilkSinif, kademeK])}`);
  gecti('sınıf düğmeleri sağ üstte, kademe (Temel/Novice/Master) hemen altında; solda yalnız grup (açılışta Master)');

  // her sınıf × ağaç: listede yalnız o ağacın skill'leri
  const AGACLAR = [['Attack', 'Defense', 'Passion'], ['Archery', 'Assassin', 'Explore'], ['Flame', 'Glacier', 'Lightning'], ['Heal', 'Aura', 'Holy Spirit']];
  for (const [i, sinif] of ['Warrior', 'Rogue', 'Mage', 'Priest'].entries()) {
    await dugme(SINIF, sinif).click();
    const agaclar = await yazilar(`${AGAC} button`);
    for (const a of ['Basic Skill', ...AGACLAR[i], 'Master']) assert.ok(agaclar.includes(a), `${sinif}: ${a} yok (${agaclar})`);
    for (const agac of agaclar) {
      await dugme(AGAC, agac).click();
      const kod = agac === 'Basic Skill' ? 0 : agac === 'Master' ? 8 : agac === 'Diğer' ? 9 : AGACLAR[i].indexOf(agac) + 5;
      const beklenen = beceriler.filter((b) => b.sayfa < 2000 && sinifAilesi(b.sayfa) === i + 1 && kademe(b.sayfa) === 2 && b.sayfa % 10 === kod).length;
      assert.equal(await s.textContent('#sayac'), `${beklenen} skill`, `${sinif} ${agac}`);
      for (const satir of await yazilar('#liste .satir')) assert.ok(satir.includes(`${sinif} · Master · ${agac} · `), `${sinif} ${agac} listesinde başka skill: ${satir}`);
    }
    console.log(`  ${sinif}: ${agaclar.join(', ')}`);
  }
  gecti('4 sınıfın her ağaç düğmesinde listede yalnız o ağacın skill\'leri');

  await dugme(SINIF, 'Mage').click(); await dugme(AGAC, 'Glacier').click();
  await s.locator('#liste .satir').first().click();
  await s.waitForFunction(() => !!document.querySelector('#detay #skillOnizleme canvas') && !!document.querySelector('#skillOnizleme').dataset.skill);
  await s.waitForTimeout(700);
  const [sinifK, agacK, onizK, alanK] = [await kutu(SINIF), await kutu(AGAC), await kutu('#skillOnizleme'), await kutu('#ayrinti')];
  assert.ok(agacK.y >= kademeK.y + kademeK.height && kademeK.y >= sinifK.y + sinifK.height, 'satır sırası sınıf → kademe → ağaç değil');
  assert.ok(onizK.y >= agacK.y + agacK.height && onizK.y - (agacK.y + agacK.height) < 20, 'önizleme ağaç düğmelerinin hemen altında değil');
  assert.ok(onizK.x >= alanK.x + alanK.width && onizK.x + onizK.width <= 1500 && onizK.x + onizK.width > 1430, `önizleme sağ kenarda değil: ${JSON.stringify(onizK)}`);
  assert.deepEqual(sinifK, ilkSinif, 'skill seçince sınıf düğmeleri yer değiştirdi');
  gecti(`sağ sütun: sınıf → kademe → ağaç → önizleme (${Math.round(onizK.width)}x${Math.round(onizK.height)}); alanlar ${Math.round(alanK.width)} px`);
  await goruntu('skill-duzen.png');

  const oncekiSkill = await s.textContent('#detay h2 small');
  await dugme(AGAC, 'Flame').click();
  assert.equal(await s.textContent('#detay h2 small'), oncekiSkill, 'ağaç süzgeci seçili skill\'i değiştirmemeli');
  assert.deepEqual(await kutu(AGAC).then((k) => [k.x, k.y]), [agacK.x, agacK.y]);
  await s.fill('#alan-mana', '999');
  assert.ok(await s.locator('#skillKaydet').isEnabled());
  await dugme(SINIF, 'Priest').click(); // süzgeç yazılmakta olan değişikliği silmez
  assert.equal(await s.inputValue('#alan-mana'), '999');
  await s.locator('#detay button', { hasText: 'Vazgeç' }).click();
  gecti('süzgeç değiştirmek seçili skill\'i ve yazılan değeri bozmaz');

  // uzun alan listesi kaydırılınca önizleme görünür kalır
  await s.setViewportSize({ width: 1500, height: 560 });
  const once = (await kutu('#skillOnizleme')).y;
  const kaydi = await s.evaluate(() => { const d = document.getElementById('detay'); d.scrollTop = 10_000; return d.scrollTop; });
  const sonra = (await kutu('#skillOnizleme')).y;
  if (kaydi > 80) assert.ok(sonra > 0 && once - sonra < 80, `kaydırınca önizleme kayboldu: ${once} → ${sonra} (kaydırma ${kaydi})`);
  gecti(`kaydırınca önizleme yerinde (kaydırma ${kaydi} px)`);
  await s.evaluate(() => { document.getElementById('detay').scrollTop = 0; });
  await s.setViewportSize({ width: 1500, height: 900 });

  for (const grup of ['Canavar', 'Eşya']) {
    await dugme('#suzgec', grup).click();
    assert.equal(await s.locator('#sinifSecimi button').count(), 0, `${grup}: sınıf düğmesi olmamalı`);
    await s.locator('#liste .satir').first().click();
    const no = (await s.textContent('#detay h2 small')).slice(1);
    await s.waitForFunction((n) => document.querySelector('#skillOnizleme').dataset.skill === n, no);
    await s.waitForTimeout(700);
    await goruntu(`skill-duzen-${grup === 'Eşya' ? 'esya' : 'canavar'}.png`);
  }
  await dugme('#suzgec', 'El Morad').click();
  assert.equal(await s.locator('#sinifSecimi button').count() > 4, true);
  assert.ok((await yazilar('#liste .satir')).every((x) => x.includes('El Morad · ')));
  gecti('Canavar/Eşya\'da sınıf satırları gizli, önizleme çalışır; El Morad\'a dönünce geri gelir');

  for (const en of [1366, 1200, 1000]) {
    await s.setViewportSize({ width: en, height: 768 });
    await bekle(300);
    const tasma = await s.evaluate(() => { const d = document.getElementById('detay'); return Math.max(d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - innerWidth); });
    assert.ok(tasma <= 1, `${en} px: yatay taşma ${tasma}`);
    const [o, a, g] = [await kutu('#skillOnizleme'), await kutu('#ayrinti'), await kutu(SINIF)];
    assert.ok(en > 1150 ? o.x >= a.x + a.width : o.y + o.height <= a.y, `${en} px: yerleşim ${JSON.stringify([o, a])}`);
    assert.ok(g.y + g.height <= o.y);
    await goruntu(`skill-duzen-${en}.png`);
  }
  gecti('1366 ve 1200 px yan yana, 1000 px üst üste; yatay taşma yok');

  await s.setViewportSize({ width: 1500, height: 900 });
  await s.goto(`${ADRES}/editor.html#skill`);
  const c = s.frameLocator('iframe[name=skill]');
  await c.locator('#liste .satir').first().waitFor();
  await c.locator('#liste .satir').first().click();
  await c.locator('#detay #skillOnizleme canvas').waitFor();
  await bekle(1500);
  const [cs, co] = [await c.locator('#sinifSecimi').boundingBox(), await c.locator('#skillOnizleme').boundingBox()];
  assert.ok(cs.y + cs.height <= co.y && co.x > 750, JSON.stringify([cs, co]));
  await goruntu('skill-duzen-cati.png');
  gecti('editor.html Skill sekmesinde de aynı düzen');

  assert.deepEqual(yazanlar, [], 'yazan istek');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası ve yazan istek yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
