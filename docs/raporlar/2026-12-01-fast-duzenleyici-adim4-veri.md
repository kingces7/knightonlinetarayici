# Görev: Harita Düzenleyici — Adım 4 + Veri (fast, 2026-12-01)

## Adım 4: Düzenleme Uygulaması (duzenleme-uygula.ts) ✅

**Yapılan:**
- `araclar/harita/duzenleme-uygula.ts` yazıldı (node script)
- NPC/canavar işlemlerini K_NPCPOS1098 SQL INSERT/UPDATE/DELETE'e çevirir
- **Doğrulama kuralları** (müdür + bold):
  - sid: K_NPC / K_MONSTER'da var mı
  - Koordinat: harita sınırında
  - Alan: 1–200, adet: 1–100, dogus: 5–86400 saniye
  - Geçersiz işlem atlanır (rapor ile)
- **SQL transaction:** Yedek tablo (K_NPCPOS1098_YEDEK_<tarih>) + işlemler (BEGIN/COMMIT)
- Kullanım: `npm run duzenleme-uygula <harita> [bölge]` → `araclar/sunucu/duzenleme-uygula-<harita>-<tarih>.sql`

## Veri Dosyaları ✅

- **npc-turleri.json:** 1758 NPC (sid, ad, model, tur, seviye) ← K_NPC_us.tbl
- **canavar-turleri.json:** 153 canavar (sid, ad, seviye, model) ← mevcut oyuncu.json (fallback)
- Konum: `donusturulmus/duzenleyici/`
- Bugger çekirdeği için Vite `/__duzenleyici-veri/<ad>.json` endpoint'i ekleyecek

## Bilinen Sınırlamalar

- Kayıt eşleşmesi: `eski` değerlerle (eski.sid + eski.x + eski.z + eski.alan) → ZoneID + NpcID + LeftX + TopZ + iRange
- Sil/değiştir işlemlerinde `eski` alanı zorunlu (eşleşme için)
- NPC/canavar ekleme: minimal defaults (NumNPC=1, iRange=10, ActType=0 NPC / 1 canavar, RegTime=30 NPC / 30 canavar)

## Sonrası

- Bugger: Düzenleyici çekirdeğinde `npc` / `canavar` dizilerini işler, bu SQL betiğini çağırır
- Bold: Vite endpoint güvenliği (harita adı doğrulama)
- Müdür: GameServer yeniden başlatma (çevrimiçi oyuncu yokken)

---

**Bloke:** Adım 3 (çarpışma) raporunu müdür tashihine göre düzeltmeliyim. Fast.md güncelleme bekliyor.
