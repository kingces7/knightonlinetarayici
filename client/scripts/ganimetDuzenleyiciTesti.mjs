// Ganimet düzenleyici sayfası (görünmez Edge): canavar seç, eşya ve birden çok zar ekle, katla, eşya ipucu, kaydet, fiyat değiştir, iki canavara kopyala,
// geçmiş satırından sayfaya git, geri al, aile kartları.
// Yazma yalnız sahada olmayan, düşüşü olmayan üç canavarda ve bir +7 stiletto fiyatında yapılır; sonunda geri alınır.
// Test sunucusu kullanıcının geçmişine yazmasın diye ayrı dosyalarla başlatılır (başlatılmadıysa test çalışmayı reddeder):
//   cd client && KE_GANIMET_GECMIS=<geçici>/gecmis.jsonl KE_GANIMET_GRUPLAR=<geçici>/grup-adlari.json npx vite --port 5194 --strictPort
//   sonra: node scripts/ganimetDuzenleyiciTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc } from './_bold.mjs';
import { sqlSorgu } from '../../araclar/tarama/sql.ts';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const KLASOR = process.argv[2] ?? os.tmpdir();

// Eşzamanlı sqlcmd sırasında sunucunun kapattığı boşta bağlantı yeniden kullanılabiliyor (ECONNRESET): bir kez daha denenir.
const getir = (url, secenek) => fetch(url, secenek).catch(() => fetch(url, secenek));
const al = async (yol) => (await getir(`${ADRES}/__ganimet/${yol}`)).json();
const yolla = async (yol, govde) => (await getir(`${ADRES}/__ganimet/${yol}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) })).json();

assert.equal((await al('gecmis')).length, 0, 'test sunucusu ayrı ve boş geçmiş dosyasıyla başlatılmalı (dosyanın başındaki komut)');

// sahada olmayan, düşüşü ve zarı olmayan, listesini kimseyle paylaşmayan AYNI ADLI üç canavar ("copy drops" boş aramada aynı adlıları önerir)
const [A, B, C] = sqlSorgu(`SELECT TOP 3 sSid FROM (SELECT m.sSid, m.strName, COUNT(*) OVER (PARTITION BY m.strName) AS n FROM K_MONSTER m
  WHERE m.sItem > 0 AND NOT EXISTS (SELECT 1 FROM K_MONSTER_ITEM i WHERE i.sIndex = m.sItem)
  AND NOT EXISTS (SELECT 1 FROM ZAR_DUSUSU z WHERE z.sSid = m.sSid) AND NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 p WHERE p.NpcID = m.sSid AND p.ActType < 100)
  AND (SELECT COUNT(*) FROM K_MONSTER o WHERE o.sItem = m.sItem) = 1) u WHERE n >= 3 ORDER BY strName, sSid`).map((r) => Number(r[0]));
let grupNo = 0;
assert.ok(C, 'aynı adlı üç deneme canavarı bulunamadı');
const fiyatEsyasi = (await al('esya-ara?q=stiletto&arti=7')).sonuc[0].no;
const fiyatOku = async () => (await al(`fiyatlar?nolar=${fiyatEsyasi}`))[fiyatEsyasi].alis;
const eskiFiyat = await fiyatOku();
const yedekSayisi = () => Number(sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_YEDEK') IS NULL SELECT 0 ELSE SELECT COUNT(*) FROM ITEM_EDITOR_YEDEK WHERE Num = ${fiyatEsyasi}`)[0][0]);
const yedekVardi = yedekSayisi() > 0;
const satisAlani = () => sqlSorgu(`SELECT SellNpcType, SellNpcPrice FROM ITEM WHERE Num = ${fiyatEsyasi}`)[0];
const eskiSatisAlani = satisAlani(); // testin sonunda ham hâliyle (NULL dahil) geri yazılır
const satisYedekte = () => sqlSorgu(`IF OBJECT_ID('ITEM_EDITOR_SATIS_YEDEK') IS NOT NULL SELECT Num FROM ITEM_EDITOR_SATIS_YEDEK WHERE Num = ${fiyatEsyasi}`).length > 0;
const satisYedekVardi = satisYedekte();
const satisOku = async () => { const f = (await al(`fiyatlar?nolar=${fiyatEsyasi}`))[fiyatEsyasi]; return [f.satis, f.kural]; };

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(90_000); // görünmez Edge'de ekran görüntüsü yük altında 20+ sn sürebiliyor
  // Görüntüler yalnız gözle bakmak içindir: görünmez Edge ara sıra kare vermiyor, test bu yüzden düşmesin.
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split(String.fromCharCode(10))[0]));
  s.on('response', (y) => { if (y.status() >= 400) hatalar.push(`${y.status()} ${y.url()}`); });
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text()); });
  let reddet = false, sonSoru = '';
  s.on('dialog', (d) => { if (d.type() === 'alert') hatalar.push(`uyarı penceresi: ${d.message()}`); sonSoru = d.message(); void (reddet ? d.dismiss() : d.accept()); });
  await s.goto(`${ADRES}/drop-editor.html`);
  await s.locator('#liste .satir').first().waitFor({ timeout: 60000 });
  const sec = async (sid) => { await s.fill('#ara', String(sid)); await s.locator('#liste .satir', { hasText: `#${sid} ` }).first().click(); await s.locator('#detay h2', { hasText: `#${sid} ` }).waitFor({ timeout: 30000 }); };
  const dugme = (ad) => s.locator('#detay button', { hasText: ad }).first();
  const esyaSec = async (aranan, arti) => {
    await s.locator('#pencere input').first().fill(aranan);
    if (arti !== undefined) await s.locator('#pencere select').selectOption(String(arti));
    await s.locator('#pencere .sonuclar .satir').first().waitFor({ timeout: 30000 });
  };

  // hesaplanan satışı 0 olan eşya (ör. Arrow) yalnız bakınca taslak sayılmaz; canavar veriden seçilir (drop listeleri değişebiliyor)
  const sifirSatisli = Number(sqlSorgu(`SELECT TOP 1 m.sSid FROM K_MONSTER m JOIN K_MONSTER_ITEM i ON i.sIndex = m.sItem
    CROSS APPLY (VALUES (i.iItem01, i.sPersent01), (i.iItem02, i.sPersent02), (i.iItem03, i.sPersent03)) x(no, p) JOIN ITEM t ON t.Num = x.no
    WHERE x.p > 0 AND t.BuyPrice BETWEEN 1 AND 5 AND ISNULL(t.SellNpcType, 0) = 0 AND (SELECT SUM(k.NumNPC) FROM K_NPCPOS1098 k WHERE k.NpcID = m.sSid AND k.ActType < 100) >= 5 ORDER BY m.sSid`)[0][0]);
  await sec(sifirSatisli);await s.locator('#detay input.satis').first().waitFor({ timeout: 30000 });
  assert.equal(await s.locator('#detay input.gecersiz').count(), 0);
  assert.ok(await s.locator('#kaydetDugme').isDisabled(), 'dokunulmamış fiyat taslak sayıldı');

  // 3B önizleme: model yüklenir; canavar değiştikçe ekran kartı belleği birikmez
  const modelBekle = async (sid) => { const { model } = await al(`canavar?sid=${sid}`); await s.locator(`#onizleme[data-model="${model}"]`).waitFor({ timeout: 60000 }); await s.waitForTimeout(700); };
  const bellek = () => s.evaluate(() => window.keOnizleme.bellek());
  await sec(750); await modelBekle(750);
  await goruntu('ganimet-worm.png');
  await sec(550); await modelBekle(550);
  const ilk = await bellek();
  for (const sid of [750, 2452, 501, 550]) { await sec(sid); await modelBekle(sid); }
  const sonra = await bellek();
  assert.ok(sonra.geometries <= ilk.geometries && sonra.textures <= ilk.textures, `önizleme belleği birikiyor: ${JSON.stringify(ilk)} -> ${JSON.stringify(sonra)}`);
  // önizleme: dönmez (yüzü kameraya), arka planı canavarın bölgesinden; listede küçük resimler
  const aci = () => s.evaluate(() => window.keOnizleme.s.eksen.rotation.y);
  const aci1 = await aci(); await s.waitForTimeout(1200); assert.equal(await aci(), aci1, 'önizleme dönüyor'); assert.equal(aci1, Math.PI, 'yüzü kameraya bakmıyor');
  assert.match(await s.locator('#onizleme').evaluate((e) => e.style.backgroundImage), /ganimet[/]bolge[/]21.jpg/);
  assert.equal((await fetch(`${ADRES}/ganimet/bolge/21.jpg`)).headers.get('content-type'), 'image/jpeg', 'arka plan dosyası yok (scripts/ganimetArkaplan.mjs)');
  await s.fill('#ara', ''); await s.waitForFunction(() => document.querySelector('#liste img.kucuk-resim')?.src.startsWith('data:image/png'), null, { timeout: 60000 });
  assert.equal(Math.round((await s.locator('#liste img.kucuk-resim').first().boundingBox()).width), 64);
  await s.waitForTimeout(2500);
  await goruntu('ganimet-werewolf.png');
  // sayfalama: sayfada 20 canavar; sayfa değişince yalnız o sayfanınki çizilir; arama 1. sayfaya döner
  const satirNo = () => s.locator('#liste .satir small').allInnerTexts().then((l) => l.filter((t) => t.startsWith('#')).map((t) => Number(/\d+/.exec(t)[0])));
  const acikSayfa = () => s.locator('#sayfalar button.secili').innerText();
  const sayfa1 = await satirNo();
  assert.equal(sayfa1.length, 20); assert.equal(await acikSayfa(), '1');
  await s.locator('#sayfalar button', { hasText: /^2$/ }).click();
  const sayfa2 = await satirNo();
  assert.equal(await acikSayfa(), '2'); assert.equal(sayfa2.length, 20); assert.ok(!sayfa2.some((n) => sayfa1.includes(n)), 'ikinci sayfada birincinin satırı var');
  // aynı adlılar alt alta (aramada da): her ad listede tek blok
  await s.fill('#ara', 'harpy');
  const adlar = (await s.locator('#liste .satir').allInnerTexts()).map((t) => t.split(' #')[0].trim());
  assert.ok(new Set(adlar).size > 1 && adlar.length > new Set(adlar).size, `arama sonucu denemeye uygun değil: ${adlar}`);
  assert.equal(adlar.filter((a, i) => a !== adlar[i - 1]).length, new Set(adlar).size, `aynı adlılar alt alta değil: ${adlar}`);
  await s.fill('#ara', ''); await s.locator('#sayfalar button', { hasText: /^2$/ }).click();
  await s.waitForFunction(() => document.querySelector('#liste img.kucuk-resim')?.src.startsWith('data:image/png'), null, { timeout: 60000 });
  await goruntu('ganimet-sayfa2.png');
  await s.fill('#ara', 'a'); assert.equal(await acikSayfa(), '1', 'arama 1. sayfaya dönmüyor');
  await s.locator('#sayfalar button').last().click(); // son sayfa: en çok 20 satır
  assert.ok((await satirNo()).length >= 1 && (await satirNo()).length <= 20);
  await s.fill('#ara', ''); assert.deepEqual(await satirNo(), sayfa1);
  await sec(550);
  // aile: aynı modeli paylaşanlar altta; yalnız görünen kartlara çizilir; karta tıklayınca o canavar açılır
  await modelBekle(550);
  const liste = await al('liste'), model = liste.find((c) => c.sid === 550).model, aile = liste.filter((c) => c.model === model);
  // doğuş yeri başlıkta; sahada toplam 5'ten az doğanlar ailede hiç görünmez (kutu kapalıyken de)
  const slot = aile.filter((c) => c.saha.reduce((t, x) => t + x.adet, 0) >= 5);
  assert.match(await s.locator('#dogusYeri').innerText(), /Moradon ×\d+/);
  assert.equal(await s.locator('.aile button.kart').count(), slot.length);
  assert.match(await s.locator('#detay h3', { hasText: 'family' }).innerText(), /^family \(\d+\)/);
  await s.uncheck('#sahada');
  assert.equal(await s.locator('.aile button.kart').count(), slot.length);
  const tumu = Number(/^\d+/.exec(await s.locator('#sayac').innerText())[0]);
  await s.check('#sahada'); // kutu açıkken az doğanlar gizlenir ve sayılır
  assert.equal(await s.locator('#sayac').innerText(), `1 canavar · az doğan ${tumu - 1} tanesi gizli`);
  // aynı adlılara kopyalama: pencere onlar seçili açılır (yazılmaz). Canavar veriden seçilir (doğuş satırları değişebiliyor).
  const doguslu = liste.filter((c) => c.saha.reduce((t, x) => t + x.adet, 0) >= 5);
  const adaslari = (c) => doguslu.filter((x) => x.sid !== c.sid && x.model === c.model && x.ad === c.ad);
  const droplu = new Set(sqlSorgu('SELECT DISTINCT m.sSid FROM K_MONSTER m JOIN K_MONSTER_ITEM i ON i.sIndex = m.sItem').map((r) => Number(r[0])));
  const adasli = doguslu.find((c) => droplu.has(c.sid) && adaslari(c).length);
  assert.ok(adasli, 'aynı adlı, doğuşlu ve droplu canavar bulunamadı');
  await sec(adasli.sid);
  await s.locator('#adaslaraKopyala').click();
  await s.locator('#pencere', { hasText: `${adaslari(adasli).length} canavar seçili` }).waitFor();
  await goruntu('ganimet-adaslar.png');
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();
  await sec(550);
  assert.match(await s.locator('.aile button.kart.secili').getAttribute('title'), /#550/);
  const boyali = (n) => s.locator('.aile button.kart canvas').nth(n).evaluate((k) => (k.getContext('2d').getImageData(0, 0, k.width, k.height).data.some((v, i) => i % 4 === 3 && v > 0)));
  await s.locator('.aile').scrollIntoViewIfNeeded(); await s.locator('.aile').evaluate((e) => { e.scrollTop = 0; });
  await s.waitForTimeout(1200);
  assert.ok(await boyali(0), 'görünen aile kartına çizilmedi');
  await goruntu('ganimet-aile.png');
  const diger = slot.find((c) => c.sid !== 550);
  await s.locator(`.aile button.kart[title*="#${diger.sid}"]`).click();
  await s.locator('#detay h2', { hasText: `#${diger.sid} ` }).waitFor({ timeout: 30000 });
  assert.match(await s.locator('.aile button.kart.secili').getAttribute('title'), new RegExp(`#${diger.sid}\\b`));
  await sec(550);
  // ipucu yalnız simgede
  await s.locator('#detay table .esya > div').first().hover(); await s.waitForTimeout(300); assert.ok(!(await s.locator('#ipucu').isVisible()), 'ipucu yazının üzerinde açıldı');
  await s.locator('#detay table .esya .ikon').first().hover(); await s.locator('#ipucu .esya-bilgi').waitFor();
  await dugme('+ Eşya ekle').click(); await esyaSec('stiletto', 8);
  await s.locator('#pencere .sonuclar .satir .esya .ikon').first().hover();
  await s.locator('#pencere #ipucu .esya-bilgi').waitFor({ timeout: 15000 });
  assert.match(await s.locator('#ipucu .baslik').innerText(), /Stiletto.*[+]8/, 'seçicide eşya ipucu yok');
  assert.ok((await s.locator('#pencere img.ikon').first().boundingBox()).width >= 64, 'simge küçük');
  await goruntu('ganimet-esya-secici.png');
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();

  // eşya grubu: aç (adla), arayıp ekle, payını artır, çıkar, kaydet, canavara ekle (taslak)
  await s.uncheck('#sahada'); await sec(A);
  await dugme('+ Eşya grubu ekle').click(); await s.locator('#pencere input').first().fill('Deneme grubu çğış'); await s.locator('#pencere button', { hasText: 'Grubu oluştur' }).click();
  await s.locator('#pencere input.esya-ara').waitFor({ timeout: 30000 });
  grupNo = Number(/Eşya grubu (\d+)/.exec(await s.locator('#pencere strong').first().innerText())[1]);
  const ara = async (q) => { await s.fill('#pencere input.esya-ara', q); await s.locator('#pencere .sonuclar:not(.grup-icerik) .satir').first().waitFor({ timeout: 30000 }); await s.waitForTimeout(500); };
  await ara('upgrade scroll'); await s.locator('#pencere .sonuclar:not(.grup-icerik) .satir').first().click();
  await ara('stiletto'); await s.locator('#pencere .sonuclar:not(.grup-icerik) .satir').first().click();
  await s.locator('#pencere .grup-satiri button', { hasText: '+1' }).first().click();
  await s.locator('#pencere .grup-satiri button', { hasText: 'Çıkar' }).nth(1).click();
  await goruntu('ganimet-grup.png');
  // kaydedilmemiş grup değişikliği sorulmadan kaybolmaz
  reddet = true; await s.locator('#pencere button', { hasText: 'Kapat' }).click(); await s.waitForTimeout(300); reddet = false;
  assert.match(sonSoru, /kaydedilmedi/); assert.ok(await s.locator('#grupKaydet').isVisible(), 'kaydedilmemiş grup penceresi kapandı');
  await s.locator('#grupKaydet').click(); await s.locator('#pencere small', { hasText: 'Kaydedildi' }).waitFor({ timeout: 30000 });
  const g = await al(`grup?no=${grupNo}`);
  assert.deepEqual([g.ad, g.icerik.length, new Set(g.icerik).size], ['Deneme grubu çğış', 2, 1]);
  await s.locator('#pencere button', { hasText: 'drop listesine ekle' }).click();
  await s.locator('#detay summary', { hasText: 'Deneme grubu' }).waitFor({ timeout: 30000 });
  await dugme('Vazgeç').click();
  // başlıktaki "Değişiklikleri kaydet": bekleyen yokken pasif; kırmızı alan varken hiçbir şey yazmaz; Ctrl+S kaydeder
  const ust = s.locator('#kaydetDugme');
  const kayitli = () => s.waitForFunction(() => document.getElementById('kaydetDugme').disabled && document.getElementById('kayitDurumu').textContent === 'Kayıtlı', null, { timeout: 90000 });
  assert.ok(await ust.isDisabled(), 'bekleyen yokken kaydet düğmesi açık');
  await dugme('+ Eşya ekle').click(); await esyaSec('upgrade scroll');
  await s.locator('#pencere .sonuclar .satir').first().click();
  assert.equal(await ust.getAttribute('class'), 'kirli'); assert.ok(await ust.isEnabled());
  const yuzde = s.locator('#detay table input.kisa').first();
  await yuzde.fill('abc'); assert.ok(await s.locator('#dususKaydet').isDisabled(), 'geçersiz yüzdede Kaydet açık kaldı');
  await ust.click(); await s.waitForTimeout(300);
  assert.match(hatalar.pop() ?? '', /kırmızı alanları/);
  assert.equal((await al(`canavar?sid=${A}`)).yuvalar, null, 'hatalı alan varken yazıldı');
  await yuzde.fill('2,5'); await s.keyboard.press('Control+s');
  await s.locator('.kutu.tamam').waitFor({ timeout: 30000 }); await kayitli();
  assert.equal((await al(`canavar?sid=${A}`)).yuvalar[0].oran, 250);

  const zarlar = async (sid) => (await al(`canavar?sid=${sid}`)).zarlar;
  const sonZar = s.locator('#detay details.katlanir details.katlanir').last();
  const zarKaydet = async () => { await s.locator('#zarKaydet').click(); await s.waitForFunction(() => !!document.querySelector('.kutu.tamam') && document.getElementById('zarKaydet')?.disabled, null, { timeout: 30000 }); };
  const zarEkle = async (esik, arti) => {
    await dugme('+ Zar ekle').click();
    assert.ok(await s.locator('#zarKaydet').isDisabled(), 'ödülsüz zar kaydedilebiliyor');
    await sonZar.locator('input[type=number]').fill(String(esik));
    await sonZar.locator('button', { hasText: '+ Ödül ekle' }).click(); await esyaSec('stiletto', arti);
    await s.locator('#pencere .sonuclar .satir').first().click();
    await zarKaydet();
  };
  await zarEkle(5, 6); await zarEkle(20, 5);
  assert.deepEqual((await zarlar(A)).map((z) => [z.sira, z.esik]), [[1, 5], [2, 20]]);
  // katlama: bölüm ve tek zar ayrı ayrı daralıp açılır; yeniden çizimde durum korunur
  const ekleDugmesi = dugme('+ Zar ekle'), bolumBasligi = s.locator('#detay details.katlanir > summary').first();
  await bolumBasligi.click(); assert.ok(!(await ekleDugmesi.isVisible()), 'zar bölümü daralmadı');
  await dugme('+ Eşya ekle').click(); await esyaSec('upgrade scroll'); await s.locator('#pencere .sonuclar .satir').first().click();
  assert.ok(!(await ekleDugmesi.isVisible()), 'yeniden çizimde daraltılmış bölüm açıldı');
  await bolumBasligi.click(); await ekleDugmesi.waitFor();
  await dugme('Vazgeç').click();
  await sonZar.locator('summary').click(); assert.ok(!(await sonZar.locator('input[type=number]').isVisible()), 'zar satırı daralmadı');
  await sonZar.locator('summary').click(); await sonZar.locator('input[type=number]').waitFor();
  await sonZar.locator('.esya .ikon').first().hover(); await s.locator('#ipucu .esya-bilgi').waitFor({ timeout: 15000 });
  await goruntu('ganimet-zar-ipucu.png');
  await dugme('+ Grup ekle').click();
  await s.locator('#pencere .sonuclar .satir').first().click();
  await s.locator('#detay details:not(.katlanir) summary').first().waitFor({ timeout: 30000 });
  await s.locator('#detay details:not(.katlanir) summary').first().click();
  await s.locator('.grup-esyasi .fiyat input').first().waitFor({ timeout: 30000 }); // grup satırında fiyat yok, açınca eşya başına
  await goruntu('ganimet-duzenleme.png');
  await dugme('Vazgeç').click();

  // fiyat: yeni eklenen eşyada alanı dolar; geçersiz değer reddedilir; kaydedince veritabanı değişir ve düşüş taslağı durur
  await dugme('+ Eşya ekle').click(); await esyaSec('stiletto', 7); await s.locator('#pencere .sonuclar .satir').first().click();
  const fiyatKutusu = s.locator('#detay table tr', { hasText: String(fiyatEsyasi) }).locator('.fiyat');
  const alisGirdi = fiyatKutusu.locator('input.alis'), alisDugme = fiyatKutusu.locator('button.alisKaydet'), satisGirdi = fiyatKutusu.locator('input.satis'), satisDugme = fiyatKutusu.locator('button.satisKaydet');
  await alisGirdi.waitFor({ timeout: 30000 });
  assert.equal(await alisGirdi.inputValue(), String(eskiFiyat));
  assert.ok(!(await alisDugme.isVisible()));
  await alisGirdi.fill('1,5'); assert.ok(await alisDugme.isDisabled(), 'ondalık fiyat kabul edildi');
  await alisGirdi.fill('2100000001'); assert.ok(await alisDugme.isDisabled());
  assert.ok(!(await s.locator('#dususKaydet').isDisabled()), 'geçersiz fiyat düşüş kaydını kapattı');
  await alisGirdi.fill(String(eskiFiyat + 6000));
  assert.match(await fiyatKutusu.innerText(), /Genel fiyattır/);
  await goruntu('ganimet-fiyat.png');
  // başlıktaki düğme genel fiyat değişikliğini onaylatır; "hayır" denince hiçbir şey yazılmaz
  reddet = true; await ust.click(); await s.waitForTimeout(300); reddet = false;
  assert.match(sonSoru, /Genel fiyat/);
  assert.equal(await fiyatOku(), eskiFiyat, 'onaysız fiyat yazıldı');
  assert.equal((await al(`canavar?sid=${A}`)).yuvalar.filter((y) => y.no).length, 1, 'onaysız düşüş yazıldı');
  await alisDugme.click();
  await s.locator('.kutu.tamam', { hasText: 'yeni fiyat' }).waitFor({ timeout: 90000 });
  assert.equal(await fiyatOku(), eskiFiyat + 6000);
  assert.equal(await satisGirdi.inputValue(), String(Math.floor((eskiFiyat + 6000) / 6)), 'otomatik satış alışı izlemiyor');
  // satış fiyatı ayrı: sabitlenir, 0 yazılamaz, "otomatiğe döndür" ile hesaplanan hâle döner
  await satisGirdi.fill('0'); assert.ok(await satisDugme.isDisabled(), 'satış fiyatı 0 kabul edildi');
  await satisGirdi.fill('1234'); await satisDugme.click();
  await s.locator('.kutu.tamam', { hasText: 'satış fiyatı kaydedildi' }).waitFor({ timeout: 90000 });
  assert.deepEqual(await satisOku(), [1234, 'npc']);
  await goruntu('ganimet-satis.png');
  const otomatik = fiyatKutusu.locator('button', { hasText: 'otomatiğe' });
  await otomatik.click(); await otomatik.waitFor({ state: 'detached', timeout: 90000 });
  assert.deepEqual(await satisOku(), [Math.floor((eskiFiyat + 6000) / 6), '']);
  assert.ok(!(await s.locator('#dususKaydet').isDisabled()), 'fiyat kaydı düşüş taslağını sildi');
  // listeden çıkan eşyanın yazılmış fiyatı da bırakılır: görünmeyen bir şey "bekliyor" sayılmaz
  await alisGirdi.fill(String(eskiFiyat + 9000));
  await dugme('Vazgeç').click();
  assert.ok(await ust.isDisabled(), 'listeden çıkan eşyanın fiyatı bekliyor kaldı');
  // geçmiş satırından sayfaya git, sonra fiyatı geri al
  await sec(550);
  await s.locator('#gecmisDugme').click();
  await s.locator('#pencere .satir', { hasText: 'Eşya fiyatı' }).first().click({ position: { x: 5, y: 40 } });
  await s.locator('#detay h2', { hasText: `#${A} ` }).waitFor({ timeout: 30000 });
  await s.locator('#gecmisDugme').click();
  await s.locator('#pencere .satir', { hasText: 'Eşya fiyatı' }).first().locator('button', { hasText: 'Geri al' }).click();
  await s.locator('.kutu.tamam', { hasText: 'Geri alındı' }).waitFor({ timeout: 90000 });
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();
  assert.equal(await fiyatOku(), eskiFiyat);

  // iki canavara birden kopyala: seç, özet, onayla
  await dugme('copy drops').click();
  await s.locator('#pencere label', { hasText: 'yalnız 5 ve üzeri' }).locator('input').uncheck();
  assert.ok(await s.locator('#kopyaIleri').isDisabled(), 'hedefsiz kopyalama açık');
  // boş arama: üstte aynı adlılar, altında diğer bütün canavarlar (kaynak hariç hepsi listede)
  const secimAdlari = async () => (await s.locator('#pencere .secim label').allInnerTexts()).map((t) => t.split('#')[0].trim()); // flex satır: ad ile numara arasında satır sonu olur
  const adA = (await al(`canavar?sid=${A}`)).ad, tumAdlar = await secimAdlari(), adasAdedi = liste.filter((c) => c.sid !== A && c.ad.trim().toLowerCase() === adA.trim().toLowerCase()).length;
  assert.equal(tumAdlar.length, liste.length - 1, 'boş aramada bütün canavarlar listede değil');
  assert.ok(adasAdedi >= 2 && tumAdlar.slice(0, adasAdedi).every((a) => a === adA) && tumAdlar[adasAdedi] !== adA, `aynı adlılar üstte değil: ${tumAdlar.slice(0, adasAdedi + 1)}`);
  assert.match(await s.locator('#kopyaDigerBaslik').innerText(), new RegExp(`${liste.length - 1 - adasAdedi}`));
  assert.equal(await s.locator('#kopyaHepsi').innerText(), 'Aynı adlıların hepsini seç');
  await s.locator('#kopyaHepsi').click(); await s.locator('#pencere', { hasText: `${adasAdedi} canavar seçili` }).waitFor();
  await s.locator('#pencere button', { hasText: 'Seçimi temizle' }).click();
  await s.locator('#pencere input').first().fill('a');
  assert.ok(await s.locator('#kopyaHepsi').isDisabled(), '200’den fazla sonuçta toplu seçim açık');
  await s.locator('#pencere input').first().fill('');
  // elle arama bütün canavarlarda: başka adlı, sahada hiç olmayan biri "5 ve üzeri" kutusu açıkken de ad ve numarayla bulunur; kaynak canavar çıkmaz; arama silinince öneri döner
  const kutu = s.locator('#pencere label', { hasText: 'yalnız 5 ve üzeri' }).locator('input'), aramaKutusu = s.locator('#pencere input').first();
  const yabanci = liste.find((c) => !c.saha.length && c.ad !== adA && c.ad.length > 5), secenek = (sid) => s.locator(`#pencere .secim input[value="${sid}"]`);
  assert.ok(yabanci, 'sahada olmayan başka adlı deneme canavarı bulunamadı');
  await kutu.check();
  for (const q of [` ${yabanci.ad.toUpperCase()} `, String(yabanci.sid)]) {
    await aramaKutusu.fill(''); await aramaKutusu.fill(q);
    assert.equal(await secenek(yabanci.sid).count(), 1, `elle arama bulamadı: ${q}`);
    assert.ok(await kutu.isDisabled(), 'elle aramada "5 ve üzeri" kutusu açık kaldı');
  }
  await aramaKutusu.fill(String(A)); assert.equal(await secenek(A).count(), 0, 'kaynak canavar hedef olarak çıktı');
  await aramaKutusu.fill(''); await kutu.uncheck();
  assert.deepEqual(await secimAdlari(), tumAdlar, 'arama silinince tam liste dönmedi');
  for (const sid of [B, C]) { await s.locator('#pencere input').first().fill(String(sid)); await s.locator(`#pencere .secim input[value="${sid}"]`).check(); }
  await goruntu('ganimet-kopya-sec.png');
  await s.locator('#kopyaIleri').click();
  await s.locator('#kopyaOnayla').waitFor({ timeout: 90000 });
  const ozet = await s.locator('#pencere').innerText();
  assert.match(ozet, new RegExp(`#${B}\\b`)); assert.match(ozet, new RegExp(`#${C}\\b`)); assert.match(ozet, /1 satır; liste boş/); assert.match(ozet, /2 zar; zarı yok/);
  await goruntu('ganimet-kopya-ozet.png');
  assert.deepEqual((await al(`canavar?sid=${B}`)).zarlar, [], 'onaydan önce yazıldı');
  await s.locator('#kopyaOnayla').click();
  await s.locator('.kutu.tamam', { hasText: '2 canavara kopyalandı' }).waitFor({ timeout: 90000 });
  const a = await al(`canavar?sid=${A}`);
  for (const sid of [B, C]) { const d = await al(`canavar?sid=${sid}`); assert.deepEqual([d.yuvalar, d.zarlar], [a.yuvalar, a.zarlar], `${sid} kopyası farklı`); }

  await s.locator('#gecmisDugme').click();
  await s.locator('#pencere .satir').nth(6).waitFor({ timeout: 30000 });
  await goruntu('ganimet-gecmis.png');
  // Yedi düşüş/zar kaydı (A: düşüş + 2 zar, B ve C: düşüş + zar) en yeniden eskiye geri alınır; fiyat ve geri alma satırları atlanır.
  const asil = (await al('gecmis')).filter((k) => (k.tur === 'dusus' || k.tur === 'zar') && !k.geriAlma).map((k) => k.no);
  assert.equal(asil.length, 7);
  for (const no of asil) {
    const sira = (await al('gecmis')).findIndex((k) => k.no === no); // her geri alma üste yeni satır ekler
    // geri alma bitince sayfa geçmişi yeniden ister (satır sayısı liste sınırında büyümeyebilir)
    const yenilendi = s.waitForResponse((r) => r.url().endsWith('/__ganimet/gecmis'), { timeout: 90000 });
    await s.locator('#pencere .satir').nth(sira).locator('button', { hasText: 'Geri al' }).click();
    await yenilendi; await s.waitForTimeout(500);
  }
  for (const sid of [A, B, C]) { const d = await al(`canavar?sid=${sid}`); assert.deepEqual([d.yuvalar, d.zarlar], [null, []], `${sid} eski hâline dönmedi`); }
  // başlıktaki düğme: düşüş taslağı ile yazılmış fiyat tek seferde kaydedilir (finally ikisini de geri alır)
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();
  await sec(B); await sec(A);
  await dugme('+ Eşya ekle').click(); await esyaSec('stiletto', 7); await s.locator('#pencere .sonuclar .satir').first().click();
  await alisGirdi.waitFor({ timeout: 30000 });
  await alisGirdi.fill(String(eskiFiyat + 100)); await satisGirdi.fill('50');
  await ust.click(); await kayitli();
  assert.match(sonSoru, /alış:.*\n.*satış:/);
  assert.equal(await fiyatOku(), eskiFiyat + 100); assert.deepEqual(await satisOku(), [50, 'npc']);
  assert.deepEqual((await al(`canavar?sid=${A}`)).yuvalar.filter((y) => y.no).map((y) => y.no), [fiyatEsyasi]);
  // gruptan eşya silme: açılan gruptaki "Sil" taslaktır; boşalan grup onaysız kaydedilmez; geçmişten geri alınır
  await sec(B);
  await dugme('+ Grup ekle').click();
  await s.locator('#pencere .sonuclar .satir', { hasText: `Grup ${grupNo} ` }).click({ position: { x: 20, y: 8 } }); // satırın ortasında 'Düzenle' düğmesi olabilir
  const grupAlani = s.locator('#detay details', { hasText: `Eşya grubu ${grupNo} ` }).first();
  await grupAlani.locator('summary').click();
  await grupAlani.locator('button.gruptanSil').click();
  await s.locator('.grup-taslagi', { hasText: 'BOŞ' }).waitFor({ timeout: 30000 });
  assert.equal((await al(`grup?no=${grupNo}`)).icerik.length, 2, 'kaydetmeden silindi');
  await goruntu('ganimet-grup-sil.png');
  reddet = true; await ust.click(); await s.waitForTimeout(300); reddet = false;
  assert.match(sonSoru, /BOŞ kalacak/);
  assert.equal((await al(`grup?no=${grupNo}`)).icerik.length, 2, 'onaysız boşaltıldı');
  await ust.click(); await kayitli();
  assert.deepEqual((await al(`grup?no=${grupNo}`)).icerik, []);
  await yolla('geri-al', { no: (await al('gecmis')).find((k) => k.tur === 'grup' && k.sid === grupNo && !k.geriAlma).no });
  assert.equal((await al(`grup?no=${grupNo}`)).icerik.length, 2, 'silme geri alınamadı');
  // gruptaki eşyalar sürüklenince yer değiştirir: pencerede "Grubu kaydet", sayfadaki açık grupta "Değişiklikleri kaydet"; geçmişten geri alınır
  await sec(B);
  const grupIci = async () => (await al(`grup?no=${grupNo}`)).icerik;
  const grubuAc = async () => { await grupAlani.waitFor(); if (!(await grupAlani.evaluate((d) => d.open))) await grupAlani.locator('summary').click(); };
  const pencereKaydet = async () => { await s.locator('#grupKaydet').click(); await s.locator('#pencere small', { hasText: 'Kaydedildi' }).waitFor({ timeout: 30000 }); };
  await grubuAc(); await dugme('Grubu düzenle').click(); await s.locator('#pencere input.esya-ara').waitFor({ timeout: 30000 });
  await ara('stiletto'); await s.locator('#pencere .sonuclar:not(.grup-icerik) .satir').first().click(); await pencereKaydet();
  const [ayniIki, , tek] = await grupIci(), sira = [ayniIki, ayniIki, tek], ters = [tek, ayniIki, ayniIki];
  assert.deepEqual(await grupIci(), sira);
  await s.locator('#pencere .grup-satiri .surukle').nth(1).dragTo(s.locator('#pencere .grup-satiri').nth(0));
  assert.ok(await s.locator('#grupKaydet').isEnabled(), 'pencerede sürükleme taslağa düşmedi');
  assert.deepEqual(await grupIci(), sira, 'pencerede kaydetmeden yazıldı');
  await goruntu('ganimet-grup-surukle.png');
  await pencereKaydet(); assert.deepEqual(await grupIci(), ters, 'pencerede yer değişmedi');
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();
  await grubuAc(); await grupAlani.locator('.grup-esyasi .surukle').nth(1).dragTo(grupAlani.locator('.grup-esyasi').nth(0));
  await s.locator('.grup-taslagi', { hasText: 'Sıra değişecek' }).waitFor({ timeout: 30000 });
  assert.deepEqual(await grupIci(), ters, 'sayfada kaydetmeden yazıldı');
  await goruntu('ganimet-grup-surukle-sayfa.png');
  await ust.click(); await kayitli();
  assert.deepEqual(await grupIci(), sira, 'sayfada yer değişmedi');
  await yolla('geri-al', { no: (await al('gecmis')).find((k) => k.tur === 'grup' && k.sid === grupNo && !k.geriAlma).no });
  assert.deepEqual(await grupIci(), ters, 'grup yer değişimi geri alınamadı');
  // zar ödülü satırında Yüzde | Fiyat (alış) | Ortalama; eşya sürüklenince iki yuva yer değiştirir (normal liste ve zar)
  await sec(C);
  const eklenen = async (aranan, arti) => { await esyaSec(aranan, arti); await s.locator('#pencere .sonuclar .satir').first().click(); };
  await dugme('+ Eşya ekle').click(); await eklenen('stiletto', 7);
  await dugme('+ Eşya ekle').click(); await eklenen('upgrade scroll');
  await s.locator('#dususTablosu input.kisa').first().fill('2');
  await dugme('+ Zar ekle').click(); await sonZar.locator('input[type=number]').fill('3');
  for (const arti of [6, 5]) { await sonZar.locator('button', { hasText: '+ Ödül ekle' }).click(); await eklenen('stiletto', arti); }
  const odul = sonZar.locator('table.zarOdulleri');
  assert.deepEqual((await odul.locator('th').allInnerTexts()).slice(1, 4), ['Yüzde', 'Fiyat (alış)', 'Ortalama']);
  assert.match(await odul.locator('tr').nth(1).innerText(), /% 0,5\b[\s\S]*ortalama 600 kesimde bir/);
  await odul.locator('input.alis').nth(1).waitFor({ timeout: 30000 });
  assert.equal(await odul.locator('input.satis').count(), 0);
  await goruntu('ganimet-zar-sutun.png');
  await ust.click(); await kayitli();
  const once = await al(`canavar?sid=${C}`);
  await s.locator('#dususTablosu .surukle').nth(1).dragTo(s.locator('#dususTablosu tr').nth(1).locator('td').first());
  await odul.locator('.surukle').nth(0).dragTo(odul.locator('tr').nth(2).locator('td').first());
  assert.ok(await ust.isEnabled(), 'sürükleme taslağa düşmedi');
  assert.deepEqual((await al(`canavar?sid=${C}`)).yuvalar, once.yuvalar, 'kaydetmeden yazıldı');
  await ust.click(); await kayitli();
  const takas = ([a, b, ...kalan]) => [b, a, ...kalan];
  const sonraki = await al(`canavar?sid=${C}`);
  assert.deepEqual(sonraki.yuvalar, takas(once.yuvalar), 'normal listede yuvalar yer değiştirmedi');
  assert.deepEqual(sonraki.zarlar[0].esyalar, takas(once.zarlar[0].esyalar), 'zar ödülleri yer değiştirmedi');
  for (const tur of ['dusus', 'zar']) await yolla('geri-al', { no: (await al('gecmis')).find((k) => k.sid === C && k.tur === tur && !k.geriAlma).no });
  const geri = await al(`canavar?sid=${C}`);
  assert.deepEqual([geri.yuvalar, geri.zarlar], [once.yuvalar, once.zarlar], 'yer değişimi geri alınamadı');
  assert.deepEqual(hatalar, []);
  console.log(`GECTI (deneme canavarları ${A}, ${B}, ${C}); görüntüler: ${KLASOR}`);
} catch (e) {
  console.error('TEST HATASI:', e); // aşağıdaki temizlik de hata verirse asıl neden kaybolmasın
  throw e;
} finally {
  await kapat();
  // Test yarıda kalsa da deneme fiyatı ve canavarlarda satır kalmasın
  const [tur, satis] = eskiSatisAlani.map((x) => (x === '' ? 'NULL' : Number(x)));
  sqlSorgu(`UPDATE ITEM SET SellNpcType = ${tur}, SellNpcPrice = ${satis} WHERE Num = ${fiyatEsyasi}`);
  if (!satisYedekVardi && satisYedekte()) sqlSorgu(`DELETE FROM ITEM_EDITOR_SATIS_YEDEK WHERE Num = ${fiyatEsyasi}`);
  if ((await fiyatOku()) !== eskiFiyat) await yolla('fiyat', { sid: A, esya: fiyatEsyasi, onceki: await fiyatOku(), yeni: eskiFiyat });
  if (!yedekVardi && (await fiyatOku()) === eskiFiyat && yedekSayisi()) sqlSorgu(`DELETE FROM ITEM_EDITOR_YEDEK WHERE Num = ${fiyatEsyasi}`);
  for (const sid of [A, B, C]) {
    const d = await al(`canavar?sid=${sid}`);
    if (d.zarlar.length) await yolla('zar', { sid, onceki: d.zarlar, yeni: [] });
    if (d.yuvalar) { for (const k of (await al('gecmis')).filter((k) => k.sid === sid && k.tur === 'dusus' && k.once === 'yok')) { await yolla('geri-al', { no: k.no }); break; } }
  }
  // deneme grubu: kayıtları en yeniden geri alınır (sonuncusu grubu siler)
  if (grupNo) for (const k of (await al('gecmis')).filter((k) => k.tur === 'grup' && k.sid === grupNo && !k.geriAlma)) await yolla('geri-al', { no: k.no });
}
