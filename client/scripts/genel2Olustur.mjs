// Genel test turu 2: karakter oluşturma. Sunucu kuralına göre geçerli ırk/sınıf kombinasyonları (15) oluşturulur; geçersizler (13) reddedilmeli; isim kuralları; silme.
import { sonuc, hesap, tarayici, sayfa, temizle, sql, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici();
const GECERLI = { 1: [1], 2: [2, 4], 3: [3], 4: [3, 4], 11: [1], 12: [1, 2, 3, 4], 13: [1, 2, 3, 4] };
const ulusOf = (irk) => (irk > 10 ? 2 : 1);
const girisAc = async (h, p) => { const s = await sayfa(ctx, 'olustur'); await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.sunucuyaBaglan, null, { timeout: 120000 }); await s.waitForTimeout(1200); return s; };
/** Bir oturumda `denemeler` ([{ad, irk, sinif, ek?}]) sırayla denenir; her biri için sunucu kodu döner. Başarılı olanlar sonra silinir (SQL). */
async function dene(h, p, denemeler) {
  const s = await girisAc(h, p);
  const kodlar = await s.evaluate(async ([h, p, denemeler]) => {
    const out = [];
    try {
      await window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (yuvalar, araclar) => {
        out.push({ ulus: araclar.ulus, dolu: yuvalar.filter((y) => y.ad).length });
        for (const d of denemeler) {
          const yuva = yuvalar.findIndex((y) => !y.ad);
          if (yuva < 0) { out.push({ ad: d.ad, kod: 'yuva yok' }); continue; }
          const kod = await araclar.olustur({ yuva, ad: d.ad, irk: d.irk, sinif: d.sinif, yuz: 1, sac: 1, str: d.str ?? 75, sta: d.sta ?? 65, dex: d.dex ?? 60, int: d.int ?? 50, cha: d.cha ?? 50 });
          out.push({ ad: d.ad, kod }); yuvalar = await araclar.yenile();
        }
        throw new Error('__bitti__');
      });
    } catch (e) { if (!/__bitti__/.test(e.message)) out.push({ hata: e.message }); }
    return out;
  }, [h, p, denemeler]);
  await s.close(); await bekle(5000); return kodlar;
}
const sifirla = async () => { try { temizle(); } catch (e) { console.log('temizle hata', String(e.message).slice(0, 120)); } };
await sifirla();
// 2a geçerli kombinasyonlar: her ırk için ayrı hesap oturumu (ulus ilk karakterle belirlenir; temizlikten sonra sıfırlanır)
const gecerliSonuc = []; const adlar = ['KoGenA', 'KoGenB', 'KoGenC', 'KoGenD'];
for (const [irk, siniflar] of Object.entries(GECERLI)) {
  const [h, p] = hesap('kotestg1');
  const den = siniflar.map((m, i) => ({ ad: adlar[i], irk: Number(irk), sinif: ulusOf(Number(irk)) * 100 + m }));
  const k = await dene(h, p, den);
  const ozet = den.map((d) => `${d.sinif}:${(k.find((x) => x.ad === d.ad) ?? {}).kod}`).join(' ');
  // veritabanından doğrula: ırk/sınıf yazıldı mı
  const dbSatir = sql("SELECT strUserID+':'+CAST(Race AS varchar)+'/'+CAST(Class AS varchar) FROM USERDATA WHERE strUserID LIKE 'KoGen%'").replace(/\r?\n/g, ' ');
  const tamam = den.every((d) => (k.find((x) => x.ad === d.ad) ?? {}).kod === 0) && den.every((d) => dbSatir.includes(`:${d.irk}/${d.sinif}`));
  gecerliSonuc.push([irk, tamam]); sonuc(`2a oluşturma ırk ${irk} (sınıflar ${siniflar.join(',')})`, tamam ? 'GEÇTİ' : 'KALDI', `sunucu kodları ${ozet}; DB: ${dbSatir}`);
  await sifirla();
}
// 2b geçersiz kombinasyonlar reddedilmeli
for (const [irk, siniflar] of Object.entries(GECERLI)) {
  const gecersiz = [1, 2, 3, 4].filter((m) => !siniflar.includes(m)); if (!gecersiz.length) continue;
  const [h, p] = hesap('kotestg1'); const den = gecersiz.map((m, i) => ({ ad: adlar[i], irk: Number(irk), sinif: ulusOf(Number(irk)) * 100 + m }));
  const k = await dene(h, p, den); const kabul = den.filter((d) => (k.find((x) => x.ad === d.ad) ?? {}).kod === 0);
  sonuc(`2b geçersiz kombinasyon ırk ${irk} (sınıflar ${gecersiz.join(',')})`, kabul.length === 0 ? 'GEÇTİ' : 'KALDI', `kodlar ${den.map((d) => d.sinif + ':' + (k.find((x) => x.ad === d.ad) ?? {}).kod).join(' ')}${kabul.length ? ' — SUNUCU KABUL ETTİ: ' + kabul.map((d) => d.sinif).join(',') : ''}`);
  await sifirla();
}
// 2c ulus karışımı: Karus hesabında El Morad ırkı reddedilmeli
{ const [h, p] = hesap('kotestg1'); const k = await dene(h, p, [{ ad: 'KoGenA', irk: 1, sinif: 101 }, { ad: 'KoGenB', irk: 12, sinif: 201 }]); sonuc('2c ulus karışımı (Karus hesabına El Morad karakteri)', k.find((x) => x.ad === 'KoGenB')?.kod !== 0 ? 'GEÇTİ' : 'KALDI', `kodlar ${JSON.stringify(k.filter((x) => x.ad))}`); await sifirla(); }
// 2d isim kuralları
{ const [h, p] = hesap('kotestg1'); const isimler = [['çok kısa "Ab"', 'Ab'], ['3 harf "Abc"', 'Abc'], ['4 harf "Abcd"', 'KoGe'], ['20 harf', 'KoGen' + 'a'.repeat(15)], ['21 harf', 'KoGen' + 'a'.repeat(16)], ['boşluk içeren', 'KoGen A'], ['özel karakter', 'KoGen#1'], ['Türkçe harf', 'KoGenĞü'], ['yasaklı "admin"', 'admin'], ['yasaklı "GM"', 'GMKoGen'], ['küfür/uygunsuz', 'KoGenfuck'], ['boş', '']];
  const k = []; for (let i = 0; i < isimler.length; i += 3) { const parca = isimler.slice(i, i + 3).map(([, ad]) => ({ ad, irk: 12, sinif: 201 })); k.push(...await dene(h, p, parca)); await sifirla(); }
  const satir = isimler.map(([ad, isim]) => `${ad}=${(k.find((x) => x.ad === isim) ?? {}).kod}`).join('; '); sonuc('2d isim kuralları (sunucu kodu; 0=kabul, 1=slot yok, 2=geçersiz, 3=alınmış, 5/6=yasak)', 'BİLGİ', satir); }
