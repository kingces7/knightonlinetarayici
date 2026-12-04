# Arayüz denetimi (ross, 2026-12-04)

Her pencere sunucusuz kipte (1280×720, görünmez tarayıcı) açılıp orijinal kodla (`OPENKO SRC - V1299/Client/WarFare/UI*.cpp`) ve gerektiğinde orijinal pencere dosyalarıyla karşılaştırıldı. Bu raporda kod değişikliği yoktur.

Büyüklük: **K** küçük (birkaç satır), **O** orta (bir dosya, yarım saat-bir saat), **B** büyük.

## Temel tercih
Pencerelerin resimleri Myko istemcisinden (`re_*`) geliyor; yalnız giriş çubuğu, sunucu listesi ve ölüm kutusu orijinal USKO 1298 dosyası. Öneri: genel görünüm Myko kalsın; **düzen ve davranış** orijinal koddan alınsın; Myko penceresi bozuksa ya da kullanıcı isterse USKO dosyasına geçilsin.

## Yüksek

### 1. Taht salonu (karakter seçimi) — O — hemen düzeltilecek
Kaynak: `UICharacterSelect.cpp`, `GameProcCharacterSelect.cpp` (`DoProcPreselect`, `CharacterSelectOrCreate`), `usko_ka/el_characterselect_us`, `Texts_us.tbl` 1201/1202/1501/1502.

| Konu | Orijinal | Bizde |
|---|---|---|
| Delete | üst ortada (y=20) | sağda, ortada |
| ◀ Exit ▶ | ekranın en altında (10 px pay) | altta ama tasarım alanına göre |
| Back | gizli | görünür |
| Create düğmesi | yok (boş tahtta Enter / karaktere tıklama oluşturur) | var |
| Karakter bilgisi | sağda tek yazı: `Level : / Specialty : / ID :`, yalnız fare karakterin üstündeyken | küçük ayrı alanlar, hep görünür |
| Boş taht | "Left click and you can create a new character." | "Empty slot" |
| Delete'e basınca | onay sorusu | "not available" yazısı (silme henüz yok: orijinal 1501 "Character deletion has been disabled currently" kullanılabilir) |
| Exit'e basınca | "Are you sure you want to exit?" onayı | doğrudan çıkıyor |

**Eski kullanıcı kararıyla çelişen:** "Create ve Delete sağda alt alta" ve Create düğmesinin kendisi. Yeni istek "orijinal kodlar" olduğu için orijinale dönülecek; kullanıcıya söylenmeli.
3B sahne (kamera, ışık, animasyon, vinyet) bugger'da.

### 2. F10 yardım penceresi — O
Kaynak: `UIHelp.cpp`, orijinal `Co_Help_us.uif` (Page0–2, ◀ ▶, "[F10] Help").
Bizde F10 Myko'nun `re_seed_helper` penceresini açıyor ve **bütün sekmeleri üst üste çiziliyor, okunamıyor**. Öneri: orijinal yardım penceresi.

## Orta

| # | Pencere | Fark | Büyüklük |
|---|---|---|---|
| 3 | Mini harita (`UIStateBar.cpp`) | Orijinal: oyuncu merkezli, yakınlık 1–6 (varsayılan 6, ×1,1 adım). Bizde varsayılan bütün harita, ×2 adım | O |
| 4 | Mini harita açıkken skill çubuğu | Haritanın altına itiliyor ve sohbet penceresinin üstüne biniyor | K |
| 5 | Depo (`UIWareHouseDlg`) | Pencerenin üstünde, kapatma düğmesinin hizasında fazladan siyah şerit (bizim eklediğimiz zemin) | K |
| 6 | Canavar adları | Yükseklik model kutusundan hesaplanıyor; küçük canavarlarda adlar kümeleniyor, NPC adıyla üst üste biniyor | O (3B tarafı bugger ile) |

## Düşük

