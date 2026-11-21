SET NOCOUNT ON;
-- ces (2026-11-20): canavar slotları birbirine karışıyor. (1) Slot doğma yarıçapı (K_NPCPOS1098.iRange) özgün değerlere döner (K_NPCPOS1098_YEDEK = 2026-11-17 özgün kopya;
-- bu yarıçaplar önce genişletilmiş (Moradon ort. 6,5 → 14,7), sonra Luferson/El Morad %60'a indirilmişti). (2) Moradon'da üst üste binen 3 Worm slotundan 2'si silinir:
-- 1116 (Worm 265,279) ve 1118 (Earth Worm 255,265); Blood worm'un tek slotu (1119) ile aynı türlerin başka slotları (1115 Worm, 1117 Earth Worm) kalır.
-- Yedek: K_NPCPOS1098_SLOT_YEDEK_20261120 (tüm tablo).
IF OBJECT_ID('K_NPCPOS1098_SLOT_YEDEK_20261120') IS NULL SELECT * INTO K_NPCPOS1098_SLOT_YEDEK_20261120 FROM K_NPCPOS1098;
UPDATE n SET iRange = y.iRange FROM K_NPCPOS1098 n JOIN K_NPCPOS1098_YEDEK y ON y.ID = n.ID WHERE n.iRange <> y.iRange;
SELECT @@ROWCOUNT AS yaricapi_geri_alinan_slot;
DELETE FROM K_NPCPOS1098 WHERE ID IN (1116, 1118);
SELECT ZoneID, COUNT(*) slot, AVG(CAST(iRange AS float)) ort_range FROM K_NPCPOS1098 WHERE ActType < 100 AND ZoneID IN (1, 2, 21) GROUP BY ZoneID;
