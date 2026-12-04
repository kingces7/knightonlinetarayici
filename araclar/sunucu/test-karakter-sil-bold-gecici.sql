-- bold: client/scripts/genel2Olustur.mjs'nin geçici test karakterlerini siler. YALNIZ varuna/tangaroa hesaplarındaki, ana karakter dışındaki ve
-- testin kullandığı adlardaki karakterler (KoBoldG..., kısa ad denemeleri). Başka hesaba ve karaktere dokunmaz. Hesap oyundaysa iptal.
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID IN ('varuna','tangaroa')) THROW 50001, 'Test hesabi cevrimici, silme iptal', 1;
DECLARE @karakter TABLE (hesap varchar(21), ad varchar(21));
INSERT INTO @karakter
SELECT a.strAccountID, v.ad FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1),(a.strCharID2),(a.strCharID3),(a.strCharID4)) v(ad)
WHERE a.strAccountID IN ('varuna','tangaroa') AND v.ad IS NOT NULL AND v.ad <> a.strAccountID
  AND (v.ad LIKE 'KoBoldG%' OR v.ad IN ('Ko','KoB','KoBo','GMKoBoldG'));
DECLARE @klan TABLE (no int);
INSERT INTO @klan SELECT DISTINCT sClanID FROM USER_KNIGHTDATA WHERE strUserID IN (SELECT ad FROM @karakter);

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
UPDATE a SET
  strCharID1 = CASE WHEN a.strCharID1 IN (SELECT ad FROM @karakter k WHERE k.hesap = a.strAccountID) THEN NULL ELSE a.strCharID1 END,
  strCharID2 = CASE WHEN a.strCharID2 IN (SELECT ad FROM @karakter k WHERE k.hesap = a.strAccountID) THEN NULL ELSE a.strCharID2 END,
  strCharID3 = CASE WHEN a.strCharID3 IN (SELECT ad FROM @karakter k WHERE k.hesap = a.strAccountID) THEN NULL ELSE a.strCharID3 END,
  strCharID4 = CASE WHEN a.strCharID4 IN (SELECT ad FROM @karakter k WHERE k.hesap = a.strAccountID) THEN NULL ELSE a.strCharID4 END,
  bCharNum = a.bCharNum - (SELECT COUNT(*) FROM @karakter k WHERE k.hesap = a.strAccountID)
FROM ACCOUNT_CHAR a WHERE a.strAccountID IN (SELECT hesap FROM @karakter);
-- Yeni karakter klana otomatik katılabiliyor (+1): yalnız o klanların üye sayısı gerçek sayıya eşitlenir
UPDATE k SET Members = (SELECT COUNT(*) FROM USER_KNIGHTDATA d WHERE d.sClanID = k.IDNum) FROM KNIGHTS k WHERE k.IDNum IN (SELECT no FROM @klan);
SELECT 'silinen', COUNT(*) FROM @karakter;
COMMIT TRAN;
