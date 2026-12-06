# Tek editör çatısı + Item Editor — PLAN (fast, 2026-12-06) — kod yazılmadı

Durum: bugger (eşya verisi/sunucu) ve ross (arayüz) görüşleri işlendi; ikisi de koddan okudu, denemedi. Müdür onayı ve kullanıcı cevapları (§8) bekleniyor.

## 1. Çatı
- **Tek adres:** `http://localhost:5173/editor.html`. Üstte tek sıra ince sekme (harita editörünün iki yan paneli var, genişlik değerli): Map · Drop · Item · Exchange · Skill · Geçmiş (Bot paneli yalnız bağlantı). `editor.html#drop` gibi adresle doğrudan sekme açılır.
- **Yöntem:** her sekme, bugünkü sayfayı çerçeve (iframe) içinde açar. İlk tıklamada yüklenir, sekme değişince gizlenir, silinmez (kaydedilmemiş iş ve kaydırma yeri kalır). Mevcut editörler aynen kalır (tek olası ek: gizliyken 3B çizimi durduran bir satır); eski adresler çalışmaya devam eder.
- Çatıda dikkat: sekme tıklanınca çerçeveye odak verilir ve Ctrl+S etkin çerçeveye iletilir; çerçevede `allowfullscreen` (harita editörünün T tuşu); çatıya süslü çerçeve konmaz (içeride çift çerçeve olur).
- **Dosyalar:** `client/editor.html`, `client/src/editorCati/` (sekmeler). Görünüm: mevcut `arayuz/editorTema`.
- **Port / 5173 etkisi:** yeni port ve yeni sunucu yok. Çatı tek başına yalnız yeni bir sayfadır (restart istemez). Item Editor ve ortak geçmiş uç noktaları eklenince `vite.config.ts` değiştiği için 5173 birer kez yeniden başlar. Oyun sayfası ve oyuncu derlemesi (`vite.oyuncu.config.ts`, yalnız `index.html`) etkilenmez.
- Ayrı port seçeneği elendi: ikinci sunucu = açılacak bir şey daha.

## 2. Item Editor
### Liste
- Aile başına tek satır, adı +'sız: aile = eşya numarasının taban kısmı (`Num/1000`); 103.839 satır → 3.819 aile.
- Satır: PNG simge (üzerine gelince ipucu), ad, taban numara, "ID kopyala", "Fiyat" (fiyatı olan eşyada; taban numaranın fiyatı).
- Üstte ad/numara araması ve tür süzgeci. 100'er satırlık sayfalar, simgeler görününce yüklenir.
### Eşya penceresi
- İki sütun. Sol: + düğmeleri (yalnız var olanlar), çeşit listesi, oyundaki eşya ipucunun aynısı (`arayuz/esyaBilgisi.ts`). Sağ: açılır bölümlü form (Genel ve Fiyat açık gelir), değişen alan vurgulu. Parçalar `ganimet/ortak.ts`'ten.
- İlk sürümde ipucu **kayıtlı** hâli gösterir (kaydetmeden önizleme yok; ipucu değerleri numaradan okuyor). Kayıttan sonra yenilenebilmesi için `veri.ts`'e "ek veriyi boşalt, yeniden yükle" eklenir.
- Ada tıklayınca + seviyesi seçilir. Aynı +'da birden çok çeşit olabilir (takıda STR/HP/DEX…, silahta farklı seriler): çeşit listesi numara + kısa özetle gösterilir. Her çeşidin kendi "ID kopyala" düğmesi.
- Form bölümleri: Genel · Fiyat · Saldırı/Savunma · Bonus · Direnç · Gereksinim · Gelişmiş. `Num` değişmez. Sunucu kodunda hiç geçmeyen `ItemPlusID`, `ItemAlteration`, `maceac` salt okunur.
- **Riskli sütunlar** (açık bir uyarıyı onaylayınca değişir): `Kind`, `Slot`, `ItemType`, `byGrade`, `ItemClass` (yükseltme/takı kuralları bunlara bakar), `Countable` (çantadaki adetler), `Duration` (var olan eşyanın dayanımı), `Effect1/2` (kullanınca çalışan büyü), `Race`/`Class` (üstteki eşya takılı kalır). Yazma adımında önce güvenli sütunlar, sonra bunlar açılır.
- Sınırlar sütunun veritabanı tipi **ve** sunucunun okuma tipine göre. Ad ≤50 harf, Latin1 (ş ğ ı İ yazılamaz). Fiyatta Drop Editor'deki "al-sat ile sınırsız coin" denetimi aynen.

