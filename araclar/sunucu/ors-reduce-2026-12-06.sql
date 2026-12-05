-- Ors: Reduce parsomenleri (kullanici karari 2026-12-06): 379019000 (duz), 379024000 (Blessed), 379213000 (orta), 379228000 (dusuk).
--  1) Bozuk tarif satirlari silinir; (esya, parsomen) basina TEK dogru satir kalir (61.068 -> 9.536).
--     Dogru satir: hedef ayni esya, yalniz giyme sarti (ReqStr/Sta/Dex/Intel/Cha) dusuk. Birden coksa numara+30 (1298 kurali), yoksa en kucuk nIndex.
--  2) Duz Reduce 379019000 %50 (basarisizlikta esya yanar); digerleri %100, ucret 0.
-- Tekrar calistirmak zararsiz. GameServer yeniden baslayinca gecerli olur.
-- Geri alma: DELETE FROM NEW_UPGRADE WHERE nReqItem IN (379019000,379024000,379213000,379228000);
--            SET IDENTITY_INSERT NEW_UPGRADE ON; INSERT INTO NEW_UPGRADE (nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
--              SELECT nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade FROM NEW_UPGRADE_REDUCE_YEDEK_20261206; SET IDENTITY_INSERT NEW_UPGRADE OFF;
--            UPDATE ITEM_UPGRADE_SETTINGS SET SuccessRate = 10000 WHERE ReqItemID1 = 379019000 AND ReqItemID2 = 0;
SET XACT_ABORT ON;
IF OBJECT_ID('NEW_UPGRADE_REDUCE_YEDEK_20261206') IS NULL
  SELECT * INTO NEW_UPGRADE_REDUCE_YEDEK_20261206 FROM NEW_UPGRADE WHERE nReqItem IN (379019000,379024000,379213000,379228000);
IF OBJECT_ID('ITEM_UPGRADE_SETTINGS_REDUCE_YEDEK_20261206') IS NULL
  SELECT * INTO ITEM_UPGRADE_SETTINGS_REDUCE_YEDEK_20261206 FROM ITEM_UPGRADE_SETTINGS;
BEGIN TRAN;
WITH dogru AS (
  SELECT u.nIndex, ROW_NUMBER() OVER (PARTITION BY u.nOriginNumber, u.nReqItem ORDER BY CASE WHEN u.nNewNumber = u.nOriginNumber + 30 THEN 0 ELSE 1 END, u.nIndex) AS r
  FROM NEW_UPGRADE u JOIN ITEM a ON a.Num = u.nOriginNumber JOIN ITEM b ON b.Num = u.nNewNumber
  WHERE u.nReqItem IN (379019000,379024000,379213000,379228000)
    AND b.ReqStr <= a.ReqStr AND b.ReqSta <= a.ReqSta AND b.ReqDex <= a.ReqDex AND b.ReqIntel <= a.ReqIntel AND b.ReqCha <= a.ReqCha
    AND (b.ReqStr < a.ReqStr OR b.ReqSta < a.ReqSta OR b.ReqDex < a.ReqDex OR b.ReqIntel < a.ReqIntel OR b.ReqCha < a.ReqCha)
    AND NOT EXISTS (
      SELECT a.Extension, a.ItemPlusID, a.ItemAlteration, a.Kind, a.Slot, a.Race, a.Class, a.Damage, a.Delay, a.Range, a.Weight, a.Duration, a.Ac, a.maceac, a.Countable, a.Bound,
             a.ReqLevel, a.ReqLevelMax, a.ReqRank, a.ReqTitle, a.ItemType, a.Hitrate, a.Evasionrate, a.DaggerAc, a.JamadarAc, a.SwordAc, a.ClubAc, a.AxeAc, a.SpearAc, a.BowAc,
             a.FireDamage, a.IceDamage, a.LightningDamage, a.PoisonDamage, a.HPDrain, a.MPDamage, a.MPDrain, a.MirrorDamage, a.StrB, a.StaB, a.DexB, a.IntelB, a.ChaB,
             a.MaxHpB, a.MaxMpB, a.FireR, a.ColdR, a.LightningR, a.MagicR, a.PoisonR, a.CurseR, a.ItemClass, a.byGrade, a.Effect1, a.Effect2
      EXCEPT
      SELECT b.Extension, b.ItemPlusID, b.ItemAlteration, b.Kind, b.Slot, b.Race, b.Class, b.Damage, b.Delay, b.Range, b.Weight, b.Duration, b.Ac, b.maceac, b.Countable, b.Bound,
             b.ReqLevel, b.ReqLevelMax, b.ReqRank, b.ReqTitle, b.ItemType, b.Hitrate, b.Evasionrate, b.DaggerAc, b.JamadarAc, b.SwordAc, b.ClubAc, b.AxeAc, b.SpearAc, b.BowAc,
             b.FireDamage, b.IceDamage, b.LightningDamage, b.PoisonDamage, b.HPDrain, b.MPDamage, b.MPDrain, b.MirrorDamage, b.StrB, b.StaB, b.DexB, b.IntelB, b.ChaB,
             b.MaxHpB, b.MaxMpB, b.FireR, b.ColdR, b.LightningR, b.MagicR, b.PoisonR, b.CurseR, b.ItemClass, b.byGrade, b.Effect1, b.Effect2)
)
DELETE FROM NEW_UPGRADE WHERE nReqItem IN (379019000,379024000,379213000,379228000) AND nIndex NOT IN (SELECT nIndex FROM dogru WHERE r = 1);
IF (SELECT COUNT(*) FROM NEW_UPGRADE WHERE nReqItem IN (379019000,379024000,379213000,379228000)) <> 9536 THROW 50000, 'beklenen 9536 Reduce satiri kalmadi', 1;
UPDATE ITEM_UPGRADE_SETTINGS SET SuccessRate = 5000 WHERE ReqItemID1 = 379019000 AND ReqItemID2 = 0;
IF @@ROWCOUNT <> 1 THROW 50000, 'duz Reduce icin 1 ayar satiri bekleniyordu', 1;
COMMIT;
