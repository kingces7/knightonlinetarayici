SET NOCOUNT ON;
-- ces: slotun İÇİNDEKİ canavarlar da birbirine yaklaşsın. Çok canavarlı gezinen slotlarda doğma yarıçapı özgünün %50'sine iner (en az 3 m);
-- sunucu gezinme sınırı da 6 → 5 m'ye (en az; adım 4,5 m) çekildi (gm-canavar-gezinme.patch). Yedek: K_NPCPOS1098_SLOT_YEDEK_20261120 (daraltma öncesi = özgün yarıçaplar).
UPDATE n SET iRange = CASE WHEN ROUND(ISNULL(y.iRange, n.iRange) * 0.5, 0) < 3 THEN 3 ELSE CAST(ROUND(ISNULL(y.iRange, n.iRange) * 0.5, 0) AS int) END
FROM K_NPCPOS1098 n LEFT JOIN K_NPCPOS1098_YEDEK y ON y.ID = n.ID
WHERE n.ActType < 100 AND n.NumNPC > 1 AND ISNULL(y.iRange, n.iRange) > 3;
SELECT @@ROWCOUNT AS daralan_slot;
SELECT ZoneID, COUNT(*) slot, AVG(CAST(iRange AS float)) ort_range FROM K_NPCPOS1098 WHERE ActType < 100 AND NumNPC > 1 AND ZoneID IN (1, 2, 21) GROUP BY ZoneID;