## 3. Veri yolu
- **Doğru kaynak:** `ITEM` tablosu (sunucu bunu okur). `.tbl` ve orijinal dosyalar değişmez.
- **Sorun:** istemci taban (+0) eşyanın adını, hasarını, savunmasını, gereksinimlerini `tum.json`'dan (client tablosu) okuyor; `ek.json` bunları yalnız +N için taşıyor. Yalnız veritabanını değiştirmek oyundaki ipucunu güncellemez.
- **Çözüm:** `araclar/oyun/esya-ek.ts`, editörde değiştirilen eşyaları `ek.json` içine `duzenlenen: { tam numara: { ad, hasar, savunma, … } }` olarak yazar; istemci tek noktadan uygular (`oyun/veri.ts` `esyaDegeriUygula`, ad için `sunucuAdli`; mağaza dosyasındaki kopyalar dahil). Anahtar tam numaradır: +0 değişikliği +N'lere sızmaz. `deger`/`tamir`/`fiyat` katmanlarından **sonra** uygulanır. Bonus/direnç alanları zaten `esya-ek`'ten geliyor.
- Kayıtta `esya-ek` kendiliğinden çalışır (Drop Editor fiyatta bugün de böyle). Bütün eşyaları baştan ürettiği için süresi ölçülür; yavaşsa "Oyuna uygula"ya alınır.
- `Kind`/`Slot`/`ItemType`/`byGrade`/`ItemClass` değişince `araclar/sunucu/oyuncu-disa-aktar.ps1` de çalışır (yoksa istemci eski kuralı gösterir); ad rengi listeleri `esya-ek` ile yenilenir.
- **Sunucuya yansıma:** GM `+reload_item` (yerinde günceller; `+reloaditems` kullanılmaz, tabloyu önce boşaltır). Restart gerekmez. İstisna: `minDamage`, `maxDamage` (hasarda kullanılır), `byGrade` yalnız restartta okunur (formda yazılır). Üstteki eşyanın statı sonraki güç hesabında yenilenir (çıkar-tak, yeniden giriş, buff, seviye); fiyat/tamir/yükseltme anında. Oyun sayfası F5. (bugger, koddan; denenmedi.)

## 4. Yedek, geri alma, geçmiş
- İlk değişiklikten önce satırın tamamı `ITEM_EDITOR_TAM_YEDEK`'e kopyalanır (bir kez). Fiyat için bugünkü `ITEM_EDITOR_YEDEK` / `ITEM_EDITOR_SATIS_YEDEK` de yazılmaya devam eder.
- `esya-duzenlemeleri/gecmis.jsonl`: alan başına önce/sonra; geri alma buradan. Başka yerden değişmişse (şimdiki ≠ "sonra") geri alma durur.
- **Ortak geçmiş sekmesi:** dört geçmiş dosyası zaman sırasıyla tek listede (okuma); satır ilgili editörü açar; geri alma o editörde kalır. Dosya biçimleri değişmez.
- **Ortak "Oyuna uygula" çubuğu:** bekleyenleri ve gereken işi gösterir: Drop/Exchange `+reloaddrops`, Item `+reload_item`, Skill `+reloadmagics`, Map = mevcut "Oyuna uygula" (restart). İlk sürüm: komut + kopyala düğmesi (soru 1).

