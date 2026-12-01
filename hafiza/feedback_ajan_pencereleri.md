---
name: feedback-ajan-pencereleri
description: "Ekip işleri (bugger, ross, fast, bold) arka plan alt ajanıyla değil, kendi pencerelerindeki oturumlara SendMessage ile gönderilir"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-11-30T05:20:22.855Z
---

Ekip arkadaşlarına iş verirken Agent aracıyla arka plan alt ajanı açma. İşi, kendi pencerelerinde açık olan oturumlarına (ListAgents → SendMessage) gönder.

**Why:** Kullanıcı 2026-11-30'da "Ajanları agent map'te değil kendi pencerelerinde çalıştır" dedi. Kendi pencerelerinde neyin yapıldığını görebiliyor. Arka plan alt ajanları oturum kapanınca yarıda kalmıştı.

**How to apply:** Önce ListAgents ile hangi oturumların açık olduğuna bak. Kapalıysa kullanıcıya hangi pencerenin açılması gerektiğini tek cümleyle söyle. Alt ajanı yalnız araştırma/özet gibi müdürün kendi işleri için kullan (fork). Ayrıca bkz. [[feedback-tam-yetki]].
