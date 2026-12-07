// Bot karakterlerini PROTOKOLLE oluşturur (gerçek client'ın yaptığı gibi: giriş → ulus seç → WIZ_NEW_CHAR), SQL ile USERDATA'ya satır basmaz.
// Sonra her karakterle bir kez oyuna girip sunucunun gönderdiği WIZ_MYINFO'dan seviye/coin/envanteri okur ve veritabanında doğrular
// (Level 1, Gold 0, Zone 21 Moradon, strItem boş, başlangıç mektubu yok).
//
// Kullanım (PowerShell'den; doğrulama sqlcmd kullanır):
//   node botlar/karakter-olustur.ts                 oluşturulmamış botları oluşturur + doğrular
//   node botlar/karakter-olustur.ts --ad A,B         yalnız bu karakterler (ör. yeni eklenenler); doğrulama da yalnız bunlar (büyümüş botlar seviye 1 değildir)
//   node botlar/karakter-olustur.ts --dogrula        yalnız veritabanı doğrulaması
//   node botlar/karakter-olustur.ts --sifirla        (yalnız gerekirse) USERDATA_YEDEK_20261127 yedeğini alıp YALNIZ bot karakterlerinde coin/eşyayı sıfırlar
import { BotBaglantisi, girisSunucusu, hesapGirisi, karakterOlustur, karakterleriListele, oyunaGir, ulusSec } from './baglanti.ts';
import { ENVANTER_TOPLAM } from '../kopru/protokol/paketler.ts';
import { bekle, hesaplariOku, hesaplariYaz, sqlCalistir, sqlMetin, type BotHesabi, type HesapDosyasi } from './ortak.ts';

const MORADON = 21;

async function olustur(h: HesapDosyasi, bot: BotHesabi): Promise<string> {
  await girisSunucusu(bot.hesap, bot.sifre); // gerçek client gibi önce giriş sunucusu (premium satırını o açar)
  const b = new BotBaglantisi(bot.karakter);
  try {
    const ulus = await hesapGirisi(b, bot.hesap, bot.sifre);
    if (ulus === 0) await ulusSec(b, bot.ulus);
    else if (ulus !== bot.ulus) throw new Error(`hesabın ulusu ${ulus}, beklenen ${bot.ulus}`);
    let yuvalar = await karakterleriListele(b);
    let sonuc = 'zaten vardı';
    if (!yuvalar.some((y) => y.ad.toLowerCase() === bot.karakter.toLowerCase())) {
      if (yuvalar.some((y) => y.ad)) throw new Error(`hesapta başka karakter var: ${yuvalar.filter((y) => y.ad).map((y) => y.ad).join(', ')}`);
      const r = await karakterOlustur(b, { yuva: 0, ad: bot.karakter, irk: bot.irk, sinif: bot.sinif, yuz: 1, sac: 1, ...bot.statlar });
      if (r.kod !== 0) throw new Error(`oluşturulamadı: ${r.mesaj} (kod ${r.kod})`);
      yuvalar = await karakterleriListele(b);
      if (!yuvalar.some((y) => y.ad.toLowerCase() === bot.karakter.toLowerCase())) throw new Error('oluşturuldu dendi ama listede yok');
      sonuc = 'oluşturuldu';
    }
    bot.olusturuldu = true; hesaplariYaz(h);
    // İlk giriş: sunucu yeni karaktere başlangıç eşyası/coin veriyor mu?
    const { benim, sec } = await oyunaGir(b, bot.hesap, bot.karakter);
    const dolu = benim.envanter.slice(0, ENVANTER_TOPLAM).filter((e) => e.no !== 0);
    await bekle(1500);
    return `${sonuc}; oyunda: bölge ${sec.bolge}, (${benim.x}, ${benim.z}), seviye ${benim.seviye}, coin ${benim.altin}, dolu envanter yuvası ${dolu.length}${dolu.length ? ' [' + dolu.map((e) => e.no).join(',') + ']' : ''}, ırk ${benim.irk}, sınıf ${benim.sinif}`;
  } finally { b.kapat(); }
}

