# Oyun içindeki İngilizce metinler (ross, 2026-12-04)

Müdür için: YAPILACAKLAR "Eski İngilizce sistem mesajları" kararı. Kaynak: client ve protokol kodundaki metinler, orijinal `Texts_us.tbl` ile karşılaştırıldı.
Dışarıda bırakılanlar: eşya adları/açıklamaları, giriş hataları (zaten Türkçeye çevriliyor), düğme ve alan adları (orijinal arayüz).

Sayılar: orijinalle aynı 25, orijinale benzeyen 31, bizim yazdığımız 167.

## 1) Orijinal oyun metniyle aynı (İngilizce kalır önerisi)

| Metin | Yer | Tablo no |
|---|---|---|
| Unconfirmed race | arayuz/esyaBilgisi.ts:51 | 3609 |
| Your inventory is full. | main.ts:1242 | 10714 |
| In progress | arayuz/oyunArayuzu.ts:832 | 7401 |
| Quit party | arayuz/oyunArayuzu.ts:1527 | 8401 |
| Seeking party | arayuz/oyunArayuzu.ts:1528 | 8402 |
| Block party | arayuz/oyunArayuzu.ts:1529 | 8403 |
| Allow party | arayuz/oyunArayuzu.ts:1530 | 8404 |
| Join clan | arayuz/oyunArayuzu.ts:1533 | 12803 |
| Quit clan | arayuz/oyunArayuzu.ts:1534 | 8601 |
| Ban from clan | arayuz/oyunArayuzu.ts:1535 | 8602 |
| Required level … | arayuz/oyunArayuzu.ts:1859 | 4541 |
| Empty slot | arayuz/secimEkrani.ts:85 | 14040 |
| A great blacksmith like me is hard to find. Tell me if you need anything... | main.ts:1170 | 3301 |
| Walk away. | main.ts:1175 | 10603 |
| This item cannot be sold. | main.ts:1224 | 16607 |
| You cannot enter during the Castle Siege War. | main.ts:1301 | 6612 |
| You cannot enter during the Lunar War. | main.ts:1301 | 6611 |
| You cannot enter when you have 0 national points. | main.ts:1301 | 6613 |
| Casting failed. | protokol/beceri.ts:8 | 4002 |
| You cannot form a party because of the level difference. | protokol/parti.ts:30 | 3408 |
| You cannot form a party with a user from the other nation. | protokol/parti.ts:31 | 3407 |
| A clan party cannot invite users from a different clan. | protokol/parti.ts:32 | 3416 |
| You cannot form a party with a user in a different zone. | protokol/parti.ts:33 | 3417 |
| You cannot form a party with this user. | protokol/parti.ts:35 | 3419 |
| You cannot form a party in this region. | protokol/parti.ts:37 | 3430 |

## 2) Orijinal metne çok benzeyen (orijinalden uyarlanmış olabilir; kullanıcı karar versin)

