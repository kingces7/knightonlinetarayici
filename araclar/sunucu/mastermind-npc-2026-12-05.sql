-- Kullanici istegi (2026-12-05): yeni NPC "Mastermind" (29991) Luferson, El Morad ve Colony Zone'da (iki ulusun dogus noktasi).
-- byType 46 (Kunabarl 18004 gibi: tiklama Lua'ya gider), byGroup 0 = Nation::ALL + byActType 1: iki ulusa acik ve saldirmaz
-- (byGroup 3 = Nation::NONE herkese dusmandir, oyunculari olduruyordu; bkz. mastermind-saldirmasin-2026-12-05.sql). Satis yok, model 14439 ([Eslant Wise] Man).
-- QUEST_HELPER ve Lua betigi ayri (bugger). Yedek: K_NPC_MASTERMIND_YEDEK_20261205, K_NPCPOS1098_MASTERMIND_YEDEK_20261205.
-- Geri alma: DELETE FROM K_NPC WHERE sSid = 29991; DELETE FROM K_NPCPOS1098 WHERE NpcID = 29991;
-- Sonrasi: GameServer yeniden baslatilir; araclar'da npc.json disa aktarimi:
--   powershell -File sunucu\npc-disa-aktar.ps1 -Bolge 1 -Harita karus2004  (2 elmo2004, 71 ronark)
-- Calistirma: sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i mastermind-npc-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('K_NPC_MASTERMIND_YEDEK_20261205') IS NULL SELECT * INTO K_NPC_MASTERMIND_YEDEK_20261205 FROM K_NPC;
IF OBJECT_ID('K_NPCPOS1098_MASTERMIND_YEDEK_20261205') IS NULL SELECT * INTO K_NPCPOS1098_MASTERMIND_YEDEK_20261205 FROM K_NPCPOS1098;
IF EXISTS (SELECT 1 FROM K_NPC WHERE sSid = 29991 AND strName <> 'Mastermind') THROW 50000, '29991 baska bir NPC tarafindan kullaniliyor', 1;
BEGIN TRANSACTION;
IF NOT EXISTS (SELECT 1 FROM K_NPC WHERE sSid = 29991)
BEGIN
  SELECT * INTO #n FROM K_NPC WHERE sSid = 18004;
  UPDATE #n SET sSid = 29991, strName = 'Mastermind', sPid = 14439, sSize = 100, byType = 46, byGroup = 0, byActType = 1, iSellingGroup = 0, sItem = 0;
  INSERT INTO K_NPC SELECT * FROM #n; DROP TABLE #n;
END
DELETE FROM K_NPCPOS1098 WHERE NpcID = 29991;
SELECT TOP 1 * INTO #p FROM K_NPCPOS1098 WHERE NpcID = 18004 AND ActType >= 100;
INSERT INTO K_NPCPOS1098 (ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)
SELECT y.z, 29991, 'Mastermind', p.mon_summon, p.mon_savepos, p.ActType, p.RegenType, p.DungeonFamily, p.SpecialType, p.TrapNumber, y.x, y.t, 1, 0, p.RegTime, p.byDirection, p.DotCnt, p.path, p.Room
FROM #p p CROSS JOIN (VALUES (1, 437, 1634), (2, 1605, 407), (71, 1382, 1098), (71, 615, 898)) y(z, x, t);
IF @@ROWCOUNT <> 4 THROW 50001, 'dort yerlesim satiri beklendi', 1;
DROP TABLE #p;
COMMIT;
SELECT ZoneID, NpcID, strName, LeftX, TopZ, ActType FROM K_NPCPOS1098 WHERE NpcID = 29991 ORDER BY ZoneID, LeftX;
