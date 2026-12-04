-- ITEM.Description içindeki Türkçe metinlerin İngilizceye çevirisi (fast, 2026-12-04). Onaydan sonra çalıştırılır; sonrasında GameServer yeniden başlatılmalı.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\esya-aciklama-2026-12-04.sql
-- Tek işlem: eski metin beklenenden farklıysa hiçbir şey değişmez. Yedek: ITEM_ACIKLAMA_YEDEK_20261204 (Num, Description).
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID('ITEM_ACIKLAMA_YEDEK_20261204') IS NOT NULL THROW 50000, 'ITEM_ACIKLAMA_YEDEK_20261204 zaten var; durduruldu', 1;
BEGIN TRAN;
SELECT Num, Description INTO ITEM_ACIKLAMA_YEDEK_20261204 FROM ITEM WHERE Num IN (191346000, 191347000, 346390000, 346391000, 346600000, 346700000, 346800000, 346900000, 347000000, 347100000, 347200000, 347300000, 347400000, 347500000, 347600000, 347700000, 352900000, 353000000, 354000000, 379258000, 389132000, 389135000, 389391000, 389392000, 389393000, 389394000, 399281685, 399281915, 399281916, 399281917, 399282686, 399282918, 399282919, 399282920, 399292764, 399292921, 399292922, 399292923, 399295859, 399295925, 399295926, 399295927, 399300000, 399300914, 501620000, 508056000, 508057000, 508073000, 508116000, 508117000, 508118000, 508121000, 508122000, 700002000, 700009000, 700012000, 700038000, 700039000, 700042000, 700079000, 700082000, 700083000, 700084000, 700088000, 700089000, 700091000, 700092000, 700093000, 700094000, 700095000, 700111000, 700112000, 700113000, 700191000, 800170000, 800180000, 800230000, 800240000, 800260000, 800270000, 800360000, 800370000, 800386000, 800387000, 800389000, 800420000, 800440000, 800450000, 800605000, 800610000, 800620000, 800880754, 800880950, 800880951, 800880961, 810150000, 810163000, 810431970, 810433972, 810434973, 810713000, 810921000, 810922000, 810923000, 810924000, 810931953, 814038000, 814039000, 814613000, 814623000, 814633000, 814643000, 814664796, 850680000, 900124000, 910925000, 910926000, 914009000, 930521000, 931657000, 931666000, 931705000, 931706000, 931755000, 931765000, 931766000, 931775000, 950680000);
IF @@ROWCOUNT <> 128 THROW 50001, 'Yedeklenen satır sayısı beklenenden farklı', 1;