| Bizdeki | Orijinaldeki (tablo no) | Yer |
|---|---|---|
| This zone is not available yet. | This race is not available yet. (1910) | arayuz/isinlanmaPenceresi.ts:77 |
| You do not have enough Coin. | You don't have enough Coins. (1702) | main.ts:1241 |
| Your warehouse is full. | Your inventory is full. (10714) | main.ts:1133 |
| There are no stat points to reset. | There are no points to reset. (6087) | arayuz/oyunArayuzu.ts:1743 |
| Are you sure you want to destroy …? | Are you sure you want to exit? (1502) | arayuz/oyunArayuzu.ts:1921 |
| … is not available. | Clan is not available. (30030) | main.ts:536 |
| Not enough MP. | Skill Failed - Not enough MP (3004) | main.ts:541 |
| You are out of arrows. | You are out. (16004) | main.ts:545 |
| You are not in a party. | You are already in a party. (15616) | main.ts:733 |
| … is not online. | %s is online. (2734) | main.ts:746 |
| You cannot equip this item. | You cannot repair this item. (7615) | main.ts:876 |
| You have been revived. | You have been entered. (16003) | main.ts:1868 |
| You are too far from the merchant. | You are too far away from the object. (1914) | main.ts:1066 |
| This item cannot be repaired. | This item cannot be traded (4596) | main.ts:1075 |
| You are too far from the bank. | You are too far away from the object. (1914) | main.ts:1108 |
| Clan creation is not available yet. | Clan is not available. (30030) | main.ts:1182 |
| You are too far from the NPC. | You are too far away from the NPC. (6116) | main.ts:1344 |
| … has been defeated. | - %s has been defeated by %s - (7108) | main.ts:1614 |
| You were slain by …. | You were attacked by %s. (3030) | oyun/sunucuDunyasi.ts:353 |
| … joined the party. | has joined the party. (3405) | main.ts:1835 |
| You left the party. | You have left the party. (15613) | main.ts:1836 |
| … left the party. | %s has left the party. (15614) | main.ts:1836 |
| … is now the party leader. | is Party Leader (3432) | main.ts:1838 |
| You need to be at least level … to enter. | You need to be at least level %d. (6610) | main.ts:1850 |
| … has been defeated. | - %s has been defeated by %s - (7108) | oyun/sunucuDunyasi.ts:306 |
| You do not have enough Noah. | You don't have enough Coins. (1702) | protokol/magaza.ts:6 |
| The party is full. | The tower is full (16805) | protokol/parti.ts:29 |
| You cannot form a party with a user that is not online. | You cannot form a party with a user that's not online. (3418) | protokol/parti.ts:34 |
| Not the same clan. | Not a same clan (3420) | protokol/parti.ts:36 |
| You cannot invite this player to a party. The invitee does not have the required item. | You cannot invite this player to a party. Invitee does not have required item (37309) | protokol/parti.ts:38 |
| Party request failed (…). | Request a party (12801) | protokol/parti.ts:65 |

## 3) Bizim yazdığımız İngilizce metinler (Türkçeye çevrilecek adaylar)

### Arayüz pencereleri (38)

| Metin | Yer |
|---|---|
| My five scouts are patrolling Krowaz's land. Find them and bring me the reconnaissance diaries they write. | arayuz/diyalogPenceresi.ts:40 |
| Fresh goods for sale! Take a look and see if anything catches your eye. | arayuz/diyalogPenceresi.ts:41 |
| Total users: 0 | arayuz/oyunArayuzu.ts:234 |
| Current Connections: 0 users | arayuz/oyunArayuzu.ts:234 |
| You have no Coin to deposit. | arayuz/oyunArayuzu.ts:591 |
| There is no Coin in the warehouse. | arayuz/oyunArayuzu.ts:591 |
| How much Coin do you want to deposit? | arayuz/oyunArayuzu.ts:593 |
| How much Coin do you want to withdraw? | arayuz/oyunArayuzu.ts:593 |
| How many do you want to deposit? | arayuz/oyunArayuzu.ts:643 |
| How many do you want to withdraw? | arayuz/oyunArayuzu.ts:643 |
| Complete it | arayuz/oyunArayuzu.ts:832 |
| Repair mode: right-click an item to repair it. Press Esc or close the window to stop. | arayuz/oyunArayuzu.ts:875 |
| … is a passive skill and cannot be placed on the skill bar. | arayuz/oyunArayuzu.ts:1051 |
| … requires … skill points in this tree. | arayuz/oyunArayuzu.ts:1052 |
| … requires level …. | arayuz/oyunArayuzu.ts:1052 |
| … is a passive skill: it works automatically and is not placed on the skill bar. | arayuz/oyunArayuzu.ts:1058 |
| The skill bar is full. | arayuz/oyunArayuzu.ts:1060 |
| Skill bar position was reset. | arayuz/oyunArayuzu.ts:1087 |
| Switch the bar between vertical and horizontal | arayuz/oyunArayuzu.ts:1108 |
| Locked: the bar cannot be moved (click to unlock) | arayuz/oyunArayuzu.ts:1117 |
| Unlocked: drag the ball to move the bar (click to lock) | arayuz/oyunArayuzu.ts:1117 |
| Damage: …% of weapon damage (arrow) | arayuz/oyunArayuzu.ts:1154 |
| … per second for … s | arayuz/oyunArayuzu.ts:1158 |
| Heals … per second for … s | arayuz/oyunArayuzu.ts:1158 |
| Drag to move | arayuz/oyunArayuzu.ts:1256 |
| Passive skill | arayuz/oyunArayuzu.ts:1857 |
| Private chat: type /name message. | arayuz/oyunArayuzu.ts:1328 |
| Not enough MP to shout (needs … MP). | arayuz/oyunArayuzu.ts:1375 |
| Enter the name of the friend to add. | arayuz/oyunArayuzu.ts:1713 |
| Your friend list is full. | arayuz/oyunArayuzu.ts:1716 |
| … is already on your friend list. | arayuz/oyunArayuzu.ts:1717 |
| Stat points reset: … points returned. | arayuz/oyunArayuzu.ts:1743 |
| Required points … | arayuz/oyunArayuzu.ts:1859 |
| Not available yet | arayuz/oyunArayuzu.ts:1860 |
| Only potions and skills can be placed on the skill bar. | arayuz/oyunArayuzu.ts:1907 |
| Drag an item here to destroy it | arayuz/oyunArayuzu.ts:1914 |
| Locked: this window cannot be moved or resized (click to unlock) | arayuz/serbestPencere.ts:121 |
| Unlocked: drag the tab label to move, the corners to resize (click to lock) | arayuz/serbestPencere.ts:121 |

