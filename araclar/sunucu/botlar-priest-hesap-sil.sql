SET NOCOUNT ON;
SET XACT_ABORT ON;
-- Yasayan botlar Asama 1: 20 bot hesabini ve karakterini siler (botlar/hesap-uret.ts uretti, 2026-11-27).
-- SIFRE YOK. Calistirmadan once yonetmeni durdurun (node botlar/durdur.ts). Gercek hesaplar (admin, kingces) ve tanri adli GM hesaplari bu listede YOK.
-- Calistirma (PowerShell): sqlcmd -S ".\SQLEXPRESS" -d LILITH_MYKO -E -b -i araclar\sunucu\botlar-priest-hesap-sil.sql
BEGIN TRAN;
DECLARE @karakter TABLE (ad varchar(21));
INSERT INTO @karakter VALUES ('Burak'), ('Asena1999'), ('xEymenx'), ('NightAngel'), ('AkYildiz'), ('DeliToprak'), ('Emre'), ('Duru63'), ('xSelimx'), ('Derya63'), ('SilentKerem'), ('Elif01'), ('Ithzul'), ('DogaTR'), ('Cemm'), ('GecePars'), ('GokMert'), ('AsilEsra'), ('Taner35'), ('Zeynep1993');
DECLARE @hesap TABLE (ad varchar(21));
INSERT INTO @hesap VALUES ('burak26'), ('asena1983'), ('xeymenx2006'), ('nightangel2001'), ('akyildiz42'), ('delitoprak92'), ('emre36'), ('myduru12'), ('xselimx2000'), ('derya85'), ('silentkerem1982'), ('elif87'), ('theithzul81'), ('dogatr93'), ('cemm1992'), ('gecepars1980'), ('gokmert73'), ('asilesra1998'), ('thetaner1996'), ('zeynep50');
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
