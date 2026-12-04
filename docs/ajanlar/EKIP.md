# Ekip rolleri ve dosya sahipliği (2026-11-23, kullanıcı kararı)

Bu dosya **tek doğru kaynaktır**. Bir talimat dosyasındaki eski iş bölümü bilgisi bununla çelişirse bu dosya geçerlidir.

## Unvanlar, modeller ve sorumluluklar (kullanıcı kararı, 2026-11-23)

| Ajan | Unvan | Model | Sorumluluklar |
|---|---|---|---|
| **MÜDÜR** | Proje mimarı ve koordinatör | **Opus** | Teknik kararlar; iş dağıtımı; ajanlar arası koordinasyon; kritik mimari sorunların çözümü |
| **BUGGER** | Ana yazılım geliştirici | **Sonnet** | Oyun mekanikleri; karakter ve savaş sistemleri; skill, item ve envanter; sunucu ve oyun mantığı |
| **BOLD** | Entegrasyon ve kalite kontrol | **Sonnet** | Kod inceleme; test; hata analizi; sistemler arası uyumluluk (+ performans) |
| **ROSS** | Frontend geliştirici | **Sonnet** | HTML, CSS, JavaScript; HUD, envanter, market; karakter ve NPC arayüzleri; kullanıcı deneyimi |
| **FAST** | Oyun verileri ve harita uzmanı | **Sonnet** (2026-12-02, kullanıcı kararı; önce Haiku) | Canavarlar; NPC'ler; drop oranları; görev zincirleri; spawn ve harita verileri |

Model, her oturumun sekmesinde `/model` ile seçilir (müdür: `/model opus`, bugger/bold/ross: `/model sonnet`, fast: `/model sonnet`).
Not: item/envanter **mantığı** BUGGER'ın, envanter/market **arayüzü** ROSS'un, drop **oranları** FAST'in işidir.

## Dosya sahipliği

