-- KnightEmpire: Mastermind (sid 29991). Seviye 60 ustalik (Master sekmesi). Kullanici karari (2026-12-05):
-- orijinal ustalik esyalari (eski gorev 273, ITEM_EXCHANGE 461-464) + 200.000.000 Coin. Usta skill sartlari ayri, burada yok.
-- Client penceresi yalniz gorunumdur; butun kontrol burada. "npm run ustalik" SEVIYE, UCRET ve ISTENEN'i BU dosyadan okur.
-- Uygulama: calistir\Quests\ icine kopyala, araclar\sunucu\mastermind-2026-12-05.sql, GameServer'i yeniden baslat.
local NPC = 29991;
local SEVIYE = 60;
local UCRET = 200000000;
-- anahtar: sinif % 100 (ilk terfi). {esya, adet}
local ISTENEN = {
	[5] = { {320410011,1}, {320410012,1}, {320410013,1}, {379236000,1} }, -- savasci
	[7] = { {379040000,1}, {379041000,1}, {379042000,1}, {379236000,1} }, -- rogue
	[9] = { {330310014,1}, {379046000,1}, {379044000,50}, {379236000,2} }, -- buyucu
	[11] = { {379047000,1}, {379236000,1}, {379067000,1} }, -- rahip
};

-- NPC olayi (QUEST_HELPER): client "Wake Up" deyince gelir; client bu menuyu gostermeden 1. dugmeyi secer.
if (EVENT == 100) then
	SelectMsg(UID, 2, -1, 4064, NPC, 4062, 101, 4063, -1);
end

if (EVENT == 101) then
	local liste = ISTENEN[GetClass(UID) % 100];
	local uygun = liste ~= nil and GetLevel(UID) >= SEVIYE and GetCoins(UID) >= UCRET;
	if (uygun) then
		for _, e in ipairs(liste) do
			if (HowmuchItem(UID, e[1]) < e[2]) then uygun = false; end
		end
	end
	if (uygun) then -- once hepsi denetlenir, sonra alinir
		for _, e in ipairs(liste) do RobItem(UID, e[1], e[2]); end
		GoldLose(UID, UCRET);
		PromoteUser(UID);
	end
end
