---
name: kismi-yama
description: Aynı dosyada başka oturumun commit edilmemiş işi varken müdüre kısmi yama verme kuralı
metadata:
  node_type: memory
  type: feedback
  originSessionId: f822a934-9e89-4bd5-8689-123625fd638b
  modified: 2026-12-05T01:07:09.783Z
---

Bir dosyada başka oturumun commit edilmemiş parçaları varken yalnız kendi parçalarını müdüre verecekse yama normal bağlamla (`git diff -U3`) hazırlanır; `-U0` + `--unidiff-zero` kullanılmaz.

**Why:** 2026-12-05'te `-U0` yama `--check`'ten geçti ama parçaları yanlış satırlara oturttu, HEAD derlenmedi; müdür elle ayırmak zorunda kaldı.

**How to apply:** `-U3` ile ayıkla; göndermeden önce sonucu geçici bir kopyada (HEAD dosyası + yama) uygula ve tip denetiminden geçir.
