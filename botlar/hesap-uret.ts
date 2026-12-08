// 50 bot hesabını üretir: oyuncu gibi adlar + rastgele güçlü şifreler → donusturulmus/botlar/hesaplar.json (git dışı),
// ardından veritabanına TB_USER + CHECK_ACCOUNT satırlarını ekler (ACCOUNT_LOGIN ikisini de ister; yoksa "Account not found").
// Şifreli SQL yalnız TEMP klasöründe geçici dosyaya yazılır ve çalıştırılınca silinir. Karakterler BURADA oluşturulmaz (protokolle: karakter-olustur.ts).
// Geri alma (şifresiz, ad listesiyle): araclar/sunucu/botlar-hesap-sil.sql (bütün botlar), botlar-ek-hesap-sil.sql (yalnız sonradan eklenenler) — bu betik yeniden üretir.
//
// Kullanım (PowerShell'den; Git Bash'te sqlcmd bağlanamıyor):  node botlar/hesap-uret.ts
//   Hesap dosyası zaten varsa yeni ad üretmez; yalnız eksik veritabanı satırlarını ekler (tekrar çalıştırmak güvenli).
//   --ekle: dosyada ilk 50 varsa sonradan karar verilen 10 seviye 1 botu da üretip sonuna ekler (ikinci kez çalıştırmak yenisini üretmez).
//   --priest: dosyada 60 bot varsa 20 Priest (ulus başına 5 int + 5 str) ekler.   --dosya: veritabanına yazmaz, yalnız dosyaları üretir.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { benzersizAd, benzersizHesap, sifreUret, type Rastgele } from './adlar.ts';
import { EK_SINIF_ADEDI, dagilimPlani, kisilikUret, priestPlani, statDagit, type BotPlani } from './dagilim.ts';
import { HESAP_DOSYASI, KOK, hesaplariOku, hesaplariYaz, sqlCalistir, sqlMetin, type BotHesabi, type HesapDosyasi } from './ortak.ts';

const gercekRastgele: Rastgele = () => crypto.randomInt(0, 0x7fffffff) / 0x7fffffff;

/** Veritabanında kullanılan bütün adlar (küçük harf): hesaplar, karakterler, sunucunun kendi bot adları (USER_BOTS*), çevrimiçi kayıtları. */
function doluAdlar(): Set<string> {
  const satirlar = sqlCalistir(`SET NOCOUNT ON;
SELECT LOWER(RTRIM(strAccountID)) FROM TB_USER
UNION SELECT LOWER(RTRIM(strUserID)) FROM USERDATA
UNION SELECT LOWER(RTRIM(strUserID)) FROM USER_BOTS
UNION SELECT LOWER(RTRIM(strUserID)) FROM USER_BOTS_1LV
UNION SELECT LOWER(RTRIM(strAccountID)) FROM CURRENTUSER
UNION SELECT LOWER(RTRIM(strCharID)) FROM CURRENTUSER
UNION SELECT LOWER(RTRIM(strAd)) FROM GM_TANRI_ADLARI;`); // tanrı adlı karakter tetikleyiciyle GM olur
  return new Set(satirlar);
}

/** `onceki`: dosyadaki botlar; kimlikler onlardan sonra sürer, adları da dolu sayılır. */
function botUret(plan: BotPlani[], onceki: BotHesabi[]): BotHesabi[] {
  const dolu = doluAdlar();
  for (const b of onceki) dolu.add(b.karakter.toLowerCase()).add(b.hesap);
  console.log(`${dolu.size} kullanılmış ad var (hesap, karakter, sunucu botları); bunlarla çakışmayacak.`);
  const r = gercekRastgele;
  return plan.map((p, i) => {
    const karakter = benzersizAd(r, p.cinsiyet, dolu);
    const hesap = benzersizHesap(r, karakter, dolu);
    return {
      id: `b${String(onceki.length + i + 1).padStart(2, '0')}`, hesap, sifre: sifreUret(16, (n) => crypto.randomInt(0, n)), karakter,
      ulus: p.ulus, irk: p.irk, meslek: p.meslek, sinif: p.sinif, statlar: statDagit(p.meslek, r, p.yol), kisilik: kisilikUret(r), ...(p.yol ? { yol: p.yol } : {}),
    };
  });
}