### Parti, ganimet, mağaza (protokol iletileri) (8)

| Metin | Yer |
|---|---|
| How many do you want to sell? | arayuz/magazaPenceresi.ts:123 |
| How many do you want to buy? | arayuz/magazaPenceresi.ts:131 |
| Repair mode: click an item in your inventory to repair it. | arayuz/magazaPenceresi.ts:169 |
| The transaction failed. | protokol/magaza.ts:6 |
| You cannot take that item. | protokol/ganimet.ts:11 |
| You cannot carry any more weight. | protokol/ganimet.ts:11 |
| The transaction is not valid. | protokol/magaza.ts:6 |
| You cannot carry that much weight. | protokol/magaza.ts:6 |

### Diğer (1)

| Metin | Yer |
|---|---|
| Deleting characters is not available yet. | arayuz/secimEkrani.ts:23 |

### Genel oyun iletileri (103)

| Metin | Yer |
|---|---|
| Loading terrain… | main.ts:115 |
| Loading objects… | main.ts:119 |
| Loading characters… | main.ts:140 |
| Party invitations need a server connection. | main.ts:165 |
| Click a player first, then press Party. | main.ts:167 |
| You invited … to a party. | main.ts:169 |
| You cannot sit down during combat. | main.ts:265 |
| You sit down. Health and mana recover quickly. | main.ts:269 |
| You stand up. | main.ts:269 |
| You are running. | main.ts:272 |
| You are walking. | main.ts:272 |
| The skill | main.ts:285 |
| You cannot use skills while blinking. | main.ts:534 |
| … is active for … seconds. | main.ts:506 |
| Area targeting cancelled. | main.ts:516 |
| …: left-click to cast, right-click or Esc to cancel. | main.ts:520 |
| This skill is not available on the server yet. | main.ts:531 |
| … requires … skill points in this tree. | main.ts:538 |
| … requires level …. | main.ts:538 |
| … is not ready yet. | main.ts:540 |
| You need to equip a bow first. | main.ts:544 |
| … needs a server connection. | main.ts:564 |
| The target is too far away. | main.ts:560 |
| Select a target first. | main.ts:1031 |
| … cannot be used yet. | main.ts:565 |
| … is active for … seconds. | main.ts:584 |
| Stat points are reset by an NPC. | main.ts:600 |
| You equipped …. | main.ts:877 |
| You unequipped …. | main.ts:889 |
| You cannot move the item there. | main.ts:696 |
| Caution: HP is less than 50%, does not meet the required amount to be moved to town. | main.ts:625 |
| You returned to town. | main.ts:631 |
| Skill points need a server connection. | main.ts:649 |
| You have no skill points left. | main.ts:650 |
| Welcome to KnightEmpire! | main.ts:1708 |
| Hunt monsters, open the chests they drop and level up. | main.ts:670 |
| You are in a safe town. Explore with WASD or by clicking the ground. | main.ts:670 |
| Cannot switch characters: browser storage is blocked. | main.ts:708 |
| Switching to …… the game will reload. | main.ts:709 |
| Resetting your stat points… the game will reload. | main.ts:718 |
| You destroyed …. | main.ts:828 |
| You cannot destroy that item. | main.ts:832 |
| You destroyed …. | main.ts:834 |
| You cannot equip …: it can only be used by the … class. | main.ts:843 |
| You cannot equip …: you need level …. | main.ts:844 |
| You cannot equip …: you need … …. | main.ts:846 |
| You unequipped …. | main.ts:861 |
| You obtained … Coin. | main.ts:931 |
| You obtained …. | main.ts:936 |
| You obtained …. | main.ts:951 |
| You obtained … Coin. | main.ts:954 |
| Sound is off. | main.ts:1007 |
| Sound is on. | main.ts:1007 |
| There is no NPC nearby. | main.ts:1023 |
| Auto attack on. | main.ts:1027 |
| Auto attack off. | main.ts:1029 |
| Player names are shown. | main.ts:1039 |
| Player names are hidden. | main.ts:1039 |
| This merchant is not available on the server. | main.ts:1065 |
| Repairs need a server connection. | main.ts:1073 |
| This item does not need repairs. | main.ts:1076 |
| The item could not be repaired (not enough Coin?). | main.ts:1083 |
| … has been repaired. | main.ts:1084 |
| You bought … for … Coin. | main.ts:1094 |
| This bank is not available on the server. | main.ts:1107 |
| … Coin deposited. | main.ts:1120 |
| … Coin withdrawn. | main.ts:1120 |
| You cannot open the bank here. | main.ts:1154 |
| The bank transaction failed. | main.ts:1160 |
| Rings, necklaces, earrings and belts, all made with care. Take a look at my accessories. | main.ts:1170 |
| Good armor keeps you alive. Tell me if you need anything... | main.ts:1170 |
| I want to trade. | main.ts:1172 |
| I want to repair. | main.ts:1173 |
| I want to exchange. | main.ts:1174 |
| There are lots of exciting things happening at our inn.  What are you here for? | main.ts:1180 |
| The Power Up Store is not available yet. | main.ts:1183 |
| …: (this NPC is not available on the server) | main.ts:1188 |
| …: (conversation needs a server connection) | main.ts:1194 |
| You bought … for … Coin. | main.ts:1244 |
| The gate needs a server connection. | main.ts:1285 |
| You cannot use this gate right now. | main.ts:1301 |
| You cannot use this gate. | main.ts:1853 |
| Loading the map… | main.ts:1323 |
| Moving to the next zone... | main.ts:1324 |
| The target area is too far away. | main.ts:1359 |
| Selected player: … (Lv …). | main.ts:1393 |
| You gained … experience. | main.ts:1408 |
| … has worn off. | main.ts:1435 |
| Your … hits … for … damage. | main.ts:1604 |
| You missed …. | main.ts:1607 |
| You hit … for … damage. | main.ts:1611 |
| … hits you for … damage. | main.ts:1627 |
| You lost … experience. | main.ts:1630 |
| Connected to … as … (Lv …). | main.ts:1805 |
| You cannot add a skill point there. | main.ts:1822 |
| Congratulations! You have been promoted. | main.ts:1823 |
| The party was disbanded. | main.ts:1837 |
| You are now the party leader. | main.ts:1838 |
| You accepted …'s party invitation. | main.ts:1842 |
| You declined the party invitation. | main.ts:1842 |
| … invites you to a party. | main.ts:1845 |
| This zone is not available in the browser client yet. | main.ts:1858 |
| … item(s) are not in the client item list yet. | main.ts:1874 |

