---
name: feedback-zar-gizli
description: Düşürme (drop) zarlarının sonucu oyunda hiçbir yerde gösterilmez; bütün drop mekaniği için kalıcı kural
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-12-04T17:22:30.026Z
---

Zar/şans mekaniklerinin (ZAR_DUSUSU ve bundan sonra eklenecek her drop mekaniği) sonucu oyunda hiçbir yerde görünmez: sohbet, ipucu, konsol, ekran yazısı yok. Mekanik arka planda çalışır.

**Why:** 2026-12-04'te kullanıcı: "Zarın sonucunu görmemeyi tüm drop mekaniğinde kullanalım ve bir daha dile getirmemize gerek yok. O mekanik arkada çalışan bir mekanik olacak ve kimse görmeyecek."

**How to apply:** Yeni bir drop/zar özelliği yazılırken ya da görev verilirken bunu varsayılan kural say, kullanıcıya tekrar sorma. Ganimet düzenleyicisi (yönetim aracı) ayarları gösterebilir; yasak yalnız oyun içi sonuç gösterimi. Normal ganimeti olmayan canavarda kaybedilen zar boş kutu bırakmaz (mekaniği ele vermesin). Bkz. [[project-kullanici-hesaplari]].
