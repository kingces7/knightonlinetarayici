# Görev: Harita Düzenleyici — Adım 2-3 (fast, 2026-12-01)

## Adım 2: Nesne Kütüphanesi ✅

**Yapılan:**
- `araclar/harita/nesneler.ts`'e `nesneKutuphanesiniCikart()` fonksiyonu eklendi
- `araclar/harita/kutuphaneler.ts` yeni script (tüm haritalar → JSON)
- `donusturulmus/duzenleyici/kutuphaneler.json` oluşturuldu
  - 54 harita, ~150K nesne (ornek adları + kimlik)
  - Düzenleyici bu listeden nesne seçip ekleme yapabilir

## Adım 3: Çarpışma Mimarisi — 🔍 ARAŞTIRMA DEVAM

**Başlangıç bulgum:** .opd'de çarpışma yok ❌  
**Müdür tashihi (OPENKO N3ShapeMgr.cpp, satır 97-115):** .opd'DE çarpışma ağı VAR ✅

Gerçek durum:
- **LoadCollisionData:** .opd başında çarpışma yüz sayısı + yüzler veri
- **Görüntü vs. Çarpışma:** Ayrı mesh'ler (`.n3pmesh` görüntü ← ben bunu okudum; `.n3vmesh` çarpışma ← missed)
- **GenerateCollisionData (MapEditor):** Her nesnenin CollisionMesh (`.n3vmesh`, Object paketi içinde) × düğüm matrisi → yüzleri dünyaya çevirme + `m_CollisionExtras` (elle eklenmiş ek duvarlar)

**Araştırma planı (a-d, müdür tashihi):**
- (a) Nesne çarpışma ağlarını oku (`.n3vmesh` dosyaları, Object paketi)
- (b) Moradon: her nesne CollisionMesh × matrix → `.opd`/`.smd` yüzleriyle karşılaştır (hangisi nesne, hangisi ek duvar?)
- (c) Yeniden üretim: ek duvarlar kalıcı + düzenlenmiş nesnelerin çarpışma ağları (silinenler çıkar, eklenenler girer)
- (d) Kayıpsızlık testi: yeniden üretim orijinal yüzleri (tolerans içinde) birebir vermeli

**Sıra:** Adım 4 yapıldı (NPC/canavar SQL). Adım 3 (çarpışma) sonra, daha kompleks ve bağımlı.

## Dosyalar
- `araclar/harita/nesneler.ts` (fonksiyon eklendi)
- `araclar/harita/kutuphaneler.ts` (yeni)
- `donusturulmus/duzenleyici/kutuphaneler.json` (yeni; git dışı)
- Rapor: `docs/raporlar/2026-12-01-fast-duzenleyici-adim2-3.md`

---

**Sonrası:** Müdür mimariye onay verirse → Adım 4 (duzenleme-uygula.ts nesne işleme; sunucu .smd yeniden üretme)
