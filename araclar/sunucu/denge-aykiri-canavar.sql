-- Savaş dengesi P4 + P6 (2026-11-22, kullanıcı onayı). Kaynak: docs/raporlar/2026-11-21-savas-dengesi-analizi.md (B5, B7).
-- P4: seviye bandının medyanının çok üstünde exp/altın veren yerleşik canavarlar band medyanına çekilir.
-- P6: Troll Warrior 1742 hasarı (6016) kullanıcı kararıyla 3700 (diğer varyantlar 3760).
-- Geri almak için: UPDATE m SET sLevel=y.sLevel, iExp=y.iExp, iMoney=y.iMoney, sDamage=y.sDamage FROM K_MONSTER m JOIN K_MONSTER_YEDEK_20261122 y ON y.sSid=m.sSid;
IF OBJECT_ID('K_MONSTER_YEDEK_20261122') IS NULL SELECT * INTO K_MONSTER_YEDEK_20261122 FROM K_MONSTER;
UPDATE K_MONSTER SET sLevel=45, iExp=5250,  iMoney=200 WHERE sSid IN (7001,7002);     -- Orc bandit / archer: L10 yazıyor, exp 29-40k (gücü L~45)
UPDATE K_MONSTER SET iExp=2625  WHERE sSid IN (1150,6927,602);                       -- Skeleton L31, paralyzer L37, Wild smilodon L39
UPDATE K_MONSTER SET iExp=1356  WHERE sSid=503;                                      -- Shadow seeker L29
UPDATE K_MONSTER SET iExp=6212  WHERE sSid=1691;                                     -- Orc sniper L60
UPDATE K_MONSTER SET iExp=8750,  iMoney=300 WHERE sSid IN (2802,2805,2808);          -- Orc bandit L60 elitleri
UPDATE K_MONSTER SET iExp=13750, iMoney=400 WHERE sSid IN (2803,2806,2809);          -- Orc bandit L70 elitleri
UPDATE K_MONSTER SET sDamage=3700 WHERE sSid=1742;                                   -- Troll Warrior (6016 -> 3700)
