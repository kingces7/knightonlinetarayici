---
name: feedback-hafiza-github
description: Ekip hafızası depo içindeki hafiza/ klasöründe durur ve GitHub'a (herkese açık) yüklenir; şifre ve kişisel bilgi yazılmaz
metadata:
  type: feedback
---

Hafıza `knightonlinetarayici/hafiza/` klasöründe durur (`claude-veri\settings.json` → `autoMemoryDirectory`; C:'de hiçbir şey yok, bağlantı yok). Hafıza değişince commit edilir ve GitHub'a gönderilir.

**Why:** Kullanıcı 2026-11-30'da istedi: "Birden fazla yerde güvenle depolayalım ki bir sonraki sorunda çözmek kolay olsun." Windows yeniden kurulunca C:'deki hafıza kaybolmuştu.

**How to apply:** Depo herkese açık. Hafızaya şifre, e-posta ya da kişisel bilgi yazma. Hafıza değişikliklerini müdür commit'ler ve gönderir; bu iş için kullanıcıdan ayrıca onay istemeye gerek yok. Geri kurma adımları: `hafiza/BENI-OKU.md`. Ayrıca bkz. [[project-bilgi-deposu]].
