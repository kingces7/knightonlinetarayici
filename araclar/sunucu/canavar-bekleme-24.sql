SET NOCOUNT ON;
-- devnotes 24: gezinen canavarlar neredeyse hiç durmasın. Bekleme süresi (K_MONSTER.sStandtime) 1000-5000 ms olanlar 100 ms'e (0 değil: sunucu AI döngüsü 250 ms'de bir çalışır, 0 sorun çıkarmaz ama 100 güvenli taban). 10000 ms'lik özel canavarlara dokunulmaz.
-- Geri alma: K_MONSTER_STANDTIME_YEDEK_20261120 (özgün) ve K_MONSTER_STANDTIME_YEDEK_24 (bu adımdan önceki).
IF OBJECT_ID('K_MONSTER_STANDTIME_YEDEK_24') IS NULL SELECT sSid, sStandtime INTO K_MONSTER_STANDTIME_YEDEK_24 FROM K_MONSTER;
UPDATE K_MONSTER SET sStandtime = 100 WHERE sStandtime BETWEEN 1000 AND 5000;
SELECT sStandtime, COUNT(*) n FROM K_MONSTER GROUP BY sStandtime ORDER BY sStandtime;