UPDATE ITEM SET Description = 'All dropped items are collected in your inventory.|<font color=@#3399FF@>Can be obtained from [Miner] Jaro at the mine.</font>|<font color=@#009d25@>Can be used by equipping it in the weapon slot.</font>'
 WHERE Num IN (191346000, 389132000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Çikan tüm itemler Invertorynizde birikir.|<font color=@#3399FF@>Madende [Miner] Jaro''dan temin edebilirsiniz.</font>|<font color=@#009d25@>Weapon slotuna takarak kullanilabilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 2 THROW 50002, 'Eski açıklama beklenenden farklı: 191346000', 1;
UPDATE ITEM SET Description = 'Dropped items go to your  <b><font color=@#B3AEFF@>Inventory</font></b>  and stay there.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Can be used by equipping it in the weapon slot.</font>'
 WHERE Num IN (191347000, 389135000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Çikan itemler  <b><font color=@#B3AEFF@>Invertorynizde</font></b>  birikir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Weapon slotuna takarak kullanilabilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 2 THROW 50002, 'Eski açıklama beklenenden farklı: 191347000', 1;
UPDATE ITEM SET Description = 'Infinity Cure Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 803.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (346390000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Infinity Cure Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 803.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 346390000', 1;
UPDATE ITEM SET Description = 'Infinity Cure|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 803.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (346391000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Infinity Cure|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 803.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 346391000', 1;
UPDATE ITEM SET Description = '1 TL converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (346600000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('1 TL''nin iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 346600000', 1;
UPDATE ITEM SET Description = '5 TL converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (346700000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('5 TL''nin iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 346700000', 1;
UPDATE ITEM SET Description = '10 TL converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (346800000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('10 TL''nin iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 346800000', 1;
UPDATE ITEM SET Description = '20 TL converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (346900000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('20 TL''nin iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 346900000', 1;
UPDATE ITEM SET Description = '50 TL converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (347000000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('50 TL''nin iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 347000000', 1;
UPDATE ITEM SET Description = '100 TL converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (347100000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('100 TL''nin iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 347100000', 1;
UPDATE ITEM SET Description = '1K NP converted into an item.|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (347200000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('1K NP''nin iteme dönüstürülmüs halidir.|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 347200000', 1;
UPDATE ITEM SET Description = '3K NP converted into an item.|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (347300000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('3K NP''nin iteme dönüstürülmüs halidir.|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 347300000', 1;
UPDATE ITEM SET Description = '5K NP converted into an item.|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (347400000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('5K NP''nin iteme dönüstürülmüs halidir.|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 347400000', 1;
UPDATE ITEM SET Description = '1M EXP converted into an item.|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (347500000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('1M EXP''in iteme dönüstürülmüs halidir.|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 347500000', 1;
UPDATE ITEM SET Description = '100 Cash converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (347600000, 347700000, 700082000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('100 Cash''in iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 3 THROW 50002, 'Eski açıklama beklenenden farklı: 347600000', 1;
UPDATE ITEM SET Description = 'Adds to the upgrade rate.|<font color=@#3399FF@>Premium gift & sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (352900000, 353000000, 354000000, 700002000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Upgrade Orani Eklenecektir.|<font color=@#3399FF@>Premium hediyesi & Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 4 THROW 50002, 'Eski açıklama beklenenden farklı: 352900000', 1;
UPDATE ITEM SET Description = 'Adds to the upgrade rate.|<font color=@#3399FF@>Premium gift & sold in the Power Up Store.</font>|<font color=@#009d25@>Used to upgrade Reverse items.</font>'
 WHERE Num IN (379258000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Upgrade Orani Eklenecektir.|<font color=@#3399FF@>Premium hediyesi & Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Reverse itemleri upgrade etmeniz içindir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 379258000', 1;
UPDATE ITEM SET Description = 'Can be exchanged at Chaotic Generator.|<font color=@#EA00FF@><b>Can be exchanged at the Chaotic Generator NPC in Moradon.</b></font>'
 WHERE Num IN (389391000, 389392000, 389393000, 389394000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Can be exchanged at Chaotic Generator.|<font color=@#EA00FF@><b>Moradon''da bulunan Chaotic Generator adli NPC''den kirdirabilirsiniz.</b></font>' AS varchar(512)));
IF @@ROWCOUNT <> 4 THROW 50002, 'Eski açıklama beklenenden farklı: 389391000', 1;
UPDATE ITEM SET Description = 'DC Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>'
 WHERE Num IN (399281685, 399281915, 399281916, 399281917) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('DC Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 4 THROW 50002, 'Eski açıklama beklenenden farklı: 399281685', 1;
UPDATE ITEM SET Description = 'EXP Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>'
 WHERE Num IN (399282686, 399282918, 399282919, 399282920) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('EXP Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 4 THROW 50002, 'Eski açıklama beklenenden farklı: 399282686', 1;
UPDATE ITEM SET Description = 'WAR Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>|<b><font WAR Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>'
 WHERE Num IN (399292764, 399292921, 399292922, 399292923) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('WAR Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>|<b><font WAR Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 4 THROW 50002, 'Eski açıklama beklenenden farklı: 399292764', 1;
UPDATE ITEM SET Description = 'SWITCHING Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>'
 WHERE Num IN (399295859, 399295925, 399295926, 399295927) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('SWITCHING Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 4 THROW 50002, 'Eski açıklama beklenenden farklı: 399295859', 1;
UPDATE ITEM SET Description = '30 Days ~ CLAN Premium|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (399300000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('30 Günlük ~ CLAN Premium|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 399300000', 1;
UPDATE ITEM SET Description = 'Clan Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>|<b><font WAR Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>'
 WHERE Num IN (399300914) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Clan Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>|<b><font WAR Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 399300914', 1;
UPDATE ITEM SET Description = 'All dropped items go to the  <b><font color=@#B3AEFF@>Inn Hostess</font></b> NPC.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Can be used by equipping it in the pet slot.</font>'
 WHERE Num IN (501620000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Çikan tüm itemler  <b><font color=@#B3AEFF@>Inn Hostess</font></b> ''e gider.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Pet slotuna takarak kullanilabilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 501620000', 1;
UPDATE ITEM SET Description = 'Minerva Helmet can be exchanged with [Vendor] Hemes.|<font color=@#3399FF@>Moradon coordinates: 839,588</font>'
 WHERE Num IN (508056000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Minerva Helmet [Vendor] Hemes''den kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 839,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 508056000', 1;
UPDATE ITEM SET Description = 'Minerva Armor can be exchanged with [Vendor] Hemes.|<font color=@#3399FF@>Moradon coordinates: 839,588</font>'
 WHERE Num IN (508057000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Minerva Armor [Vendor] Hemes''den kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 839,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 508057000', 1;
UPDATE ITEM SET Description = 'Minerva Package can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 839,588</font>|<font color=@#009d25@>You need 2 empty slots.</font>'
 WHERE Num IN (508073000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Minerva Paketi [Vendor] Kaira''dan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 839,588</font>|<font color=@#009d25@>Üzerinizde 2 slot bos olmali</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 508073000', 1;
UPDATE ITEM SET Description = 'Can be traded for a different Valkyrie with [Vendor] Iruta.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 840.588 > Can be exchanged with [Vendor] Hemes.</font>'
 WHERE Num IN (508116000, 508117000, 800170000, 800180000, 800230000, 800240000, 800260000, 800270000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('[Vendor] Iruta npc''den farkli valkrie ile takas edebilirsiniz.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 840.588 > [Vendor] Hemes''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 8 THROW 50002, 'Eski açıklama beklenenden farklı: 508116000', 1;
UPDATE ITEM SET Description = 'Yeniceri Helmet [3 Days] can be exchanged with [Vendor] Hemes.|<font color=@#3399FF@>Moradon coordinates: 839,588</font>'
 WHERE Num IN (508118000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Yeni Çeri Helmet [3 GÜNLÜK] [Vendor] Hemes''den kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 839,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 508118000', 1;
UPDATE ITEM SET Description = 'Golden Fishing rod voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (508121000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Golden Fishing rod voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 508121000', 1;
UPDATE ITEM SET Description = 'Golden Mattock rod voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (508122000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Golden Mattock rod voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 508122000', 1;
UPDATE ITEM SET Description = 'Always yields an item (100%).|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Used to obtain a weapon, armor or accessory.</font>'
 WHERE Num IN (700009000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('%100 Item çikarmaktadir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Weapon & armor veya aksesuar çikarmaniz içindir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700009000', 1;
UPDATE ITEM SET Description = 'Your dog collects boxes automatically.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Can be used by taking out the pet and equipping it in its inventory.</font>'
 WHERE Num IN (700012000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Köpeginiz Otomatik kutulari toplar.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Peti çikarip invertorysine takarak kullanilabilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700012000', 1;
UPDATE ITEM SET Description = 'Dryad Money Fairy|<font color=@#3399FF@>The fairy gives you 100% more money.</font>|<b><font color=@#009d25@>Used by equipping it in the fairy slot.</font>'
 WHERE Num IN (700038000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Dryad Para Perisi|<font color=@#3399FF@>Peri size %100 para artisi saglar.</font>|<b><font color=@#009d25@>Peri slotuna takarak kullanilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700038000', 1;
UPDATE ITEM SET Description = 'Oreads Box Fairy|<font color=@#3399FF@>The fairy collects boxes for you.</font>|<b><font color=@#009d25@>Used by equipping it in the fairy slot.</font>'
 WHERE Num IN (700039000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Oreads Kutu Perisi|<font color=@#3399FF@>Peri sizin yerinize kutulari toplar.</font>|<b><font color=@#009d25@>Peri slotuna takarak kullanilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700039000', 1;
UPDATE ITEM SET Description = 'Alsaydes Ability Fairy|<font color=@#3399FF@>The fairy gives you special abilities.</font>|<b><font color=@#009d25@>Used by equipping it in the fairy slot.</font>'
 WHERE Num IN (700042000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Alsaydes Özellik Perisi|<font color=@#3399FF@>Peri size özellikler verir.</font>|<b><font color=@#009d25@>Peri slotuna takarak kullanilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700042000', 1;
UPDATE ITEM SET Description = '2100 Cash converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700079000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('2100 Cash''in iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700079000', 1;
UPDATE ITEM SET Description = '350 Cash converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700083000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('350 Cash''in iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700083000', 1;
UPDATE ITEM SET Description = '700 Cash converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700084000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('700 Cash''in iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700084000', 1;
UPDATE ITEM SET Description = '10000 Cash converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700088000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('10000 Cash''in iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700088000', 1;
UPDATE ITEM SET Description = '1200 Cash converted into an item.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700089000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('1200 Cash''in iteme dönüstürülmüs halidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700089000', 1;
UPDATE ITEM SET Description = 'Genie Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 803.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700091000, 700092000, 700093000, 700094000, 700095000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Genie Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 803.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 5 THROW 50002, 'Eski açıklama beklenenden farklı: 700091000', 1;
UPDATE ITEM SET Description = 'Offline Merchant Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700111000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Offline Merchant Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700111000', 1;
UPDATE ITEM SET Description = 'Scroll used to change your job.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700112000, 700113000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Job Degistirmeniz için kullanilan Kagittir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 2 THROW 50002, 'Eski açıklama beklenenden farklı: 700112000', 1;
UPDATE ITEM SET Description = 'Auto Loot + Genie Voucher Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 803.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (700191000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Auto Loot + Genie Voucher Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 803.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 700191000', 1;
UPDATE ITEM SET Description = 'NTS scroll used to change your race.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (800360000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Irk Degistirmek için kullanilan NTS kagidir.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800360000', 1;
UPDATE ITEM SET Description = 'CONT Recovery|<font color=@#3399FF@>If you leave your clan while carrying this item, your donated NP is returned.</font>|<font color=@#009d25@>Can be purchased from PUS.</font>'
 WHERE Num IN (800370000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('CONT Recovery|<font color=@#3399FF@>Bu item üzerinizdeyken Clandan çiktiginizda Bagislanan Np''ler geri gelir.</font>|<font color=@#009d25@>PUS''dan satin alinabilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800370000', 1;
UPDATE ITEM SET Description = 'Oreads Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (800386000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Oreads Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800386000', 1;
UPDATE ITEM SET Description = 'Alseids Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (800387000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Alseids Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800387000', 1;
UPDATE ITEM SET Description = 'Dryad Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (800389000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Dryad Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800389000', 1;
UPDATE ITEM SET Description = 'Use Soccer Uniform Certificate|Can be exchanged at [Peddler] Hemes|<font color=@#EA00FF@><b>Can be exchanged at the [Peddler] Hemes NPC in Moradon. </b></font>'
 WHERE Num IN (800420000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Use Soccer Uniform Certificate|Can be exchanged at [Peddler] Hemes|<font color=@#EA00FF@><b>Moradon''da bulunan [Peddler] Hemes Adli NPC''den kirdirabilirsiniz. </b></font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800420000', 1;
UPDATE ITEM SET Description = 'Bag with 12 extra inventory slots|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 732.546 > Can be exchanged with [Familiar Tamer] Kate.</font>'
 WHERE Num IN (800440000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Invertory için ek 12 slotluk çanta|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 732.546 > [Familiar Tamer] Kateden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800440000', 1;
UPDATE ITEM SET Description = 'Automatic Pet Looting Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 732.546 > Can be exchanged with [Familiar Tamer] Kate.</font>'
 WHERE Num IN (800450000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Automatic Pet Looting Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 732.546 > [Familiar Tamer] Kateden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800450000', 1;
UPDATE ITEM SET Description = 'Infinity Arrow Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 803.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (800605000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Infinity Arrow Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 803.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800605000', 1;
UPDATE ITEM SET Description = 'Automatic Mining Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (800610000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Automatic Mining Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800610000', 1;
UPDATE ITEM SET Description = 'Automatic Fishing Voucher|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 797.546 > Can be exchanged with [VIP Manager] Juliane.</font>'
 WHERE Num IN (800620000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Automatic Fishing Voucher|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 797.546 > [VIP Manager] Julianeden kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800620000', 1;
UPDATE ITEM SET Description = 'Platinum Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>'
 WHERE Num IN (800880754) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Platinum Premium  [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 800880754', 1;
UPDATE ITEM SET Description = 'Platinum Premium can be exchanged with [Vendor] Kaira.|<font color=@#3399FF@>Moradon coordinates: 842,588</font>'
 WHERE Num IN (800880950, 800880951, 800880961) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Platinum Premiumu [Vendor] Kairadan kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 842,588</font>' AS varchar(512)));
IF @@ROWCOUNT <> 3 THROW 50002, 'Eski açıklama beklenenden farklı: 800880950', 1;
UPDATE ITEM SET Description = 'Map of Chaos exchange: [White Shadow Captain] Osiris.|<font color=@#3399FF@>Moradon coordinates: 865,534</font>|<font color=@#009d25@>Purchased from PUS; single use.</font>'
 WHERE Num IN (810150000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Map of Chaos Exhange [White Shadow Captain] Osiris''den kirdirabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 865,534</font>|<font color=@#009d25@>PUS''dan satin alinir ve 1 kullanimliktir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810150000', 1;
UPDATE ITEM SET Description = 'Can be exchanged at [Peddler]Hemes|<font color=@#EA00FF@><b>Can be exchanged at the [Peddler] Hemes NPC in Moradon.</b></font>'
 WHERE Num IN (810163000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Can be exchanged at [Peddler]Hemes|<font color=@#EA00FF@><b>Moradon''da Bulunan [Peddler]Hemes Adli NPC''den Kirdirabilirsiniz.</b></font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810163000', 1;
UPDATE ITEM SET Description = 'Solar Tattoo|<font color=@#3399FF@>Moradon coordinates: 842,588</font>|<font color=@#009d25@>You can buy the Tattoo from PUS or win it in events.</font>'
 WHERE Num IN (810431970) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Solar Tattoo|<font color=@#3399FF@>Maradon kordinat; 842,588</font>|<font color=@#009d25@>Tattoo''yu PUS''tan alabilir veya event''ten kazanabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810431970', 1;
UPDATE ITEM SET Description = 'Stella Tattoo|<font color=@#3399FF@>Moradon coordinates: 842,588</font>|<font color=@#009d25@>You can buy the Tattoo from PUS or win it in events.</font>'
 WHERE Num IN (810433972) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Stella Tattoo|<font color=@#3399FF@>Maradon kordinat; 842,588</font>|<font color=@#009d25@>Tattoo''yu PUS''tan alabilir veya event''ten kazanabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810433972', 1;
UPDATE ITEM SET Description = 'Nimbus Tattoo|<font color=@#3399FF@>Moradon coordinates: 842,588</font>|<font color=@#009d25@>You can buy the Tattoo from PUS or win it in events.</font>'
 WHERE Num IN (810434973) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Nimbus Tattoo|<font color=@#3399FF@>Maradon kordinat; 842,588</font>|<font color=@#009d25@>Tattoo''yu PUS''tan alabilir veya event''ten kazanabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810434973', 1;
UPDATE ITEM SET Description = 'Lunar Tattoo Voucher [15 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (810713000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Lunar Tattoo Voucher [15 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810713000', 1;
UPDATE ITEM SET Description = 'Solar Tattoo Voucher [1 Day]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (810921000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Solar Tattoo Voucher [1 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810921000', 1;
UPDATE ITEM SET Description = 'Solar Tattoo Voucher [3 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (810922000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Solar Tattoo Voucher [3 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810922000', 1;
UPDATE ITEM SET Description = 'Solar Tattoo Voucher [7 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (810923000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Solar Tattoo Voucher [7 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810923000', 1;
UPDATE ITEM SET Description = 'Solar Tattoo Voucher [15 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (810924000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Solar Tattoo Voucher [15 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810924000', 1;
UPDATE ITEM SET Description = 'Lunar Tattoo|<font color=@#3399FF@>Moradon coordinates: 842,588</font>|<font color=@#009d25@>You can buy the Tattoo from PUS or win it in events.</font>'
 WHERE Num IN (810931953) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Lunar Tattoo|<font color=@#3399FF@>Maradon kordinat; 842,588</font>|<font color=@#009d25@>Tattoo''yu PUS''tan alabilir veya event''ten kazanabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 810931953', 1;
UPDATE ITEM SET Description = '1 Day ~ Oreads Voucher|<font color=@#3399FF@>~Event item.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (814038000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('1 Günlük ~ Oreads Voucher|<font color=@#3399FF@>~Event Itemidir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 814038000', 1;
UPDATE ITEM SET Description = '3 Days ~ Oreads Voucher|<font color=@#3399FF@>~Event item.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (814039000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('3 Günlük ~ Oreads Voucher|<font color=@#3399FF@>~Event Itemidir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 814039000', 1;
UPDATE ITEM SET Description = 'War Tattoo Voucher [1 Day]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (814613000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('War Tattoo Voucher [1 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 814613000', 1;
UPDATE ITEM SET Description = 'War Tattoo Voucher [3 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (814623000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('War Tattoo Voucher [3 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 814623000', 1;
UPDATE ITEM SET Description = 'War Tattoo Voucher [7 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (814633000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('War Tattoo Voucher [7 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 814633000', 1;
UPDATE ITEM SET Description = 'War Tattoo Voucher [15 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (814643000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('War Tattoo Voucher [15 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 814643000', 1;
UPDATE ITEM SET Description = 'War Tattoo|<font color=@#3399FF@>Moradon coordinates: 842,588</font>|<font color=@#009d25@>You can buy the Tattoo from PUS or win it in events.</font>'
 WHERE Num IN (814664796) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('War Tattoo|<font color=@#3399FF@>Maradon kordinat; 842,588</font>|<font color=@#009d25@>Tattoo''yu PUS''tan alabilir veya event''ten kazanabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 814664796', 1;
UPDATE ITEM SET Description = 'Auto ~ Collects all boxes within 50 meters.|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Can be used by equipping it in the pet slot.</font>'
 WHERE Num IN (850680000, 950680000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Auto ~ 50 Metre alan içindeki tüm kutulari toplar.|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Pet slotuna takarak kullanilabilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 2 THROW 50002, 'Eski açıklama beklenenden farklı: 850680000', 1;
UPDATE ITEM SET Description = 'Map of Chaos is available from [White Shadow Captain] Osiris.|<font color=@#3399FF@>Moradon coordinates: 865,534</font>|<font color=@#009d25@>Free from Osiris, or can be purchased from PUS.</font>'
 WHERE Num IN (900124000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Map of Chaos [White Shadow Captain] Osiris''den Alabilirsiniz.|<font color=@#3399FF@>Maradon kordinat; 865,534</font>|<font color=@#009d25@>Osiris''den ücretsiz veya PUS''dan satin alinabilir.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 900124000', 1;
UPDATE ITEM SET Description = 'Lunar Tattoo Voucher [3 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (910925000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Lunar Tattoo Voucher [3 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 910925000', 1;
UPDATE ITEM SET Description = 'Lunar Tattoo Voucher [7 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (910926000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Lunar Tattoo Voucher [7 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 910926000', 1;
UPDATE ITEM SET Description = 'Stellar Tattoo Voucher [1 Day]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (914009000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Stellar Tattoo Voucher [1 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 914009000', 1;
UPDATE ITEM SET Description = '7 Days ~ Oreads Voucher|<font color=@#3399FF@>~Event item.</font>|<font color=@#009d25@>Moradon > 842.588 > Can be exchanged with [Vendor] Kaira.</font>'
 WHERE Num IN (930521000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('7 Günlük ~ Oreads Voucher|<font color=@#3399FF@>~Event Itemidir.</font>|<font color=@#009d25@>Maradon > 842.588 > [Vendor] Kairadan kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 930521000', 1;
UPDATE ITEM SET Description = 'Stellar Tattoo Voucher [15 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931657000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Stellar Tattoo Voucher [15 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931657000', 1;
UPDATE ITEM SET Description = 'Stellar Tattoo Voucher [7 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931666000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Stellar Tattoo Voucher [7 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931666000', 1;
UPDATE ITEM SET Description = 'Nimbus Tattoo Voucher [1 Day]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931705000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Nimbus Tattoo Voucher [1 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931705000', 1;
UPDATE ITEM SET Description = 'Lunar Tattoo Voucher [1 Day]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931706000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Lunar Tattoo Voucher [1 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931706000', 1;
UPDATE ITEM SET Description = 'Nimbus Tattoo Voucher [3 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931755000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Nimbus Tattoo Voucher [3 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931755000', 1;
UPDATE ITEM SET Description = 'Nimbus Tattoo Voucher [7 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931765000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Nimbus Tattoo Voucher [7 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931765000', 1;
UPDATE ITEM SET Description = 'Stellar Tattoo Voucher [3 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931766000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Stellar Tattoo Voucher [3 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931766000', 1;
UPDATE ITEM SET Description = 'Nimbus Tattoo Voucher [15 Days]|<font color=@#3399FF@>Sold in the Power Up Store.</font>|<font color=@#009d25@>Moradon > 847.588 > Can be exchanged with [Vendor] Iruta.</font>'
 WHERE Num IN (931775000) AND CONVERT(varbinary(1024), Description) = CONVERT(varbinary(1024), CAST('Nimbus Tattoo Voucher [15 GÜNLÜK]|<font color=@#3399FF@>Power Up Store''de satilmaktadir.</font>|<font color=@#009d25@>Maradon > 847.588 > [Vendor] Iruta npc''den  kirabilirsiniz.</font>' AS varchar(512)));
IF @@ROWCOUNT <> 1 THROW 50002, 'Eski açıklama beklenenden farklı: 931775000', 1;

COMMIT;
PRINT 'Tamam: 128 açıklama çevrildi; yedek ITEM_ACIKLAMA_YEDEK_20261204.';

-- GERİ ALMA (elle çalıştır, sonra GameServer yeniden başlat):
-- SET XACT_ABORT ON; BEGIN TRAN; UPDATE i SET Description = y.Description FROM ITEM i JOIN ITEM_ACIKLAMA_YEDEK_20261204 y ON y.Num = i.Num; COMMIT;
