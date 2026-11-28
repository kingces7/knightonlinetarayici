SET NOCOUNT ON;
SET XACT_ABORT ON;
-- bugger iksir testi (2026-11-28): test hesabı ptah'ın ana karakteri "ptah" (Karus Mage) — iksir miktarlarını sınıra takılmadan ölçmek için
-- seviye 60, can 50, mana 50 ve çantaya HP/MP iksirleri (10'ar) konur. Yalnız bu karakter; çevrimdışıyken çalıştırılır. Yedek: USERDATA_YEDEK_PTAH_20261128.
-- strItem: yuva başına 8 bayt = u32 eşya no, u16 dayanıklılık, u16 adet (çanta yuvaları 14–41).
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strCharID = 'ptah') THROW 50001, 'ptah cevrimici', 1;
IF OBJECT_ID('USERDATA_YEDEK_PTAH_20261128') IS NULL SELECT * INTO USERDATA_YEDEK_PTAH_20261128 FROM USERDATA WHERE strUserID = 'ptah';
DECLARE @b binary(600) = (SELECT strItem FROM USERDATA WHERE strUserID = 'ptah');
DECLARE @iksir TABLE (yuva int, no int);
INSERT INTO @iksir VALUES (14,389010000),(15,389011000),(16,389012000),(17,389013000),(18,389014000),(19,389015000),
                          (20,389016000),(21,389017000),(22,389018000),(23,389019000),(24,389020000);
DECLARE @yuva int, @no int, @kayit binary(8);
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT yuva, no FROM @iksir;
OPEN c; FETCH NEXT FROM c INTO @yuva, @no;
WHILE @@FETCH_STATUS = 0
BEGIN
  -- küçük uçlu (little-endian) yazım
  SET @kayit = CAST(REVERSE(CAST(@no AS binary(4))) AS binary(4)) + CAST(REVERSE(CAST(CAST(1 AS smallint) AS binary(2))) AS binary(2)) + CAST(REVERSE(CAST(CAST(10 AS smallint) AS binary(2))) AS binary(2));
  SET @b = CAST(SUBSTRING(@b, 1, @yuva * 8) + @kayit + SUBSTRING(@b, @yuva * 8 + 9, 600) AS binary(600));
  FETCH NEXT FROM c INTO @yuva, @no;
END
CLOSE c; DEALLOCATE c;
UPDATE USERDATA SET [Level] = 60, Exp = 0, HP = 50, MP = 50, strItem = @b WHERE strUserID = 'ptah';
SELECT RTRIM(strUserID), [Level], HP, MP, CONVERT(varchar(60), SUBSTRING(strItem, 14 * 8 + 1, 24), 1) AS ilk3yuva FROM USERDATA WHERE strUserID = 'ptah';