/** Geri alma betiği (şifresiz): bot karakterlerini, hesap kayıtlarını ve hesap satırlarını ad listesiyle siler. */
function silmeBetigi(h: HesapDosyasi, dosya: string): string {
  const k = h.botlar.map((b) => `(${sqlMetin(b.karakter)})`).join(', ');
  const a = h.botlar.map((b) => `(${sqlMetin(b.hesap)})`).join(', ');
  return `SET NOCOUNT ON;
SET XACT_ABORT ON;
-- Yasayan botlar Asama 1: ${h.botlar.length} bot hesabini ve karakterini siler (botlar/hesap-uret.ts uretti, ${h.uretim.slice(0, 10)}).
-- SIFRE YOK. Calistirmadan once yonetmeni durdurun (node botlar/durdur.ts). Gercek hesaplar (admin, kingces) ve tanri adli GM hesaplari bu listede YOK.
-- Calistirma (PowerShell): sqlcmd -S ".\\SQLEXPRESS" -d LILITH_MYKO -E -b -i araclar\\sunucu\\${dosya}
BEGIN TRAN;
DECLARE @karakter TABLE (ad varchar(21));
INSERT INTO @karakter VALUES ${k};
DECLARE @hesap TABLE (ad varchar(21));
INSERT INTO @hesap VALUES ${a};
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID IN (SELECT ad FROM @hesap)) BEGIN THROW 50001, 'Bot hesaplarindan biri cevrimici: once yonetmeni durdurun', 1; END

-- Otomatik klan uyeligi (CREATE_NEW_CHAR, KNIGHTS_AUTO) sayaci asagida duzeltilir
DELETE FROM DAILY_RANK WHERE StrUserID IN (SELECT ad FROM @karakter);
DELETE FROM GAME_MASTER_SETTINGS WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM QUEST_SKILLS_CLOSED_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_ACHIEVE_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_DAILY_OP WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_DAILY_QUEST WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM USER_GENIE_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_KNIGHTDATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_PERKS WHERE StrUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_QUEST_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_RETURN_DATA WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM USER_SAVED_MAGIC WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM USER_SEAL_EXP WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USERDATA_SKILLSHORTCUT WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM MAIL_BOX WHERE strRecipientID IN (SELECT ad FROM @karakter);
DELETE FROM USERDATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM ACCOUNT_CHAR WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM WAREHOUSE WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM VIP_WAREHOUSE WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM ACCOUNT_PREMIUM_DATA WHERE strAccountID IN (SELECT ad FROM @hesap); -- LogInServer girişte ACCOUNT_PREMIUM_V2 ile açar
DELETE FROM CHECK_ACCOUNT WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM TB_USER WHERE strAccountID IN (SELECT ad FROM @hesap);
UPDATE k SET Members = (SELECT COUNT(*) FROM USER_KNIGHTDATA d WHERE d.sClanID = k.IDNum) FROM KNIGHTS k;
COMMIT TRAN;
SELECT (SELECT COUNT(*) FROM TB_USER WHERE strAccountID IN (SELECT ad FROM @hesap)) AS kalanHesap, (SELECT COUNT(*) FROM USERDATA WHERE strUserID IN (SELECT ad FROM @karakter)) AS kalanKarakter,
       (SELECT COUNT(*) FROM ACCOUNT_PREMIUM_DATA WHERE strAccountID IN (SELECT ad FROM @hesap)) AS kalanPremium;
`;
}

