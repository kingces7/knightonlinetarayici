-- ACIL (bugger, 2026-12-05): Mastermind (29991) oyunculari olduruyordu. byGroup 3 sunucuda Nation::NONE = "herkese dusman"
-- (Kunabarl yalniz Moradon baris bolgesi oldugu icin saldirmiyor). byGroup 0 = Nation::ALL: CNpc::isHostileTo hep false.
-- byActType 1: saldirgan degil. Degisen yalniz K_NPC 29991. Uygulama: bu dosya + GameServer yeniden baslatma.
-- Geri almak: UPDATE K_NPC SET byGroup = 3, byActType = 7 WHERE sSid = 29991;
UPDATE K_NPC SET byGroup = 0, byActType = 1 WHERE sSid = 29991 AND strName = 'Mastermind';
