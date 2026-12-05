-- Kullanici karari (2026-12-05): (1) bir bolgede toplam 5'ten az dogan canavarlarin dogus satirlari kaldirilir (docs/raporlar/2026-12-05-fast-az-dogan-canavarlar.md, 50 bolge-canavar cifti);
-- (2) Border Defence War (bolge 84) ve Juraid Mountain (87) oyundan cikarilir: butun dogus satirlari silinir, otomatik acilis (EVENT_SCHEDULEMAINLIST 9 ve 11) kapatilir.
-- K_MONSTER / K_NPC / dusus tablolari degismez. ZONE_INFO1098 satirlari silinmez (harita tanimi; sunucu kodu bu bolge numaralarina baslanmis, silmenin kazanci yok).
-- Yedek: K_NPCPOS1098_AZDOGAN_YEDEK_20261205 (tablonun tamami), EVENT_SCHEDULEMAINLIST_YEDEK_20261205.
-- Geri alma: SET IDENTITY_INSERT K_NPCPOS1098 ON; INSERT INTO K_NPCPOS1098 (ID,ZoneID,NpcID,strName,mon_summon,mon_savepos,ActType,RegenType,DungeonFamily,SpecialType,TrapNumber,LeftX,TopZ,NumNPC,iRange,RegTime,byDirection,DotCnt,path,Room)
--   SELECT ID,ZoneID,NpcID,strName,mon_summon,mon_savepos,ActType,RegenType,DungeonFamily,SpecialType,TrapNumber,LeftX,TopZ,NumNPC,iRange,RegTime,byDirection,DotCnt,path,Room FROM K_NPCPOS1098_AZDOGAN_YEDEK_20261205 y WHERE NpcID <> 31900 AND NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 p WHERE p.ID = y.ID); SET IDENTITY_INSERT K_NPCPOS1098 OFF;
--   UPDATE e SET e.status = y.status FROM EVENT_SCHEDULEMAINLIST e JOIN EVENT_SCHEDULEMAINLIST_YEDEK_20261205 y ON y.eventid = e.eventid;
-- GameServer yeniden baslatilmali. Calistirma: sqlcmd -S .SQLEXPRESS -E -C -b -d LILITH_MYKO -i az-dogan-ve-etkinlik-kaldir-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('K_NPCPOS1098_AZDOGAN_YEDEK_20261205') IS NULL SELECT * INTO K_NPCPOS1098_AZDOGAN_YEDEK_20261205 FROM K_NPCPOS1098;
IF OBJECT_ID('EVENT_SCHEDULEMAINLIST_YEDEK_20261205') IS NULL SELECT * INTO EVENT_SCHEDULEMAINLIST_YEDEK_20261205 FROM EVENT_SCHEDULEMAINLIST;
DECLARE @az TABLE (NpcID int, ZoneID int);
INSERT INTO @az (NpcID, ZoneID) VALUES
  (453,1),
  (454,1),
  (1689,1),
  (403,2),
  (404,2),
  (1450,2),
  (7018,11),
  (7019,11),
  (7021,11),
  (7022,11),
  (450,21),
  (451,21),
  -- (32600,21) Dragon tooth Mentor: ISTISNA, kullanici karari 2026-12-05 (dragon-tooth-mentor-geri-2026-12-05.sql)
  (32601,21),
  (2052,31),
  (2251,31),
  (4251,31),
  (9886,31),
  (9888,31),
  (5551,33),
  (7035,34),
  (9250,35),
  (9251,35),
  (9252,35),
  (2690,54),
  (2813,71),
  (2814,71),
  (2815,71),
  (2801,72),
  (2804,72),
  (2807,72),
  (2813,72),
  (2814,72),
  (2815,72),
  (6916,72),
  (6918,72),
  (6919,72),
  (6922,72),
  (6923,72),
  (1402,73),
  (8601,75),
  (8608,75),
  (8615,75),
  (8634,75),
  (5701,93),
  (5702,94),
  (3711,105),
  (1402,108),
  (3711,108),
  (3711,111);
BEGIN TRANSACTION;
DELETE p FROM K_NPCPOS1098 p JOIN @az a ON a.NpcID = p.NpcID AND a.ZoneID = p.ZoneID WHERE p.ActType < 100;
SELECT 'az dogan satir' AS silinen, @@ROWCOUNT AS adet;
DELETE FROM K_NPCPOS1098 WHERE ZoneID IN (84, 87);
SELECT 'bolge 84+87 satir' AS silinen, @@ROWCOUNT AS adet;
UPDATE EVENT_SCHEDULEMAINLIST SET status = 0 WHERE eventid IN (9, 11);
COMMIT;
SELECT eventid, zoneid, name, status FROM EVENT_SCHEDULEMAINLIST WHERE eventid IN (9, 11);