function veritabaninaEkle(h: HesapDosyasi): void {
  // Şifreler yalnız bu geçici SQL'de (TEMP) bulunur; sqlCalistir dosyayı çalıştırınca siler.
  const satirlar = h.botlar.map((b) => `IF NOT EXISTS (SELECT 1 FROM TB_USER WHERE strAccountID = ${sqlMetin(b.hesap)}) INSERT INTO TB_USER (strAccountID, strPasswd) VALUES (${sqlMetin(b.hesap)}, ${sqlMetin(b.sifre)});
IF NOT EXISTS (SELECT 1 FROM CHECK_ACCOUNT WHERE strAccountID = ${sqlMetin(b.hesap)}) INSERT INTO CHECK_ACCOUNT (strAccountID) VALUES (${sqlMetin(b.hesap)});`).join('\n');
  const liste = h.botlar.map((b) => sqlMetin(b.hesap)).join(', ');
  const sonuc = sqlCalistir(`SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
${satirlar}
COMMIT TRAN;
SELECT (SELECT COUNT(*) FROM TB_USER WHERE strAccountID IN (${liste})), (SELECT COUNT(*) FROM CHECK_ACCOUNT WHERE strAccountID IN (${liste})), (SELECT COUNT(*) FROM TB_USER u WHERE u.strAccountID IN (${liste}) AND u.strPasswd = '');`);
  const [tbUser, check, bosSifre] = (sonuc.at(-1) ?? '').split('|').map(Number);
  console.log(`Veritabanı: TB_USER ${tbUser}/${h.botlar.length}, CHECK_ACCOUNT ${check}/${h.botlar.length}, boş şifre ${bosSifre}`);
  if (tbUser !== h.botlar.length || check !== h.botlar.length) throw new Error('Hesap satırları eksik eklendi');
}

const vardi = fs.existsSync(HESAP_DOSYASI);
const h: HesapDosyasi = vardi ? hesaplariOku() : { surum: 1, uretim: new Date().toISOString(), botlar: botUret(dagilimPlani(), []) };
const ekle = process.argv.includes('--ekle') && h.botlar.length === dagilimPlani().length;
if (ekle) h.botlar.push(...botUret(dagilimPlani(EK_SINIF_ADEDI), h.botlar));
const priest = process.argv.includes('--priest') && h.botlar.length === dagilimPlani().length + dagilimPlani(EK_SINIF_ADEDI).length;
if (priest) h.botlar.push(...botUret(priestPlani(), h.botlar));
if (!vardi || ekle || priest) { hesaplariYaz(h); console.log(`Yazıldı: ${HESAP_DOSYASI} (${h.botlar.length} bot; git dışı)`); }
else console.log(`Var olan hesap dosyası kullanılıyor: ${HESAP_DOSYASI}`);
if (!process.argv.includes('--dosya')) veritabaninaEkle(h);
function silmeYaz(dosya: string, botlar: BotHesabi[]): void {
  const yol = path.join(KOK, 'araclar', 'sunucu', dosya);
  fs.writeFileSync(yol, silmeBetigi({ ...h, botlar }, dosya), 'utf8');
  console.log(`Geri alma betiği (şifresiz): ${yol}`);
}
silmeYaz('botlar-hesap-sil.sql', h.botlar);
const ilk = dagilimPlani().length, ikinci = ilk + dagilimPlani(EK_SINIF_ADEDI).length;
if (h.botlar.length > ilk) silmeYaz('botlar-ek-hesap-sil.sql', h.botlar.slice(ilk, ikinci));
if (h.botlar.length > ikinci) silmeYaz('botlar-priest-hesap-sil.sql', h.botlar.slice(ikinci));
// sunucunun bot hesabı listesi (bot-partisi yaması; yalnız hesap adları): GameServer klasörüne kopyalanır
fs.writeFileSync(path.join(KOK, 'araclar', 'sunucu', 'KE_BOTLAR.txt'), h.botlar.map((b) => `${b.hesap}\r\n`).join(''), 'utf8');
const say = (f: (b: BotHesabi) => boolean) => h.botlar.filter(f).length;
console.log(`Dağılım: Karus ${say((b) => b.ulus === 1)}, El Morad ${say((b) => b.ulus === 2)}; ` +
  [1, 2].map((u) => [1, 2, 3, 4].map((m) => say((b) => b.ulus === u && b.meslek === m)).join('/')).join(' | ') + ' (W/R/M/P)');
console.log('Örnek adlar:', h.botlar.slice(0, 8).map((b) => b.karakter).join(', '), '…');
