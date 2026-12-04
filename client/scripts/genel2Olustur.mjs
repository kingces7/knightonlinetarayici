// Genel test turu 2: karakter oluşturma (sunucu kuralları). Hesaplar varuna + tangaroa (ikisi de El Morad): ana karakterin yanına geçici KoBoldG… karakterleri açılır ve her
// adımdan sonra araclar/sunucu/test-karakter-sil-bold-gecici.sql ile silinir (ana karakterlere dokunmaz). Karus ırkları bu hesaplarla açılamaz (yalnız ret beklenir).
// Kullanım (client/ içinde, sunucu ve Vite açıkken): KO_SIFRE=.. KO_SIFRE2=.. [KO_URL=http://localhost:5192] [KO_SONUC=<dosya.jsonl>] node scripts/genel2Olustur.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sonuc, sql, bekle } from './_genel.mjs';
import { edgeAc } from './_bold.mjs';

const URL_ = process.env.KO_URL ?? 'http://localhost:5173';
const HESAPLAR = [['varuna', process.env.KO_SIFRE], ['tangaroa', process.env.KO_SIFRE2]];
if (HESAPLAR.some(([, p]) => !p)) throw new Error('KO_SIFRE (varuna) ve KO_SIFRE2 (tangaroa) gerekli');
const SIL = fileURLToPath(new URL('../../araclar/sunucu/test-karakter-sil-bold-gecici.sql', import.meta.url));
const SUNUCU = 'localhost' + String.fromCharCode(92) + 'SQLEXPRESS';
let kalan = 0;
const bak = (madde, tamam, kanit) => { if (!tamam) kalan++; sonuc(madde, tamam ? 'GEÇTİ' : 'KALDI', kanit); };
const temizle = async () => {
  for (let i = 0; sql("SELECT COUNT(*) FROM CURRENTUSER WHERE strAccountID IN ('varuna','tangaroa')") !== '0'; i++) { if (i >= 30) throw new Error('test hesabı hâlâ oyunda'); await bekle(1000); }
  execFileSync('sqlcmd', ['-S', SUNUCU, '-E', '-b', '-d', 'LILITH_MYKO', '-i', SIL], { stdio: 'pipe' });
};
const gecicileriOku = () => sql("SELECT RTRIM(strUserID)+':'+CAST(Race AS varchar)+'/'+CAST(Class AS varchar) FROM USERDATA WHERE strUserID LIKE 'KoBoldG%' OR strUserID IN ('Ko','KoB','KoBo','GMKoBoldG')").replace(/\r?\n/g, ' ');

