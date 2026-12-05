-- KRITIK HATA (2026-12-05): Luferson'da NPC'ye tiklayinca birkac saniye sonra karakter oluyor, dirilince de olmeye devam ediyor.
-- Neden (fast): [Accessory Merchant] Hera (13001) byGroup 3 (Nation::NONE = herkese dusman) + byActType 7 (saldirgan) + hasar 1000.
-- Moradon'daki ozgun Hera notr bolgede zararsiz; biz onu Luferson/El Morad sehirlerine koyunca (luferson/elmorad-tuccarlar.sql,
-- koy-tuccarlari-2026-12-05.sql) iki ulusun oyuncularina kendiliginden saldirmaya basladi. GM hesaplarina saldirmaz (test ederken gorunmedi).
-- Duzeltme: Mastermind gibi byGroup 0 (Nation::ALL) + byActType 1 (saldirmaz). Yedek: K_NPC_HERA_YEDEK_20261205.
-- Geri alma: UPDATE K_NPC SET byGroup = 3, byActType = 7 WHERE sSid = 13001;
-- Sonrasi: GameServer yeniden baslatilir; npc.json disa aktarimi (bolge 1, 2, 21).
-- Calistirma: sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i hera-saldirmasin-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('K_NPC_HERA_YEDEK_20261205') IS NULL SELECT * INTO K_NPC_HERA_YEDEK_20261205 FROM K_NPC WHERE sSid = 13001;
UPDATE K_NPC SET byGroup = 0, byActType = 1 WHERE sSid = 13001 AND strName = '[Accessory Merchant]Hera';
SELECT sSid, strName, byGroup, byActType FROM K_NPC WHERE sSid = 13001;
