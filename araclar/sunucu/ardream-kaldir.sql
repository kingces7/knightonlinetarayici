-- Ardream bolgeleri kaldirma - 2026-11-28 (fast, kullanici karari Devnotes 28 + ek karar)
-- Kapatilan bolgeler: 72 = Ardream (1098freezone_a.smd), 77 = Clan War Ardream (freezone_a_event2012.smd), 115 = Mini Ardream (freezone_a.smd)
-- Calistirma (PowerShell):
--   sqlcmd -S ".\SQLEXPRESS" -d LILITH_MYKO -E -i "araclar\sunucu\ardream-kaldir.sql"
-- Etki: bu bolgelerin Status=0 (kapali) olur. GameServer bu durumda:
--   * ZoneChange ile bu bolgelere giris yapilmasina izin vermez (ZoneChangeWarpHandler.cpp: m_Status != 1)
--   * kapi/isinlanma listesinde bu bolgeleri gostermez (UserObjectSystem.cpp GetWarpList: m_Status == 0)
-- Yedek: ZONE_INFO1098_YEDEK_20261128 (ZONE_INFO1098'in 2026-11-28 tam kopyasi; yoksa bu betik once alir).
-- Betik idempotent: tekrar calistirmak guvenlidir.
-- GameServer yeniden baslatilinca bellekteki durum guncellenir.

USE LILITH_MYKO;
GO

IF OBJECT_ID('dbo.ZONE_INFO1098_YEDEK_20261128') IS NULL
    SELECT * INTO dbo.ZONE_INFO1098_YEDEK_20261128 FROM dbo.ZONE_INFO1098;
GO

UPDATE dbo.ZONE_INFO1098
SET Status = 0
WHERE (ZoneNo = 72  AND strZoneSmdName = '1098freezone_a.smd')
   OR (ZoneNo = 77  AND strZoneSmdName = 'freezone_a_event2012.smd')
   OR (ZoneNo = 115 AND strZoneSmdName = 'freezone_a.smd');
GO

SELECT ZoneNo, strZoneName, Status FROM dbo.ZONE_INFO1098 WHERE ZoneNo IN (72, 77, 115) ORDER BY ZoneNo;
GO

-- ===================== GERI ALMA (Ardream bolgelerini yeniden acmak icin; once kullanici onayi) =====================
-- Asagidaki blogu ayri bir calistirmada uygula (yorumlari kaldir). Yedekteki ozgun Status degerlerini geri yazar:
--
-- UPDATE t
-- SET t.Status = y.Status
-- FROM dbo.ZONE_INFO1098 t
-- JOIN dbo.ZONE_INFO1098_YEDEK_20261128 y
--   ON y.ZoneNo = t.ZoneNo AND y.strZoneSmdName = t.strZoneSmdName
-- WHERE t.ZoneNo IN (72, 77, 115);
-- GO
-- SELECT ZoneNo, strZoneName, Status FROM dbo.ZONE_INFO1098 WHERE ZoneNo IN (72, 77, 115) ORDER BY ZoneNo;
-- GO
--
-- Tam tablo geri alma gerekirse once kullaniciya sorulur; ZONE_INFO1098 yedekten geri yazilmadan once yeni yedek alinir.
