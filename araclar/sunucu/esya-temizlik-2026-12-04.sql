-- ITEM temizliği (fast, 2026-12-04). Müdür onayı: 2026-12-04. Sonrasında GameServer yeniden başlatılmalı.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\esya-temizlik-2026-12-04.sql
-- Tek işlem: herhangi bir beklenti tutmazsa hiçbir şey değişmez. Yedek: ITEM_YEDEK_20261204 (tablonun tamamı).
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID('ITEM_YEDEK_20261204') IS NOT NULL THROW 50000, 'ITEM_YEDEK_20261204 zaten var; durduruldu', 1;
BEGIN TRAN;
SELECT * INTO ITEM_YEDEK_20261204 FROM ITEM;

-- 1) Boş satırlar: Num ve strName NULL (başvuru olamaz)
DELETE FROM ITEM WHERE Num IS NULL AND strName IS NULL;
IF @@ROWCOUNT <> 3 THROW 50001, 'Boş satır sayısı 3 değil', 1;

-- 2) Birebir aynı kopyalar: fazlası silinir, Num bir satırla kalır (ITEM_SELLTABLE başvuruları bozulmaz)
IF (SELECT COUNT(*) FROM (SELECT DISTINCT * FROM ITEM WHERE Num IN (810961000, 810963000, 814042737)) x) <> 3 THROW 50002, 'Kopya satırlar birebir aynı değil', 1;
WITH d AS (SELECT ROW_NUMBER() OVER (PARTITION BY Num ORDER BY (SELECT NULL)) AS rn FROM ITEM WHERE Num IN (810961000, 810963000, 814042737)) DELETE FROM d WHERE rn > 1;
IF @@ROWCOUNT <> 3 THROW 50003, 'Silinen kopya sayısı 3 değil', 1;

-- 3) NBSP ve sekme normal boşluğa, baş ve sondaki boşluk kırpılır
UPDATE ITEM SET strName = LTRIM(RTRIM(REPLACE(REPLACE(strName, CHAR(160), ' '), CHAR(9), ' ')))
 WHERE strName IS NOT NULL AND CONVERT(varbinary(100), strName) <> CONVERT(varbinary(100), LTRIM(RTRIM(REPLACE(REPLACE(strName, CHAR(160), ' '), CHAR(9), ' '))));
IF @@ROWCOUNT <> 2456 THROW 50005, 'Boşluk temizliği satır sayısı beklenenden farklı', 1;

