-- Klasik esyalar temizligi: oyunda 1298 listesi kalir (kullanici karari 2026-12-07; fast). SUNUCULAR VE BOTLAR KAPALIYKEN calistirilir.
-- Once ke-1098-listeler-2026-12-07.sql. Geri alma: ke-1098-geri-al-2026-12-07.sql. ITEM tablosuna dokunulmaz.
-- Kaynaklardan cikan: KE_1098 ve KE_IZINLI disindaki butun numaralar (Power Up Store ekipmani dahil).
-- Oyuncunun elinden alinan: ayni kume EKSI KE_PUS_EKIPMAN. admin, admin2, batu, batu2 hesaplarinin karakter, banka ve klan bankalarina DOKUNULMAZ.
-- Dokunulmayanlar: GM Market (999000), PUS_ITEMS, gorev betikleri.
-- Yeniden calistirmak zararsizdir; yedek tablolari (<TABLO>_KE1098_YEDEK) ilk calistirmadaki hali korur.
-- Tek parca (GO yok): bir koruma ya da yedek hata verirse gerisi calismaz.
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('KE_1098') IS NULL OR OBJECT_ID('KE_IZINLI') IS NULL OR OBJECT_ID('KE_PUS_EKIPMAN') IS NULL THROW 50001, 'once ke-1098-listeler-2026-12-07.sql calistirilmali', 1;
IF EXISTS (SELECT 1 FROM sys.dm_exec_sessions WHERE database_id = DB_ID() AND is_user_process = 1 AND program_name = '')
  THROW 50002, 'GameServer/LogInServer hala bagli: once sunuculari durdurun', 1;
IF DB_NAME() = 'LILITH_MYKO' AND OBJECT_ID('USERDATA_KE1098_YEDEK') IS NULL
BEGIN
  BACKUP DATABASE LILITH_MYKO TO DISK = N'LILITH_MYKO_1098-oncesi-20261207.bak' WITH INIT, COPY_ONLY;
  IF @@ERROR <> 0 THROW 50004, 'yedek alinamadi', 1;
END

-- #k: kaynaklardan cikacaklar. #g: oyuncudan da alinacaklar.
CREATE TABLE #k (n int NOT NULL PRIMARY KEY);
INSERT #k SELECT Num FROM ITEM WHERE Num IS NOT NULL AND Num NOT IN (SELECT nNum FROM KE_1098) AND Num NOT IN (SELECT nNum FROM KE_IZINLI);
IF OBJECT_ID('ITEM_EDITOR_YENI') IS NOT NULL DELETE #k WHERE n IN (SELECT Num FROM ITEM_EDITOR_YENI);
-- Yeniceri PUS'a girmez (kullanici karari 2026-12-07); liste tablosu canliya onlarla kurulduysa burada cikar.
DELETE KE_PUS_EKIPMAN WHERE nNum IN (518001636, 518001637, 518001638, 518001639, 518003636, 518003637, 518003638, 518003639);
CREATE TABLE #g (n int NOT NULL PRIMARY KEY);
INSERT #g SELECT n FROM #k WHERE n NOT IN (SELECT nNum FROM KE_PUS_EKIPMAN);

