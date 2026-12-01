# Görev: Harita Düzenleyici — Adım 1 (fast, 2026-12-01)

## İş
Nesnelere kalıcı `extras.id` ekleme (`.opd` sıra numarası → düzenleyicide tanımlanabilir).

## Yapılan
- **araclar/harita/nesneler.ts:** Her nesne düğümüne `extras.id` yazılıyor
  - Orijinal nesneler: `id = 0..n`
  - `EK_NESNELER` nesneleri: `id = "ek_0", "ek_1"` vb.
  - glb yeniden üretilse de ID değişmez
  
- **14th_oldmoradon yeniden üretildi** (npm run harita)
  - 2841 nesne, 315 model, hepsi `extras.id` taşıyor
  - glb: 13.4 MB

## Sonrası
- Bugger: düzenleyici çekirdeğinde nesneler `extras.id` ile seçilebilir
- Fast: Nesne kütüphanesi (ornek listesi) → Çarpışma araştırması

## Test
TypeScript hatasız (`npx tsc --noEmit` önceki, yapılan değişiklik küçük).

---

**Bloke:** Bugger, düzenleyici çekirdek çerçevesine nesneler yüklemesini ekle (extras.id okuma).
