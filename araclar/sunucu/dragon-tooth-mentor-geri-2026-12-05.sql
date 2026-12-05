-- Kullanici karari (2026-12-05): Dragon tooth Mentor (32600) oyunda dogsun; "bir haritada 5'ten az dogan olmasin" kuralina ISTISNA.
-- az-dogan-ve-etkinlik-kaldir-2026-12-05.sql ile silinen Moradon (21) dogus satiri (270,184; 1 adet; 5 sn) o gunku yedekten aynen geri konur. 32601 geri konmaz.
-- Yedek: K_NPCPOS1098_MENTOR_YEDEK_20261205 (tablonun tamami, eklemeden once). Geri alma: DELETE FROM K_NPCPOS1098 WHERE NpcID = 32600 AND ZoneID = 21;
-- Sonrasi: GameServer yeniden baslatilmali ve oyunun verisi yeniden uretilmeli (yoksa patron GORUNMEZ olur), araclar klasorunde:
--   powershell -ExecutionPolicy Bypass -File sunucu\oyuncu-disa-aktar.ps1
--   powershell -ExecutionPolicy Bypass -File sunucu\canavar-disa-aktar.ps1 -Bolge 21 -Harita 14th_oldmoradon
-- Calistirma: sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i dragon-tooth-mentor-geri-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('K_NPCPOS1098_MENTOR_YEDEK_20261205') IS NULL SELECT * INTO K_NPCPOS1098_MENTOR_YEDEK_20261205 FROM K_NPCPOS1098;
IF NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 WHERE NpcID = 32600 AND ZoneID = 21)
BEGIN
  SET IDENTITY_INSERT K_NPCPOS1098 ON;
  INSERT INTO K_NPCPOS1098 (ID,ZoneID,NpcID,strName,mon_summon,mon_savepos,ActType,RegenType,DungeonFamily,SpecialType,TrapNumber,LeftX,TopZ,NumNPC,iRange,RegTime,byDirection,DotCnt,path,Room)
    SELECT ID,ZoneID,NpcID,strName,mon_summon,mon_savepos,ActType,RegenType,DungeonFamily,SpecialType,TrapNumber,LeftX,TopZ,NumNPC,iRange,RegTime,byDirection,DotCnt,path,Room
    FROM K_NPCPOS1098_AZDOGAN_YEDEK_20261205 WHERE NpcID = 32600 AND ZoneID = 21;
  SET IDENTITY_INSERT K_NPCPOS1098 OFF;
END
IF NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 WHERE NpcID = 32600 AND ZoneID = 21) THROW 50000, 'Dragon tooth Mentor dogus satiri eklenemedi (yedekte yok)', 1;
SELECT ID, ZoneID, NpcID, LeftX, TopZ, NumNPC, RegTime, ActType FROM K_NPCPOS1098 WHERE NpcID = 32600;
