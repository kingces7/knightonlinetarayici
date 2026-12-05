-- Örs (Magic Anvil) ve [Scrolls]Charon yalnız Moradon'da kalır (kullanıcı isteği 2026-12-06: "ihtiyaç olursa başka merkezlere taşırız").
-- Moradon = bölge 21 ve ulaşılamayan kopyaları 22-25. Diğer bütün bölgelerden:
--   örs   : K_OBJECTPOS1098 tür 8 satırları (başkent örsleri; ors-baskent-2026-12-06.sql ile eklenmişti)
--   Charon: K_NPCPOS1098'deki 12301 / 22301 NPC satırları (ActType >= 100; canavar satırlarına dokunulmaz)
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\ors-charon-yalniz-moradon-2026-12-06.sql
-- Sonrasında: (1) GameServer yeniden başlatılır, (2) istemci verisi yenilenir (araclar klasöründe):
--   powershell -File sunucu\npc-disa-aktar.ps1 -Bolge 1 -Harita karus2004
--   powershell -File sunucu\npc-disa-aktar.ps1 -Bolge 2 -Harita elmo2004
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @ors int = (SELECT COUNT(*) FROM K_OBJECTPOS1098 WHERE Type = 8 AND ZoneID NOT BETWEEN 21 AND 25);
DECLARE @charon int = (SELECT COUNT(*) FROM K_NPCPOS1098 WHERE NpcID IN (12301, 22301) AND ActType >= 100 AND ZoneID NOT BETWEEN 21 AND 25);
IF @ors = 0 AND @charon = 0
  PRINT 'Moradon disinda ors ve Charon zaten yok; degisiklik yok.';
ELSE
BEGIN
  BEGIN TRAN;
  -- Yedek yalnız silinecek satırlardır; tablo varsa (ikinci çalıştırma) yeni silinecekler eklenmeden durulur.
  IF OBJECT_ID('K_OBJECTPOS1098_YEDEK_ORSKALDIR_20261206') IS NOT NULL OR OBJECT_ID('K_NPCPOS1098_YEDEK_CHARON_20261206') IS NOT NULL
    THROW 50001, 'yedek tablolari zaten var: once onlari inceleyin', 1;
  SELECT * INTO K_OBJECTPOS1098_YEDEK_ORSKALDIR_20261206 FROM K_OBJECTPOS1098 WHERE Type = 8 AND ZoneID NOT BETWEEN 21 AND 25;
  SELECT * INTO K_NPCPOS1098_YEDEK_CHARON_20261206 FROM K_NPCPOS1098 WHERE NpcID IN (12301, 22301) AND ActType >= 100 AND ZoneID NOT BETWEEN 21 AND 25;
  DELETE FROM K_OBJECTPOS1098 WHERE Type = 8 AND ZoneID NOT BETWEEN 21 AND 25;
  IF @@ROWCOUNT <> @ors THROW 50002, 'silinen ors satiri sayisi tutmuyor', 1;
  DELETE FROM K_NPCPOS1098 WHERE NpcID IN (12301, 22301) AND ActType >= 100 AND ZoneID NOT BETWEEN 21 AND 25;
  IF @@ROWCOUNT <> @charon THROW 50003, 'silinen Charon satiri sayisi tutmuyor', 1;
  IF NOT EXISTS (SELECT 1 FROM K_OBJECTPOS1098 WHERE Type = 8 AND ZoneID = 21) THROW 50004, 'Moradon orsu yok', 1;
  IF NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 WHERE NpcID IN (12301, 22301) AND ZoneID = 21) THROW 50005, 'Moradon Charon yok', 1;
  COMMIT;
  PRINT CONCAT('Tamam: ', @ors, ' ors ve ', @charon, ' Charon satiri silindi.');
END
SELECT 'ors' AS ne, ZoneID, PosX AS x, PosZ AS z FROM K_OBJECTPOS1098 WHERE Type = 8
UNION ALL SELECT 'charon', ZoneID, LeftX, TopZ FROM K_NPCPOS1098 WHERE NpcID IN (12301, 22301) AND ActType >= 100
ORDER BY ne, ZoneID;

-- GERİ ALMA (elle; istemci tarafı için nesneler.ts de eski hâline alınır):
-- INSERT INTO K_OBJECTPOS1098 (ZoneID, Belong, sIndex, Type, ControlNpcID, Status, PosX, PosY, PosZ, byLife)
--   SELECT ZoneID, Belong, sIndex, Type, ControlNpcID, Status, PosX, PosY, PosZ, byLife FROM K_OBJECTPOS1098_YEDEK_ORSKALDIR_20261206;
-- INSERT INTO K_NPCPOS1098 (ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room)
--   SELECT ZoneID, NpcID, strName, mon_summon, mon_savepos, ActType, RegenType, DungeonFamily, SpecialType, TrapNumber, LeftX, TopZ, NumNPC, iRange, RegTime, byDirection, DotCnt, path, Room FROM K_NPCPOS1098_YEDEK_CHARON_20261206;
