# Çift canavar numarası: K_MONSTER sSid 2958 (fast, 2026-12-06)

## Sonuç (aynı gün, aşağıdakiler düzeltme ÖNCESİNİ anlatır)
- Kullanıcı kararı: "oyunun bizim versiyonumuzda haritalarda succubus yok. bu canavarı kaldırabiliriz."
- Müdür 2958'in **SUCCUBUS** satırını sildi (`araclar/sunucu/cift-sid-2958-hobgoblin-2026-12-06.sql`; yedek `K_MONSTER_YEDEK_CIFT_20261206`). 2958 artık yalnız HOBGOBLIN (hasar 781). `oyuncu.json` ve editör listeleri yenilendi, GameServer yeniden başlatıldı. Aşağıdaki öneri betiği (`cift-sid-2958-2026-12-06.sql`) kullanılmadı ve artık çalıştırılırsa kendini durdurur.
- Kontrol: veritabanında çift sSid kalmadı; `oyuncu.json`'da 2958 tek kayıt.
- **Açık kalan:** haritalarda hâlâ SUCCUBUS adlı canavar var, numarası **2959** (ayrı tür, dokunulmadı): bölge 71 (25 canavar), 106 (25), 108 (20), 111 (30). Bu bölgelerin hepsi açık (ZONE_INFO1098 Status=1). "Haritalarda succubus yok" kararı bunları da kapsıyorsa ayrıca karar gerekir.

## Özet
- Tek çift kayıt **sSid 2958**: SUCCUBUS ve HOBGOBLIN. K_NPC'de çift yok.
- Sunucu **SUCCUBUS**'u kullanıyor, web client **HOBGOBLIN** gösteriyor. Ronark Land'de (bölge 71) 25 doğuş etkileniyor.
- Map Editor'de bu numaranın adı/boyu artık değiştirilemiyor (araç ve editör reddediyor).
- Veri düzeltmesi **karar bekliyor**; SQL hazır, uygulanmadı.

## 1. Editörün ad/boy uygulaması
- İki satırı birden güncellemiyordu: koşulda eski ad da var, yalnız adı eşleşen satır yazılıyordu.
- Ama editör HOBGOBLIN gösterdiği için sunucunun kullanmadığı satır değişecekti: oyunda yeni ad görünür, sunucuda bir şey değişmezdi.
- Düzeltme: sSid tür tablosunda birden çok satırdaysa `duzenleme-uygula.ts` hiçbir şey yazmadan durur; editör panelde uyarır, Ad/Boy kutularını ve boy halkasını kapatır.

## 2. Çift sSid listesi
| Tablo | Satır | Farklı sSid | Çift |
|---|---|---|---|
| K_MONSTER | 2167 | 2166 | 2958 |
| K_NPC | 1858 | 1858 | yok |

İki tabloda da birincil anahtar ya da indeks yok.

## 3. Sunucu hangisini yüklüyor
- `shared/database/NpcTableSet.h` + `OdbcRecordset.cpp`: `SELECT <sütunlar> FROM K_MONSTER`, **ORDER BY yok**.
- `STLMap::PutData` aynı numaranın ikincisini atar: **ilk okunan satır kazanır**.
- Aynı sorgu şu an SUCCUBUS'u önce döndürüyor. Sıra SQL Server tarafından garanti edilmez; çalışan sunucuda gözle doğrulanmadı.

| | SUCCUBUS (sunucu) | HOBGOBLIN (client) |
|---|---|---|
| Model (sPid) | 9742 | 2010 |
| Hasar (sDamage) | 507 | 781 |
| Drop listesi (sItem) | 2959 | 2958 |

- Client `oyuncu.json`'daki ilk eşleşmeyi alıyor (`client/src/oyun/veri.ts`, `canavarTuruSid`).
- Drop listeleri 2958 ve 2959 aynı.
- 2958 SUCCUBUS satırı, 2959 SUCCUBUS'un bütün sütunlarda birebir kopyası.
- Bölge 71'deki 25 konum satırının etiketi "Succubus". Görev, patron ya da çağrı tablosunda 2958 yok.
- Çift kayıt 2026-11-22 yedeğinde de var; editörden kaynaklanmıyor.

## Öneri
**HOBGOBLIN satırını sil** (sunucunun kullandığı SUCCUBUS kalsın): oynanış değişmez, yalnız görünüm sunucuyla aynı olur.

- SQL: `araclar/sunucu/cift-sid-2958-2026-12-06.sql` (önce `K_MONSTER_YEDEK_CIFT_20261206`; ROLLBACK ile denendi).
- Sonra `oyuncu-disa-aktar.ps1` ve `npm run duzenleyici-verisi`, oyun sayfasında F5.

Diğer seçenek: HOBGOBLIN kalsın (goblin serisi 2954-2958'e daha uygun görünüyor). O zaman vuruş hasarı 507'den 781'e çıkar ve GameServer yeniden başlatılır. Betikteki not nasıl yapılacağını yazıyor.
