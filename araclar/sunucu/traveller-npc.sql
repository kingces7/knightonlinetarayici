-- "Traveller" NPC'si (sSid 31900, Moradon = bölge 21): eşya değişimi. Sunucu (yamalar/degisim.patch) ve client bu numarayı arar.
-- K_NPC kaydı [Blacksmith] Heppa'dan (14301) türetilir; model 31300 (şapkalı, çantalı yaşlı gezgin; traveller-model-2026-12-05.sql).
-- Yer: (336,326), [Sundries]Zarta'nın 24 m kuzeydoğusu, Zarta'ya dönük. İlk yer (321,311) ağaç yapraklarının altındaydı: kamera NPC'yi göremiyordu.
-- NPC'nin yeri değişirse npc.json ve GameServer BİRLİKTE yenilenmeli (client, sunucudaki NPC'yi 5 m içinde arar).
-- Yedek: K_NPC_TRAVELLER_YEDEK_20261205 ve K_NPCPOS1098_TRAVELLER_YEDEK_20261205 (eklemeden önceki tabloların tamamı).
-- Geri alma: DELETE FROM K_NPCPOS1098 WHERE NpcID = 31900; DELETE FROM K_NPC WHERE sSid = 31900;
-- Sunucu NPC'leri yalnız açılışta okur: GameServer yeniden başlatılmalı. Client yerleşimi: powershell -File sunucu\npc-disa-aktar.ps1
-- Çalıştırma: sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i traveller-npc.sql   (tekrar çalıştırılabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('K_NPC_TRAVELLER_YEDEK_20261205') IS NULL SELECT * INTO K_NPC_TRAVELLER_YEDEK_20261205 FROM K_NPC;
IF OBJECT_ID('K_NPCPOS1098_TRAVELLER_YEDEK_20261205') IS NULL SELECT * INTO K_NPCPOS1098_TRAVELLER_YEDEK_20261205 FROM K_NPCPOS1098;
BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM K_NPC WHERE sSid = 31900)
BEGIN
  SELECT * INTO #n FROM K_NPC WHERE sSid = 14301;
  UPDATE #n SET sSid = 31900, strName = 'Traveller', sPid = 31300;
  INSERT INTO K_NPC SELECT * FROM #n;
  DROP TABLE #n;
END
IF NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 WHERE NpcID = 31900)
  INSERT INTO K_NPCPOS1098 (ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)
  VALUES (21, 31900, 'Traveller', 0, 0, 100, 0, 0, 0, 0, 336, 326, 1, 1, 30, 235, 0, NULL, 0);
UPDATE K_NPCPOS1098 SET LeftX = 336, TopZ = 326, byDirection = 235 WHERE NpcID = 31900;
COMMIT;
SELECT sSid, strName, sPid, byType, byGroup, iSellingGroup FROM K_NPC WHERE sSid = 31900;
SELECT ZoneID, NpcID, LeftX, TopZ, ActType, byDirection FROM K_NPCPOS1098 WHERE NpcID = 31900;