function dogrula(h: HesapDosyasi): boolean {
  const ad = h.botlar.map((b) => sqlMetin(b.karakter)).join(', ');
  const satirlar = sqlCalistir(`SET NOCOUNT ON;
SELECT RTRIM(u.strUserID), u.Nation, u.Race, u.Class, u.Level, u.Gold, u.Zone, u.Exp,
  CASE WHEN u.strItem = CONVERT(binary(600), 0x00) THEN 0 ELSE 1 END,
  (SELECT COUNT(*) FROM MAIL_BOX m WHERE m.strRecipientID = u.strUserID), u.Knights
FROM USERDATA u WHERE u.strUserID IN (${ad}) ORDER BY u.Nation, u.Class, u.strUserID;`);
  const kayit = new Map(satirlar.map((s) => { const p = s.split('|'); return [p[0].toLowerCase(), p] as const; }));
  let hata = 0;
  const ozet = { satir: 0, seviye1: 0, coin0: 0, moradon: 0, esyasiz: 0, mektupsuz: 0, irkSinifDogru: 0 };
  for (const b of h.botlar) {
    const p = kayit.get(b.karakter.toLowerCase());
    if (!p) { console.log(`  EKSİK: ${b.karakter} USERDATA'da yok`); hata++; continue; }
    const [, nation, race, cls, level, gold, zone, , esya, mektup] = p.map((v, i) => (i === 0 ? v : Number(v))) as [string, number, number, number, number, number, number, number, number, number];
    ozet.satir++;
    if (level === 1) ozet.seviye1++; if (gold === 0) ozet.coin0++; if (zone === MORADON) ozet.moradon++; if (esya === 0) ozet.esyasiz++; if (mektup === 0) ozet.mektupsuz++;
    if (nation === b.ulus && race === b.irk && cls === b.sinif) ozet.irkSinifDogru++;
    const sorun = [level !== 1 && `Level ${level}`, gold !== 0 && `Gold ${gold}`, zone !== MORADON && `Zone ${zone}`, esya !== 0 && 'strItem dolu', mektup !== 0 && `${mektup} mektup`,
      (nation !== b.ulus || race !== b.irk || cls !== b.sinif) && `ulus/ırk/sınıf ${nation}/${race}/${cls}`].filter(Boolean);
    if (sorun.length) { console.log(`  SORUN: ${b.karakter}: ${sorun.join(', ')}`); hata++; }
  }
  const n = h.botlar.length;
  console.log(`SQL doğrulama: USERDATA ${ozet.satir}/${n}, Level 1 ${ozet.seviye1}/${n}, Gold 0 ${ozet.coin0}/${n}, Zone 21 (Moradon) ${ozet.moradon}/${n}, strItem boş ${ozet.esyasiz}/${n}, mektup yok ${ozet.mektupsuz}/${n}, ulus/ırk/sınıf doğru ${ozet.irkSinifDogru}/${n}`);
  return hata === 0;
}

/** Yalnız sunucu başlangıç eşyası/coin verdiyse: yedek + yalnız bot karakterlerinde sıfırlama. Botlar çevrimdışıyken çalıştırılmalı. */
function sifirla(h: HesapDosyasi): void {
  const ad = h.botlar.map((b) => sqlMetin(b.karakter)).join(', ');
  const s = sqlCalistir(`SET NOCOUNT ON;
SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strCharID IN (${ad})) THROW 50001, 'Bot karakterlerinden biri cevrimici', 1;
IF OBJECT_ID('USERDATA_YEDEK_20261127') IS NULL SELECT * INTO USERDATA_YEDEK_20261127 FROM USERDATA;
BEGIN TRAN;
UPDATE USERDATA SET Gold = 0, strItem = CONVERT(binary(600), 0x00), strSerial = CONVERT(binary(600), 0x00) WHERE strUserID IN (${ad});
DELETE FROM MAIL_BOX WHERE strRecipientID IN (${ad});
COMMIT TRAN;
SELECT @@ROWCOUNT;`);
  console.log('Sıfırlama yapıldı (yedek: USERDATA_YEDEK_20261127).', s.join(' '));
}

const h = hesaplariOku();
const arg = new Set(process.argv.slice(2));
// --ad A,B,C: yalnız bu karakterler; verilmezse hepsi
const i = process.argv.indexOf('--ad');
const secili = i >= 0 ? new Set((process.argv[i + 1] ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)) : null;
const liste = secili ? h.botlar.filter((b) => secili.has(b.karakter.toLowerCase())) : h.botlar;
if (secili && liste.length !== secili.size) throw new Error(`--ad listesindeki bazı adlar hesap dosyasında yok`);
const kapsam: HesapDosyasi = { ...h, botlar: liste };
if (arg.has('--sifirla')) { sifirla(kapsam); dogrula(kapsam); process.exit(0); }
if (!arg.has('--dogrula')) {
  let basarili = 0;
  for (const bot of liste) {
    try { const s = await olustur(h, bot); basarili++; console.log(`[${bot.id}] ${bot.karakter} (${bot.ulus === 1 ? 'Karus' : 'El Morad'} ırk ${bot.irk} sınıf ${bot.sinif}): ${s}`); }
    catch (e) { console.log(`[${bot.id}] ${bot.karakter}: HATA ${(e as Error).message}`); }
    await bekle(400);
  }
  console.log(`Protokolle oluşturma/giriş: ${basarili}/${liste.length} başarılı`);
  await bekle(2500); // sunucu son çıkışları veritabanına yazsın
}
process.exit(dogrula(kapsam) ? 0 : 1);
