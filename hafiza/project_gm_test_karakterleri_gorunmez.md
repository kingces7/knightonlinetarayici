---
name: gm-test-karakterleri-gorunmez
description: "Tanrı adlı test karakterleri GM olduğu için görünmez; görünürlük testinde geçici normal karakter aç, tetikleyiciyi kapatma"
metadata:
  node_type: memory
  type: project
  originSessionId: f822a934-9e89-4bd5-8689-123625fd638b
  modified: 2026-12-08T04:13:52.786Z
---

Tanrı adlı test karakterleri (nuwa, ogun vb.) `TR_USERDATA_TANRI_GM` tetikleyicisiyle GM olur; sunucu GM'i girişte görünmez yapar, bu yüzden başkasının ekranında hiç çıkmazlar. Parti, takip ve "etrafta kim var" testleri bunlarla yanıltır. `+gm` komutuyla görünür olma denemesi bağlantıyı düşürüyor.

**Why:** 2026-12-08'de otopilotun "lideri izlemiyor" sorunu aslında bundandı. O testte tetikleyiciyi geçici kapattım; müdür bunun yasak olduğunu bildirdi.

**How to apply:** `TR_USERDATA_TANRI_GM` tetikleyicisi kapatılmaz. Görünürlük gereken testte tanrı adı olmayan geçici karakter kullan (ör. ptah hesabında ya da kotest hesaplarında) ve test sonunda sil.
