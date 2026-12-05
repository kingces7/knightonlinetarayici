-- TOWN KURALI (kullanici, 2026-12-05): dogus tasi kaydi yoksa town, bulunulan haritanin sehir merkezine gider.
-- Olculen (canli): Moradon'da town (266,303) = Luferson kapisi girisine gidiyordu; sehir merkezi (304,341) (haritalar.ts `sehir`).
-- Luferson/El Morad zaten merkeze yakindi (en cok 10 m); ayni noktalara hizalanir. Isgalci ulusun noktalari degismez.
-- Nokta = taban + rastgele(0..bRange): taban, kullanicinin town noktasinin bRange/2 gerisine yazilir.
-- Not: START_POSITION kayitsiz OLUNCE dogus noktasi olarak da kullanilir (o da merkeze tasinir).
-- Yedek: START_POSITION1098_YEDEK_20261205.
-- Geri alma: UPDATE s SET sKarusX=y.sKarusX, sKarusZ=y.sKarusZ, sElmoradX=y.sElmoradX, sElmoradZ=y.sElmoradZ
--            FROM START_POSITION1098 s JOIN START_POSITION1098_YEDEK_20261205 y ON y.ZoneID = s.ZoneID;
-- Sonrasi: GameServer yeniden baslatilir (yamalar/town-tas-kaydi.patch ile birlikte).
-- Calistirma: sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i town-noktalari-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('START_POSITION1098_YEDEK_20261205') IS NULL SELECT * INTO START_POSITION1098_YEDEK_20261205 FROM START_POSITION1098;
BEGIN TRAN;
UPDATE START_POSITION1098 SET sKarusX = 303, sKarusZ = 340, sElmoradX = 303, sElmoradZ = 340 WHERE ZoneID = 21; -- Moradon 304,341
UPDATE START_POSITION1098 SET sKarusX = 431, sKarusZ = 1627 WHERE ZoneID = 1;      -- Luferson 433,1629
UPDATE START_POSITION1098 SET sElmoradX = 1598, sElmoradZ = 410 WHERE ZoneID = 2;  -- El Morad Castle 1600,412
COMMIT TRAN;
SELECT ZoneID, sKarusX, sKarusZ, sElmoradX, sElmoradZ, bRangeX, bRangeZ FROM START_POSITION1098 WHERE ZoneID IN (1, 2, 21);