-- kullanicinin hesaplari ve karakterleri
CREATE TABLE #h (ad varchar(21) COLLATE DATABASE_DEFAULT NOT NULL);
INSERT #h VALUES ('admin'), ('admin2'), ('batu'), ('batu2');
CREATE TABLE #c (ad varchar(21) COLLATE DATABASE_DEFAULT NOT NULL);
INSERT #c SELECT v.c FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1), (a.strCharID2), (a.strCharID3), (a.strCharID4)) v(c)
  WHERE a.strAccountID IN (SELECT ad FROM #h) AND ISNULL(v.c, '') <> '';

DECLARE @s TABLE (sira int IDENTITY, islem sysname, adet int);
DECLARE @t sysname, @c sysname, @q nvarchar(max), @n int;

BEGIN TRANSACTION;

-- yedekler
DECLARE y CURSOR LOCAL FAST_FORWARD FOR SELECT name FROM sys.tables WHERE name IN ('K_MONSTER_ITEM','MAKE_ITEM_GROUP','MAKE_ITEM_GROUP_RANDOM','ZAR_DUSUSU','ITEM_SELLTABLE',
  'ITEM_EXCHANGE','ITEM_EXCHANGE_EXP','ITEM_GIVE_EXCHANGE','ITEM_SPECIAL_SEWING','ITEM_SMASH','MINING_FISHING_ITEM','ZONE_KILL_REWARD','LEVEL_REWARDS',
  'EVENT_CHAOS_REWARDS','ZONE_ONLINE_REWARD','DEGISIM_LISTESI','NEW_UPGRADE','BOT_MERCHANT_DATA','TRASH_ITEMLIST');
OPEN y; FETCH NEXT FROM y INTO @t;
WHILE @@FETCH_STATUS = 0 BEGIN
  IF OBJECT_ID(@t + '_KE1098_YEDEK') IS NULL BEGIN SET @q = N'SELECT * INTO ' + QUOTENAME(@t + '_KE1098_YEDEK') + N' FROM ' + QUOTENAME(@t); EXEC (@q); END
  FETCH NEXT FROM y INTO @t;
END
CLOSE y; DEALLOCATE y;
IF OBJECT_ID('USERDATA_KE1098_YEDEK') IS NULL SELECT strUserID, strItem INTO USERDATA_KE1098_YEDEK FROM USERDATA;
IF OBJECT_ID('WAREHOUSE_KE1098_YEDEK') IS NULL SELECT strAccountID, WarehouseData INTO WAREHOUSE_KE1098_YEDEK FROM WAREHOUSE;
IF OBJECT_ID('VIP_WAREHOUSE_KE1098_YEDEK') IS NULL SELECT strAccountID, VIPWarehouseData INTO VIP_WAREHOUSE_KE1098_YEDEK FROM VIP_WAREHOUSE;
IF OBJECT_ID('KNIGHTS_KE1098_YEDEK') IS NULL SELECT IDNum, WarehouseData INTO KNIGHTS_KE1098_YEDEK FROM KNIGHTS;

-- canavar dususu: esya yuvasi ve yuzdesi birlikte bosalir (grup numaralari ITEM'de olmadigi icin etkilenmez)
DECLARE @j int = 1, @iki char(2); SET @n = 0;
WHILE @j <= 12 BEGIN
  SET @iki = RIGHT('0' + CAST(@j AS varchar(2)), 2);
  SET @q = N'UPDATE K_MONSTER_ITEM SET iItem' + @iki + N' = 0, sPersent' + @iki + N' = 0 WHERE iItem' + @iki + N' IN (SELECT n FROM #k); SET @r = @@ROWCOUNT';
  DECLARE @r int; EXEC sp_executesql @q, N'@r int OUTPUT', @r OUTPUT; SET @n += @r; SET @j += 1;
END
INSERT @s VALUES ('K_MONSTER_ITEM yuva', @n);

-- tek sutunluk yuvalar: sifirlanir (sunucu 0 yuvayi atlar)
DECLARE s CURSOR LOCAL FAST_FORWARD FOR SELECT h.t, c.name FROM (VALUES ('MAKE_ITEM_GROUP', 'iItem[_][0-9]%'), ('ZAR_DUSUSU', 'iEsya[0-9]%'),
  ('ITEM_SELLTABLE', 'Item[0-9]%'), ('LEVEL_REWARDS', 'itemid[0-9]%'), ('EVENT_CHAOS_REWARDS', 'itemid[0-9]%'), ('ZONE_ONLINE_REWARD', 'itemid'), ('ZONE_ONLINE_REWARD', 'pre[_]itemid')) h(t, desen)
  JOIN sys.columns c ON c.object_id = OBJECT_ID(h.t) AND c.name LIKE h.desen;
DECLARE @z TABLE (t sysname, adet int);
OPEN s; FETCH NEXT FROM s INTO @t, @c;
WHILE @@FETCH_STATUS = 0 BEGIN
  SET @q = N'UPDATE ' + QUOTENAME(@t) + N' SET ' + QUOTENAME(@c) + N' = 0 WHERE ' + QUOTENAME(@c) + N' IN (SELECT n FROM #k)'
         + CASE WHEN @t = 'ITEM_SELLTABLE' THEN N' AND ISNULL(iSellingGroup, 0) <> 999000' ELSE N'' END + N'; SET @r = @@ROWCOUNT';
  EXEC sp_executesql @q, N'@r int OUTPUT', @r OUTPUT; INSERT @z VALUES (@t, @r);
  FETCH NEXT FROM s INTO @t, @c;
END
CLOSE s; DEALLOCATE s;
INSERT @s SELECT t + ' yuva', SUM(adet) FROM @z GROUP BY t;

DELETE MAKE_ITEM_GROUP_RANDOM WHERE ItemID IN (SELECT n FROM #k); INSERT @s VALUES ('MAKE_ITEM_GROUP_RANDOM satir silindi', @@ROWCOUNT);

-- takas ve kutular (ITEM_EXCHANGE). Satir satir islenir: ayni nIndex iki ayri satirda gecebiliyor (6854).
-- 1) hic odulu kalmayan satir silinir (sunucu takasi reddeder, istenen esya tuketilmez); secmeli odulu kalan satir durur
DELETE x FROM ITEM_EXCHANGE x
WHERE EXISTS (SELECT 1 FROM (VALUES (x.nExchangeItemNum1), (x.nExchangeItemNum2), (x.nExchangeItemNum3), (x.nExchangeItemNum4), (x.nExchangeItemNum5)) w(num) JOIN #k k ON k.n = w.num)
  AND NOT EXISTS (SELECT 1 FROM (VALUES (x.nExchangeItemNum1), (x.nExchangeItemNum2), (x.nExchangeItemNum3), (x.nExchangeItemNum4), (x.nExchangeItemNum5)) w(num) WHERE ISNULL(w.num, 0) <> 0 AND w.num NOT IN (SELECT n FROM #k))
  AND NOT EXISTS (SELECT 1 FROM ITEM_EXCHANGE_EXP e CROSS APPLY (VALUES (e.nExchangeItemNum1), (e.nExchangeItemNum2), (e.nExchangeItemNum3), (e.nExchangeItemNum4), (e.nExchangeItemNum5)) w(num)
    WHERE e.nIndex = x.nIndex AND ISNULL(w.num, 0) <> 0 AND w.num NOT IN (SELECT n FROM #k));
INSERT @s VALUES ('ITEM_EXCHANGE satir silindi', @@ROWCOUNT);
-- 2) rastgele kutu (101): kalan odul one alinir (sunucu artan sansi 1. yuvaya verir; 1. yuva bos kalirsa oyuncu kutuyu bosa kaybeder), agirliklar orantili buyur
UPDATE x SET
  nExchangeItemNum1 = ISNULL(d.n1, 0), nExchangeItemCount1 = ISNULL(d.c1, 0), nExchangeItemTime1 = ISNULL(d.t1, 0),
  nExchangeItemNum2 = ISNULL(d.n2, 0), nExchangeItemCount2 = ISNULL(d.c2, 0), nExchangeItemTime2 = ISNULL(d.t2, 0),
  nExchangeItemNum3 = ISNULL(d.n3, 0), nExchangeItemCount3 = ISNULL(d.c3, 0), nExchangeItemTime3 = ISNULL(d.t3, 0),
  nExchangeItemNum4 = ISNULL(d.n4, 0), nExchangeItemCount4 = ISNULL(d.c4, 0), nExchangeItemTime4 = ISNULL(d.t4, 0),
  nExchangeItemNum5 = ISNULL(d.n5, 0), nExchangeItemCount5 = ISNULL(d.c5, 0), nExchangeItemTime5 = ISNULL(d.t5, 0)
FROM ITEM_EXCHANGE x CROSS APPLY (SELECT
    MAX(CASE WHEN yeni = 1 THEN num END) n1, MAX(CASE WHEN yeni = 1 THEN adet END) c1, MAX(CASE WHEN yeni = 1 THEN sure END) t1,
    MAX(CASE WHEN yeni = 2 THEN num END) n2, MAX(CASE WHEN yeni = 2 THEN adet END) c2, MAX(CASE WHEN yeni = 2 THEN sure END) t2,
    MAX(CASE WHEN yeni = 3 THEN num END) n3, MAX(CASE WHEN yeni = 3 THEN adet END) c3, MAX(CASE WHEN yeni = 3 THEN sure END) t3,
    MAX(CASE WHEN yeni = 4 THEN num END) n4, MAX(CASE WHEN yeni = 4 THEN adet END) c4, MAX(CASE WHEN yeni = 4 THEN sure END) t4,
    MAX(CASE WHEN yeni = 5 THEN num END) n5, MAX(CASE WHEN yeni = 5 THEN adet END) c5, MAX(CASE WHEN yeni = 5 THEN sure END) t5
  FROM (SELECT num, sure, ISNULL(adet * toplam / NULLIF(SUM(CAST(adet AS bigint)) OVER (), 0), 0) AS adet,
      ROW_NUMBER() OVER (ORDER BY CASE WHEN ISNULL(num, 0) = 0 THEN 1 ELSE 0 END, i) AS yeni
    FROM (SELECT v.i, v.num, v.adet, v.sure, k.n AS giden, SUM(CAST(v.adet AS bigint)) OVER () AS toplam
      FROM (VALUES (1, x.nExchangeItemNum1, x.nExchangeItemCount1, x.nExchangeItemTime1), (2, x.nExchangeItemNum2, x.nExchangeItemCount2, x.nExchangeItemTime2), (3, x.nExchangeItemNum3, x.nExchangeItemCount3, x.nExchangeItemTime3), (4, x.nExchangeItemNum4, x.nExchangeItemCount4, x.nExchangeItemTime4), (5, x.nExchangeItemNum5, x.nExchangeItemCount5, x.nExchangeItemTime5)) v(i, num, adet, sure) LEFT JOIN #k k ON k.n = v.num) a
    WHERE giden IS NULL AND (ISNULL(num, 0) <> 0 OR adet > 0)) p) d
WHERE x.bRandomFlag = 101 AND EXISTS (SELECT 1 FROM (VALUES (x.nExchangeItemNum1), (x.nExchangeItemNum2), (x.nExchangeItemNum3), (x.nExchangeItemNum4), (x.nExchangeItemNum5)) w(num) JOIN #k k ON k.n = w.num);
INSERT @s VALUES ('ITEM_EXCHANGE rastgele kutu yeniden agirliklandi', @@ROWCOUNT);
-- 3) diger takaslar: giden odul yuvasi bosalir (etkilenen secmeli satirlarin hepsi bayrak 10-12: sunucu dolu yuvalarin hepsini verir, bosu atlar)
SET @j = 1; SET @n = 0;
WHILE @j <= 5 BEGIN
  SET @c = CAST(@j AS nvarchar(1));
  SET @q = N'UPDATE ITEM_EXCHANGE SET nExchangeItemNum' + @c + N' = 0, nExchangeItemCount' + @c + N' = 0 WHERE nExchangeItemNum' + @c + N' IN (SELECT n FROM #k); SET @r = @@ROWCOUNT';
  EXEC sp_executesql @q, N'@r int OUTPUT', @r OUTPUT; SET @n += @r;
  SET @q = N'UPDATE ITEM_EXCHANGE_EXP SET nExchangeItemNum' + @c + N' = 0, nExchangeItemCount' + @c + N' = 0 WHERE nExchangeItemNum' + @c + N' IN (SELECT n FROM #k); SET @r = @@ROWCOUNT';
  EXEC sp_executesql @q, N'@r int OUTPUT', @r OUTPUT; SET @n += @r;
  SET @j += 1;
END
INSERT @s VALUES ('ITEM_EXCHANGE + EXP odul yuvasi', @n);

-- ITEM_GIVE_EXCHANGE: odulu kalmayan silinir, digerinde yuva bosalir
SELECT g.nExchangeIndex AS idx, v.num INTO #v FROM ITEM_GIVE_EXCHANGE g CROSS APPLY (VALUES
  (g.nGiveItemID1),(g.nGiveItemID2),(g.nGiveItemID3),(g.nGiveItemID4),(g.nGiveItemID5),(g.nGiveItemID6),(g.nGiveItemID7),(g.nGiveItemID8),(g.nGiveItemID9),(g.nGiveItemID10),
  (g.nGiveItemID11),(g.nGiveItemID12),(g.nGiveItemID13),(g.nGiveItemID14),(g.nGiveItemID15),(g.nGiveItemID16),(g.nGiveItemID17),(g.nGiveItemID18),(g.nGiveItemID19),(g.nGiveItemID20),
  (g.nGiveItemID21),(g.nGiveItemID22),(g.nGiveItemID23),(g.nGiveItemID24),(g.nGiveItemID25)) v(num) WHERE ISNULL(v.num, 0) <> 0;
DELETE ITEM_GIVE_EXCHANGE WHERE nExchangeIndex IN (SELECT v.idx FROM #v v LEFT JOIN #k k ON k.n = v.num GROUP BY v.idx HAVING COUNT(v.num) = COUNT(k.n));
INSERT @s VALUES ('ITEM_GIVE_EXCHANGE satir silindi', @@ROWCOUNT);
SET @j = 1; SET @n = 0;
WHILE @j <= 25 BEGIN
  SET @c = CAST(@j AS nvarchar(2));
  SET @q = N'UPDATE ITEM_GIVE_EXCHANGE SET nGiveItemID' + @c + N' = 0, nGiveItemCount' + @c + N' = 0 WHERE nGiveItemID' + @c + N' IN (SELECT n FROM #k); SET @r = @@ROWCOUNT';
  EXEC sp_executesql @q, N'@r int OUTPUT', @r OUTPUT; SET @n += @r; SET @j += 1;
END
INSERT @s VALUES ('ITEM_GIVE_EXCHANGE odul yuvasi', @n);

DELETE ITEM_SPECIAL_SEWING WHERE nGiveItemID IN (SELECT n FROM #k); INSERT @s VALUES ('ITEM_SPECIAL_SEWING satir silindi', @@ROWCOUNT);
DELETE ITEM_SMASH WHERE nItemID IN (SELECT n FROM #k); INSERT @s VALUES ('ITEM_SMASH satir silindi', @@ROWCOUNT);
DELETE MINING_FISHING_ITEM WHERE nGiveItemID IN (SELECT n FROM #k); INSERT @s VALUES ('MINING_FISHING_ITEM satir silindi', @@ROWCOUNT);
DELETE ZONE_KILL_REWARD WHERE ItemID IN (SELECT n FROM #k); INSERT @s VALUES ('ZONE_KILL_REWARD satir silindi', @@ROWCOUNT);
-- Sunucu bu tablo bossa acilmaz: kapali (Status 0, esyasiz) tek yer tutucu satir birakilir.
IF NOT EXISTS (SELECT 1 FROM ZONE_KILL_REWARD)
  INSERT ZONE_KILL_REWARD (ZoneID, Nation, Party, AllPartyReward, KillCount, ItemName, ItemID, ItemDuration, ItemCount, ItemFlag, ItemExpirationTime, DropRate, GivedItemWarehouse, Status, isPriest, PriestRate)
  VALUES (71, 0, 2, 0, 1, 'KE: kapali yer tutucu', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
IF OBJECT_ID('DEGISIM_LISTESI') IS NOT NULL BEGIN DELETE DEGISIM_LISTESI WHERE iVerilen IN (SELECT n FROM #k); INSERT @s VALUES ('DEGISIM_LISTESI satir silindi', @@ROWCOUNT); END
DELETE NEW_UPGRADE WHERE nOriginNumber IN (SELECT n FROM #k) OR nNewNumber IN (SELECT n FROM #k); INSERT @s VALUES ('NEW_UPGRADE tarif silindi', @@ROWCOUNT);

-- sunucunun sahte pazarlari
SET @j = 1; SET @n = 0;
WHILE @j <= 12 BEGIN
  SET @c = CAST(@j AS nvarchar(2));
  SET @q = N'UPDATE BOT_MERCHANT_DATA SET nNum' + @c + N' = 0, nPrice' + @c + N' = 0, sCount' + @c + N' = 0, sDuration' + @c + N' = 0, iskc' + @c + N' = 0 WHERE nNum' + @c + N' IN (SELECT n FROM #k); SET @r = @@ROWCOUNT';
  EXEC sp_executesql @q, N'@r int OUTPUT', @r OUTPUT; SET @n += @r; SET @j += 1;
END
INSERT @s VALUES ('BOT_MERCHANT_DATA yuva', @n);

-- oyuncularin elindekiler (kullanici hesaplari haric). Her yuva 8 bayt: numara (4, ters sirali), dayaniklilik (2), adet (2).
DELETE TRASH_ITEMLIST WHERE itemid IN (SELECT n FROM #g) AND strUserID NOT IN (SELECT ad FROM #c); INSERT @s VALUES ('TRASH_ITEMLIST satir silindi', @@ROWCOUNT);
DECLARE @k int = 0, @u int = 0, @w int = 0, @p int = 0, @l int = 0;
WHILE @k < 300 BEGIN
  UPDATE t SET strItem = SUBSTRING(t.strItem, 1, @k * 8) + 0x0000000000000000 + SUBSTRING(t.strItem, @k * 8 + 9, 8000) FROM USERDATA t
    WHERE DATALENGTH(t.strItem) >= (@k + 1) * 8 AND t.strUserID NOT IN (SELECT ad FROM #c)
      AND CAST(SUBSTRING(t.strItem, @k*8+4, 1) + SUBSTRING(t.strItem, @k*8+3, 1) + SUBSTRING(t.strItem, @k*8+2, 1) + SUBSTRING(t.strItem, @k*8+1, 1) AS int) IN (SELECT n FROM #g);
  SET @u += @@ROWCOUNT;
  UPDATE t SET WarehouseData = SUBSTRING(t.WarehouseData, 1, @k * 8) + 0x0000000000000000 + SUBSTRING(t.WarehouseData, @k * 8 + 9, 8000) FROM WAREHOUSE t
    WHERE DATALENGTH(t.WarehouseData) >= (@k + 1) * 8 AND t.strAccountID NOT IN (SELECT ad FROM #h)
      AND CAST(SUBSTRING(t.WarehouseData, @k*8+4, 1) + SUBSTRING(t.WarehouseData, @k*8+3, 1) + SUBSTRING(t.WarehouseData, @k*8+2, 1) + SUBSTRING(t.WarehouseData, @k*8+1, 1) AS int) IN (SELECT n FROM #g);
  SET @w += @@ROWCOUNT;
  UPDATE t SET VIPWarehouseData = SUBSTRING(t.VIPWarehouseData, 1, @k * 8) + 0x0000000000000000 + SUBSTRING(t.VIPWarehouseData, @k * 8 + 9, 8000) FROM VIP_WAREHOUSE t
    WHERE DATALENGTH(t.VIPWarehouseData) >= (@k + 1) * 8 AND t.strAccountID NOT IN (SELECT ad FROM #h)
      AND CAST(SUBSTRING(t.VIPWarehouseData, @k*8+4, 1) + SUBSTRING(t.VIPWarehouseData, @k*8+3, 1) + SUBSTRING(t.VIPWarehouseData, @k*8+2, 1) + SUBSTRING(t.VIPWarehouseData, @k*8+1, 1) AS int) IN (SELECT n FROM #g);
  SET @p += @@ROWCOUNT;
  UPDATE t SET WarehouseData = SUBSTRING(t.WarehouseData, 1, @k * 8) + 0x0000000000000000 + SUBSTRING(t.WarehouseData, @k * 8 + 9, 8000) FROM KNIGHTS t
    WHERE DATALENGTH(t.WarehouseData) >= (@k + 1) * 8 AND t.IDNum NOT IN (SELECT ISNULL(Knights, 0) FROM USERDATA WHERE strUserID IN (SELECT ad FROM #c))
      AND CAST(SUBSTRING(t.WarehouseData, @k*8+4, 1) + SUBSTRING(t.WarehouseData, @k*8+3, 1) + SUBSTRING(t.WarehouseData, @k*8+2, 1) + SUBSTRING(t.WarehouseData, @k*8+1, 1) AS int) IN (SELECT n FROM #g);
  SET @l += @@ROWCOUNT;
  SET @k += 1;
END
INSERT @s VALUES ('canta ve uzeri yuva', @u), ('banka yuva', @w), ('VIP banka yuva', @p), ('klan bankasi yuva', @l);

-- Sunucunun bos kabul etmedigi (LOAD_TABLE allowEmpty=false) ve burada satir silinen tablolar: bosaldiysa hicbir sey uygulanmaz.
IF NOT EXISTS (SELECT 1 FROM MAKE_ITEM_GROUP_RANDOM) OR NOT EXISTS (SELECT 1 FROM ZONE_KILL_REWARD)
  THROW 50005, 'sunucunun bos kabul etmedigi bir tablo bosaldi (MAKE_ITEM_GROUP_RANDOM / ZONE_KILL_REWARD): temizlik geri alindi', 1;

COMMIT;
SELECT islem, adet FROM @s ORDER BY sira;
