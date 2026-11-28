-- Coin ve bar eşyalarına tam fiyat satış kuralı (2026-11-28)
-- SellPrice = 1 bayrak: mağazaya alış fiyatının tamamıyla satılır
-- Myko veritabanında zaten var; kontrol amaçlı SQL

-- Geri alma: bu satırlar çalıştırılmazsa sunucu davranışı değişmez
-- RESTORE DATABASE LILITH_MYKO FROM DISK = 'yolu/LILITH_MYKO.bak' (tam yedek için)

-- Kontrol: coin ve bar eşyaları (SellPrice = 1)
SELECT Num, strName, BuyPrice, SellPrice FROM ITEM
WHERE SellPrice = 1
AND strName IN ('Gold Coin', 'Silver Coin', 'Bronze Coin', 'Gold bar', 'Silver bar')
ORDER BY Num;
