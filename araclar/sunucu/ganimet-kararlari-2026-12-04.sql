-- Kullanıcı kararları (2026-12-04), docs/raporlar/2026-12-04-fast-ganimet-denetimi.md:
--  (1) Wood Staff(+6) (grup 4848) Lycan 501/551, Dark eyes 554, Dire wolf 505/555 düşüşünden çıkar (grup kalır). Solucanlar aynen.
--  (3)(4) 1 TL Voucher (346600000) ve Monster Stone (300144036 ve renkli türleri) canavar düşüşünden çıkar: doğrudan yuvalar, grup 1914 içi,
--         yalnız bu ikisinden oluşan grup 1951 (boşalır; onu gösteren yuvalar da silinir). Grup 1913/1916 hiçbir canavara bağlı değil: dokunulmaz.
--  (5) Werewolf 550: grup 9101 yerine Upgrade Scroll (Low Class item) 379221000 %1. Zar ödülleri aynen.
--  (6) Smilodon 600: Potion of Sagacity %0 -> %5 (Karus'taki 650 ile aynı).
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\ganimet-kararlari-2026-12-04.sql
-- Sonrasında oyunda GM: +reloaddrops (ya da GameServer yeniden başlatma).
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID('K_MONSTER_ITEM_KARAR_YEDEK_20261204') IS NOT NULL THROW 50000, 'K_MONSTER_ITEM_KARAR_YEDEK_20261204 zaten var; durduruldu', 1;
BEGIN TRAN;
SELECT * INTO K_MONSTER_ITEM_KARAR_YEDEK_20261204 FROM K_MONSTER_ITEM;
SELECT * INTO MAKE_ITEM_GROUP_KARAR_YEDEK_20261204 FROM MAKE_ITEM_GROUP WHERE iItemGroupNum IN (1914, 1951);

UPDATE K_MONSTER_ITEM SET iItem01 = 0, sPersent01 = 0 WHERE sIndex IN (501, 505, 551, 554, 555) AND iItem01 = 4848;
IF @@ROWCOUNT <> 5 THROW 50001, 'Grup 4848: 5 satır bekleniyordu', 1;
UPDATE K_MONSTER_ITEM SET iItem02 = 379221000, sPersent02 = 100 WHERE sIndex = 550 AND iItem02 = 9101 AND sPersent02 = 500;
IF @@ROWCOUNT <> 1 THROW 50002, 'Werewolf satırı beklenen halde değil', 1;
UPDATE K_MONSTER_ITEM SET sPersent05 = 500 WHERE sIndex = 600 AND iItem05 = 389018000 AND sPersent05 = 0;
IF @@ROWCOUNT <> 1 THROW 50003, 'Smilodon satırı beklenen halde değil', 1;

-- Çıkarılacak yuvalar: eşyalar (doğrudan) ve boşalacak grup 1951
DECLARE @sil nvarchar(200) = N'(346600000, 300144036, 300145037, 300146038, 900144023, 1951)';
DECLARE @d nvarchar(max) = N'DECLARE @n int = 0;';
SELECT @d = @d + N' UPDATE K_MONSTER_ITEM SET iItem' + k + N' = 0, sPersent' + k + N' = 0 WHERE iItem' + k + N' IN ' + @sil + N'; SET @n += @@ROWCOUNT;'
FROM (SELECT TOP 12 RIGHT('0' + CAST(ROW_NUMBER() OVER (ORDER BY (SELECT 1)) AS varchar(2)), 2) k FROM sys.all_columns) t;
SET @d = @d + N' PRINT CONCAT(''Bosaltilan yuva: '', @n);';
EXEC (@d);

-- Grup içleri (sunucu 0 olan girdiyi atlar)
DECLARE @g nvarchar(max) = N'';
SELECT @g = @g + CASE WHEN @g = N'' THEN N'' ELSE N', ' END + N'iItem_' + n + N' = CASE WHEN iItem_' + n + N' IN (346600000, 300144036, 300145037, 300146038, 900144023) THEN 0 ELSE iItem_' + n + N' END'
FROM (SELECT TOP 200 CAST(ROW_NUMBER() OVER (ORDER BY (SELECT 1)) AS varchar(3)) n FROM sys.all_columns) t;
EXEC (N'UPDATE MAKE_ITEM_GROUP SET ' + @g + N' WHERE iItemGroupNum IN (1914, 1951)');
IF @@ROWCOUNT <> 2 THROW 50004, 'Grup 1914 ve 1951 bekleniyordu', 1;

-- Denetim: hiçbir düşüş yuvasında bu eşyalar ya da 1951 kalmamalı
IF EXISTS (SELECT 1 FROM K_MONSTER_ITEM CROSS APPLY (VALUES (iItem01),(iItem02),(iItem03),(iItem04),(iItem05),(iItem06),(iItem07),(iItem08),(iItem09),(iItem10),(iItem11),(iItem12)) v(no)
           WHERE v.no IN (346600000, 300144036, 300145037, 300146038, 900144023, 1951)) THROW 50005, 'Yuvalarda kalan var', 1;
COMMIT;
PRINT 'Tamam: ganimet kararlari uygulandi.';

-- GERİ ALMA (elle; sonra +reloaddrops):
-- DELETE FROM K_MONSTER_ITEM; INSERT INTO K_MONSTER_ITEM SELECT * FROM K_MONSTER_ITEM_KARAR_YEDEK_20261204;
-- DELETE FROM MAKE_ITEM_GROUP WHERE iItemGroupNum IN (1914, 1951); INSERT INTO MAKE_ITEM_GROUP SELECT * FROM MAKE_ITEM_GROUP_KARAR_YEDEK_20261204;
-- (Düzenleyicinin geçmişinden canavar canavar da geri alınabilir; grup içleri yalnız bu betikle döner.)