### Savaş, deneyim ve beceri (17)

| Metin | Yer |
|---|---|
| The skill failed. | protokol/beceri.ts:8 |
| … attacks but misses. | oyun/sunucuDunyasi.ts:322 |
| You missed …. | oyun/sunucuDunyasi.ts:302 |
| You missed …. | oyun/sunucuDunyasi.ts:304 |
| You defeated …. | oyun/sunucuDunyasi.ts:305 |
| You hit … for … damage. | oyun/sunucuDunyasi.ts:334 |
| You hit … for … damage. | oyun/sunucuDunyasi.ts:339 |
| … hits you for … damage. | oyun/sunucuDunyasi.ts:352 |
| You took … damage. | oyun/sunucuDunyasi.ts:352 |
| You were slain. | oyun/sunucuDunyasi.ts:353 |
| You gained … experience. | oyun/sunucuDunyasi.ts:368 |
| You lost … experience. | oyun/sunucuDunyasi.ts:369 |
| Level up! You are now level …. | oyun/sunucuDunyasi.ts:379 |
| You are now level …. | oyun/sunucuDunyasi.ts:379 |
| The skill was cancelled. | protokol/beceri.ts:8 |
| The combo ended. | protokol/beceri.ts:8 |
| The skill missed. | protokol/beceri.ts:8 |