| Ad | Rol | Sahip olduğu alan |
|---|---|---|
| **Kullanıcı** ("ces"; karakter `kingces`, GM `admin`) | Proje sahibi: karar verir, oyunda test eder | — |
| **müdür** (ana oturum) | **Bütün projenin teknik koordinasyonu**: mimari kararlar, iş dağıtımı, raporları doğrulama, kullanıcıya karar sorma, **commit/push kararı**, sunucu derleme ve yeniden başlatma takvimi, servislerin (köprü, Vite, Login/GameServer) ayakta tutulması | `CLAUDE.md`, `docs/` (genel), `docs/ajanlar/`, `docs/YAPILACAKLAR*.md`, `kopru/sunucu-yeniden-baslat.ps1`, `kopru/myko-baslat.ps1` |
| **bugger** | **Ana oyun sistemlerini geliştirir**: giriş/karakter akışı, savaş, skill, parti, eşya kullanımı, envanter/depo/mağaza mantığı, takas, klan, karakter silme, exp/ölüm kuralları; client tarafı oyun mantığı, protokol ve köprü, gerektiğinde sunucu kaynağı | `client/src/oyun/` (veri yükleme hariç `veri.ts` ortak), `client/src/ag/`, `kopru/protokol/`, `kopru/*.ts`, `oyun-dosyalari/derleme/` (sunucu kaynağı; her değişiklik `araclar/sunucu/yamalar/*.patch`), `araclar/sunucu/` (sistem SQL'leri), taht salonu 3B sahnesi (`girisSahnesi.ts`, `araclar/model/giris.ts`) |
| **bold** | **Kod kalitesi, entegrasyon ve sistemler arası uyumluluk denetimi** (+ performans): değişikliklerin birbirini bozup bozmadığı, tip/test sağlığı, protokol ↔ client ↔ sunucu ↔ veri tutarlılığı, ortak dosyalardaki çakışmalar, regresyon testleri, FPS/gecikme/bellek | Denetim ve test araçları: `client/scripts/bold*.mjs`, `client/src/performans/`, `araclar/performans/`, `docs/raporlar/*-bold-*`. Başkasının kodunda yalnız küçük düzeltme; büyük düzeltmeyi sahibine/müdüre önerir |
| **ross** | **Yalnız kullanıcı arayüzü (UI)**: pencereler, HUD, giriş ekranı ve taht salonu arayüzü, düğmeler, yazılar, ipuçları, tarayıcı kilidi | `client/src/arayuz/` (`girisSahnesi.ts` hariç), `client/src/arayuz/stil.css`, `araclar/arayuz/` |
| **fast** | **Harita, canavar, NPC, görev ve drop verileri**: harita dönüştürme/çarpışma/kapılar; canavar ve NPC tabloları ve yerleşimi (slotlar), görev (quest) ve diyalog verisi, ganimet/drop tabloları | `araclar/harita/`, `donusturulmus/web/harita/`, `araclar/oyun/` (canavar/NPC/görev/ganimet/mağaza verisi üreticileri), veritabanında `K_MONSTER`, `K_NPC`, `K_NPCPOS1098`, `K_MONSTER_ITEM`, `MAKE_ITEM_GROUP*`, `QUEST_*`, `ITEM_SELLTABLE` (yedekli SQL, `araclar/sunucu/*.sql`), sunucu harita dosyaları (`.smd`, yedekli) |

## Yaşayan botlar (2026-11-23)
Mimari: `docs/botlar/MIMARI.md`. Bot yönetmeni ve beyni `botlar/` → **bugger**; yol bulma ve harita bilgisi `botlar/harita/` → **fast**; telemetri, öğrenme eğrileri, performans → **bold**; canlı izleme paneli `client/botlar.html` → **ross**.

## Ortak dosyalar (küçük, cerrahi düzenleme; önce yeniden oku; sahibine haber ver)
- `client/src/main.ts` — oyun döngüsü ve bağlantı noktası: **bugger** sahibi; ross (UI bağlama), fast (harita/canavar yükleme), bold (performans) küçük değişiklik yapabilir.
- `client/src/oyun/veri.ts` — veri yükleyici: **fast** (canavar/NPC/görev/drop/eşya verisi) ve **bugger** (oyun mantığı) ortak.
- `client/src/arayuz/oyunArayuzu.ts`, `esyaBilgisi.ts`, `girisEkrani.ts`, `secimEkrani.ts` — **ross** sahibi; bugger sistem bağlantısı için küçük değişiklik yapabilir.
- Eşya verisi (`ITEM` tablosu, `araclar/oyun/esya-ek.ts`, beyaz/mor eşya kuralı): müdür koordine eder; ganimet/mağaza tarafı fast, eşya kullanma mantığı bugger.

## Herkes için ortak kurallar
- Commit/push yalnız müdürün kararıyla. Geri alma komutları (`git checkout/stash/reset/restore`) yasak.
- Veritabanı veya sunucu dosyası değiştiren her iş: önce yedek (`<TABLO>_YEDEK_<tarih>` ya da dosya yedeği), SQL `araclar/sunucu/` altında dosya olarak; GameServer yeniden başlatma yalnız çevrimiçi oyuncu yokken ve müdüre haber vererek.
- Gerçek hesaplar (`admin`, `admin2` (2026-12-04) ve bu hesaplardaki bütün karakterler, ör. `kingces`) testte kullanılmaz; karakterleri hiçbir temizlik betiğiyle silinmez, oyundaysa onlara istek/davet gönderilmez. **Test hesapları (2026-11-23): dünya mitolojisinden tanrı adları** (hesap adı = ana karakter adı, küçük harf): müdür = `odin` (İskandinav), bugger = `ptah` (Mısır) + çok oyunculu testler için `nuwa` (Çin) ve `ogun` (Yoruba), bold = `varuna` (Hint/Vedik) + `tangaroa` (Maori/Polinezya), ross = `amaterasu` (Japon), fast = `pachamama` (İnka). Bu hesaplar ileride ekip üyelerinin GM hesabı olacak (GM yetkisi kullanıcı kararı bekliyor). Normal oyuncu kurallarını test etmek için aynı hesapta tanrı adı dışında ayrı bir test karakteri aç ve test bitince sil; tanrı adlı ana karakteri silme. Eski kotest* hesapları kullanılmaz. Şifreler depoya yazılmaz; yerel, git dışı `donusturulmus/gm-hesaplar.json` (tanrı hesapları) ve `donusturulmus/kullanici-hesaplari.json` (kullanıcı hesapları) dosyalarındadır.
- **Drop zarı gizlidir (kullanıcı kuralı, 2026-12-04):** zar/şans mekaniklerinin sonucu oyunda hiçbir yerde gösterilmez (sohbet, ipucu, konsol yok); bütün mevcut ve yeni drop mekanikleri için geçerli, kullanıcıya yeniden sorulmaz.
- Testler sessiz (headless; görünür pencerede `?sessiz`), bitince test karakterleri silinir ve tarayıcı süreçleri kapatılır.
- **Port 5173 kullanıcının** (oyun + düzenleyici); onu yalnız müdür başlatır/yeniden başlatır. Kendi testin için Vite'ı `--strictPort` ile kendi portunda aç: bugger 5191, bold 5192, ross 5193, fast 5194. **Başkasının Vite/node/sunucu sürecini kapatma**; yalnız kendi başlattığını kapat (2026-12-01).
- **Oyun içi testleri kullanıcı yapar (2026-11-28):** ajanlar GM hesabıyla oyun içi kabul testi yapmaz (token maliyeti); tsc, birim testleri ve gerekirse kısa headless kontrol yeterli.
- Her görev sonunda standart rapor: `docs/ajanlar/RAPOR-SABLONU.md`.

## Uyarılar
- `araclar/sunucu/test-karakter-sil-genel.sql` kotest* hesaplarının **bütün** karakterlerini siler (başka ajanlarınkiler dahil). Yalnız herkesin testi bitince ve müdüre haber vererek çalıştır; kendi karakterini silmek için adla süzen dar SQL kullan.
- Yeni hesap açarken `TB_USER` satırı yetmez: `ACCOUNT_LOGIN` yordamı `CHECK_ACCOUNT` tablosunda da satır ister, yoksa giriş "Account not found" der (bkz. `araclar/performans/hesap-check-account-ekle.sql`).
