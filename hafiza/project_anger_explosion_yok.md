---
name: project-anger-explosion-yok
description: "Anger Explosion skill'i oyunda olmayacak, öfke göstergesi işi de buna bağlı olarak düşer (kullanıcı kararı 2026-12-06)"
metadata:
  node_type: memory
  type: project
  originSessionId: 544bc694-75b6-4c60-bf6f-0264449b2476
  modified: 2026-12-05T21:03:34.826Z
---

Kullanıcı kararı (2026-12-06): "anger explosion oyunda olmayacak. skill bardan ve oyunun görünür kısmından kaldırılabilir."
Client'ta skill listesinden süzülüyor (`client/src/arayuz/oyunArayuzu.ts`, Dribble/Shoot süzgeci); sunucu ve veritabanı değişmedi.

**Why:** Kullanıcı bu skill'i oyunda istemiyor.
**How to apply:** Anger Explosion'ı hiçbir arayüzde gösterme; bekleyen "öfke göstergesi" (Anger Gauge) işini yapma.
