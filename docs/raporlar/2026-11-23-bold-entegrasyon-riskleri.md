## Görev: Entegrasyon riski taraması — client'ın işlemediği sunucu paketleri ve belge eksikleri (bold, 2026-11-23)

Yöntem: (1) statik: sunucu kaynağında üretilen opcode'lar (`GameServer/*.cpp`, `shared/packets.h`) ile client/protokol kullanımının karşılaştırması (`araclar/performans/paket-kapsami.ts`); (2) canlı: ~4 dk'lık gerçek oyun turunda (giriş, şehir, savaş+skill, pencereler, iki oyuncu) `window.__op` ile client'a gelip işlenmeyen paketler (`boldSunucu.mjs`, `boldIki.mjs`). "Sunucu üretiyor" kaba bir ölçüdür (istek/yayın ayrımı yok).

### 1. Değiştirilen dosyalar
- (yeni) `araclar/performans/paket-kapsami.ts` — tekrar çalıştırılabilir tarama (`node araclar/performans/paket-kapsami.ts [--json dosya]`).
- `client/scripts/boldSunucu.mjs`, `boldIki.mjs` — sonuna "bilinmeyen paketler" özeti eklendi.
- (yeni) bu rapor. Oyun koduna dokunulmadı.

### 2. Yapılan işlemler / bulgular (önem sırasıyla)
Sayılar: sunucu 127 farklı opcode üretiyor; client'ın `opcode.ts`'i 58 bilir; 75'i client/protokol kodunda hiç geçmiyor; bunların 50'si `docs/protokol.md`'de de yok.