| # | Pencere | Fark | Büyüklük |
|---|---|---|---|
| 7 | Exit menüsü "Run option after exiting" | Ganimet efekti ayarlarını açıyor; o penceredeki ayarların işlevi yok | K |
| 8 | Arkadaş listesi | Seçim yokken üstte kırmızı seçim çubuğu görünüyor | K |
| 9 | Klan penceresi | "Current Connections: 0 users" kırpılıyor | K |
| 10 | Görev sayfası | Başlıkta iki kez "Type" (pencere dosyasından) | K |
| 11 | Karakter (U) | Bonus puan sayısı etiketsiz duruyor | K |
| 12 | Unvan penceresi | Yer tutucu yazılar (`1234567890`, `####`); oyunda açan düğme yok | K |
| 13 | Kısayollar (`GameDef.h`) | F9 kamera, F ganimet aç, X en yakın parti üyesi, V en yakın dost yok (bugger'ın alanı) | O |
| 14 | Giriş ekranı | Sahne 4:3, geniş ekranda yanlar siyah | K |

## Orijinale uygun ya da bilerek farklı (değişiklik önerilmiyor)
Giriş çubuğu ve sunucu listesi, ölüm kutusu, takas ve takas onayı, NPC diyaloğu, hedef çubuğu, envanter, skill, komut listesi, sohbet ve bilgi pencereleri, çıkış menüsü.

## Korunacak kullanıcı kararları
Ganimet penceresi 3+3 ve sabit diziliş · alt çubuk Trade·Party·Command·Exit · parti penceresi (kendiliğinden kapanmaz) · L/P/F kısayolları kaldırıldı (F: orijinalde ganimet açar; madde 13 yapılırsa kullanıcıya sorulmalı) · sunucu listesi davranışı (seçimsiz açılır, kayarak iner, Connect doğrudan girer) · "Play offline" yok · ölüm ekranı · ad etiketi boyutları · Türkçe iletiler · mini haritanın yeri · envanter/skill/komut aynı yükseklikten açılır · mağaza tek "Store" penceresi · premium tamir.

## Bakılmayanlar
Işınlanma listesi gerçek sunucu verisiyle; karakter oluşturma ve ulus seçimi (taht salonu düzeltmesiyle birlikte bakılacak); puan sıfırlama penceresi (bugger'ın yeni penceresi); parti penceresi (yakın zamanda elden geçti).

## Durum (2026-12-04, ross)
- **1 Taht salonu:** yapıldı (tamamen orijinal; kullanıcı onayı).
- **2 F10 yardım:** yapıldı (orijinal `Co_Help_us`).
- **3 Mini harita:** yapıldı (oyuncuyu izler, yakınlık 1–6, başlangıç 6, ×1,1).
- **4 Skill çubuğu:** yapıldı (çubuk artık oynamaz; harita gerekirse çubuğun sağında açılır).
- **5 Depo şeridi:** yapıldı (üstteki ve alttaki taşma).
- **6 Canavar adları:** değişiklik yok. Ad, orijinaldeki gibi model boyunun üstünde; kümelenme canavarlar birbirine yakın durduğu için.
- **9 Klan "users" kırpılması:** yazı kısaldı ("Çevrimiçi: 0"), kırpılma gitti.
- **6 Canavar adları (güncelleme):** orijinal formüle geçildi (en yüksek kemik × 1,1; PlayerBase::Render). Kümelenme azalmaz, ad gövdeye orijinaldeki mesafede durur.
- **7 Exit menüsü:** "Run option after exiting" artık "Ayarlar henüz yok." diyor (işlevsiz ayar penceresi açılmıyor).
- **8 Arkadaş listesi:** bugger düzeltti.
- **10 Görev başlığı:** değişiklik yok; iki "Type" pencere dosyasında böyle.
- **11 Karakter (U):** değişiklik yok; "Stat Point" etiketi kullanıcının referans düzeni için bilerek gizli. Etiket istenirse tek satırlık iş.
- **12 Unvan penceresi:** değişiklik yok; oyundan açılamıyor.
- **13 Kısayollar:** X (en yakın parti üyesi) eklendi. V: orijinal kodda işlevi yok. F9 (1./2./3. şahıs kamera): yapılmadı, kamera işi. F (ganimet aç): kullanıcı daha önce F kısayolunu kaldırtmıştı, karar gerekiyor.
- **14 Giriş sahnesi 4:3:** değişiklik yok (orijinal 1024×768).
