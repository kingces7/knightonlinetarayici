-- ross: Karus arayüz denemesi için açılan geçici karakteri siler. YALNIZ ptah hesabındaki, adı tam 'RossKaTest' olan karakter.
-- Başka hesaba ve karaktere dokunmaz; hesap oyundaysa iptal.
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID = 'ptah') THROW 50001, 'ptah cevrimici, silme iptal', 1;
DECLARE @karakter TABLE (ad varchar(21));
INSERT INTO @karakter
SELECT v.ad FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1),(a.strCharID2),(a.strCharID3),(a.strCharID4)) v(ad)
WHERE a.strAccountID = 'ptah' AND v.ad = 'RossKaTest';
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
UPDATE ACCOUNT_CHAR SET
  strCharID1 = CASE WHEN strCharID1 IN (SELECT ad FROM @karakter) THEN NULL ELSE strCharID1 END,
  strCharID2 = CASE WHEN strCharID2 IN (SELECT ad FROM @karakter) THEN NULL ELSE strCharID2 END,
  strCharID3 = CASE WHEN strCharID3 IN (SELECT ad FROM @karakter) THEN NULL ELSE strCharID3 END,
  strCharID4 = CASE WHEN strCharID4 IN (SELECT ad FROM @karakter) THEN NULL ELSE strCharID4 END,
  bCharNum = bCharNum - (SELECT COUNT(*) FROM @karakter)
WHERE strAccountID = 'ptah';
-- Yeni karakter ulus klanına otomatik katılıyor: yalnız o klanın üye sayısı gerçek sayıya eşitlenir
UPDATE k SET Members = (SELECT COUNT(*) FROM USER_KNIGHTDATA d WHERE d.sClanID = k.IDNum) FROM KNIGHTS k WHERE k.IDNum IN (SELECT no FROM @klan);
SELECT 'silinen', COUNT(*) FROM @karakter;
COMMIT TRAN;