**A. Canlı oyunda GERÇEKTEN gelen ve client'ın yok saydığı paketler (4 dk, 1 oyuncu):**
| Opcode | Ad | Adet | Ne olur / risk |
|---|---|---|---|
| 0x83 | WIZ_TERRAIN_EFFECTS | 119 (~0,5/sn; 2 oyuncuda 35-42) | `EventTrapSystem.cpp`: tuzak/zemin efektleri. Görsel/etki client'ta yok. En sık gelen işlenmeyen paket; 50 botla çarpılır. |
| 0xE9 | XSafe (a7 UIINFO, a8 PUS) | 59 | Myko'nun özel client kanalı: arayüz bilgisi, premium mağaza (PUS) listesi, etkinlik listesi, Anti-AFK listesi. Tarayıcı karşılığı yok; PUS/etkinlik özellikleri client'ta eksik kalır. Oturum bu yüzden kopmuyor (12 dk testte kopma yok). |
| 0x2E / 0xC4 | NOTICE / NOTICE_SEND | 3 / 1 | Sunucu duyuruları ve karşılama metni; client kendi karşılamasını gösteriyor. Oyun içi duyurular (Notice) görünmez. |
| 0x5E | ZONEABILITY | 2 | Bölge kuralları (takas/parti/PK izinleri). Client bölge kurallarını hiç bilmiyor. |
| 0x5F | EVENT | 1 | Olay bildirimi (`7 ff ff`). |
| 0x69 | MERCHANT_INOUT | 2-3 | Oyuncu pazarı kurulumu; pazar sistemi yok (yol haritası #23). |
| 0x81 | STORY | 1 | Hikâye/bilgi. |
| 0x99 | USER_ACHIEVE | 2-3 | Başarım sistemi. |
| 0xC0 | CAPTCHA | 1 | Sunucuda yalnız dispatch var, bekleme/atma mantığı görmedim; 12 dk'da sorun yok. |

**B. Tutarsızlık yaratan (client ayrı gerçek tutuyor, sunucu farklı):**
1. **Dost listesi yalnız yerel** (`localStorage` `ke_dostlar`): sunucunun `WIZ_FRIEND_PROCESS` (0x49) paketi hiç kullanılmıyor; herkes "çevrimdışı" görünür, sunucudaki dost listesi (DB) ile eşleşmez. Yol haritasında yok, bir karar gerekir.
2. **Ulus puanı (NP) canlı güncellenmiyor:** `Oyuncu.ulusPuani` yalnız girişte (`sunucuVerisi.ts`) atanıyor; sunucunun `WIZ_LOYALTY_CHANGE` (0x2A, 11 üretim yeri) paketi işlenmediği için Character penceresindeki National Point savaştan sonra eski kalır (yeniden girişe kadar). Kolay düzeltme (bugger).
3. **Karakter silme:** `WIZ_DEL_CHAR` (0x03) client'ta yok; taht salonundaki Delete düğmesi işlevsiz (YAPILACAKLAR-SIRALI #18).
4. **`WIZ_AUTHORITY_CHANGE` (0x58) işlenmiyor:** oyun sırasında GM yetkisi değişirse client'ın `oyuncu.gm` değeri eski kalır (şimdi GM hesaplar giriş öncesi hazır olduğu için etkisi düşük).

**C. Yol haritası (#23, #24, #27, #28) için hazırlık: sunucunun en çok ürettiği ama client'ta/protokolde olmayan:**
`WIZ_KNIGHTS_PROCESS` 0x3C (85 üretim yeri: klan), `WIZ_MERCHANT` 0x68 (48: pazar), `WIZ_EVENT` 0x5F (44), `WIZ_ITEM_UPGRADE` 0x5B (35: eşya yükseltme/rebirth), `WIZ_EXCHANGE` 0x30 (takas), `WIZ_PARTY_BBS` 0x4F (parti arama panosu), `WIZ_KING` 0x78 (kral sistemi), `WIZ_MINING` 0x86, `WIZ_BIFROST` 0x7B, `WIZ_MAP_EVENT` 0x53, `WIZ_PRESET` 0xB9, `WIZ_GENIE` 0x97, `WIZ_PET` 0x76, `WIZ_NATION_CHAT` 0x19, `WIZ_RANK` 0x80, `WIZ_SHOPPING_MALL` 0x6A (belgeli ama kullanılmıyor).

**D. Belge eksikleri (`docs/protokol.md`):** 50 opcode hiç geçmiyor; ilk 15: 0x3C KNIGHTS_PROCESS, 0x5B ITEM_UPGRADE, 0x99 USER_ACHIEVE, 0x78 KING, 0x92 UTC_MOVIE, 0x86 MINING, 0x7B BIFROST, 0x53 MAP_EVENT, 0xB9 PRESET, 0x97 GENIE, 0x76 PET, 0x2A LOYALTY_CHANGE, 0x49 FRIEND_PROCESS, 0x4F PARTY_BBS, 0x30 EXCHANGE. Belgelenen ama client'ın kullanmadığı: 0x68 MERCHANT, 0x5F EVENT, 0x2E NOTICE, 0x69 MERCHANT_INOUT, 0x6A SHOPPING_MALL, 0x5E ZONEABILITY, 0x84 MOVING_TOWER, 0x81 STORY. Tam liste: `node araclar/performans/paket-kapsami.ts`.

**E. 50 bot için ön notlar (karar gelirse):** bot başına gelen paketler çarpılacak: özellikle WIZ_USER_INOUT, WIZ_MOVE, WIZ_STATE_CHANGE, WIZ_TERRAIN_EFFECTS (şu an ~0,5/sn/oyuncu), chat. Client'ın diğer oyuncu çizimi (iskelet + giyim klonları) ve `__op` günlüğü (500 sınırlı) tek makinede ölçülebilir; ölçüm planı: 1, 10, 25, 50 bot için FPS/yığın/GPU (`boldSizinti.mjs`) ve sunucu CPU'su (`Get-Process GameServer`).

### 3. Bağımlı olduğu sistemler
- Tarama `oyun-dosyalari/derleme/LILITH_Game-Server` kaynağını okur (yalnız okuma); canlı bölüm Vite, köprü, GameServer ve test hesabı gerektirir.

### 4. Test sonuçları
- Statik tarama çalıştı (127/58/41/52 sayıları, JSON çıktısı). Canlı oyunda 2 senaryo (tek oyuncu 4 dk, iki oyuncu 3 dk) aynı paket kümesini verdi. Test karakterleri silindi, `varuna` ana karakteri sağlam, şifre yazılmadı.
- Doğrulanmadı: her paketin içeriği/anlamı (yalnız opcode ve sunucu üretim yeri), sunucunun işlenmeyen paketler için yanıt beklemesi (XSafe/CAPTCHA/Anti-AFK: 12 dk'da kopma olmadı ama uzun AFK süresi test edilmedi).

### 5. Bilinen hatalar
- Yok (yeni). Yukarıdaki B maddeleri (dost listesi, NP güncelleme, karakter silme) işlev eksikleridir.

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- bugger: B2 (NP canlı güncelleme: `WIZ_LOYALTY_CHANGE`) ve B1 (dost listesi) kararı; protokol paketi eklerken `docs/protokol.md` güncellensin ve `paket-kapsami.ts` ile kapsam kontrol edilsin.
- müdür: bot kararı gelince E maddesindeki ölçüm planıyla başlarım; XSafe/PUS (premium mağaza) ve ZONEABILITY için kullanıcı kararı gerekebilir.
