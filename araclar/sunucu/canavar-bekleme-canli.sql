-- Canavarlar sürekli gezinsin (bekleme süresi = 0)
-- Neden: Kullanıcı isteği (2026-11-30); hızlı hareket daha canlı görünüyor.
-- Sunucu mantığı: sStandtime %60-180 rastgeleniyor; 0 × rasgeleme = 0 (hiç durmaz).

BEGIN TRANSACTION;

-- Yedek (geri alma için)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'K_MONSTER_STANDTIME_YEDEK_20261130')
BEGIN
    SELECT * INTO K_MONSTER_STANDTIME_YEDEK_20261130 FROM K_MONSTER;
END

-- Uygula
UPDATE K_MONSTER SET sStandtime = 0 WHERE sStandtime BETWEEN 100 AND 5000;

-- Doğrula
SELECT sStandtime, COUNT(*) n FROM K_MONSTER GROUP BY sStandtime ORDER BY sStandtime;

COMMIT;

-- Geri alma (gerekirse):
-- ALTER TABLE K_MONSTER DISABLE TRIGGER ALL;
-- DELETE FROM K_MONSTER;
-- INSERT INTO K_MONSTER SELECT * FROM K_MONSTER_STANDTIME_YEDEK_20261130;
-- ALTER TABLE K_MONSTER ENABLE TRIGGER ALL;
