-- bugger, 2026-12-05: +reloadmagics canlı denemesi. Deneme Sprint 101002'nin ReCastTime'ını 60 -> 300 yapıp geri alır (yapıldı, geri alındı).
-- Bu dosya: deneme öncesi yedek ve (deneme yarıda kalırsa) geri alma.
IF OBJECT_ID('MAGIC_YEDEK_20261205') IS NULL SELECT * INTO MAGIC_YEDEK_20261205 FROM MAGIC;
GO
UPDATE m SET m.ReCastTime = y.ReCastTime, m.Msp = y.Msp FROM MAGIC m JOIN MAGIC_YEDEK_20261205 y ON y.MagicNum = m.MagicNum WHERE m.MagicNum = 101002;
