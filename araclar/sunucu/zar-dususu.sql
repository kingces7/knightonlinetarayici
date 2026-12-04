-- Zar dususu tablosu (sunucu yamasi zar-genel.patch). Bir kez calistirilir; tablo ve satir varsa dokunmaz.
-- Her satir bir canavar turu: o turden her sEsik. kesimde 1-10000 zar atilir, sOran ve alti gelirse iEsya1..8'den biri rastgele duser.
-- Degisiklikten sonra oyunda GM: /reloaddrops (ya da sunucuyu yeniden baslat). Esya numaralari ITEM tablosunda olmali.
SET NOCOUNT ON;
IF OBJECT_ID('ZAR_DUSUSU') IS NULL
CREATE TABLE ZAR_DUSUSU (
  sSid   smallint NOT NULL PRIMARY KEY,                    -- canavar numarasi (K_MONSTER.sSid)
  sEsik  int NOT NULL CHECK (sEsik >= 1),                  -- bu turden her kacinci kesimde zar (1 = her kesim)
  sOran  int NOT NULL CHECK (sOran BETWEEN 0 AND 10000),   -- kazanan ust sinir: 2500 = %25, 50 = %0,5, 10000 = her zar
  iEsya1 int NOT NULL DEFAULT 0,                           -- odul esya numaralari; 0 = bos
  iEsya2 int NOT NULL DEFAULT 0,
  iEsya3 int NOT NULL DEFAULT 0,
  iEsya4 int NOT NULL DEFAULT 0,
  iEsya5 int NOT NULL DEFAULT 0,
  iEsya6 int NOT NULL DEFAULT 0,
  iEsya7 int NOT NULL DEFAULT 0,
  iEsya8 int NOT NULL DEFAULT 0
);
GO
-- Werewolf: her 50. kesim, %25, dort +8 silahtan biri (Wood Staff, Two-Handed Sword, Stiletto, Maul)
IF NOT EXISTS (SELECT 1 FROM ZAR_DUSUSU WHERE sSid = 550)
  INSERT INTO ZAR_DUSUSU (sSid, sEsik, sOran, iEsya1, iEsya2, iEsya3, iEsya4) VALUES (550, 50, 2500, 180110008, 125310008, 110610008, 140210008);
SELECT * FROM ZAR_DUSUSU ORDER BY sSid;
