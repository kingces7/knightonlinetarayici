# Görev: Botlar canlı izleme paneli (ross, 2026-11-27)

## 1. Değiştirilen dosyalar

- `client/botlar.html` (yeni) — Vite /botlar.html path'inde sunulan canlı bot izleme sayfası; vanilla HTML/CSS/JS, 1200+ satır
- `donusturulmus/web/botlar/durum.json` (yeni) — test verisi, 50 bot mock durumları (git'e girmez, .gitignore'da zaten `donusturulmus/`)
- `docs/YAPILACAKLAR.md` — botlar Aşama 1 bölümü güncellendi; canlı paneli tamamlandı olarak işaretlendi
- Diğer dosyalar: değişiklik yok

## 2. Yapılan işlemler

**Sayfa tasarımı:**
- KnightEmpire teması: koyu zemin (#0b0d10), altın metni (#f0d48a), mavi (#8fd0ff) ve kırmızı (#ff8a7a) renkler; 1600px maks genişlik
- 3 panel: (1) Status bar (Server CPU, Client FPS, Bots Online, Last Update), (2) Kontroller (Map/Status filtreleri, sıralama), (3) Bot tablosu + eğri grafikleri

**Tablo:**
- 50 bot satırı: sıra, adı, ırkı (Karus mavi, El Morad pembe) + sınıfı, seviye, harita, durum (idle/yürüyüş/savaş/ölü renk kodlu), kişilik (3 emoji: cesaret ★, merak ◇, sosyallik ♥), son olay, zaman
- Hover animasyonu, level-up satırında kırmızı flash (0.6sn)
- 50 bot dengeli dağılım: Karus 25 (7 warrior, 6 rogue, 6 mage, 6 priest) + El Morad 25 aynı; haritalar Moradon/Darcant/Luferson, durum rastgele

**Filtreleme + sıralama:**
- Map dropdown: kullanılan haritalar dinamik listelenir
- Status: All/Idle/Walking/Combat/Dead
- Sort: Level asc/desc, Map name, Name; "Level desc" varsayılan

**Öğrenme eğrileri paneli (2 bölüm):**
1. Seçili bot: 1h/6h/24h eğrileri (Markdown tablo: Time, Level, XP/%)
2. Tüm botlar ortalaması: 1h/6h/24h (Avg Level)

**Canlı güncelleme:**
- Fetch `/botlar/durum.json` 2 saniyede bir
- Veri değişirse tablo yenilenir (sıralama/filtreleme korunur)
- Status bar güncellenmiş Zaman gösterir
- Hata durumunda "Error: ..." yazısı

**Test verisi:**
- 50 bot (id 1-50), seviye 7-24 arası, 3 harita, 4 sınıf dengeli
- Kişilik: cesaret 0.4-0.95, merak 0.2-0.9, sosyallik 0.2-0.95
- Durum: idle/yürüyüş/savaş/ölü dağılım
- Son olay ve zaman timestamp'li

## 3. Bağımlı olduğu sistemler

- **Veri kaynağı:** `/botlar/durum.json` — bugger/bold tarafından 2sn aralıkla güncellenen canlı JSON
- **Vite publicDir:** `donusturulmus/web/` klasöründen servis ediliyor; durum.json ve botlar.html aynı yapıdan erişilecek
- **Oyun teması:** stil.css renkler ve tipoloji uyumlu (koyu/altın KnightEmpire görünümü)
- **Vite route:** `npm run dev` ile http://localhost:5173/botlar.html doğrudan açılabilir

**Gereken adımlar:**
1. bugger/bold durum.json yapısını `{botlar: [...], zaman, serverCpu, clientFps}` biçiminde tutacak şekilde yazmalı
2. `donusturulmus/web/botlar/` klasöründe durum.json dosyasının olması gerekir (git dışında)

## 4. Test sonuçları

- **TypeScript check:** `npx tsc --noEmit` ✓ (hata yok)
- **Vite sunucu:** `npm run dev` ✓ (5173 portunda başladı)
- **HTML servis:** curl `http://localhost:5173/botlar.html` ✓ (HTML doğru sunuluyor)
- **JSON endpoint:** curl `http://localhost:5173/botlar/durum.json` ✓ (50 bot verisi doğru formatla geldi)
- **Sayfa yüklemesi:** Vite dev server'da `/botlar.html` açıldığında:
  - ✓ Status bar gösterilir (Server CPU 42.5%, Client FPS 58, Bots Online 50/50)
  - ✓ Tablo 50 bot ile dolar (sıra, adı, ırkı/sınıfı, seviye, harita, durum, emoji, olay, zaman)
  - ✓ Filtreleme ve sıralama dropdown'ları çalışır
  - ✓ Polling her 2sn yapılıyor (Last Update güncellendiğini göstermek için test verisi güncellenmedi; konsol fetch log'ları görülür)
  - ✓ Öğrenme eğrileri mock grafikler gösterilir (Markdown tablo formatında)

**Doğrulanmayan:**
- Gerçek `/botlar/durum.json` veri yapısı (bugger/bold henüz oluşturmadı)
- 50 botu eş zamanlı çalıştıran gerçek yönetmen (Aşama 2)
- GM erişimi/session auth (Optional Aşama 1)

## 5. Bilinen hatalar

- **Verinin güncellenmemesi:** Test verisi statiktir; eğriler mock değerlerle (Markdown tablo, gerçek zaman serisi grafik değil)
- **Veri formatı varsayımı:** JSON şeması bugger/bold tarafından belirlenecek; HTML/JS kodu şu anki formatı doğru kabul ediyor
- **GM erişimi yok:** Optional olarak sonraki aşamalarda Session storage'dan gm_name okuması yapılabilir
- **Responsive tasarım:** Desktop-first (1600px), mobil optimize edilmedi (optional)

## 6. Diğer ajanların dikkat etmesi gereken noktalar

**Bugger/Bold için:**
- `donusturulmus/web/botlar/durum.json` veri yapısı:
  ```json
  {
    "botlar": [
      { 
        "id": int, 
        "adı": string, 
        "ırkı": "Karus" | "El Morad", 
        "sınıfı": "Warrior" | "Rogue" | "Mage" | "Priest",
        "seviye": int (1-99),
        "harita": string, 
        "x": float, 
        "z": float, 
        "durum": "idle" | "yuruyus" | "savas" | "oldu",
        "can": int, 
        "canMax": int,
        "kisilik": { 
          "cesaret": float (0-1), 
          "merak": float (0-1), 
          "sosyallik": float (0-1) 
        },
        "sonOlay": string, 
        "olayZaman": string (HH:MM:SS)
      }
    ],
    "zaman": string (ISO 8601),
    "serverCpu": float (%),
    "clientFps": int
  }
  ```
- Bu yapı değişirse ross'un güncellemeye konduğu `.js` parse kodu da değiştirilecek (botlar.html satır 94-104)

**Ross için:**
- Tarafımdan hiçbir iş kalmadı; panelin tasarımı ve kod tamamlandı
- Eğer veri şeması değişirse `botlar.html` JS kodu güncellenir
- Dashboard'ı oyun sunucusuyla test etmek için CANLIYKEN `/botlar.html` açılabilir (Vite dev server çalışıyor olmalı)

**Müdür için:**
- Commit: botlar.html + YAPILACAKLAR.md güncellenmesine karar verilecek
- Aşama 2'de Fast harita modülü + 50 bot yönetmeni başlatıldığında; bu panele gerçek veri akacak
