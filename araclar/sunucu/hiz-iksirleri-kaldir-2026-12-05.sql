SET NOCOUNT ON;
-- Kullanici karari (2026-12-05): saldiriyi hizlandiran iksir oyunda olmayacak.
-- 389052000 "Speed up liquid medicine" ve 389096000 "Attack Speed Scroll" yalniz GM Market'te (satis grubu 999000) satiliyor;
-- canavar dusurmesi, takas, uretim, baslangic esyasi yok. Yalniz o iki dukkan yuvasi bosaltilir. ITEM ve MAGIC kayitlarina, oyuncu verisine dokunulmaz.
-- Uygulama sonrasi: GameServer yeniden baslatilir; sonra araclar klasorunde sunucu\magaza-disa-aktar.ps1 ve npm run magaza.
-- Yedek: ITEM_SELLTABLE_HIZ_YEDEK_20261205. Geri alma: dosyanin sonundaki blok.
IF OBJECT_ID('ITEM_SELLTABLE_HIZ_YEDEK_20261205') IS NULL
  SELECT * INTO ITEM_SELLTABLE_HIZ_YEDEK_20261205 FROM ITEM_SELLTABLE
  WHERE 389052000 IN (Item1,Item2,Item3,Item4,Item5,Item6,Item7,Item8,Item9,Item10,Item11,Item12,Item13,Item14,Item15,Item16,Item17,Item18,Item19,Item20,Item21,Item22,Item23,Item24)
     OR 389096000 IN (Item1,Item2,Item3,Item4,Item5,Item6,Item7,Item8,Item9,Item10,Item11,Item12,Item13,Item14,Item15,Item16,Item17,Item18,Item19,Item20,Item21,Item22,Item23,Item24);

BEGIN TRAN;
DECLARE @i int = 1, @sql nvarchar(max);
WHILE @i <= 24
BEGIN
  SET @sql = N'UPDATE ITEM_SELLTABLE SET Item' + CAST(@i AS nvarchar(2)) + N' = 0 WHERE Item' + CAST(@i AS nvarchar(2)) + N' IN (389052000, 389096000)';
  EXEC sp_executesql @sql;
  SET @i += 1;
END
COMMIT;

SELECT 'yedeklenen satir', COUNT(*) FROM ITEM_SELLTABLE_HIZ_YEDEK_20261205;
SELECT 'kalan yuva', COUNT(*) FROM ITEM_SELLTABLE
WHERE 389052000 IN (Item1,Item2,Item3,Item4,Item5,Item6,Item7,Item8,Item9,Item10,Item11,Item12,Item13,Item14,Item15,Item16,Item17,Item18,Item19,Item20,Item21,Item22,Item23,Item24)
   OR 389096000 IN (Item1,Item2,Item3,Item4,Item5,Item6,Item7,Item8,Item9,Item10,Item11,Item12,Item13,Item14,Item15,Item16,Item17,Item18,Item19,Item20,Item21,Item22,Item23,Item24);

/* GERI ALMA (yalniz bu iki yuva eski haline doner):
UPDATE s SET
  Item1 = y.Item1, Item2 = y.Item2, Item3 = y.Item3, Item4 = y.Item4, Item5 = y.Item5, Item6 = y.Item6, Item7 = y.Item7, Item8 = y.Item8,
  Item9 = y.Item9, Item10 = y.Item10, Item11 = y.Item11, Item12 = y.Item12, Item13 = y.Item13, Item14 = y.Item14, Item15 = y.Item15, Item16 = y.Item16,
  Item17 = y.Item17, Item18 = y.Item18, Item19 = y.Item19, Item20 = y.Item20, Item21 = y.Item21, Item22 = y.Item22, Item23 = y.Item23, Item24 = y.Item24
FROM ITEM_SELLTABLE s JOIN ITEM_SELLTABLE_HIZ_YEDEK_20261205 y ON y.iSellingGroup = s.iSellingGroup AND y.nIndex = s.nIndex;
*/
