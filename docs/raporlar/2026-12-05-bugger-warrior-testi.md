# Warrior skill testi (bugger, 2026-12-05)

Kapsam: Karus ve El Morad; temel (101/201), terfi (105/205), usta (106/206). GM olmayan geçici karakterlerle, oyuncuya ve canavara (Troll). Görev kilitli 5 skill yalnız geçici GM karakteriyle. Geçici karakterler silindi.

## Sonuç

- **Sunucu:** denenen bütün aktif skill'ler kabul ediliyor. Hasarlar formüle uyuyor (≈ 1,6 × yüzde + ek/3, oyuncuya). SP bedeli tabloyla uyuşuyor (ölçümdeki farklar araya giren 40’lık SP yenilenmesinden); bekleme süresi dolmadan ikinci atış her denemede reddedildi.
- **Silah şartı:** tarayıcı vuruş skill’lerinde yakın dövüş silahı istiyor. Sunucu ise usta (106) vuruşlarını silahsız da kabul ediyor (hasar düşük: Slash 102 yerine 37); yani engel yalnız tarayıcıda. Savunma skill’lerinde yanlış bir engel var (Hata 1).
- **Ekran:** saldırı skill'lerinde hareket ve vuruş efekti hem kendi hem karşı oyuncunun ekranında oynuyor. Buff ve iyileştirmelerde hareket yok (eski kararınız), yalnız efekt.
- Karus ile El Morad sunucu verisi aynı (tek fark: Hata 8).
- Aynı türden iki buff üst üste binmiyor (Gain+Rise, Restoration+Regeneration, Outrage+Frenzy): ikincisi “failed”. Bu normal.

## Bulunan hatalar

| # | Hata | Nerede | Öneri |
|---|---|---|---|
| 1 | Terfi savaşçı (105/205) **kalkan takılıyken Binding, Provoke, Descent, Sacrifice kullanamıyor** (“Improper item”). Sunucu bunlara silah şartı koymuyor. Tarayıcıda görüldü. | Tarayıcı (`araclar/oyun/beceriler.ts`) | Savunma ağacının “iki elli” kuralını yalnız vuruş skill'lerine uygula (1 satır + beceriler.json yeniden üretimi) |
| 2 | **Binding** hiçbir şey göstermiyor; **Provoke** için sunucu “skill işledi” mesajı (etki paketi) yollamıyor. Binding'in “canavarı kendine vurdurma” etkisi sunucuda hiç yok. | Sunucu (ExecuteType7) | Etki paketi yamaya eklensin. “Kendine vurdurma” istenirse ayrı karar |
| 3 | **Blade of hate (2) ve Blade of Hell**: vurulanlarda efekt çıkmıyor (sunucu alan için tek paket, yalnız konum yolluyor). | Tarayıcı | Paket konumunda hedef efektini oynat |
| 4 | **Boldness** (can %30 altında savunma +%20) savaşta devreye girmiyor; ancak başka bir şey değerleri yeniden hesaplatırsa (buff, eşya) işliyor ve sonra üstte kalıyor. | Sunucu (`UserHealtMagicSpSystem.cpp`, `SetUserAbility` satırı yorumda) | Eşik geçilirken (iki yönde) yeniden hesaplat |
| 5 | **Return to life**: Karus'ta hiçbir görsel yok; El Morad usta savaşçı ise kılıç sallıyor. | Tarayıcı verisi | İkisine de iyileştirme efekti, hareket yok |
| 6 | Direnç pasifleri işliyor ama **girişte direnç 0 görünüyor** (eşya değişene ya da buff alınana kadar). | Sunucu (SendMyInfo bonusu eklemiyor) | Küçük yama |
| 7 | Karus terfi savaşçıda **Frenzy'nin adı “Hate”**, açıklaması da saldırı açıklaması (105755). | Tarayıcı verisi | Adı ve açıklamayı 205755'ten al |
| 8 | **Rise**: Karus terfi (105710) 100 can yiyor, 0 SP; diğer hepsi 50 SP. | Veritabanı | 105710 SP bedeli 50 |

