SET NOCOUNT ON;
SET XACT_ABORT ON;
-- Kullanici karari (2026-11-28): canli testte ilerleyen 5 bot karakteri SIFIRDAN baslasin.
-- Bu betik YALNIZ su 5 karakterin satirlarini (ve hesaplarinin ACCOUNT_CHAR satirini) yedekleyip siler; hesaplar (TB_USER, CHECK_ACCOUNT, ACCOUNT_PREMIUM_DATA)
-- ve bos depolar (WAREHOUSE/VIP_WAREHOUSE) kalir. Ardindan karakterler protokolle yeniden olusturulur: node botlar/karakter-olustur.ts (PowerShell'den).
-- Yedek: <TABLO>_YEDEK_20261128 (yalniz bu 5 karakterin satirlari). SIFRE YOK.
-- Geri alma: INSERT INTO <TABLO> SELECT * FROM <TABLO>_YEDEK_20261128 (once yeniden olusturulan karakterler silinmeli).
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID IN ('sessizegemen98','furkan1991','selimm1988','cem33','thalorgorn1980'))
  THROW 50001, 'Bu bot hesaplarindan biri cevrimici: once yonetmeni durdurun (node botlar/durdur.ts)', 1;

CREATE TABLE #k (ad varchar(21) COLLATE DATABASE_DEFAULT PRIMARY KEY);
INSERT INTO #k VALUES ('SessizEgemen'), ('Furkan'), ('Selimm'), ('Cem06'), ('Thalorgorn');
CREATE TABLE #h (ad varchar(21) COLLATE DATABASE_DEFAULT PRIMARY KEY);
INSERT INTO #h VALUES ('sessizegemen98'), ('furkan1991'), ('selimm1988'), ('cem33'), ('thalorgorn1980');

-- tablo, sutun, tur (k = karakter adi, h = hesap adi)
CREATE TABLE #t (tablo sysname, sutun sysname, tur char(1));
INSERT INTO #t VALUES
 ('DAILY_RANK','StrUserID','k'), ('USER_PERKS','strUserID','k'), ('QUEST_SKILLS_CLOSED_DATA','strUserID','k'), ('USER_ACHIEVE_DATA','strUserID','k'),
 ('USER_GENIE_DATA','strUserID','k'), ('USER_KNIGHTDATA','strUserID','k'), ('USER_QUEST_DATA','strUserID','k'), ('USER_RETURN_DATA','strCharID','k'),
 ('USER_SAVED_MAGIC','strCharID','k'), ('USER_SEAL_EXP','strUserID','k'), ('USERDATA_SKILLSHORTCUT','strCharID','k'), ('MAIL_BOX','strRecipientID','k'),
 ('USERDATA','strUserID','k'), ('ACCOUNT_CHAR','strAccountID','h');

BEGIN TRAN;
DECLARE @tablo sysname, @sutun sysname, @tur char(1), @s nvarchar(max), @liste nvarchar(10);
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT tablo, sutun, tur FROM #t;
OPEN c; FETCH NEXT FROM c INTO @tablo, @sutun, @tur;
WHILE @@FETCH_STATUS = 0
BEGIN
  SET @liste = CASE @tur WHEN 'k' THEN N'#k' ELSE N'#h' END;
  SET @s = N'WHERE RTRIM(' + QUOTENAME(@sutun) + N') COLLATE DATABASE_DEFAULT IN (SELECT ad FROM ' + @liste + N')';
  IF OBJECT_ID(@tablo + N'_YEDEK_20261128') IS NULL
    EXEC (N'SELECT * INTO ' + @tablo + N'_YEDEK_20261128 FROM ' + @tablo + N' ' + @s);
  ELSE
    EXEC (N'INSERT INTO ' + @tablo + N'_YEDEK_20261128 SELECT * FROM ' + @tablo + N' ' + @s);
  EXEC (N'DELETE FROM ' + @tablo + N' ' + @s);
  FETCH NEXT FROM c INTO @tablo, @sutun, @tur;
END
CLOSE c; DEALLOCATE c;
-- otomatik klan uye sayisi gercek uye sayisina esitlenir
UPDATE k SET Members = (SELECT COUNT(*) FROM USER_KNIGHTDATA d WHERE d.sClanID = k.IDNum) FROM KNIGHTS k;
COMMIT TRAN;

SELECT (SELECT COUNT(*) FROM USERDATA WHERE strUserID IN (SELECT ad FROM #k)) AS kalanKarakter,
       (SELECT COUNT(*) FROM USERDATA_YEDEK_20261128) AS yedekUserdata,
       (SELECT COUNT(*) FROM TB_USER WHERE strAccountID IN (SELECT ad FROM #h)) AS hesapDuruyor;
