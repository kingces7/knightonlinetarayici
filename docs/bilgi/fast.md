# Fast Bilgi Mimarı — Oyun Dosyaları ve Verisi Taraması

**Tarih:** 2026-11-30  
**Kaynak:** KnightEmpire (Myko client), sunucu dosyaları, SQL Server `LILITH_MYKO`, araçlar  
**Amaç:** Hafızayı geri kurmak (Windows 30 Kasım'da yeniden kuruldu, C:'deki hafıza silindi)

---

## 1. KnightEmpire Klasörü (Oyun İstemci Dosyaları)

### 1.1 Zones (Haritalar ve Bölgeler)

| Dosya Türü | Sayı | Format Durumu | Projede Kullanım | Notlar |
|---|---|---|---|---|
| `.gtd` (Arazi) | ~58 | ✅ Çözüldü | Harita yükseklik + karo dokuları (glTF) | `araclar/harita/arazi.ts`; sürüm 7 şifreli, ikinci başlık biçimi (2026-11-19'da eklendi); `moradon_xmas`, `clanfight*`, `karus_start` vb. özel başlıklar |
| `.opd` (Nesneler) | ~100 | ✅ Çözüldü | 3B nesneler (ağaçlar, binalar, kayalar) | `araclar/harita/nesneler.ts`; ek alan atlanlıyor |
| `.opd**` (`.opdext`, `.opdsub`) | — | ⬜ Çözülmedi | Nesne ekleri, olaylar | — |
| `.lilith` (Şifreli harita) | — | ✅ Okunuyor | Client tarafında açılıyor | RC4 şifre çözüldü; sunucu `.smd` harita dosyası yerine kullanılıyor (tarayıcı sunucu sürümünü kullanır) |
| `.opd`, `.evt`, `.evtsub` (Harita olayları, kapılar) | — | ✅ Kısmen | Kapı koordinatları, işınlanma | Kapı/kol nesne olayları kullanılmıyor; hedef haritalar dönüştürülmedi |
| `.tct` (Renk haritası) | — | ✅ Okunuyor | Zemin rengi (gerçek karo karışımı) | Şifre çözüldü (RC4); zemine bağlandı (ölçülerek); birebir karışım kuralı bilinmiyor |
| `.tlt` (Gölge/ışık dokuları) | `araclar/harita/golge.ts` | ✅ Okunuyor (geri yazma yok) | Zemindeki gölge ve renkli ışık | [formatlar/tlt.md](../formatlar/tlt.md) (bold, 2026-12-05) |
| `.ens`, `.flag`, `.gev`, `.gfo`, `.glo`, `.gmd`, `.brd` | — | ⬜ Çözülmedi | — | — |
| `.mob` (Canavar yerleşimi) | — | ⬜ Çözülmedi | Sunucu `K_NPCPOS1098`/`K_MONSTER` yerine sunucu tabloları kullanılıyor | — |
| `.n3m`, `.n3me_lightmap`, `.n3pp`, `.NaviMesh`, `.rvr`, `.rvr2`, `.wap`, `.wal`, `.tcm`, `.sdt`, `.tsd`, `.trn`, `.tld`, `.swal`, `.pvr` | — | ⬜ Çözülmedi | Yol bulma, navigasyon, ışık haritaları | — |
| `.bak` | — | — | Yedek | — |

**Toplam:** 819 dosya (`.opd`, `.gtd`, `.opd**`, vb.)  
**Dönüştürülen haritalar:** 43 (Vite `donusturulmus/web/harita/` klasörleri)  
**Sunucuda açık bölgeler:** 73 (ZONE_INFO1098; Ardream kaldırıldı 2026-11-28)  
**Test haritaları:** 2 (14th_oldmoradon, moradon_xmas)  
**Eksik:** Işınlanma hedef haritaları dönüştürülmedi (Vite kaynağı: `npm run harita -- <ad>`)

---

### 1.2 Miscellaneous (Sahne, Gökyüzü, Model Verisi)

| Dosya Türü | Sayı | Format Durumu | Projede Kullanım | Notlar |
|---|---|---|---|---|
| `.n3sky` | 1 | ✅ Çözüldü | Gökyüzü kubbesi, sis, güneş, dün döngüsü (10 doku + 43 anahtar) | `araclar/oyun/gokyuzu.ts` (`npm run gokyuzu`); gün saati = yerel saat veya `?saat=12`; Kalan: güneş/ay diski, parıltı, bulut katmanları, yıldız dokuları |
| `.n3pmesh` | ~10 | ✅ Çözüldü | Statik modeller (ağaçlar, kayalar, bindolar) | `araclar/model/` (LOD kayıtları, UV uyuşmazlık 2026-11-14'te düzeltildi) |
| `.n3shape` | — | ✅ Çözüldü | — | Statik model topolojisi |
| `.n3scene` | — | ⬜ Çözülmedi | Sahne parçaları | — |
| `.dxt`, `.gtt` (Dokuların | ~20 | ✅ Çözüldü | Gökyüzü, demiryolu, özel efektler | 39 `.dxt` dosyası "NTF" imzasız (doku değil, anti-cheat geçici dosyaları?) |
| `.bmp`, `.tga`, `.png` (Temel dokuları) | — | — | Yardımcı dosyalar | — |
| `.flag`, `.brd`, `.gea`, `.grs`, `.lst`, `.mcn`, `.ini` | — | ⬜ Çözülmedi | — | — |

**Toplam:** 465 dosya  
**Kullanım:** Daha çok Zones haritalarında referans verilen (ağaçlar: `obj_el_treea` vb.)

---

### 1.3 DTex (Doku Arşivi)

| Dosya Türü | Sayı | Format Durumu | Projede Kullanım | Notlar |
|---|---|---|---|---|
| `.dxt` | ~600 | ✅ Çözüldü | Karolar, yapı dokuları | Sürüm 7 şifreli (RC4, `KnightOnline.exe` içinden parola); 2026-11-14'te çözüldü |
| `.gtt` (Karo dokuları) | ~960 | ✅ Çözüldü | Zemin karası | `.dxt` ile aynı şifre; karodan renk haritasına tıklandı (`araclar/harita/dokuTicveri.ts`) |
| `.tgx` (DXT5 dokusu) | — | ✅ Okunuyor | — | Sürüm 7 şifreli |
| `.dtx` | ~400 | ✅ Çözüldü | Havai fişekler, efektler | Sürüm 7 şifreli |

**Toplam:** 1102 dosya  
**Durum:** Şifresi tamamen çözüldü (2026-11-14 — Sürüm 7 şifre RC4; 588 dosya)

---

### 1.4 Object (Paket Arşivleri)

| Dosya Türü | Sayı | Format Durumu | Projede Kullanım | Notlar |
|---|---|---|---|---|
| `.hdr` / `.src` | 2 | ✅ Çözüldü | Model ve doku paketleri | `araclar/paket/` (HDR başlık, SRC verisi); yeniden paketleme yapılabilir |

**Toplam:** 2 dosya  
**Durum:** Okuma ve yeniden paketleme araçları var

---

### 1.5 Scene (Sahne Dosyaları)

| Dosya Türü | Sayı | Format Durumu | Projede Kullanım | Notlar |
|---|---|---|---|---|
| `.n3scene` | 33 | ✅ Çözüldü | Sahne düzeni ve ışık | `araclar/model/` (XML dönüşümlü); giris sahnesinde kullanılıyor |

**Toplam:** 33 dosya

---

### 1.6 Chr (Karakter Modelleri)

| Dosya Türü | Sayı | Format Durumu | Projede Kullanım | Notlar |
|---|---|---|---|---|
| `.n3chr` | ~12 | ✅ Çözüldü | Karakter iskelet-deri modelleri | 12 NPC + oyuncu (upc_el_rm, upc_ka_rm, Barbar vb.) |
| `.n3anim` | ~1700 | ✅ Çözüldü | 155 animasyon (oyuncu), 70-100 canavar anim. | `araclar/model/` (animasyon açılışı/bitişi/hızı/vuruş anı); 2 bayt başlık anlamı bilinmiyor |
| `.n3joint` | — | ✅ Çözüldü | İskelet yapısı | Hex incelemeyle açılmış (gerçek C++ kodu yok) |
| `.n3cpart` | ~600 | ✅ Çözüldü | Zırh parçaları | Eşya tablosu sütun 7 → dosya yolu eşleme |
| `.n3cplug` | ~121 | ✅ Çözüldü | Silah (sağ/sol el) | Eklem no, konum, 4×4 yönelim, ağ ve doku yolu; envanter önizlemesinde görünüyor |
| `.n3cskins`, `.n3cskin` | — | ✅ Çözüldü | Deri haritalama | — |
| `.n3fxplug` | — | ✅ Çözüldü | Efekt takı noktaları | — |
| `.dxt` (Karakter dokuları) | ~200 | ✅ Çözüldü | Yüz, vücut, zırh dokuları | Sürüm 7 şifreli |
| `.tga` | — | — | Referans | — |

**Toplam:** 1822 dosya  
**Durum:** Oyuncu görünümü çalışıyor; eşya değişince görünüm değişmiyor (eşya eklenti kodları çöz ilmeli)

---

### 1.7 Data (Oyun Ayarları)

| Dosya Türü | Sayı | Format Durumu | Projede Kullanım | Notlar |
|---|---|---|---|---|
| `.tbl` | 246 | ✅ Çözüldü | Oyun tabloları (eşya, canavar, NPC, skill, spell) | Şifre: XOR + DES (IP/FP siz) veya XOR çeşitleri; CSV biçimi (VS Code + Edit CSV) |
| `.n3camera` | ~20 | ✅ Çözüldü | Kamera pozisyonu/açısı | `araclar/oyun/kamera.ts`; göz (15,5,−15), bakış (0,0,0), 55°, yakın 0,7, uzak 512 |
| `.n3light` | — | ⬜ Çözülmedi | Işık kaynakları | — |

**Toplam:** 268 dosya  
**Durum:** 244/246 tablo kayıpsız (2 `modify_us.tbl` ve başka tanımsız şifre)

---

## 2. Sunucu Dosyaları (oyun-dosyalari/derleme/calistir)

| Klasör | İçerik | Format Durumu | Projede Kullanım |
|---|---|---|---|---|
| **Map** | `.smd` harita dosyaları | ✅ Çözüldü | Çarpışma üçgenleri + kapılar; `araclar/harita/smd.ts`, testli |
| **Quests** | `.lua` görev/NPC diyalog scriptleri | ⬜ Çözülmedi | Lua yorumlayıcı yok (sunucu tarafı); NPC konuşmaları, diyaloglar, Sanctuary |
| **Logs** | Çalıştırma günlükleri | — | — |

**Durum:** `.smd` ve Lua scriptleri oyunu çalıştırmak için gerekli

---

## 3. Veritabanı (SQL Server, LILITH_MYKO)

**Yedek:** `C:\Program Files\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQL\DATA\LILITH_MYKO*` (2026-11-14 geri yüklendi)

| Tablo | Satır ~. | Durum | Projekse Kullanım | Notlar |
|---|---|---|---|---|
| **K_MONSTER** | 185 | ✅ | Canavar verisi (can, hasar, XP, skill, sesler) | `araclar/oyun/mobListesi.ts`; oyuncu yaşama şekli |
| **K_NPC** | 751 | ✅ | NPC tablosu (ad, model, seriye, mağaza grubu) | `araclar/oyun/npcListesi.ts`; bakış yönü (`byDirection`) araştırıldı |
| **K_NPCPOS1098** | 26 (NPC) + 84 (canavar) | ✅ | Moradon NPC/canavar yerleşimi | `client/src/oyun/yerlesim.ts`; sunucu RegTime ile yeniden doğma; 90m yakın doğma, 130m uzak kaldırma |
| **K_MONSTER_ITEM** | 7854 | ✅ | Canavar ganimet oranları | Eşya türü, ID, oranı, grup; `araclar/oyun/ganimet.ts` |
| **MAKE_ITEM_GROUP*** | — | ✅ | Ganimet grup tanımları | — |
| **QUEST_*** | — | ✅ | Görev tabloları | NPC konuşmalarıyla bağlantılı (Lua) |
| **ITEM_SELLTABLE** | 7 grup / 287 eşya | ✅ | Mağaza satış listesi | NPC tüccar grupları; `araclar/sunucu/magaza-disa-aktar.ps1` |
| **ZONE_INFO1098** | 128 | ✅ | Moradon bölge ayarları | Önceki 3 bölge Status=0 (Ardream kaldırıldı, 2026-11-28) |
| Diğer eşya/item tablolar | — | ✅ | Eşya bilgisi | Beyaz/mor/çok parçalı eşya ayırımı |

**Durum:** Myko client için temel tablolar var; eski Moradon NPC/canavar yapısı uyuyor (sunucu 14th_oldmoradon eşi)

---

## 4. Araçlar (araclar/oyun ve araclar/sunucu)

### 4.1 Veri Üretim Araçları (araclar/oyun/*.ts)

| Araç | Görevi | Komut | Durum |
|---|---|---|---|
| **mobListesi.ts** | K_MONSTER tablosundan canavar JSON'ı | `npm run canavar` | ✅ |
| **npcListesi.ts** | K_NPC tablosundan NPC JSON'ı | `npm run npc` | ✅ |
| **ganimet.ts** | K_MONSTER_ITEM tablosundan ganimet JSON'ı | `npm run ganimet` | ✅ |
| **iksirler.ts** | MAGIC_TYPE3 tablosundan iksir JSON'ı (97 iksir) | `npm run iksirler` | ✅ |
| **beceriler.ts** | MAGIC tablosundan skill JSON'ı | `npm run beceriler` | ✅ |
| **magaza.ts** | ITEM_SELLTABLE'dan mağaza JSON'ı | `npm run magaza` | ✅ |
| **esya-ek.ts** | Eşya eklentilerini CSV → JSON | `npm run esya-ek` | ✅ |
| **silahlar.ts** | .n3cplug silahları `.n3joint` iskeletiyle eşleştir | `npm run silahlar` | ✅ |
| **efekt.ts** | Skill efektleri (.fxb) | `npm run efekt` | 🟡 Kısmen (17 dosya çöz ilmedi) |
| **fxb.ts** | .fxb format okuyucu | — | 🟡 Kısmen |
| **ses.ts** | Canavar/oyuncu sesleri | `npm run ses` | ✅ |
| **gokyuzu.ts** | Gökyüzü dönüşümü | `npm run gokyuzu` | ✅ |
| **kamera.ts** | Kamera ayarları (.n3camera) | `npm run kamera` | ✅ |

### 4.2 Sunucu Yönetim Betikleri (araclar/sunucu/*.sql)

**47 betik** — slot ayarlaması, test karakter silme, GM dükkanı, canavar bekleme zamanı, Ardream kaldırma, bot hesapları, ganimet oranları vb.

**Önemli:** Her değişiklikten yedek (`<TABLO>_YEDEK_<tarih>`) + SQL dosyası `araclar/sunucu/` altında

---

## 5. Yeni Klasör: lot-map-main

GitHub deposu: Claude Code için VS Code modü (çalışma haritası).  
**Projede Kullanım:** Yok (geliştirme aracı)

---

## 6. Format Durumu Özeti

| Kategori | Durum | Dosya Sayısı | Notlar |
|---|---|---|---|
| **Tamamen Çözüldü** | ✅ | 3500+ | .tbl, .gtd, .opd, .dxt, .n3* modeller, .smd, .n3sky, .lilith |
| **Kısmen Çözüldü** | 🟡 | ~300 | Efektler (.fxb), ışık haritaları, navigasyon |
| **Çözülmedi** | ⬜ | ~200 | Lua, özel format dosyaları, .mob yerleşim |
| **Kullanılmıyor** | 💤 | — | Görsel arayüz geri yazıcısı (.lilith encoding) |

---

## 7. Projede Kullanılan Harita ve Canavar

### Oynanabilir Haritalar
- **Moradon** (14th_oldmoradon): NPC, canavar (Worm, Bandicoot vb.), çarpışma, kapılar ✅
- **Moradon_xmas**: Moradon'un kış sürümü ✅

### İşınlanma Kapıları (Çalışıyor Ama Hedef Yok)
- Delos, Luferson Castle, El Morad Castle, Ardream (kaldırıldı), Ronark Land…

### Canavar Türleri (Moradon)
- Worm, Bandicoot, Kecoon, Bulcan, Gavolt, Werewolf (temel), + 80+ slotta eklenebilir

---

## 8. Kritik Kullanıcı Kararları ve Tuzaklar

| Karar | Tarih | Neden | Durum |
|---|---|---|---|---|
| **Myko seçimi** | 2026-11-14 | Homeko silinecek (eski), sadece Myko kalacak | Depo tarafındaki tüm kaynak Myko |
| **Oyun dili: İngilizce** | 2026-11-14 | Server `_us` tabloları, windows-1252 encoding | Client `_tk`/`_tr` çizilmiyor; arayüz Türkçe |
| **Moradon = eski Moradon** | 2026-11-14 | Sunucu NPC/canavar yerleşimi 14th_oldmoradon'a uyuyor (512 m) | 1024 m yeni Moradon'u değil |
| **Ardream kaldırıldı** | 2026-11-28 | Kullanıcı isteği | ZONE_INFO1098 Status=0; kapı listeleri güncellendi |
| **Bot hesapları: Tanrı adları** | 2026-11-23 | Tanımlanacak (kullanıcı kararı bekleniyor) | Test hesapları: pachamama (fast), ptah/nuwa/ogun (bugger), varuna/tangaroa (bold), amaterasu (ross), odin (müdür) |
| **Yeni karakterler: 0 puan başlangıç** | 2026-11-28 | Kullanıcı kararı | Sunucu 10 puan verir; kaldırıldı |
| **Shout mana: 1/4** | Beklemede | Kullanıcı isteği (sunucu 1/5 yapar, GameServer recompile gerekli) | Client tarafı hazır, sunucu tarafı yapılmadı |

---

## 9. Hatırlanması Gerekenler

### Dosya Yönetimi
- **Oyun dosyaları:** E:\ dışında `../KnightEmpire/`, veritabanı (.\SQLEXPRESS), hiçbir şey depo kökünde değil
- **Dönüştürülmüş veri:** `donusturulmus/` git'e girmez (yeni makinede yeniden çalıştırılır)
- **Sunucu betikleri:** Her değişikliğin SQL dosyası `araclar/sunucu/` ve yedek tablosu

### Harita ve Canavar
- **Şehir meydanı başlangıç:** (264, 302) Moradon eski haritada
- **NPC yaklaşma menzili:** Pasif canavarlarda 90 m doğma, 130 m silme (yerlesim.ts)
- **Canavar bekleme (spawn):** Sunucu `RegTime` (tablo K_MONSTER), oyuncu tarafında hemen doğup kaldırılıyor
- **Mağaza fiyatı:** Beyaz eşya = alış/2, mor eşya (+1…+10 ve daha) = eşya tablosu BuyPrice
- **Skl uygulandı:** Beyaz giyilebilir eşya **yalnız GM Market**'te, canavardan **+6 üstü düşmez**

### Şifreler ve Kodlamalar
- **İstemci dil:** `_us` tabloları, windows-1252 encoding (UTF-8 ÇOK ÇİZGİLİ)
- **Tablo şifreleri:** XOR + DES (IP/FP siz) veya XOR çeşitleri; 244/246 başarılı
- **Doku şifreleri:** Sürüm 7 = RC4 (parola `KnightOnline.exe` içinde)
- **.lilith şifreleri:** RC4 (arayüz ve harita dosyaları)
- **Korece yazı:** `.lilith` dosyaları ve veritabanında bulunabilir; client tarafından (orijinal.ts temizYazi) boş geçilir

### Oyuncu Kuralları
- **Başlangıç eşyaları:** Hepa's Exceptional Raptor + 5 Chitin Shell zırh (savaşçı)
- **Oturum yenilenmesi:** %4 HP, %5 MP/sn (sunucu `PlayerHandler.cpp`)
- **Hız:** Koşu 4,5 m/sn (sunucu hız sınırı 45 × 1,5 Sprint), canavar bySpeed1/bySpeed2
- **Yürüme:** Koşunun yarısı (doğrulanmadı)
- **Skill bekleme:** MP harcama + ReCastTime×90 ms
- **Ganimet menzili:** Oyuncu 90 m yakın doğma, 130 m uzak kaldırma (canavar Moradon'da), sunucu haber verir

### Projede Boşluklar
- **Işınlanma kapıları:** Hedef haritalar dönüştürülmedi (21→bölge→istemci adı eşleme gerek)
- **Silah animasyonları:** Silah türüne göre bekleme/saldırı seçimi bilinmiyor (şimdi savaşçı kılıcı varsayımı)
- **Skill efektleri:** 1219 `.fxb` dosyasından 17'si çöz ilmedi; mesh parçaları, uçan efekt, ses yok
- **Karakter giyim görünümü:** Eşya değişince model parçaları güncellenmez (sadece başlangıç)
- **NPC konuşmaları:** Lua scriptleri çöz ilmedi; NPC diyalogları statik tanımlandı
- **Görev sistemi:** Lua görev zincirleri, koşullar, ödüller uygulanmadı
- **Mağaza mallarının hepsi:** Stok/sınır yok (sonsuz)
- **Parti ve Klan:** Temel yapı yok (sistem sayfa değişikliklerine hazır)

---

## 10. Belge Referansları

- **Format belgesi:** `docs/formatlar/README.md` (tbl, model, smd, fxb, uif)
- **Araç kullanımı:** `araclar/oyun/*.ts` örnekler ve `npm run *` komutları
- **Protokol:** `docs/protokol.md` (tarayıcı ↔ sunucu paketleri)
- **İstemci kodu analizi:** `docs/istemci-kodu.md` (`.exe` düz metin taraması sonuçları)
- **İlerleme:** `docs/ILERLEME.md` (aşama yol haritası)

---

**Son Güncelleme:** 2026-11-30 · Fast ajanı tarafından
