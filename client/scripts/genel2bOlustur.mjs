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
// 2d' kısa isimler tek tek + 2e aynı isim
const [h, p] = hesap('kotestg1'); const adlar = ['KoGenA', 'KoGenB', 'KoGenC'];
for (const isim of ['Ab', 'Abc', 'KoGe']) { const k = await dene(h, p, [{ ad: isim, irk: 12, sinif: 201 }]); sonuc(`2d' isim uzunluğu "${isim}" (${isim.length} harf)`, 'BİLGİ', `sunucu kodu=${JSON.stringify(k)}`); await sifirla(); }
{ const k = await dene(h, p, [{ ad: 'KoGenA', irk: 12, sinif: 201 }, { ad: 'KoGenA', irk: 12, sinif: 202 }, { ad: 'kogena', irk: 12, sinif: 203 }]); sonuc('2e aynı isim (aynı ve küçük harf)', k[2]?.kod !== 0 && k[3]?.kod !== 0 ? 'GEÇTİ' : 'KALDI', `ham çıktı ${JSON.stringify(k)}`); await sifirla(); }
await b.close();
