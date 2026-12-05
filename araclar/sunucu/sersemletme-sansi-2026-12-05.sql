-- bugger, kullanici karari (2026-12-05): sans alani bos olan sersemletme skill'leri (iki ulus).
-- Usta (110/210 buyucu, 106820/206820 Shock Stun) %7 = 700; temel ve cirak (103/109, 203/209) %2 = 200. Yalniz bos/0 olan yazilir.
-- 70. seviye ustu (190773, 194509, 195509 ve ikizleri) ve canavar skill'leri kapsam disi.
-- Uygulama sonrasi: GM sohbete +reloadmagics.
-- Geri alma:
--   UPDATE m SET m.icelightrate = y.icelightrate FROM MAGIC m JOIN MAGIC_YEDEK_SERSEM_20261205 y ON y.MagicNum = m.MagicNum;
SET XACT_ABORT ON;
IF OBJECT_ID('MAGIC_YEDEK_SERSEM_20261205') IS NULL
  SELECT m.* INTO MAGIC_YEDEK_SERSEM_20261205 FROM MAGIC m JOIN MAGIC_TYPE4 t ON t.iNum = m.MagicNum
  WHERE t.BuffType = 47 AND ISNULL(m.icelightrate, 0) = 0
    AND (m.MagicNum IN (106820, 206820) OR m.MagicNum / 1000 IN (103, 109, 110, 203, 209, 210))
    AND m.SkillLevel <= 70;
GO
SET XACT_ABORT ON;
BEGIN TRAN;
UPDATE m SET m.icelightrate = CASE WHEN m.MagicNum / 1000 IN (103, 109, 203, 209) THEN 200 ELSE 700 END
FROM MAGIC m JOIN MAGIC_YEDEK_SERSEM_20261205 y ON y.MagicNum = m.MagicNum
WHERE ISNULL(m.icelightrate, 0) = 0;
COMMIT;
GO
SELECT icelightrate AS sans, COUNT(*) AS adet, MIN(MagicNum) AS ilk, MAX(MagicNum) AS son FROM MAGIC
WHERE MagicNum IN (SELECT MagicNum FROM MAGIC_YEDEK_SERSEM_20261205) GROUP BY icelightrate;
SELECT MagicNum, icelightrate, SkillLevel FROM MAGIC WHERE MagicNum IN (SELECT MagicNum FROM MAGIC_YEDEK_SERSEM_20261205) ORDER BY MagicNum;
