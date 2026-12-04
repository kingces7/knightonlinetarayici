-- "Traveller" NPC'sinin esya degisim listesi (Exchange Editor: client/exchange-editor.html). Bir kez calistirilir; tablo varsa dokunmaz.
-- Her satir: Traveller oyuncudan iIstenen esyasindan sIstenenAdet tane alir, karsiliginda iVerilen esyasindan sVerilenAdet tane verir (her zaman).
-- Yigilmayan esyada (ITEM.Countable = 0) adet ayri canta yuvasi sayisidir (en cok 28).
SET NOCOUNT ON;
IF OBJECT_ID('DEGISIM_LISTESI') IS NULL
CREATE TABLE DEGISIM_LISTESI (
  nNo          int NOT NULL PRIMARY KEY CHECK (nNo >= 1),
  iIstenen     int NOT NULL,
  sIstenenAdet smallint NOT NULL CHECK (sIstenenAdet BETWEEN 1 AND 9999),
  iVerilen     int NOT NULL,
  sVerilenAdet smallint NOT NULL CHECK (sVerilenAdet BETWEEN 1 AND 9999)
);
