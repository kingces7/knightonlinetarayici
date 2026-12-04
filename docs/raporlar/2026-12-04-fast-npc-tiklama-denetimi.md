## Görev: NPC'ye tıklayınca ne oluyor (fast, 2026-12-04)

Veriden denetim (NPCHandler.cpp `NpcEvent`/`ClientEvent` kuralı, `QUEST_HELPER`, `calistir/Quests`, haritaların `npc.json`'ı). Oyunda tek tek tıklanarak doğrulanmadı.

### Sonuç (7 oyun haritası, farklı NPC türleri)
| Durum | Adet | Kimler |
|---|---|---|
| Mağaza açılır | 28 | satıcılar, tamirciler |
| Konuşma/görev menüsü gelir | 22 | Moradon: Priest Iris, Blacksmith Heppa, Coliseum Artes, Operator Moira, Grand Merchant Kaishan, Hepa Pupil Shozin, Peddler Hemes; Eslant: Veda; ustalar, Knight Clerk (ulusa özel) vb. |
| Hancı menüsü | 6 | InnHostess'lar |
| **Sessiz** (sunucuda betik yok) | 29 | Moradon: Sanctuary ×2, [Manager] Vilbore, Death of Brave Warrior anıtı. Luferson/El Morad: Great Priest Murka/Helena, köy anıtları. Delos: 8 Summoning Stone. Ronark: nöbet kuleleri ve anıtlar. |
| Sunucu client'ta olmayan bir pencere ister | 5 + 4 | Chaotic Generator (Moradon), Mantle/pelerin ×2, Clan Bank, GM Market (GM'e açılır); kral sistemiyle ilgili 4 NPC kapsam dışı |

Anıt, taş ve kulelerin sessiz olması beklenen davranış. Oyuncunun fark edebileceği olanlar: **Chaotic Generator** (eşya takas penceresi yazılmadı), **Great Priest Murka/Helena** ve **[Manager] Vilbore** (sunucuda konuşması yok).

### 1. Değiştirilen dosyalar
- `araclar/sunucu/npc-disa-aktar.ps1` — GM Market (29990) adı NPC tablosundan. Bugünkü yeniden dışa aktarım Luferson/El Morad'da adı "[Sundry Goods Store]Zarta"ya döndürmüştü (benim hatam); üç harita yeniden üretildi.
- Veritabanı ve sunucu dosyası değişikliği: Yok.

### 2. Yapılan işlemler
- YAPILACAKLAR 351/332: client tarafı diyalog sistemi zaten bağlı; listedeki Moradon NPC'lerinin sunucu betiği var (Sanctuary ve Vilbore dışında).

### 3. Bağımlı olduğu sistemler
- `QUEST_HELPER`, `Quests/*.lua`, `main.ts` `npcEtkilesim`.

### 4. Test sonuçları
- Veri denetimi; oyunda doğrulanmadı.

### 5. Bilinen hatalar
- Yukarıdaki "sessiz" ve "penceresi yok" satırları.

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- Chaotic Generator penceresi (bugger/ross) istenirse ayrı iş.
- Kullanıcı Moradon düzenleyicisinde çalışıyor (13 bekleyen canavar değişikliği): uygulanana kadar Moradon `canavar.json` yeniden dışa aktarılmamalı.
