SET NOCOUNT ON;
-- Koy tuccarlari: Accessory Merchant Hera (13001), Scrolls Charon (22301), Lilith [Scrolls] (23400) — sehirlerdekiyle ayni K_NPC kayitlari.
-- Luferson (bolge 1): Bellua (anit 399,685) ve Linate (anit 1726,816); El Morad (bolge 2): Asga (1647,1366) ve Raiba (327,1224).
-- Tekrar calistirmak zararsiz. Geri almak: asagidaki DELETE blogunu tek basina calistir. GameServer yeniden baslayinca gorunur.
IF OBJECT_ID('K_NPCPOS1098_KOYTUCCAR_YEDEK_20261205') IS NULL
  SELECT * INTO K_NPCPOS1098_KOYTUCCAR_YEDEK_20261205 FROM K_NPCPOS1098 WHERE ZoneID IN (1, 2);

DECLARE @yer TABLE (bolge int, sid int, x int, z int, yon int);
INSERT INTO @yer VALUES
  (1, 13001, 365, 670, 336), (1, 22301, 363, 678, 349), (1, 23400, 366, 659, 322),     -- Bellua
  (1, 13001, 1752, 821, 169), (1, 22301, 1752, 811, 191), (1, 23400, 1747, 816, 180),  -- Linate
  (2, 13001, 1651, 1408, 95), (2, 22301, 1655, 1402, 103), (2, 23400, 1645, 1409, 87), -- Asga
  (2, 13001, 278, 1221, 356), (2, 22301, 280, 1208, 341), (2, 23400, 284, 1217, 351);  -- Raiba

BEGIN TRAN;
DELETE p FROM K_NPCPOS1098 p JOIN @yer y ON p.ZoneID = y.bolge AND p.NpcID = y.sid AND p.LeftX = y.x AND p.TopZ = y.z;

-- sablon: El Morad sehrindeki ayni NPC'nin satiri
INSERT INTO K_NPCPOS1098 (ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)
SELECT y.bolge, y.sid, p.strName, p.mon_summon, p.mon_savepos, p.ActType, p.RegenType, p.DungeonFamily, p.SpecialType, p.TrapNumber, y.x, y.z, 1, 0, p.RegTime, y.yon, p.DotCnt, p.path, p.Room
FROM @yer y CROSS APPLY (SELECT TOP 1 * FROM K_NPCPOS1098 s WHERE s.ZoneID = 2 AND s.NpcID = y.sid AND s.ActType >= 100 AND s.LeftX BETWEEN 1630 AND 1660 AND s.TopZ BETWEEN 420 AND 440 ORDER BY s.ID) p;
IF @@ROWCOUNT <> 12 BEGIN ROLLBACK; RAISERROR('12 satir bekleniyordu (sablon satiri eksik olabilir); hicbir sey degismedi.', 16, 1); RETURN; END
COMMIT;
SELECT ZoneID, NpcID, RTRIM(strName), LeftX, TopZ, byDirection FROM K_NPCPOS1098 WHERE ZoneID IN (1, 2) AND NpcID IN (13001, 22301, 23400) ORDER BY ZoneID, LeftX;