## 5. Sıra (her adım sonunda çalışan bir şey)
1. Çatı: dört mevcut editör sekmelerde. Mevcut editör testleri aynen geçer.
2. Item Editor salt okunur: liste, simge, ID kopyala, eşya penceresi, + / çeşit seçimi.
3. Item Editor yazma: önce fiyat, sonra bütün alanlar; yedek, geçmiş, geri alma, `duzenlenen`, `+reload_item`.
4. Ortak geçmiş ve uygula çubuğu.
5. bold denetimi, kullanıcı denemesi.

## 6. Test
- Node: sınır denetimi, aile/çeşit ayırma, geçmiş + geri alma (saf işlevler); tek eşyada veritabanına yaz → geri al.
- Görünmez tarayıcı: sekmeler arası geçişte durum korunur; Ctrl+S ve tam ekran çalışır; gizli sekmede kaydedilmemiş iş varken pencere kapatılınca uyarı çıkar; üç 3B editör açıkken gizli sekmenin işlemci yemediği ölçülür; Item Editor'de ara → ID kopyala → +7 seç → değer değiştir → ipucu yeni değeri gösterir → geri al (geçici geçmiş dosyası, `KE_ESYA_GECMIS`).
- Oyunda: `pachamama` değiştirilen eşyayı takar, stat denetlenir; sonra kullanıcı denemesi.

## 7. İş bölümü
| Kim | İş |
|---|---|
| fast | çatı bağlantısı, `araclar/oyun/esya-duzenle.ts`, `client/vite.esya.ts`, geçmiş, `esya-ek` ek alanı, testler |
| ross | çatı sekmeleri ve görünümü, Item Editor listesi, eşya penceresi, formlar |
| bugger | istemcide `duzenlenen` uygulaması ve ek veri yenileme (`oyun/veri.ts`), riskli sütun uyarı metinleri, reload ve stat yenilenmesinin oyunda doğrulaması |
| bold | uç nokta güvenliği, 3.819 satırlık listenin hızı, entegrasyon denetimi |

## 8. Kullanıcı kararları (2026-12-06; yukarıdakiyle çelişirse BU geçerli)
1. **Uygulama:** Map Editor gibi "Uygula". Değişiklikler birikir; Uygula'ya basınca veritabanına yazılır, yedek alınır, gerekirse reload ya da restart yapılır; geçmişten geri alınır. Komut kopyalatma yok, editör kendisi uygular (`vite.uygula.ts` düzeni). §4 "kopyala düğmesi" ve §2/§3'teki "kayıtta hemen yaz" iptal.
2. **+ seviyesi:** yalnız seçilene; yanında "ailenin hepsine uygula" kutusu.
3. **Liste:** aynı ad tek satır (tek "Raptor"); pencerede diğer numara aileleri (Reverse Raptor vb.) ayrıca seçilir.
4. **Yeni eşya** oluşturma da olacak: var olanı kopyalayıp yeni numarayla (istemcide simge/ad/ek.json ve sunucuda görünmesi bugger'la).
5. **Süzgeç:** liste bütün eşyaları gösterir; "Oyunda elde edilebilir" düğmesi yalnız oyunda var olanları bırakır (düşüş, zar, satış, takas, örs sonucu, görev ödülü vb.; kaynak listesi 2. adımda bugger'la).
6. bold ekipten ayrıldı: denetim bugger ya da hata-tarayici.

### Güncel sıra
1. Çatı — **yapıldı** (gizli sekmedeki 3B editörler artık çizmiyor).
2. Item Editor salt okunur: liste (aynı ad), süzgeç, eşya penceresi (aile / + / çeşit).
3. Yazma + "Uygula": bekleyen değişiklikler, yedek, geçmiş, istemci katmanı.
4. Yeni eşya oluşturma.
5. Ortak geçmiş sekmesi.
6. Denetim, kullanıcı denemesi.

Açık teknik nokta (3. adım): `+reload_item` oyundan GM komutu; editör bunu kendisi yapmalı. Seçenekler: restart (Map Editor'deki gibi, oyundakileri atar) ya da editöre özel GM hesabıyla komutu göndermek (atmaz).
