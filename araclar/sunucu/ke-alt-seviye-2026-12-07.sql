-- ORTAK ESLEME (bugger + fast; kullanici istegi 2026-12-07): low class en az +6, middle en az +3, high en az +1.
-- KE_ALT_SEVIYE(eski, yeni, sinif): `eski` alt sinirin altinda kalan esya, `yeni` ayni esyanin alt sinirdaki hali (NULL = karsiligi yok, dokunulmaz).
--   sinif  = ailenin +0 esyasinin (Num - Num % 10) ItemClass'i: 1 low, 2 middle, 3 high (sunucu AileSinifi ile ayni kural)
--   seviye = ITEM.byGrade
--   turler = ItemType 0 (duz), 1 (magic), 2 (rare), 5 (upgrade). Unique (4), rebirth (11/12) ve diger turler DOKUNULMAZ.
--   yeni   = Num + (altSinir - byGrade); ayni Kind ve ayni ItemType (duz +0 esya ItemType 5 olan +N serisine gecer).
-- Sunucu bu tabloyu okumaz; yalniz ceviri SQL'leri kullanir. Yeniden calistirilabilir (tabloyu bastan kurar).
SET NOCOUNT ON; SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID('KE_ALT_SEVIYE') IS NOT NULL DROP TABLE KE_ALT_SEVIYE;
CREATE TABLE KE_ALT_SEVIYE (eski int NOT NULL PRIMARY KEY, yeni int NULL, sinif tinyint NOT NULL);

INSERT INTO KE_ALT_SEVIYE (eski, yeni, sinif)
SELECT a.Num, t.Num, a.sinif
FROM (SELECT i.Num, i.ItemType, i.byGrade, i.Kind, ISNULL(k.ItemClass, i.ItemClass) AS sinif, CASE ISNULL(k.ItemClass, i.ItemClass) WHEN 1 THEN 6 WHEN 2 THEN 3 ELSE 1 END AS altSinir
      FROM ITEM i LEFT JOIN ITEM k ON k.Num = i.Num - i.Num % 10 -- +0'i olmayan seride esyanin kendi sinifi
      WHERE ISNULL(k.ItemClass, i.ItemClass) IN (1, 2, 3) AND i.ItemType IN (0, 1, 2, 5)) a
LEFT JOIN ITEM t ON t.Num = a.Num + (a.altSinir - a.byGrade) AND t.byGrade = a.altSinir AND t.Kind = a.Kind
  AND t.ItemType = CASE WHEN a.ItemType = 0 AND a.byGrade = 0 THEN 5 ELSE a.ItemType END
WHERE a.byGrade < a.altSinir;
COMMIT;

SELECT sinif, COUNT(yeni) AS karsiligi_olan, COUNT(*) - COUNT(yeni) AS karsiliksiz FROM KE_ALT_SEVIYE GROUP BY sinif ORDER BY sinif;
-- Geri alma: DROP TABLE KE_ALT_SEVIYE;
