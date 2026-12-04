-- Kullanıcı kararı (2026-12-04): Moradon'daki Chaotic Generator (sid 603) NPC yerleşimi kaldırılsın.
-- Yalnız bölge 21'deki NPC satırı silinir (bölge 2'deki 603 satırları aynı numaralı Sabertooth CANAVARIDIR, kalır); K_NPC aynen.
-- Sonrasında Moradon npc.json yeniden dışa aktarılır, GameServer yeniden başlatılır.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\chaotic-generator-kaldir-2026-12-04.sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID('K_NPCPOS1098_CHAOTIC_YEDEK_20261204') IS NOT NULL THROW 50000, 'K_NPCPOS1098_CHAOTIC_YEDEK_20261204 zaten var; durduruldu', 1;
BEGIN TRAN;
SELECT * INTO K_NPCPOS1098_CHAOTIC_YEDEK_20261204 FROM K_NPCPOS1098
 WHERE NpcID = 603 AND ZoneID = 21 AND ActType >= 100;
IF @@ROWCOUNT <> 1 THROW 50001, 'Satır sayısı beklenenden farklı (1)', 1;
DELETE p FROM K_NPCPOS1098 p JOIN K_NPCPOS1098_CHAOTIC_YEDEK_20261204 y ON y.ID = p.ID;
IF @@ROWCOUNT <> 1 THROW 50002, 'Silinen satır sayısı beklenenden farklı', 1;
COMMIT;
PRINT 'Tamam: Chaotic Generator yerlesimi silindi; yedek K_NPCPOS1098_CHAOTIC_YEDEK_20261204.';

-- GERİ ALMA (elle çalıştır, sonra npc.json dışa aktarımı ve GameServer yeniden başlatma):
-- SET IDENTITY_INSERT K_NPCPOS1098 ON;
-- INSERT INTO K_NPCPOS1098 (ID, ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)
-- SELECT ID, ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room FROM K_NPCPOS1098_CHAOTIC_YEDEK_20261204;
-- SET IDENTITY_INSERT K_NPCPOS1098 OFF;