// 2e aynı isim ikinci kez
{ const [h, p] = hesap('kotestg1'); const k = await dene(h, p, [{ ad: 'KoGenA', irk: 12, sinif: 201 }, { ad: 'KoGenA', irk: 12, sinif: 202 }, { ad: 'kogena', irk: 12, sinif: 203 }]); sonuc('2e aynı isim (aynı/küçük harf)', k.find((x, i) => x.ad === 'KoGenA' && i > 1)?.kod !== 0 && k.filter((x) => x.ad === 'kogena')[0]?.kod !== 0 ? 'GEÇTİ' : 'KALDI', `kodlar ${JSON.stringify(k.filter((x) => x.ad))}`); await sifirla(); }
// 2f stat kuralları
{ const [h, p] = hesap('kotestg1'); const k = await dene(h, p, [{ ad: 'KoGenA', irk: 12, sinif: 201, str: 80, sta: 80, dex: 80, int: 50, cha: 50 }, { ad: 'KoGenB', irk: 12, sinif: 201, str: 40, sta: 100, dex: 60, int: 50, cha: 50 }, { ad: 'KoGenC', irk: 12, sinif: 201, str: 60, sta: 60, dex: 60, int: 60, cha: 60 }]);
  sonuc('2f stat kuralları (toplam >300 / bir stat <50 / toplam 300 tam)', k[1]?.kod !== 0 && k[2]?.kod !== 0 && k[3]?.kod === 0 ? 'GEÇTİ' : 'KALDI', `kodlar ${JSON.stringify(k.filter((x) => x.ad))}`); await sifirla(); }
// 2g silme: arayüzde Delete düğmesi
sonuc('2g karakter silme (arayüz)', 'BİLGİ', 'secimEkrani.ts: tikla.delete varsayılanı "Deleting characters is not available yet." (kod incelemesi; arayüz testi taht bölümünde)');
await b.close();
