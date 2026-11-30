// 8 tanrı adlı GM hesabını üretir (hesap adı = karakter adı): rastgele şifre → donusturulmus/gm-hesaplar.json (git dışı),
// TB_USER + CHECK_ACCOUNT satırları (hesap-uret.ts ile aynı yöntem), karakterler protokolle; GM yetkisini TR_USERDATA_TANRI_GM tetikleyicisi verir.
// Kullanım (PowerShell'den):  node botlar/gm-hesap-uret.ts      Tekrar çalıştırmak güvenli: dosyadaki şifreler korunur, eksik olan tamamlanır.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { BotBaglantisi, girisSunucusu, hesapGirisi, karakterOlustur, karakterleriListele, oyunaGir, ulusSec } from './baglanti.ts';
import { DONUSTURULMUS, bekle, dosyaYazAtomik, sqlCalistir, sqlMetin, type Ulus } from './ortak.ts';
import { sifreUret } from './adlar.ts';

interface GmHesabi { hesap: string; sifre: string; ulus: Ulus; irk: number; sinif: number; uye: string }
const GM_DOSYASI = path.join(DONUSTURULMUS, 'gm-hesaplar.json');

// Irk/sınıf kararı (belgelerde kayıt yok; bugger seçti): çok oyunculu testler için nuwa/ptah/odin Karus (parti), ogun El Morad (karşı ulus).
const PLAN: Omit<GmHesabi, 'sifre'>[] = [
  { hesap: 'odin', ulus: 1, irk: 1, sinif: 101, uye: 'müdür' },
  { hesap: 'ptah', ulus: 1, irk: 3, sinif: 103, uye: 'bugger' },
  { hesap: 'nuwa', ulus: 1, irk: 2, sinif: 102, uye: 'bugger çok oyunculu' },
  { hesap: 'ogun', ulus: 2, irk: 12, sinif: 201, uye: 'bugger çok oyunculu' },
  { hesap: 'varuna', ulus: 2, irk: 11, sinif: 201, uye: 'bold' },
  { hesap: 'tangaroa', ulus: 2, irk: 12, sinif: 203, uye: 'bold çok oyunculu' },
  { hesap: 'amaterasu', ulus: 2, irk: 13, sinif: 204, uye: 'ross' },
  { hesap: 'pachamama', ulus: 2, irk: 12, sinif: 202, uye: 'fast' },
];

function hesaplariHazirla(): GmHesabi[] {
  const var_ = fs.existsSync(GM_DOSYASI) ? (JSON.parse(fs.readFileSync(GM_DOSYASI, 'utf8')) as { hesaplar: GmHesabi[] }).hesaplar : [];
  const h = PLAN.map((p) => var_.find((v) => v.hesap === p.hesap) ?? { ...p, sifre: sifreUret(16, (n) => crypto.randomInt(0, n)) });
  dosyaYazAtomik(GM_DOSYASI, JSON.stringify({ surum: 1, uretim: new Date().toISOString(), hesaplar: h }, null, 2));
  return h;
}

function veritabaninaEkle(h: GmHesabi[]): void {
  const satirlar = h.map((g) => `IF EXISTS (SELECT 1 FROM TB_USER WHERE strAccountID = ${sqlMetin(g.hesap)}) UPDATE TB_USER SET strPasswd = ${sqlMetin(g.sifre)} WHERE strAccountID = ${sqlMetin(g.hesap)};
ELSE INSERT INTO TB_USER (strAccountID, strPasswd) VALUES (${sqlMetin(g.hesap)}, ${sqlMetin(g.sifre)});
IF NOT EXISTS (SELECT 1 FROM CHECK_ACCOUNT WHERE strAccountID = ${sqlMetin(g.hesap)}) INSERT INTO CHECK_ACCOUNT (strAccountID) VALUES (${sqlMetin(g.hesap)});`).join('\n');
  const liste = h.map((g) => sqlMetin(g.hesap)).join(', ');
  const s = sqlCalistir(`SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
${satirlar}
COMMIT TRAN;
SELECT (SELECT COUNT(*) FROM TB_USER WHERE strAccountID IN (${liste})), (SELECT COUNT(*) FROM CHECK_ACCOUNT WHERE strAccountID IN (${liste}));`);
  console.log(`Veritabanı (TB_USER, CHECK_ACCOUNT): ${(s.at(-1) ?? '').replace('|', ', ')} / ${h.length}`);
}

