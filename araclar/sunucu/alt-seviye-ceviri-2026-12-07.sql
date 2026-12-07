-- ELDEKI ESYALARIN CEVRILMESI (kullanici istegi 2026-12-07): low +0..+5 -> +6, middle +0..+2 -> +3, high +0 -> +1.
-- HENUZ UYGULANMADI. Sirasi: (1) botlar durur, (2) GameServer + LogInServer durur, (3) ke-alt-seviye-2026-12-07.sql, (4) bu dosya, (5) sunucu baslar.
-- Kapsam: USERDATA (canta + uzeri), WAREHOUSE, VIP_WAREHOUSE, KNIGHTS klan deposu, TRASH_ITEMLIST (geri satin alma), BOT_MERCHANT_DATA (sahte pazarlar).
--   Butun karakterler (kullanicininkiler ve botlar dahil: kullanici onayi mudur araciligiyla). USER_BOTS (sunucunun kendi gorsel botlari) kapsam disi.
-- Esya numarasi ve dayanikliligi (yeni esyanin azamisi) degisir; adet, seri numarasi ve sure aynen kalir.
-- Yeniden calistirmak zararsizdir (cevrilmis esya eslemede yoktur); yedek tablolari ilk calistirmadaki hali korur.
-- Geri alma: en alttaki bolum (sunucu kapaliyken).
SET NOCOUNT ON;
IF EXISTS (SELECT 1 FROM sys.dm_exec_sessions WHERE database_id = DB_ID() AND is_user_process = 1 AND program_name = '')
  THROW 50001, 'GameServer/LogInServer hala bagli: once sunuculari durdurun', 1;
IF OBJECT_ID('KE_ALT_SEVIYE') IS NULL THROW 50002, 'once ke-alt-seviye-2026-12-07.sql calistirilmali', 1;
BACKUP DATABASE LILITH_MYKO TO DISK = N'LILITH_MYKO_alt-seviye-oncesi-20261207.bak' WITH INIT, COPY_ONLY;
GO
SET NOCOUNT ON; SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM sys.dm_exec_sessions WHERE database_id = DB_ID() AND is_user_process = 1 AND program_name = '')
  THROW 50001, 'GameServer/LogInServer hala bagli: once sunuculari durdurun', 1;
BEGIN TRANSACTION;

IF OBJECT_ID('USERDATA_ALTSEV_YEDEK_20261207') IS NULL SELECT strUserID, strItem INTO USERDATA_ALTSEV_YEDEK_20261207 FROM USERDATA;
IF OBJECT_ID('WAREHOUSE_ALTSEV_YEDEK_20261207') IS NULL SELECT strAccountID, WarehouseData INTO WAREHOUSE_ALTSEV_YEDEK_20261207 FROM WAREHOUSE;
IF OBJECT_ID('VIP_WAREHOUSE_ALTSEV_YEDEK_20261207') IS NULL SELECT strAccountID, VIPWarehouseData INTO VIP_WAREHOUSE_ALTSEV_YEDEK_20261207 FROM VIP_WAREHOUSE;
IF OBJECT_ID('KNIGHTS_ALTSEV_YEDEK_20261207') IS NULL SELECT IDNum, WarehouseData INTO KNIGHTS_ALTSEV_YEDEK_20261207 FROM KNIGHTS;
IF OBJECT_ID('TRASH_ITEMLIST_ALTSEV_YEDEK_20261207') IS NULL SELECT * INTO TRASH_ITEMLIST_ALTSEV_YEDEK_20261207 FROM TRASH_ITEMLIST;
IF OBJECT_ID('BOT_MERCHANT_DATA_ALTSEV_YEDEK_20261207') IS NULL SELECT * INTO BOT_MERCHANT_DATA_ALTSEV_YEDEK_20261207 FROM BOT_MERCHANT_DATA;

-- esleme: yeni numara ve dayaniklilik, ikili blobdaki little-endian bayt sirasiyla
SELECT m.eski, m.yeni, CAST(i.Duration AS int) AS dayanim,
  CAST(SUBSTRING(CAST(m.yeni AS binary(4)), 4, 1) + SUBSTRING(CAST(m.yeni AS binary(4)), 3, 1) + SUBSTRING(CAST(m.yeni AS binary(4)), 2, 1) + SUBSTRING(CAST(m.yeni AS binary(4)), 1, 1)
     + SUBSTRING(CAST(CAST(i.Duration AS int) AS binary(4)), 4, 1) + SUBSTRING(CAST(CAST(i.Duration AS int) AS binary(4)), 3, 1) AS binary(6)) AS bayt
INTO #m FROM KE_ALT_SEVIYE m JOIN ITEM i ON i.Num = m.yeni;
CREATE UNIQUE CLUSTERED INDEX ix_m ON #m (eski);

