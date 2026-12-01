# Harita düzenleyicisi — ortak tasarım (müdür, 2026-12-01)

Kullanıcı isteği: oyundaki nesneleri fareyle taşıyıp düzenleyebileceği, haritada serbestçe gezebileceği, istediği yere NPC koyabileceği bir düzenleyici.
Kullanıcı kararları (2026-12-01): ilk sürümde **nesne taşı/döndür/ölçekle/sil, yeni nesne ekle, NPC yerleştir, canavar bölgeleri** ve **çarpışma** (taşınan/eklenen/silinen nesnenin duvarı da değişir). NPC ve canavar değişiklikleri **sunucu veritabanına yazılır** (önce yedek).

## Temel kurallar
- Orijinal oyun dosyaları (`KnightEmpire\`) **değişmez**. Düzenlemeler depoda ayrı bir katmandır: `harita-duzenlemeleri/<harita>.json` (git'e girer, geri alınabilir).
- Düzenleyici ayrı sayfa: `client/duzenleyici.html` (+ `client/src/duzenleyici/`), oyunun harita yükleme kodunu yeniden kullanır. Oyun da aynı düzenleme dosyasını yükleyip uygular (düzenleyicide görülen = oyunda görülen).
- Kayıt: Vite geliştirme sunucusuna eklenecek küçük bir uç nokta (`POST /__duzenleme/<harita>`) dosyayı yazar. **Güvenlik:** harita adı yalnız `[a-z0-9_]+` ve `donusturulmus/web/harita/` altında var olan bir klasör olmalı; yalnız geliştirme sunucusunda (yerel) çalışır.
- Arayüz metinleri **Türkçe** (CLAUDE.md dil kuralı); orijinal nesne/NPC/canavar adları çevrilmez.

## Düzenleme dosyası biçimi (`harita-duzenlemeleri/<harita>.json`)
```json
{
  "surum": 1,
  "harita": "14th_oldmoradon",
  "nesneler": {
    "degisti": [{ "id": 812, "konum": [x, y, z], "donus": [qx, qy, qz, qw], "olcek": [sx, sy, sz] }],
    "silindi": [813, 900],
    "eklendi": [{ "yeniId": "e1", "ornek": "obj_mora_fence", "konum": [x, y, z], "donus": [0, 0, 0, 1], "olcek": [1, 1, 1] }]
  },
  "npc":     [{ "islem": "ekle|tasi|sil", "sid": 13001, "kayit": "<varsa K_NPCPOS1098 satır anahtarı>", "x": 283, "z": 438, "yon": 0 }],
  "canavar": [{ "islem": "ekle|tasi|sil|degistir", "sid": 0, "kayit": "...", "x1": 0, "z1": 0, "x2": 0, "z2": 0, "adet": 1, "dogma": 30 }]
}
```
- `id` = nesnenin `.opd` içindeki **sıra numarası** (kalıcı kimlik). Dönüştürücü her nesne düğümüne `extras.id` yazar; `EK_NESNELER` nesneleri ayrı kimlik alır. Kimlik, glb yeniden üretilse de değişmemeli.
- Koordinatlar oyun dünyası koordinatı (metre; x, z sunucuyla aynı, y yükseklik).

## İş bölümü
| Kim | Ne | Dosyalar |
|---|---|---|
| **bugger** | Düzenleyici çekirdeği: sayfa, harita yükleme, serbest uçan kamera, tıklayarak seçme, taşıma/döndürme/ölçek aracı (`three/examples/jsm/controls/TransformControls`, yeni bağımlılık yok), silme, ekleme, geri al/yinele, kaydet/yükle, Vite uç noktası; oyunun düzenleme dosyasını yükleyip uygulaması | `client/duzenleyici.html`, `client/src/duzenleyici/` (çekirdek), `client/vite.config.ts` (uç nokta), oyun tarafında yükleme noktası |
| **ross** | Düzenleyici arayüzü: araç çubuğu, nesne kütüphanesi (arama + önizleme), NPC listesi, canavar listesi, seçili öğe özellik paneli (konum/dönüş/ölçek sayıları), kaydet/uygula düğmeleri, kısayol yardımı | `client/src/duzenleyici/arayuz/`, `client/src/duzenleyici/stil.css` |
| **fast** | Veri ve sunucu: nesnelere kalıcı `extras.id`; nesne kütüphanesi listesi (harita başına kullanılabilir `ornek` adları); **çarpışma** (nesne çarpışmasının kaynağını bul, taşınan/eklenen/silinen nesneye göre client `carpisma.bin` ve sunucu `.smd`'yi yeniden üret, sunucu dosyası önce yedeklenir); NPC/canavar değişikliklerini yedekli SQL'e çeviren `araclar/harita/duzenleme-uygula.ts` | `araclar/harita/`, `araclar/sunucu/*.sql` |
| **müdür** | Belge, sözleşme, entegrasyon, GameServer yeniden başlatma (kullanıcı oyunda değilken) | bu belge |
| **bold** | Her adım sonunda entegrasyon ve güvenlik denetimi (uç nokta, yol doğrulama, performans) | `docs/raporlar/` |

Ross ve bugger arasındaki sınır: çekirdek bir olay/komut arayüzü sunar (`secili`, `sec(id)`, `uygula(degisiklik)`, `kaydet()`, `geriAl()`, olaylar: `secimDegisti`, `degisti`); ross yalnız bunu kullanır. Arayüzü bugger tanımlar ve dosyanın başına yazar; ross ondan önce taslak ekranla başlayabilir.

## Sıra (her adım sonunda çalışan bir şey)
1. **Gezinme + seçme + taşıma + kaydet:** Moradon açılır, uçarak gezilir, nesne seçilip taşınır, kaydedilir, oyunda da taşınmış görünür. (bugger + ross; fast: `extras.id`)
2. **Ekle / sil + nesne kütüphanesi.** (bugger + ross + fast)
3. **NPC ve canavar bölgeleri:** düzenleyicide görünür, yerleştirilir, `duzenleme-uygula` ile veritabanına yazılır, GameServer yeniden başlatılınca oyunda görünür. (fast + ross + bugger)
4. **Çarpışma:** taşınan/eklenen/silinen nesnenin duvarı client ve sunucuda güncellenir. (fast; bugger düzenleyicide çarpışmayı göstermek için)
5. Denetim (bold) ve kullanıcı testi.

Başvuru: orijinal düzenleyicinin kaynağı `E:\Knight Online Browser Project\OPENKO SRC - V1299\MapEditor` (yalnız oku; depoya kod kopyalanmaz).