async function olustur(g: GmHesabi): Promise<string> {
  await girisSunucusu(g.hesap, g.sifre);
  const b = new BotBaglantisi(g.hesap);
  try {
    const ulus = await hesapGirisi(b, g.hesap, g.sifre);
    if (ulus === 0) await ulusSec(b, g.ulus);
    else if (ulus !== g.ulus) throw new Error(`hesabın ulusu ${ulus}, beklenen ${g.ulus}`);
    let yuvalar = await karakterleriListele(b);
    let sonuc = 'zaten vardı';
    if (!yuvalar.some((y) => y.ad.toLowerCase() === g.hesap)) {
      const yuva = yuvalar.findIndex((y) => !y.ad);
      if (yuva < 0) throw new Error('boş karakter yuvası yok');
      const r = await karakterOlustur(b, { yuva, ad: g.hesap, irk: g.irk, sinif: g.sinif, yuz: 1, sac: 1, str: 60, sta: 60, dex: 60, int: 60, cha: 60 });
      if (r.kod !== 0) throw new Error(`oluşturulamadı: ${r.mesaj} (kod ${r.kod})`);
      yuvalar = await karakterleriListele(b);
      if (!yuvalar.some((y) => y.ad.toLowerCase() === g.hesap)) throw new Error('oluşturuldu dendi ama listede yok');
      sonuc = 'oluşturuldu';
    }
    const { benim } = await oyunaGir(b, g.hesap, g.hesap);
    await bekle(1500);
    return `${sonuc}; oyunda: yetki ${benim.yetki}, coin ${benim.altin}, seviye ${benim.seviye}, ırk ${benim.irk}, sınıf ${benim.sinif}`;
  } finally { b.kapat(); }
}

function dogrula(h: GmHesabi[]): boolean {
  const ad = h.map((g) => sqlMetin(g.hesap)).join(', ');
  const satirlar = sqlCalistir(`SET NOCOUNT ON;
SELECT RTRIM(u.strUserID), u.Authority, u.Gold, u.Nation, u.Race, u.Class,
  (SELECT COUNT(*) FROM GAME_MASTER_SETTINGS s WHERE s.strCharID = u.strUserID)
FROM USERDATA u WHERE u.strUserID IN (${ad});`);
  const kayit = new Map(satirlar.map((s) => { const p = s.split('|'); return [p[0].toLowerCase(), p.slice(1).map(Number)] as const; }));
  let hata = 0;
  for (const g of h) {
    const p = kayit.get(g.hesap);
    if (!p) { console.log(`  EKSİK: ${g.hesap} USERDATA'da yok`); hata++; continue; }
    const [yetki, altin, ulus, irk, sinif, gm] = p;
    const sorun = [yetki !== 0 && `Authority ${yetki}`, altin < 1000000000 && `Gold ${altin}`, gm !== 1 && `GM ayarı ${gm} satır`, (ulus !== g.ulus || irk !== g.irk || sinif !== g.sinif) && `ulus/ırk/sınıf ${ulus}/${irk}/${sinif}`].filter(Boolean);
    if (sorun.length) { console.log(`  SORUN: ${g.hesap}: ${sorun.join(', ')}`); hata++; }
  }
  console.log(`SQL doğrulama: ${h.length - hata}/${h.length} hesap tamam (Authority 0, Gold ≥ 1 milyar, GM ayarı var, ulus/ırk/sınıf doğru)`);
  return hata === 0;
}

const h = hesaplariHazirla();
veritabaninaEkle(h);
let basarili = 0;
for (const g of h) {
  try { console.log(`[${g.hesap}] (${g.uye}) ${await olustur(g)}`); basarili++; }
  catch (e) { console.log(`[${g.hesap}] HATA: ${(e as Error).message}`); }
}
console.log(`Protokolle oluşturma/giriş: ${basarili}/${h.length} başarılı`);
const tamam = dogrula(h);
process.exit(basarili === h.length && tamam ? 0 : 1);
