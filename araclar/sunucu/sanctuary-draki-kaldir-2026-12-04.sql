-- Kullanıcı isteği (2026-12-04): Moradon'daki Sanctuary (18018, 24440) ve Luferson/El Morad'daki <Draki Rift> (25267) NPC yerleşimleri kaldırılsın.
-- Yalnız K_NPCPOS1098 satırları silinir; K_NPC tanımları ve QUEST_HELPER aynen kalır. Sonrasında npc.json yeniden dışa aktarılır, GameServer yeniden başlatılır.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\sanctuary-draki-kaldir-2026-12-04.sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID('K_NPCPOS1098_SANCTUARY_YEDEK_20261204') IS NOT NULL THROW 50000, 'K_NPCPOS1098_SANCTUARY_YEDEK_20261204 zaten var; durduruldu', 1;
BEGIN TRAN;
SELECT * INTO K_NPCPOS1098_SANCTUARY_YEDEK_20261204 FROM K_NPCPOS1098
 WHERE NpcID IN (18018, 24440, 25267) AND ZoneID IN (1, 2, 21) AND ActType >= 100;
IF @@ROWCOUNT <> 5 THROW 50001, 'Satır sayısı beklenenden farklı (5)', 1;
DELETE p FROM K_NPCPOS1098 p JOIN K_NPCPOS1098_SANCTUARY_YEDEK_20261204 y ON y.ID = p.ID;
IF @@ROWCOUNT <> 5 THROW 50002, 'Silinen satır sayısı beklenenden farklı', 1;
COMMIT;
PRINT 'Tamam: 5 yerlesim satiri silindi; yedek K_NPCPOS1098_SANCTUARY_YEDEK_20261204.';

-- GERİ ALMA (elle çalıştır, sonra npc.json dışa aktarımı ve GameServer yeniden başlatma):
-- SET IDENTITY_INSERT K_NPCPOS1098 ON;
-- INSERT INTO K_NPCPOS1098 (ID, ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)
-- SELECT ID, ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room FROM K_NPCPOS1098_SANCTUARY_YEDEK_20261204;
-- SET IDENTITY_INSERT K_NPCPOS1098 OFF;
