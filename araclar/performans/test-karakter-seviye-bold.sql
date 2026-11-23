-- bold: YALNIZ kendi test karakterlerine (KoBold%; varuna ve tangaroa hesaplari) seviye 20 verir (mudur onayi 2026-11-23): Luferson kapisi seviye 20 ister.
-- Karakter cevrimdisi olmali. Geri alma gerekmez: karakterler test sonunda silinir (test-karakter-sil-bold.sql).
SET NOCOUNT ON;
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID IN ('varuna','tangaroa')) BEGIN THROW 50001, 'Test hesaplari cevrimici, islem iptal', 1; END
UPDATE USERDATA SET Level = 20 WHERE strUserID LIKE 'KoBold%';
SELECT strUserID, Level, Gold, Zone FROM USERDATA WHERE strUserID LIKE 'KoBold%';
