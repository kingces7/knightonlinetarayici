# Görev: Oyun Dosyaları Taraması (fast, 2026-11-30)

**Neden:** Windows 30 Kasım'da yeniden kuruldu, C:'deki hafıza silindi. Tüm bilgiler depoya (E: + GitHub) alınmalı.

---

## 1. Değiştirilen dosyalar

- `docs/bilgi/fast.md` — Yeni dosya (kalıcı hafıza belgesi: oyun dosyaları, haritalar, canavar, veritabanı, araçlar)

---

## 2. Yapılan işlemler

Benim (Fast) alanındaki **tüm oyun dosyalarını** tarandı:

**KnightEmpire klasörü:**
- Zones: 819 dosya (.gtd harita, .opd nesneler, .lilith şifreli, .tct renk haritası, .mob, vb.)
- Misc: 465 dosya (.n3sky gökyüzü, .n3pmesh statik modeller, .dxt/.gtt dokuları, vb.)
- Object: 2 dosya (.hdr/.src paket arşivleri)
- DTex: 1102 dosya (.dxt, .gtt, .tgx, .dtx dokuları — sürüm 7 şifreli)
- Scene: 33 dosya (.n3scene sahne dosyaları)
- Chr: 1822 dosya (.n3chr/.n3anim/.n3cpart/.n3cplug karakter modelleri, animasyonlar, zırh, silah)
- Data: 268 dosya (.tbl oyun tabloları, .n3camera kamera, .n3light işık)

**Sunucu dosyaları (oyun-dosyalari/derleme/calistir):**
- Map: `.smd` harita dosyaları (çarpışma + kapılar)
- Quests: `.lua` görev/NPC diyalog scriptleri

**Veritabanı (SQL Server LILITH_MYKO):**
- K_MONSTER, K_NPC, K_NPCPOS1098, K_MONSTER_ITEM, MAKE_ITEM_GROUP*, QUEST_*, ITEM_SELLTABLE, ZONE_INFO1098

**Araçlar (araclar/oyun + araclar/sunucu):**
- 29 TypeScript veri üretim aracı (mobListesi, npcListesi, ganimet, iksirler, skill, mağaza, sesler, vb.)
- 47 SQL sunucu yönetim betiği (slot, GM dükkanı, canavar bekleme, bot hesapları, vb.)

**Yeni klasör lot-map-main:**
- VS Code modü (proje tarafından ilgisiz)

---

## 3. Bağımlı olduğu sistemler

Belge aşağıdakiler için referans:
- `araclar/harita/` (arazi, nesneler, dönüştürücüler)
- `araclar/oyun/` (veri üretim araçları)
- `araclar/sunucu/` (SQL betikleri)
- `docs/formatlar/` (format belgesi)
- Veritabanı tabloları (SQL Server)

---

## 4. Test sonuçları

Yalnız okuma ve belge yazımı yapıldığı için çalıştırılacak test yoktur.

**Doğrulama:**
- KnightEmpire klasörlerinin her birinin dosya sayı/türü tarandı (PowerShell `Get-ChildItem`)
- SQL Server tabloları ve araclar depo içinde bulundu
- lot-map-main GitHub klasörü tanımlandı (proje tarafından ilgisiz)
- Dosya adedi: 3500+ (çoğu çözüldü), ~300 kısmen, ~200 çöz ilmedi

---

## 5. Bilinen hatalar

Yok.

---

## 6. Diğer ajanların dikkat etmesi gereken noktalar

Yok (yalnız okuma).

---

**Tarih:** 2026-11-30 · 14:30  
**Dosya:** docs/bilgi/fast.md