“Zehirlendin!” yazısı bu testte aranmadı (ross kaldırdı).

## Animasyonunu değiştirmek isteyebileceklerin

- Blade of hate ×2, Blade of Hell: Karus'ta vuruşa benzemeyen eğilme hareketi, El Morad'da normal kılıç vuruşu.
- Return to life: yukarıdaki Hata 5.
- Hiç hareketi olmayanlar: Sprint, Defense, Descent, Sacrifice, Gain, Rise, Outrage, Restoration, Blaze Killer, Regeneration, Frenzy, Berserker, Inevitable muderus.
- Aynı hareketi paylaşanlar çok: saldırıların hepsi 7 hareketten birini oynuyor.

Görüntüler (skill başına 4 kare): `donusturulmus/test-bugger/savasci/goruntu/index.html` (yalnız bu bilgisayarda; GitHub'a girmez).

## Skill tablosu (usta penceresi; 101/105 aynı sıra numarasını kullanır)

“Hasar a / b” = oyuncuya / canavara, Karus 106 ile ölçülen tek vuruş.

| No | Skill | Kimde | SP · bekleme | Ne yapıyor (sunucu verisi) | Sunucu | Ekran | Not |
|---|---|---|---|---|---|---|---|
| 001 | Stroke | 101 105 106 | 2 · 1,5 sn | Vuruş: silah %1 + 10 | ✔ hasar 3 / 12 | Hareket + vuruş kıvılcımı (iki ekranda) | Açıklama “%70”, veri %1: normal vuruştan çok zayıf |
| 002 | Sprint | 101 105 106 | 5 · 6 sn | Koşma hızı ×1,5, 10 sn | ✔ | Hareket yok, mavi iz |  |
| 003 | Slash | 101 105 106 | 4 · 3,1 sn | Vuruş: silah %45 + 100 | ✔ hasar 102 / 277 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 005 | Crash | 101 105 106 | 4 · 3,1 sn | Vuruş: silah %30 + 100 | ✔ hasar 77 / 215 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 007 | Defense | 101 105 106 | 4 · 10 sn | Savunma +50, 15 sn (101/201’de 10 sn) | ✔ ölçüldü (614 → 664) | Hareket yok, altın efekt |  |
| 009 | Piercing | 101 105 106 | 8 · 3,1 sn | Vuruş: silah %55 + 100 | ✔ hasar 119 / 317 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 255 | Anger Explosion | 105 106 | 0 · 30 sn | Öfke göstergesi doluyken 10 m alan, 6 × 42 hasar | ✔ gösterge 5 ölümde doluyor, patlama sonrası sıfırlanıyor | Göstergesiz basınca **hiçbir şey olmuyor, ileti de yok**; ekranda gösterge yok | Bekleyen iş (öfke göstergesi) |
| 500 | Hash | 105 106 | 10 · 3,1 sn | Vuruş: silah %40 + 100 | ✔ hasar 94 / 257 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 505 | Hoodwink | 105 106 | 30 · 0,5 sn | Vuruş: silah %55 + 100 | ✔ hasar 119 / 317 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 510 | Shear | 105 106 | 20 · 3,1 sn | Vuruş: silah %45 + 100 | ✔ hasar 101 / 277 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 515 | Pierce | 105 106 | 60 · 0,5 sn | Vuruş: silah %35 + 100 | ✔ hasar 85 / 240 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 520 | Leg cutting | 105 106 | 84 · 5,1 sn | Vuruş: silah %40 + 100 | ✔ hasar 95 / 257 | Hareket + vuruş kıvılcımı (iki ekranda) | + yavaşlatma %50, 10 sn ✔ |
| 525 | Carving | 105 106 | 90 · 0,5 sn | Vuruş: silah %70 + 100 | ✔ hasar 142 / 372 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 530 | Sever | 105 106 | 40 · 3,1 sn | Vuruş: silah %50 + 100 | ✔ hasar 109 / 295 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 535 | Prick | 105 106 | 120 · 0,5 sn | Vuruş: silah %60 + 100 | ✔ hasar 125 / 337 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 540 | Multiple shock | 105 106 | 60 · 3,1 sn | Vuruş: silah %60 + 100 | ✔ hasar 126 / 340 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 545 | Cleave | 105 106 | 150 · 0,5 sn | Vuruş: silah %90 + 100 | ✔ hasar 174 / 452 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 550 | Mangling | 105 106 | 60 · 3,1 sn | Vuruş: silah %50 + 100 | ✔ hasar 111 / 297 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 555 | Thrust | 105 106 | 200 · 0,5 sn | Vuruş: silah %75 + 100 | ✔ hasar 152 / 395 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 557 | Sword aura | 105 106 | 250 · 0,5 sn | Vuruş: silah %80 + 100 | ✔ hasar 158 / 420 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 560 | Sword dancing | 105 106 | 300 · 0,5 sn | Vuruş: silah %130 + 100 | ✔ hasar 240 / 615 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 570 | Howling Sword | 106 | 400 · 0,8 sn | Vuruş: silah %170 + 100 | ✔ hasar 306 / – (yalnız GM/görevli) | Hareket + vuruş kıvılcımı (iki ekranda) | Görev kilitli |
| 605 | Hinder | 105 106 | – | Pasif: savunma (kalkanla ×2) | ✔ | – |  |
| 610 | Resist | 105 106 | – | Pasif: bütün dirençler +30 (kalkansız yarısı) | ✔ | – | Hata 6 |
| 615 | Arrest | 105 106 | – | Pasif: savunma | ✔ | – |  |
| 620 | Endure | 105 106 | – | Pasif: dirençler +60 | ✔ | – | Hata 6 |
| 630 | Binding | 105 106 | 30 · 6,5 sn | Canavara 10 hasar (dikkatini çeker) | ◐ etki paketi yok; “kendine vurdurma” yok | **Hiçbir şey görünmüyor** (SP harcanıyor) | Hata 2 |
| 635 | Bulwark | 105 106 | – | Pasif: savunma | ✔ | – |  |
| 640 | Immunity | 105 106 | – | Pasif: dirençler +90 | ✔ | – | Hata 6 |
| 645 | Provoke | 105 106 | 60 · 15 sn | 30 m alandaki canavarlara 10 hasar, sana dönerler | ✔ canavarlar dönüyor; etki paketi yok | Hazırlık hareketi + mavi ışık | Hata 2 |
| 650 | Descent | 105 106 | 50 · 9,1 sn | Parti üyesinin yanına ışınlanma (en çok ~100 m) | ✔ | Hareket yok; partisiz “No target selected.” | 105’te kalkanla kullanılamıyor (Hata 1) |
| 655 | Evading | 105 106 | – | Pasif: savunma | ✔ | – |  |
| 660 | Sacrifice | 105 106 | 180 · 60 sn | Kendini feda et, parti üyesinin canını doldur | ✔ atan ölüyor, üye tam can | Hareket yok | Hata 1 |
| 670 | Iron Skin | 106 | – | Pasif: savunma %60 (usta) | ✔ | – | Görev kilidi görünüyor ama pasif puanla işliyor |
| 705 | Gain | 105 106 | 10 · 9,1 sn | Güç +15, 300 sn | ✔ ölçüldü (vuruş 432 → 459) | Hareket yok, mavi ışık |  |
| 707 | Wink | 105 106 | 45 · 0,5 sn | Vuruş: silah %50 + 100 | ✔ hasar 110 / 297 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 710 | Rise | 105 106 | 50 · 4,5 sn | Dayanıklılık +10 (can +274), 300 sn | ✔ | Hareket yok, altın efekt | Gain ile aynı anda olmaz; 105710’da bedel farklı (Hata 8) |
| 715 | Pain killer | 105 106 | 60 · 0,5 sn | Vuruş: silah %60 + 100 | ✔ hasar 128 / 335 | Hareket + vuruş kıvılcımı (iki ekranda) | Açıklama “100 can → 200 SP” diyor; vuruş (karar: böyle kalsın) |
| 717 | Cutting | 105 106 | 90 · 0,5 sn | Vuruş: silah %80 + 100 | ✔ hasar 158 / 412 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 720 | Outrage | 105 106 | 60 · 60 sn | Alınan hasarın %10’u SP’den, 30 sn | ✔ ölçüldü | Hareket yok, efekt | Açıklama “10 sn” diyor |
| 725 | Blade of hate | 105 106 | 100 · 11,2 sn | Vuruş: silah %153 + 100 | ✔ hasar 335 / – | Karus: eğilme hareketi, El Morad: normal vuruş; efekt yok | Görev kilitli; hedefte vuruş efekti yok (Hata 3); hareket vuruşa benzemiyor |
| 727 | Shock | 105 106 | 135 · 0,5 sn | Vuruş: silah %85 + 100 | ✔ hasar 166 / 435 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 730 | Restoration | 105 106 | 105 · 60 sn | 2 sn’de 25 can, 60 sn | ✔ | Hareket yok, mavi ışık |  |
| 731 | Blaze Killer | 105 106 | 0 · 6,5 sn | 200 can verip 400 SP al | ✔ (usta pasifiyle −170 can) | Hareket yok, efekt |  |
| 733 | Wind | 105 106 | 60 · 3,1 sn | Vuruş: silah %85 + 100 | ✔ hasar 169 / 427 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 735 | Blade of hate | 105 106 | 300 · 11,2 sn | Vuruş: silah %200 + 100 | ✔ hasar 411 / – | Karus: eğilme hareketi, El Morad: normal vuruş; efekt yok | Görev kilitli; Hata 3; hareket |
| 737 | Rage | 105 106 | 180 · 0,5 sn | Vuruş: silah %90 + 100 | ✔ hasar 175 / 455 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 740 | Return to life | 105 106 | 500 · 5,1 sn | 500 SP verip 250 can al | ✔ | **Karus: hiçbir görsel yok.** El Morad 206: kılıç sallıyor | Hata 5 |
| 745 | Blaze | 105 106 | 90 · 3,1 sn | Vuruş: silah %100 + 100 | ✔ hasar 191 / 495 | Hareket + vuruş kıvılcımı (iki ekranda) | Açıklama “süreyle yakar”; yalnız tek vuruş |
| 750 | Regeneration | 105 106 | 210 · 60 sn | 2 sn’de 50 can, 60 sn | ✔ | Hareket yok, mavi ışık | Restoration açıkken “failed” (normal) |
| 752 | Hate | 105 106 | 90 · 3,1 sn | Vuruş: silah %100 + 100 | ✔ hasar 191 / 495 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 755 | Frenzy | 105 106 | 150 · 60 sn | Alınan hasarın %20’si SP’den, 60 sn | ✔ ölçüldü | Hareket yok, efekt | Açıklama “20 sn”; 105’te adı yanlış (Hata 7) |
| 757 | Killer | 105 106 | 300 · 0,5 sn | Vuruş: silah %110 + 100 | ✔ hasar 209 / 530 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 758 | Echo | 105 106 | 375 · 0,5 sn | Vuruş: silah %145 + 0 | ✔ hasar 242 / 572 | Hareket + vuruş kıvılcımı (iki ekranda) |  |
| 760 | Blade of Hell | 105 106 | 400 · 11,2 sn | Vuruş: silah %250 + 100 | ✔ hasar 497 / – | Karus: eğilme hareketi, El Morad: normal vuruş; efekt yok | Görev kilitli; Hata 3; hareket |
| 770 | Berserker | 106 | 250 · 10,1 sn | Saldırı gücü +%20, savunma −300, 20 sn | ✔ kabul (yalnız GM/görevli); değer ölçülmedi | Hareket yok, efekt | Görev kilitli; açıklama “saldırı hızı” diyor, veri güç |
| 800 | Boldness | 106 | – | Pasif: can %30 altında savunma +%20 | ✘ savaşta devreye girmiyor | Sunucu yalnız efekt yolluyor | Hata 4 |
| 802 | Scream | 106 | 300 · 10,1 sn | Vuruş: silah %100 + 100 | ✔ hasar 193 / 490 | Hareket + vuruş kıvılcımı (iki ekranda) | + dondurma 5 sn (%30 şans) ✔ |
| 805 | Absoluteness | 106 | – | Pasif: alınan hasar −%10 | ✔ ölçüldü | – |  |
| 810 | Matchless | 106 | – | Pasif: alınan hasar −%15 | ✔ ölçüldü | – |  |
| 815 | Exceed Break | 106 | 400 · 60 sn | Vuruş: silah %200 + 100 | ✔ hasar 353 / 877 | Hareket + vuruş kıvılcımı (iki ekranda) | Dayanıklılık 1000 yerine 2–5 düşüyor (%50 şans) |
| 820 | Shock Stun | 106 | 250 · 30 sn | Vuruş: silah %200 + 100 | ✔ hasar 353 / 877 | Hareket + vuruş kıvılcımı (iki ekranda) | + sersemletme 3 sn (%7); canlıda denenmedi |
| 821 | Inevitable muderus | 106 | 500 · 13 sn | Menzil +1 m, 10 sn | ✔ kabul; menzil ölçülmedi | Hareket yok, efekt |  |

## 70 seviye üstü (oyunda gizli, denenmedi)

Blooding (75), Hell blade (80), Wall of Iron (75), Iron Body (80, pasif), Berserk Echo (75), HP Booster (80), Battle Cry (83), Cry Echo (83). Her biri Karus 106 ve El Morad 206'da.

## Açıklama ile veri farkları

Skill açıklamalarındaki yüzdeler çoğu skill'de veritabanıyla uyuşmuyor (açıklama orijinal tablodan gelen sabit yazı). Tarayıcı ipucundaki “Hasar: …” satırı sunucunun gerçek değerini gösteriyor, o doğru.

`MAGIC_TYPE1`'deki çift satırlar (38'i Warrior) bu testte yeniden görüldü; **zararsız ve zaten biliniyor** (`docs/bilgi/skill-alanlari.md`): sunucu, ipucu ve Skill Editor ilk satırı kullanıyor. Ara mesajımdaki “ipucu diğer satırı okuyor” bilgisi yanlıştı; yanlış satırı okuyan benim test listemdi.

## Neye bakılmadı

- Shock Stun sersemletmesi canlıda tetiklenmedi (%7, 27 sn bekleme); mekanizma aynı gün Charge ile doğrulanmıştı.
- Berserker'ın +%20 gücü ve Inevitable muderus'un menzili sayıyla ölçülmedi.
- Descent ve Sacrifice parti istediği için ekranda yalnız “partisiz” hâli görüldü; etkileri botla doğrulandı.
- Karşı oyuncu ekranı yalnız Karus savaşçı için çekildi; bazı karelerde atan sol kenardan hafif kesik.
- 101/105 ekran görüntüsü ayrıca çekilmedi (aynı hareket ve efekt numaraları); 105 yalnız silah şartı için denendi.
- Silahsız deneme yalnız Karus 106 vuruş skill’leriyle yapıldı; silahsızken tarayıcının engellediği ekranda ayrıca denenmedi.
