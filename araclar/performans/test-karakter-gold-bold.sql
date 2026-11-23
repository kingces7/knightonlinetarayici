-- bold: YALNIZ kendi test karakterlerine (KoBold%) Gold verir (mudur onayi 2026-11-23): harita gecisi (ucret 5.000) ve magaza testleri icin.
-- Karakter cevrimdisi olmali (cevrimiciyken oyun kaydi uzerine yazar). Geri alma gerekmez: karakter test sonunda silinir (test-karakter-sil-bold.sql).
SET NOCOUNT ON;
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID IN ('varuna','tangaroa')) BEGIN THROW 50001, 'Test hesaplari cevrimici, islem iptal', 1; END
UPDATE USERDATA SET Gold = 100000 WHERE strUserID LIKE 'KoBold%';
SELECT strUserID, Level, Gold FROM USERDATA WHERE strUserID LIKE 'KoBold%';
