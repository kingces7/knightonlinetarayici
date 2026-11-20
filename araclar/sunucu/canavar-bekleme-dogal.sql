SET NOCOUNT ON;
-- Doğal gezinme (sunucu yaması gm-canavar-gezinme.patch ile birlikte): canavar 1-4 adım düz yürür, sonra 1000 ms (x%60-180) durur.
-- Geri alma: K_MONSTER_STANDTIME_YEDEK_24 (önceki) ve K_MONSTER_STANDTIME_YEDEK_20261120 (özgün).
UPDATE K_MONSTER SET sStandtime = 1000 WHERE sStandtime BETWEEN 100 AND 5000; -- son deger 1000 ms (sunucu kodu bekleme suresini %60-180 rastgeler)
SELECT sStandtime, COUNT(*) n FROM K_MONSTER GROUP BY sStandtime ORDER BY sStandtime;