const { ctx, kapat } = await edgeAc({ en: 800, boy: 600 });
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 800, height: 600 });
  await s.goto(`${URL_}/?giris=0&sessiz&harita=14th_oldmoradon`); await s.waitForFunction(() => window.ke?.sunucuyaBaglan && !document.getElementById('yukleniyor'), null, { timeout: 180000 });

  /** Hesabın karakter seçiminde `denemeler`i sırayla dener (oyuna girmez), açılanları DB'den okur, sonra siler. */
  async function dene(hi, denemeler) {
    const [h, p] = HESAPLAR[hi];
    const kodlar = await s.evaluate(async ([h, p, denemeler]) => {
      const out = [];
      try {
        await window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (yuvalar, araclar) => {
          for (const d of denemeler) {
            const yuva = yuvalar.findIndex((y) => !y.ad);
            if (yuva < 0) { out.push('yuva yok'); continue; }
            out.push(await araclar.olustur({ yuva, ad: d.ad, irk: d.irk, sinif: d.sinif, yuz: 1, sac: 1, str: d.str ?? 75, sta: d.sta ?? 65, dex: d.dex ?? 60, int: d.int ?? 50, cha: d.cha ?? 50 }));
            yuvalar = await araclar.yenile();
          }
          throw new Error('__bitti__');
        });
      } catch (e) { if (!/__bitti__/.test(e.message)) throw e; }
      return out;
    }, [h, p, denemeler]);
    await bekle(1500);
    const db = gecicileriOku();
    await temizle();
    return { kodlar, db };
  }
  const ikiser = async (hi, denemeler) => { const hepsi = { kodlar: [], db: '' }; for (let i = 0; i < denemeler.length; i += 2) { const r = await dene(hi, denemeler.slice(i, i + 2)); hepsi.kodlar.push(...r.kodlar); hepsi.db += ` ${r.db}`; } return hepsi; };
  const ozet = (den, k) => den.map((d, i) => `${d.irk}/${d.sinif}:${k[i]}`).join(' ');

  await temizle(); // önceki yarım koşudan kalan geçici karakterler
  // 2a geçerli El Morad kombinasyonları
  for (const [irk, meslekler] of [[11, [1]], [12, [1, 2, 3, 4]], [13, [1, 2, 3, 4]]]) {
    const den = meslekler.map((m, i) => ({ ad: `KoBoldG${'ABCD'[i]}`, irk, sinif: 200 + m }));
    const { kodlar, db } = await ikiser(0, den);
    bak(`2a oluşturma ırk ${irk}`, kodlar.every((k) => k === 0) && den.every((d) => db.includes(`${d.ad}:${d.irk}/${d.sinif}`)), `kodlar ${ozet(den, kodlar)}; DB:${db}`);
  }
  // 2b geçersiz kombinasyonlar + 2c ulus karışımı: hepsi reddedilmeli
  for (const [madde, den] of [
    ['2b geçersiz kombinasyon (Barbarian büyücü/rahip/haydut; insan ırkına Karus sınıf kodu)', [[11, 202], [11, 203], [11, 204], [12, 101]]],
    ['2c ulus karışımı (El Morad hesabına Karus ırkı)', [[1, 101], [3, 103]]],
  ]) {
    const liste = den.map(([irk, sinif], i) => ({ ad: `KoBoldG${'ABCD'[i]}`, irk, sinif }));
    const { kodlar, db } = await ikiser(0, liste);
    bak(madde, kodlar.every((k) => k !== 0) && !db.trim(), `kodlar ${ozet(liste, kodlar)}; DB:${db}`);
  }
  // 2d isim kuralları (bilgi). 'admin' DENENMEZ: kullanıcının yönetici karakterinin adı.
  const isimler = [['2 harf', 'Ko'], ['3 harf', 'KoB'], ['4 harf', 'KoBo'], ['20 harf', 'KoBoldG' + 'a'.repeat(13)], ['21 harf', 'KoBoldG' + 'a'.repeat(14)], ['boşluk içeren', 'KoBoldG A'], ['özel karakter', 'KoBoldG#1'], ['Türkçe harf', 'KoBoldGĞü'], ['"GM" ile başlayan', 'GMKoBoldG'], ['küfür/uygunsuz', 'KoBoldGfuck'], ['boş', '']];
  { const { kodlar } = await ikiser(0, isimler.map(([, ad]) => ({ ad, irk: 12, sinif: 201 }))); sonuc('2d isim kuralları (sunucu kodu; 0 = kabul)', 'BİLGİ', isimler.map(([ne], i) => `${ne}=${kodlar[i]}`).join('; ')); }
  // 2e aynı ad ikinci kez ve başka hesabın karakter adı
  { const den = ['KoBoldGA', 'KoBoldGA', 'koboldga'].map((ad) => ({ ad, irk: 12, sinif: 201 })); const { kodlar } = await dene(0, den); const baska = await dene(1, [{ ad: 'varuna', irk: 12, sinif: 201 }]);
    bak('2e alınmış ad (aynı, küçük harf, başka hesabın karakteri)', kodlar[0] === 0 && kodlar[1] !== 0 && kodlar[2] !== 0 && baska.kodlar[0] !== 0, `kodlar ${kodlar.join(',')} | tangaroa'dan "varuna": ${baska.kodlar[0]}`); }
  // 2f stat kuralları: toplam > 300, bir stat < 50, toplam tam 300
  { const taban = { irk: 12, sinif: 201 }; const { kodlar } = await dene(0, [{ ...taban, ad: 'KoBoldGA', str: 80, sta: 80, dex: 80, int: 50, cha: 50 }, { ...taban, ad: 'KoBoldGB', str: 40, sta: 100, dex: 60, int: 50, cha: 50 }, { ...taban, ad: 'KoBoldGC', str: 60, sta: 60, dex: 60, int: 60, cha: 60 }]);
    bak('2f stat kuralları (>300 ret, stat<50 ret, 300 kabul)', kodlar[0] !== 0 && kodlar[1] !== 0 && kodlar[2] === 0, `kodlar ${kodlar.join(',')}`); }
  sonuc('2g karakter silme (arayüz)', 'BİLGİ', 'Delete düğmesi "Character deletion has been disabled currently" kutusu açar (arayüz testi: genel3Taht.mjs 3i)');
} catch (e) { kalan++; console.log('HATA', e.message.slice(0, 500)); }
finally {
  await kapat();
  try { await temizle(); } catch (e) { kalan++; console.log('SON TEMİZLİK BAŞARISIZ (elle çalıştır):', String(e.stderr ?? e.message).slice(0, 200)); }
  console.log('kalan geçici karakter:', gecicileriOku() || 'yok', '| KALAN', kalan);
}
process.exit(kalan ? 1 : 0);
