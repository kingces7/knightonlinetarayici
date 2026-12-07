-- ke-1098-temizlik-2026-12-07.sql'i geri alir. SUNUCULAR VE BOTLAR KAPALIYKEN calistirilir.
-- Ganimet/takas/tarif tablolari yedekteki haline doner (temizlikten SONRA editorle yapilan degisiklikler de geri gider).
-- Karakter ve bankalarda yalniz esya alani geri yazilir: temizlikten sonra oynandiysa o karakterin envanteri o anki halinden eskiye doner.
SET NOCOUNT ON; SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM sys.dm_exec_sessions WHERE database_id = DB_ID() AND is_user_process = 1 AND program_name = '')
  THROW 50002, 'GameServer/LogInServer hala bagli: once sunuculari durdurun', 1;
IF OBJECT_ID('USERDATA_KE1098_YEDEK') IS NULL THROW 50003, 'yedek tablo yok: temizlik calismamis', 1;
BEGIN TRANSACTION;
DECLARE @t sysname, @q nvarchar(max), @kol nvarchar(max), @kimlik bit;
DECLARE y CURSOR LOCAL FAST_FORWARD FOR SELECT LEFT(name, LEN(name) - LEN('_KE1098_YEDEK')) FROM sys.tables
  WHERE name LIKE '%[_]KE1098[_]YEDEK' AND name NOT IN ('USERDATA_KE1098_YEDEK', 'WAREHOUSE_KE1098_YEDEK', 'VIP_WAREHOUSE_KE1098_YEDEK', 'KNIGHTS_KE1098_YEDEK');
-- Her tablo bosaltilip yedekten doldurulur: temizlik sonrasi eklenen satirlar (ZONE_KILL_REWARD yer tutucusu dahil) da gider.
OPEN y; FETCH NEXT FROM y INTO @t;
WHILE @@FETCH_STATUS = 0 BEGIN
  SET @kol = STUFF((SELECT ',' + QUOTENAME(name) FROM sys.columns WHERE object_id = OBJECT_ID(@t) AND is_computed = 0 ORDER BY column_id FOR XML PATH('')), 1, 1, '');
  SET @kimlik = CASE WHEN EXISTS (SELECT 1 FROM sys.identity_columns WHERE object_id = OBJECT_ID(@t)) THEN 1 ELSE 0 END;
  SET @q = N'DELETE ' + QUOTENAME(@t) + N';'
    + CASE WHEN @kimlik = 1 THEN N'SET IDENTITY_INSERT ' + QUOTENAME(@t) + N' ON;' ELSE N'' END
    + N'INSERT ' + QUOTENAME(@t) + N' (' + @kol + N') SELECT ' + @kol + N' FROM ' + QUOTENAME(@t + '_KE1098_YEDEK') + N';'
    + CASE WHEN @kimlik = 1 THEN N'SET IDENTITY_INSERT ' + QUOTENAME(@t) + N' OFF;' ELSE N'' END;
  EXEC (@q);
  FETCH NEXT FROM y INTO @t;
END
CLOSE y; DEALLOCATE y;
-- kullanicinin hesaplarina temizlik dokunmadi: geri alma da dokunmaz (sonradan oynadiklari ezilmez)
CREATE TABLE #h (ad varchar(21) COLLATE DATABASE_DEFAULT NOT NULL);
INSERT #h VALUES ('admin'), ('admin2'), ('batu'), ('batu2');
CREATE TABLE #c (ad varchar(21) COLLATE DATABASE_DEFAULT NOT NULL);
INSERT #c SELECT v.c FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1), (a.strCharID2), (a.strCharID3), (a.strCharID4)) v(c)
  WHERE a.strAccountID IN (SELECT ad FROM #h) AND ISNULL(v.c, '') <> '';
UPDATE t SET strItem = y.strItem FROM USERDATA t JOIN USERDATA_KE1098_YEDEK y ON y.strUserID = t.strUserID
  WHERE t.strUserID NOT IN (SELECT ad FROM #c);
UPDATE t SET WarehouseData = y.WarehouseData FROM WAREHOUSE t JOIN WAREHOUSE_KE1098_YEDEK y ON y.strAccountID = t.strAccountID
  WHERE t.strAccountID NOT IN (SELECT ad FROM #h);
UPDATE t SET VIPWarehouseData = y.VIPWarehouseData FROM VIP_WAREHOUSE t JOIN VIP_WAREHOUSE_KE1098_YEDEK y ON y.strAccountID = t.strAccountID
  WHERE t.strAccountID NOT IN (SELECT ad FROM #h);
UPDATE t SET WarehouseData = y.WarehouseData FROM KNIGHTS t JOIN KNIGHTS_KE1098_YEDEK y ON y.IDNum = t.IDNum
  WHERE t.IDNum NOT IN (SELECT ISNULL(Knights, 0) FROM USERDATA WHERE strUserID IN (SELECT ad FROM #c));
COMMIT;
SELECT 'geri alindi' AS sonuc;