-- her yuva 8 bayt: no (4), dayaniklilik (2), adet (2). (STUFF ikili sutunda varchar dondurdugu icin SUBSTRING ile birlestirilir.)
DECLARE @k int = 0, @n int = 0;
WHILE @k < 300
BEGIN
  UPDATE t SET strItem = SUBSTRING(t.strItem, 1, @k * 8) + m.bayt + SUBSTRING(t.strItem, @k * 8 + 7, 8000) FROM USERDATA t
    JOIN #m m ON m.eski = CAST(SUBSTRING(t.strItem, @k*8+4, 1) + SUBSTRING(t.strItem, @k*8+3, 1) + SUBSTRING(t.strItem, @k*8+2, 1) + SUBSTRING(t.strItem, @k*8+1, 1) AS int)
    WHERE DATALENGTH(t.strItem) >= (@k + 1) * 8;
  SET @n += @@ROWCOUNT;
  UPDATE t SET WarehouseData = SUBSTRING(t.WarehouseData, 1, @k * 8) + m.bayt + SUBSTRING(t.WarehouseData, @k * 8 + 7, 8000) FROM WAREHOUSE t
    JOIN #m m ON m.eski = CAST(SUBSTRING(t.WarehouseData, @k*8+4, 1) + SUBSTRING(t.WarehouseData, @k*8+3, 1) + SUBSTRING(t.WarehouseData, @k*8+2, 1) + SUBSTRING(t.WarehouseData, @k*8+1, 1) AS int)
    WHERE DATALENGTH(t.WarehouseData) >= (@k + 1) * 8;
  SET @n += @@ROWCOUNT;
  UPDATE t SET VIPWarehouseData = SUBSTRING(t.VIPWarehouseData, 1, @k * 8) + m.bayt + SUBSTRING(t.VIPWarehouseData, @k * 8 + 7, 8000) FROM VIP_WAREHOUSE t
    JOIN #m m ON m.eski = CAST(SUBSTRING(t.VIPWarehouseData, @k*8+4, 1) + SUBSTRING(t.VIPWarehouseData, @k*8+3, 1) + SUBSTRING(t.VIPWarehouseData, @k*8+2, 1) + SUBSTRING(t.VIPWarehouseData, @k*8+1, 1) AS int)
    WHERE DATALENGTH(t.VIPWarehouseData) >= (@k + 1) * 8;
  SET @n += @@ROWCOUNT;
  UPDATE t SET WarehouseData = SUBSTRING(t.WarehouseData, 1, @k * 8) + m.bayt + SUBSTRING(t.WarehouseData, @k * 8 + 7, 8000) FROM KNIGHTS t
    JOIN #m m ON m.eski = CAST(SUBSTRING(t.WarehouseData, @k*8+4, 1) + SUBSTRING(t.WarehouseData, @k*8+3, 1) + SUBSTRING(t.WarehouseData, @k*8+2, 1) + SUBSTRING(t.WarehouseData, @k*8+1, 1) AS int)
    WHERE DATALENGTH(t.WarehouseData) >= (@k + 1) * 8;
  SET @n += @@ROWCOUNT;
  SET @k += 1;
END;
SELECT @n AS cevrilen_yuva;

UPDATE t SET itemid = m.yeni, duration = m.dayanim FROM TRASH_ITEMLIST t JOIN #m m ON m.eski = t.itemid;
SELECT @@ROWCOUNT AS geri_alim_listesi;

DECLARE @i int = 1, @s nvarchar(400), @b int = 0;
WHILE @i <= 12
BEGIN
  SET @s = N'UPDATE t SET nNum' + CAST(@i AS nvarchar(2)) + N' = m.yeni, sDuration' + CAST(@i AS nvarchar(2)) + N' = m.dayanim FROM BOT_MERCHANT_DATA t JOIN #m m ON m.eski = t.nNum' + CAST(@i AS nvarchar(2)) + N'; SET @r = @@ROWCOUNT;';
  DECLARE @r int; EXEC sp_executesql @s, N'@r int OUTPUT', @r OUTPUT; SET @b += @r; SET @i += 1;
END;
SELECT @b AS sahte_pazar_yuvasi;

COMMIT;

/* GERI ALMA (sunucu kapaliyken):
BEGIN TRAN;
UPDATE t SET strItem = y.strItem FROM USERDATA t JOIN USERDATA_ALTSEV_YEDEK_20261207 y ON y.strUserID = t.strUserID;
UPDATE t SET WarehouseData = y.WarehouseData FROM WAREHOUSE t JOIN WAREHOUSE_ALTSEV_YEDEK_20261207 y ON y.strAccountID = t.strAccountID;
UPDATE t SET VIPWarehouseData = y.VIPWarehouseData FROM VIP_WAREHOUSE t JOIN VIP_WAREHOUSE_ALTSEV_YEDEK_20261207 y ON y.strAccountID = t.strAccountID;
UPDATE t SET WarehouseData = y.WarehouseData FROM KNIGHTS t JOIN KNIGHTS_ALTSEV_YEDEK_20261207 y ON y.IDNum = t.IDNum;
-- TRASH_ITEMLIST ve BOT_MERCHANT_DATA: ayni adli _ALTSEV_YEDEK tablolarindan
COMMIT;
Not: geri alma, ceviriden SONRA oynanmis karakterlerin envanterini o anki halinden eskiye dondurur.
*/
