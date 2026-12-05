-- Ors: Reduce ek silme (2026-12-06). ors-reduce-2026-12-06.sql'den SONRA calistirilir.
--  1) 28 satir: hedefte rastgele hasar araligi (minDamage / maxDamage, sunucu vurusta kullanir) kaynaktan farkli: Raptor, Shard, Iron Bow, Iron Impact (bold buldu).
--  2) 166 satir: ters numarali cift (hedef = kaynak - 30), giyme sartini sifira indiriyor: Hero Sword / Mace, Practice Dagger, Sacred / Tentora Shield.
--  Kalan 9.342 satirin hepsi numara+30 (1298 kurali).
-- Tekrar calistirmak zararsiz. GameServer yeniden baslayinca gecerli olur.
-- Geri alma: SET IDENTITY_INSERT NEW_UPGRADE ON; INSERT INTO NEW_UPGRADE (nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
--              SELECT nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade FROM NEW_UPGRADE_REDUCE_EK_YEDEK_20261206 WHERE nIndex NOT IN (SELECT nIndex FROM NEW_UPGRADE);
--            SET IDENTITY_INSERT NEW_UPGRADE OFF;
SET XACT_ABORT ON;
IF OBJECT_ID('NEW_UPGRADE_REDUCE_EK_YEDEK_20261206') IS NULL
  SELECT * INTO NEW_UPGRADE_REDUCE_EK_YEDEK_20261206 FROM NEW_UPGRADE WHERE nReqItem IN (379019000,379024000,379213000,379228000);
BEGIN TRAN;
DELETE u FROM NEW_UPGRADE u JOIN ITEM a ON a.Num = u.nOriginNumber JOIN ITEM b ON b.Num = u.nNewNumber
 WHERE u.nReqItem IN (379019000,379024000,379213000,379228000)
   AND (u.nNewNumber = u.nOriginNumber - 30 OR a.minDamage <> b.minDamage OR a.maxDamage <> b.maxDamage);
IF (SELECT COUNT(*) FROM NEW_UPGRADE WHERE nReqItem IN (379019000,379024000,379213000,379228000)) <> 9342 THROW 50000, 'beklenen 9342 Reduce satiri kalmadi', 1;
COMMIT;