-- 4) Türkçe harfli adlar. Client tablosundaki İngilizce karşılığı eski adla tutarlı olanlar:
UPDATE ITEM SET strName = 'Stellar Tattoo Voucher (7 Days)' WHERE Num = 931666000; -- eski: Stellar Tattoo Voucher [7 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931666000', 1;
UPDATE ITEM SET strName = 'Oreads Voucher (1 Days)' WHERE Num = 814038000; -- eski: Oreads Voucher  [1 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 814038000', 1;
UPDATE ITEM SET strName = 'Lunar Tattoo Exchange Voucher (3 Day)' WHERE Num = 910925000; -- eski: Lunar Tattoo Voucher [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 910925000', 1;
UPDATE ITEM SET strName = 'Lunar Tattoo Exchange Voucher (7 Day)' WHERE Num = 910926000; -- eski: Lunar Tattoo Voucher [7 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 910926000', 1;
UPDATE ITEM SET strName = 'Oreads Voucher (7 day)' WHERE Num = 930521000; -- eski: Oreads Voucher [7 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 930521000', 1;
UPDATE ITEM SET strName = 'Lunar Tattoo Exchange Voucher (1 Day)' WHERE Num = 931706000; -- eski: Lunar Tattoo Voucher [1 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931706000', 1;
UPDATE ITEM SET strName = 'Nimbus Tattoo Exchange Voucher (1 Day)' WHERE Num = 931705000; -- eski: Nimbus Tattoo Voucher [1 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931705000', 1;
UPDATE ITEM SET strName = 'Stellar Tattoo Exchange Voucher (1 Day)' WHERE Num = 914009000; -- eski: Stellar Tattoo Voucher [1 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 914009000', 1;
UPDATE ITEM SET strName = 'Lunar Tattoo Exchange Voucher (15 Day)' WHERE Num = 810713000; -- eski: Lunar Tattoo Voucher [15 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 810713000', 1;

-- Client karşılığı olmayan ya da süresi çelişen adlar: yalnız süre ifadesi İngilizce
UPDATE ITEM SET strName = 'Solar Tattoo Voucher [3 Days]' WHERE Num = 810922000; -- eski: Solar Tattoo Voucher [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 810922000', 1;
UPDATE ITEM SET strName = 'Oreads Voucher [3 Days]' WHERE Num = 814039000; -- eski: Oreads Voucher [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 814039000', 1;
UPDATE ITEM SET strName = 'Nimbus Tattoo Voucher [3 Days]' WHERE Num = 931755000; -- eski: Nimbus Tattoo Voucher [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931755000', 1;
UPDATE ITEM SET strName = 'Solar Tattoo Voucher [15 Days]' WHERE Num = 810924000; -- eski: Solar Tattoo Voucher [15 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 810924000', 1;
UPDATE ITEM SET strName = 'Solar Tattoo Voucher [7 Days]' WHERE Num = 810923000; -- eski: Solar Tattoo Voucher [7 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 810923000', 1;
UPDATE ITEM SET strName = 'War Tattoo Voucher [1 Day]' WHERE Num = 814613000; -- eski: War Tattoo Voucher [1 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 814613000', 1;
UPDATE ITEM SET strName = 'War Tattoo Voucher [3 Days]' WHERE Num = 814623000; -- eski: War Tattoo Voucher [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 814623000', 1;
UPDATE ITEM SET strName = 'War Tattoo Voucher [7 Days]' WHERE Num = 814633000; -- eski: War Tattoo Voucher [7 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 814633000', 1;
UPDATE ITEM SET strName = 'War Tattoo Voucher [15 Days]' WHERE Num = 814643000; -- eski: War Tattoo Voucher 15 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 814643000', 1;
UPDATE ITEM SET strName = 'Solar Tattoo Voucher [1 Day]' WHERE Num = 810921000; -- eski: Solar Tattoo Voucher [1 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 810921000', 1;
UPDATE ITEM SET strName = 'Stellar Tattoo Voucher [3 Days]' WHERE Num = 931766000; -- eski: Stellar Tattoo Voucher [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931766000', 1;
UPDATE ITEM SET strName = 'Stellar Tattoo Voucher [15 Days]' WHERE Num = 931657000; -- eski: Stellar Tattoo Voucher [15 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931657000', 1;
UPDATE ITEM SET strName = 'Nimbus Tattoo Voucher [15 Days]' WHERE Num = 931775000; -- eski: Nimbus Tattoo Voucher [15 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931775000', 1;
UPDATE ITEM SET strName = 'Nimbus Tattoo Voucher [7 Days]' WHERE Num = 931765000; -- eski: Nimbus Tattoo Voucher [7 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 931765000', 1;
UPDATE ITEM SET strName = 'Yeniceri Helmet Certificate [3 Days]' WHERE Num = 508118000; -- eski: Yeniceri Helmet Certificate [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 508118000', 1;
UPDATE ITEM SET strName = 'Yeniceri Armor Certificate [3 Days]' WHERE Num = 508119000; -- eski: Yeniceri Armor Certificate [3 GÜNLÜK]
IF @@ROWCOUNT <> 1 THROW 50004, 'Beklenen eşya yok: 508119000', 1;

IF EXISTS (SELECT 1 FROM ITEM WHERE Num IS NOT NULL AND PATINDEX('%[^ -~]%' COLLATE Latin1_General_BIN, strName) > 0 AND strName NOT LIKE '%?%') THROW 50007, 'ASCII dışı ad kaldı', 1;
IF (SELECT COUNT(*) FROM ITEM) <> (SELECT COUNT(*) FROM ITEM_YEDEK_20261204) - 6 THROW 50006, 'Satır sayısı beklenenden farklı', 1;
COMMIT;
PRINT 'Tamam: ITEM temizlendi; yedek ITEM_YEDEK_20261204.';

-- GERİ ALMA (elle çalıştır, sonra GameServer yeniden başlat):
-- SET XACT_ABORT ON; BEGIN TRAN; DELETE FROM ITEM; INSERT INTO ITEM SELECT * FROM ITEM_YEDEK_20261204; COMMIT;