Not: tarama satır bazlıdır; çok parçalı birleştirilen iletiler eksik kalmış olabilir. "Benzer" eşleştirme kelime örtüşmesine dayanır (≥ %60).

## Sonuç (2026-12-04, kullanıcı kararı uygulandı)

- 1. ve 2. bölüm İngilizce kaldı. 2. bölümde orijinalden sapanlar orijinal metne eşitlendi: "You don't have enough Coins.", "There are no points to reset.", "Skill Failed - Not enough MP", "You are too far away from the NPC.", "You cannot repair this item.", "… has joined the party.", "You have left the party." / "… has left the party.", "… is Party Leader", "You need to be at least level N.", "…user that's not online.", "Not a same clan", "…Invitee does not have required item".
- 3. bölümdeki iletiler Türkçe (listede olmayan sonradan eklenenler de: skill ipucu satırları, seviye atlama/kaybetme, sohbet karşılaması).
- İngilizce bırakılanlar: görev durumu sütunu (In progress / Completed / Complete it / Finished), düğme ve pencere adları.
- Bilinen karışıklık: demirci/zırhçı menüsünde seçenekler Türkçe, orijinal "Walk away." ve demirci cümlesi İngilizce.
- Orijinal tabloda karşılığı olup yine de Türkçeye çevrilenler (istenirse orijinal İngilizceye dönülür): kuşanma engelleri (3018–3028), otomatik saldırı (3002/3003), deneyim kazanma/kaybetme (3007/3008).

## İkinci tur (2026-12-04, kullanıcı kararı: "orijinal İngilizcelerine dön") — yukarıdaki "Sonuç"un yerini alır

**Kural (EKIP.md'ye eklenecek):** Orijinal oyunda karşılığı olan ileti, orijinal İngilizce metniyle yazılır (kaynak: `Texts_us.tbl`; hangi durumda hangi metnin çıktığı orijinal istemci kodundaki `IDS_*` kullanımından bulunur). Yalnız orijinalde karşılığı olmayan, bizim icat ettiğimiz iletiler Türkçe yazılır.

**Orijinale dönenler:** kuşanma engelleri, saldırı aç/kapa, hasar/ıskalama/deneyim, ganimet alma, skill hata ve şartları, silah şartı, demirci/satıcı konuşması ve menüsü, parti (davet, dağılma, lider, engelle/izin ver), takas (istek, bekleme, iptal, ret, başarısız, onay, adet), kayıt, tamir, giriş hataları, karakter oluşturma hataları ve sınıf açıklamaları, bağlantı kopması, sıfırlama/terfi.

**Orijinaldeki yazım hataları aynen korundu:** "Invaild Password…", "Hm.. You can't create a can right now…".

**Karşılığı olmadığı hâlde İngilizce duranlar** (ilk turda "benzer" diye bırakılmıştı; kurala göre Türkçe olmalı mı, karar bekliyor): "You are not in a party.", "You cannot equip this item.", "You have been revived.", "Your warehouse is full.", "This zone is not available yet.", "Are you sure you want to destroy …?", "… has been defeated.", "The party is full.", "Party request failed (…).".

**Türkçe kalan örnekler** (karşılığı yok): sunucu bağlantısı gerekiyor, yükleme yazıları, kuşandın/çıkardın, satın aldın, banka yatır/çek, skill çubuğu ve pencere kilidi ipuçları, sohbet karşılaması, `kopru/protokol/duyuru.ts` durum iletileri.
