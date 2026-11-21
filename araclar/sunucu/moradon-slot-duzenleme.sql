SET NOCOUNT ON;
-- ces (2026-11-20): Moradon (bölge 21) slot düzenlemesi. Yedek: K_NPCPOS1098_SLOT2_YEDEK_20261120 (tüm tablo).
IF OBJECT_ID('K_NPCPOS1098_SLOT2_YEDEK_20261120') IS NULL SELECT * INTO K_NPCPOS1098_SLOT2_YEDEK_20261120 FROM K_NPCPOS1098;
-- Silinenler: Werewolf 8107 (82,216), Kecoon 1382 (126,332), Small Bulcan 1148 (146,208), Cannibal Bandicoot 1224 (182,178), Kecoon 1381 (376,160), Small Bulcan 1149 (393,137), Bulcan 1132 (56,194)
DELETE FROM K_NPCPOS1098 WHERE ID IN (8107, 1382, 1148, 1224, 1381, 1149, 1132) AND ZoneID = 21;
SELECT @@ROWCOUNT AS silinen_slot;
-- Taşınanlar: Kecoon captain 1114 → (138,450); Gloomwing 5078 → (261,103); Gavolt 5072 → (463,70); Gavolt 5071 → (388,162)
UPDATE K_NPCPOS1098 SET LeftX = 138, TopZ = 450 WHERE ID = 1114 AND ZoneID = 21;
UPDATE K_NPCPOS1098 SET LeftX = 261, TopZ = 103 WHERE ID = 5078 AND ZoneID = 21;
UPDATE K_NPCPOS1098 SET LeftX = 463, TopZ = 70 WHERE ID = 5072 AND ZoneID = 21;
UPDATE K_NPCPOS1098 SET LeftX = 388, TopZ = 162 WHERE ID = 5071 AND ZoneID = 21;
-- Yeni Orc Watcher slotu (5 canavar) (56,196): mevcut Orc Watcher slotundan (1153) kopyalanır
IF NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 WHERE ZoneID = 21 AND LeftX = 56 AND TopZ = 196)
BEGIN
  SELECT * INTO #o FROM K_NPCPOS1098 WHERE ID = 1153;
  ALTER TABLE #o DROP COLUMN ID;
  UPDATE #o SET LeftX = 56, TopZ = 196, NumNPC = 5;
  INSERT INTO K_NPCPOS1098 (ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)
  SELECT ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room FROM #o;
END
SELECT p.ID, m.strName, p.LeftX, p.TopZ, p.NumNPC, p.iRange FROM K_NPCPOS1098 p JOIN K_MONSTER m ON m.sSid = p.NpcID WHERE p.ZoneID = 21 AND p.ID IN (1114, 5078, 5072, 5071) OR (p.ZoneID = 21 AND p.LeftX = 56 AND p.TopZ = 196);
SELECT COUNT(*) AS moradon_slot, SUM(CAST(NumNPC AS int)) AS canavar FROM K_NPCPOS1098 p JOIN K_MONSTER m ON m.sSid = p.NpcID WHERE p.ZoneID = 21 AND p.ActType < 100;
