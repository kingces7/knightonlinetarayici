## Görev: FPS tarama ve optimizasyon (bold, 2026-11-28)

Ortam: Edge `--headless=new --use-angle=d3d11 --mute-audio`, GPU açık, 1600x900, port 9475, `?sessiz`; headless ekran tavanı ~240 FPS olduğu için "kare başına ana iş parçacığı CPU ms" (CDP `TaskDuration`) ayrıca raporlandı. Sunucu ölçümü: hesap `varuna`, Moradon'un en kalabalık noktası (300,220; 50 bot canlı: ~28 oyuncu + ~52 canavar + 27 NPC görünür). Önce/sonra "ESKİ" = ekran dışı gizleme kapalı (aynı sayfada, aynı anda, çizimden önce tüm modelleri görünür yapan taklit; `boldFps.mjs --ab`).

### 1. Değiştirilen dosyalar
- `client/src/main.ts` — `ekranDisiniAyarla`: ekran dışı modelin `kok.visible = false` yapılması ve bu ayarın `digerOyuncular` listesine de uygulanması (oyunlar için matris dondurma YOK); `izdusum`: ekran dışı varlıkta etiket konumu hesabı atlanır (2 küçük, cerrahi edit; bugger'ın bölgesi).
- (yeni) `client/scripts/boldFps.mjs` (taban/önce-sonra ölçümü, CPU profili, `--ab`), `client/scripts/boldGorunurlukTesti.mjs` (görünür karakter gizlenmiyor mu doğrulaması).

### 2. Yapılan işlemler
**Bulgu 1 (en büyük): ekran dışındaki bütün karakterler her karede çiziliyordu.** `KarakterModeli` kurucusu iskeletli mesh'lere `frustumCulled = false` veriyor (`dunya/karakter.ts`); görüş dışı ~70 karakter de çizim listesine girip çizim çağrısı + iskelet dokusu yüklemesi (`texSubImage2D`) + VAO durum denetimi (`needsUpdate` %11,8 öz süre) yapıyordu. Önceki turdaki "ekran dışı animasyon seyreltmesi" yalnız matrisi/animasyonu durduruyordu, çizimi değil. Düzeltme: görüş küresi dışındaki modelin `kok.visible` değeri kapatılır (çizim listesine ve `projectObject` dolaşımına girmez); görünür olunca aynı karede çizimden önce yakalanır.

| Senaryo | ESKİ FPS (%1) | YENİ FPS (%1) | CPU/kare | çizim çağrısı | üçgen |
|---|---|---|---|---|---|
| Sunucu, Moradon kalabalık (50 bot), boşta | 146 (83) | **201-225 (117-150)** | 14,95* → 4,4 ms | 544 → 170 | 154 bin → 71 bin |
| Sunucu, aynı nokta, koşu | 141 (76) | **191-209 (104-120)** | — | — | — |
| Yerel Moradon (50 canavar, 26 NPC) boşta | 132-137 (73-81) | **227-236 (131-145)** | 7,4 → 4,2 ms | 402 → 225 | 146 bin → 101 bin |
| Yerel Luferson (karus2004, 36 NPC) boşta | 173 (107) | **240 (177), tavan** | 5,76 → 3,2 ms | 382 → 216 | 137 bin → 100 bin |
(*) o ölçümde aynı anda 112 canavar vardı; aynı koşuda YENİ 6,6 ms (150 FPS) çıktı. Kalabalık dışı karşılaştırmalar daha temiz.
Kalabalıkta p99 kare süresi 10,8 → 6,3-8,2 ms. Kullanıcı ~%35-70 FPS artışı ve daha az takılma fark eder (özellikle çok oyunculu/botlu alanlarda).

**Bulgu 2 (küçük): etiket konumu ekran dışı varlıklar için de hesaplanıyordu** (`izdusum`: her çağrıda kamera matrisi güncelleme + projeksiyon + DOM yazımı; ~110 varlık). Atlanınca kalabalıkta CPU/kare 4,6 → 4,4 ms, %1 en kötü FPS 141 → 150.

**Denendi, geri alındı:** ekran dışı OYUNCULARIN kemik matrisini dondurmak: ölçülebilir kazanç yok (4,4 → 4,5 ms), ekran dışındaki oyuncuya bağlı efektin bayat konumda kalma riski var.

**Tarama (kazanç/risk sırasıyla, kalanlar bölüm 5'te):** kare başı `new/clone` (hareket `yuru`, `hareketEt`: GC öz süre %0,5, ihmal edilir), arayüz güncellemeleri (`h.metin` değer korumalı, `simgeleriUygula` imzalı; toplam ~%3), render ayarları (`antialias: true`, `setPixelRatio(min(DPR, 2))`, gölge yok, 2 ışık, anizotropi 8), `frustumCulled=false` yalnız gökyüzü kubbesi/su/animasyonlu parçada (bilinçli).

### 3. Bağımlı olduğu sistemler
- `KarakterModeli.ekranDisi`/`yakala()` (önceki tur) ve `Varlik.model.kok`; ekran dışı model görünürlüğü `ekranDisiniAyarla` tarafından her karede çizimden önce belirlenir (yalnız ana çizim yolunda: `ciz=true`).
- Ölçüm: Vite 5173, köprü, GameServer, `varuna` hesabı (şifre yalnız ortam değişkeni).

### 4. Test sonuçları
- `npx tsc --noEmit` (client) temiz.
- `boldGorunurlukTesti.mjs`: kamera 8 sn hızla dönerken (kalabalıkta) 36.161 "ekranda görünen karakter-karesi"nde 0 hata: görünen hiçbir karakter gizli/eski animasyonlu çizilmedi; ortalama 115 karakterin 66'sı ekran dışında gizli. Ekran görüntüsü (botlar, canavarlar, etiketler, halka) orijinal görünümde.
- Doğrulanmadı: gerçek kullanıcı ekran kartı (headless ~240 tavan; GPU-bağlı sahnelerde kazanç çizim çağrısı/üçgen azalması oranında beklenir), 50 botun hepsi aynı ekranda iken (en kalabalık nokta ~28 oyuncuydu), `?perf=1` göstergesiyle görünür pencere FPS'i.

### 5. Bilinen hatalar / bekleyen görevler (sahibiyle)
| # | Görev | Beklenen etki | Risk | Sahibi |
|---|---|---|---|---|
| 1 | Piksel oranı/MSAA: `antialias: true` + `setPixelRatio(min(DPR,2))`; yüksek DPI ekranda (ör. 4K/DPR 2) GPU dolgu yükü ~4x. Üst sınırı 1,5'e çekmek ya da kare süresine göre uyarlamalı çözünürlük | yüksek (GPU-bağlı kullanıcıda %20-40) | görsel keskinlik değişir: KULLANICI ONAYI gerekir | bugger (`main.ts`) + kullanıcı |
| 2 | Ekran dışı varlıkta `sahneyeYerlestir`/`zeminBul` (yükseklik/çarpışma sorgusu) atlama; görünürlük küresi arazi yüksekliğine göre hesaplanmalı | ~%1-2 CPU | orta (kat/köprüde küre kayar; "takılı görünmez kalma" riski) | bugger |
| 3 | Sahne matris güncellemesi (~%25 CPU): statik harita nesnelerinde `matrixAutoUpdate=false`, kemik sayısı yüksek modellerde budama | %5-10 CPU | düşük-orta | fast (harita nesneleri), bugger (karakter) |
| 4 | Kare başı `Vector2.clone()` (hareket) ve `izdusum` dönüş nesnesi | ~%1 | düşük | bugger |
| 5 | `texSubImage2D`: görünür karakterlerin iskelet dokusu her karede yükleniyor (üç.js davranışı); iskelet başına bir kez `needsUpdate` yerine animasyon durağansa atlama | küçük (%2-3) | orta (animasyon kare takılması) | bugger |
- Yeni hata yok. `boldFps.mjs`: yeni Edge'in ilk sekmesi bazen arka planda kısılıyor (1 FPS'lik tek tur görülür); ölçümde `--tekrar 3` kullanın, anormal turu atın.

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- bugger (`main.ts`): `ekranDisiniAyarla` artık `m.kok.visible` yönetiyor; başka kod `model.kok.visible`'ı elle değiştirmemeli. `izdusum` ekran dışı varlıkta `{gorunur:false}` döner (etiket kodu bunu zaten hedef alıyor). Ekran dışı bir canavar/oyuncuya bağlı efekt konumu bayat olabilir (yalnız görüş dışı iken).
- ross: `hud.ts` etiket güncellemeleri artık ekran dışı varlıklar için `display:none` yazar (kare başı değer değişmese de); ek değişiklik yok.
- Ölçüm aracı: `node scripts/boldFps.mjs <yerel|sunucu> <harita> [--x X --z Z] [--tekrar 3] [--ab] [--profil]` (sunucu için `KO_HESAP=varuna KO_SIFRE`).
