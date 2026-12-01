# Görev: Canavar Gezinme Hızı (fast, 2026-11-30)

## Kapsam
Canavar hareketi daha canlı olsun; bekleme süresi 0 yapılabilir mi?

## Kök Neden
Veritabanı `K_MONSTER.sStandtime = 1000 ms` (sunucu %60-180 rastgeleyince 600-1800 ms arası durma). Bekleme süresi doğrudan hareket hızını kontrol ediyor.

## Çözüm
**sStandtime = 0** ✅

Sunucu AI: `Idle → Walk → Idle` döngüsü. Rastgele (0 × %60-180) = 0 ms → hiç durmaz, sürekli gezinir.

**Güvenli:** Sunucu zaten yazılı, hareket hızı değişmez, sadece bekleme yok. CPU impact yok.

## Değişiklikler
- **Tablo:** K_MONSTER.sStandtime (100-5000 ms → 0)
- **Yedek:** K_MONSTER_STANDTIME_YEDEK_20261130 (geri alma için)
- **SQL:** `araclar/sunucu/canavar-bekleme-canli.sql`
- **Client:** Değişiklik yok (bekleme zamanı server paketinden geliyor)

## Yeniden Başlatma
**Gerekli:** GameServer yeniden başlatılmalı (tabloda değişiklik).

---

**Dosya:** araclar/sunucu/canavar-bekleme-canli.sql  
**Uygulanması:** sql-calistir.ps1 ile
