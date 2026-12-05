# Mavi "portal ateşi" siyah kareleri (fast, 2026-12-05)

Kullanıcı bildirimi: Luferson kale girişinde (937, 233) çanakların üstünde siyah kare içinde mavi ateş.

**Neden:** `ka_bindpoint01_fire` / `el_bindpoint01_fire` dokularında saydamlık bilgisi yok; siyah zemin olduğu gibi çiziliyor. Bütün haritalardaki 680 animasyonlu parçadan yalnız bu iki doku opak.
Önceki düzeltme (1f89d11) parça adına bakıyordu; kale girişindekiler başka adlı (`obj_dunb_fx_bsmog01`).

**Yapılan:** bu iki dokuyu kullanan 152 parça oyunda ve Map Editor'de çizilmiyor (`client/src/dunya/nesneler.ts` `cizilmeyenAnim`, dokuya göre). Veri dosyaları değişmedi.

**Bilinmesi gereken:** kaldırılanların 44'ü ışınlanma direği (`transmark00`) ışıltısı, 12'si doğuş taşı (`bindpoint`) ışıltısı, 96'sı çanak üstü mavi duman. İstenirse kaldırmak yerine toplamalı karışımla çizmek de mümkün (siyah zemin kaybolur, yalnız ışık kalır).

**Görüntü denetimi:** 32 haritada her animasyonlu parça tek tek mor zeminde çizildi. Düzeltmeden önce siyah kare yalnız bu iki dokuda; sonra hiçbir haritada yok. Diğer dokular (ateş, duman, sis, şelale, lav, su, geçit) saydam ve düzgün.

## Kaldırılanlar (152)

Parça türüne göre: obj_el_transmark00_magic 25, obj_ka_transmark00_magic 19, obj_dunb_fx_bsmog01 96, obj_el_bindpoint01_magic 8, obj_ka_bindpoint_magic 4.

Haritaya göre: 14th_oldmoradon 2, battlezone 2, battlezone_b 2, battlezone_d 4, battlezone_e 24, bossmode 8, dungeon_a 1, dungeon_b1th 4, dungeon_b2th 1, elmo2004 11, freezone 2, freezone_a 2, freezone_b 8, freezone_new 8, in_dungeon05 29, karus2004 16, newfreezone_b 6, old_elmo 10, ronark 8, war_a 4.

| Harita | Konum (x, z) | Yükseklik | Parça | Altındaki nesne (otomatik) |
|---|---|---|---|---|
| 14th_oldmoradon | 282, 374 | 10 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| 14th_oldmoradon | 338, 318 | 11 | obj_el_transmark00_magic | obj_el_transmark00_water |
| battlezone | 92, 873 | -23 | obj_el_transmark00_magic | obj_el_transmark00_water |
| battlezone | 821, 177 | 0 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| battlezone_b | 143, 65 | 81 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| battlezone_b | 878, 948 | 81 | obj_el_transmark00_magic | obj_el_transmark00_water |
| battlezone_d | 102, 619 | 82 | obj_el_transmark00_magic | obj_el_transmark00_water |
| battlezone_d | 128, 204 | 81 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| battlezone_d | 868, 792 | 82 | obj_el_transmark00_magic | obj_el_transmark00_water |
| battlezone_d | 920, 369 | 81 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| battlezone_e | 204, 680 | 27 | obj_dunb_fx_bsmog01 | e_chain2_c2 |
| battlezone_e | 219, 643 | 25 | obj_dunb_fx_bsmog01 | e_chain2_c2 |
| battlezone_e | 315, 334 | 3 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 315, 284 | 5 | obj_dunb_fx_bsmog01 | e_chain2_c2 |
| battlezone_e | 317, 659 | 20 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 323, 792 | 30 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 336, 610 | 25 | obj_dunb_fx_bsmog01 | e_chain2_c2 |
| battlezone_e | 350, 793 | 36 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 367, 306 | -4 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 494, 658 | 15 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 495, 362 | 14 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 517, 713 | 17 | obj_dunb_fx_bsmog01 | e_chain2_c2 |
| battlezone_e | 534, 325 | 16 | obj_dunb_fx_bsmog01 | e_chain1_c1 |
| battlezone_e | 649, 399 | 14 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 657, 737 | 3 | obj_dunb_fx_bsmog01 | e_chain2_c2 |
| battlezone_e | 659, 219 | 37 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 682, 220 | 34 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 684, 362 | 21 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 689, 666 | -4 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 723, 700 | 4 | obj_dunb_fx_bsmog01 | e_chain2_c2 |
| battlezone_e | 782, 580 | 0 | obj_dunb_fx_bsmog01 | p_karu_fire |
| battlezone_e | 816, 584 | 3 | obj_dunb_fx_bsmog01 | p_karu_fire |
| battlezone_e | 817, 383 | 27 | obj_dunb_fx_bsmog01 | _e_post_bon |
| battlezone_e | 822, 353 | 28 | obj_dunb_fx_bsmog01 | _e_post_bon |
| bossmode | 112, 335 | 41 | obj_dunb_fx_bsmog01 | obj_dunb_wtrpot01_wtr |
| bossmode | 113, 409 | 32 | obj_dunb_fx_bsmog01 | obj_dunb_wtrpot01_wtr |
| bossmode | 129, 409 | 32 | obj_dunb_fx_bsmog01 | obj_dunb_wtrpot01_wtr |
| bossmode | 131, 336 | 41 | obj_dunb_fx_bsmog01 | obj_dunb_wtrpot01_wtr |
| bossmode | 346, 464 | 34 | obj_dunb_fx_bsmog01 | s_snsn_fire |
| bossmode | 346, 524 | 34 | obj_dunb_fx_bsmog01 | s_snsn_fire |
| bossmode | 415, 502 | 8 | obj_dunb_fx_bsmog01 | obj_dunb_wtrpot01_wtr |
| bossmode | 415, 486 | 8 | obj_dunb_fx_bsmog01 | obj_dunb_wtrpot01_wtr |
| dungeon_a | 520, 184 | 131 | obj_dunb_fx_bsmog01 | obj_dun_treemuntin_muntin |
| dungeon_b1th | 49, 170 | 16 | obj_dunb_fx_bsmog01 | obj_dunb_snakpot01_wtr |
| dungeon_b1th | 148, 455 | 13 | obj_dunb_fx_bsmog01 | obj_dun_gob_lion01_tooth |
| dungeon_b1th | 151, 446 | 15 | obj_dunb_fx_bsmog01 | obj_dun_gob_lion01_tooth |
| dungeon_b1th | 450, 50 | 16 | obj_dunb_fx_bsmog01 | obj_dun_chair02_brk_bd |
| dungeon_b2th | 63, 315 | 22 | obj_dunb_fx_bsmog01 | obj_dun_treemuntin_tree_tr |
| elmo2004 | 204, 1874 | 26 | obj_el_transmark00_magic | obj_el_transmark00_water |
| elmo2004 | 299, 1229 | -16 | obj_el_transmark00_magic | obj_el_transmark00_water |
| elmo2004 | 351, 1134 | -16 | obj_el_bindpoint01_magic | obj_el_bindpoint01_stairs |
| elmo2004 | 672, 183 | 29 | obj_el_transmark00_magic | obj_el_transmark00_water |
| elmo2004 | 1035, 1136 | 18 | obj_el_bindpoint01_magic | obj_el_bindpoint01_stairs |
| elmo2004 | 1067, 1136 | 17 | obj_el_transmark00_magic | obj_el_transmark00_water |
| elmo2004 | 1080, 1861 | -5 | obj_el_transmark00_magic | obj_el_transmark00_water |
| elmo2004 | 1588, 417 | 18 | obj_el_transmark00_magic | obj_el_transmark00_water |
| elmo2004 | 1606, 437 | 18 | obj_el_bindpoint01_magic | obj_el_bindpoint01_stairs |
| elmo2004 | 1617, 1368 | 55 | obj_el_bindpoint01_magic | obj_el_bindpoint01_stairs |
| elmo2004 | 1676, 1369 | 55 | obj_el_transmark00_magic | obj_el_transmark00_water |
| freezone | 204, 908 | 76 | obj_el_transmark00_magic | obj_el_transmark00_water |
| freezone | 834, 121 | 77 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| freezone_a | 204, 908 | 76 | obj_el_transmark00_magic | obj_el_transmark00_water |
| freezone_a | 841, 126 | 77 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| freezone_b | 622, 911 | 14 | obj_el_transmark00_magic | obj_el_transmark00_water |
| freezone_b | 1375, 1085 | 14 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| freezone_b | 1649, 1614 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_bwl |
| freezone_b | 1666, 1649 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_b | 1668, 1582 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_b | 1716, 1651 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_b | 1717, 1582 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_b | 1730, 1618 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_new | 622, 911 | 14 | obj_el_transmark00_magic | obj_el_transmark00_water |
| freezone_new | 1375, 1085 | 14 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| freezone_new | 1649, 1614 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_bwl |
| freezone_new | 1666, 1649 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_new | 1668, 1582 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_new | 1716, 1651 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_new | 1717, 1582 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| freezone_new | 1730, 1618 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| in_dungeon05 | 495, 177 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 495, 167 | 18 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 496, 853 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 496, 843 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 507, 864 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 507, 832 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 507, 355 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 507, 295 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 507, 275 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 507, 188 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 507, 156 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 507, 709 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 507, 375 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 507, 749 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 516, 188 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 516, 156 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 516, 864 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 516, 832 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 517, 295 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 517, 315 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 517, 275 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 517, 729 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 517, 709 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 517, 669 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 517, 649 | 22 | obj_dunb_fx_bsmog01 | 6_middle_po |
| in_dungeon05 | 528, 853 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 528, 177 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 528, 167 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| in_dungeon05 | 528, 843 | 17 | obj_dunb_fx_bsmog01 | obj_70lv_2006_cen_sta_aaaaaa |
| karus2004 | 378, 686 | 49 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| karus2004 | 415, 687 | 55 | obj_ka_bindpoint_magic | obj_ka_bindpoint_topbowl |
| karus2004 | 447, 1617 | 17 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| karus2004 | 475, 1645 | 23 | obj_ka_bindpoint_magic | obj_ka_bindpoint_topbowl |
| karus2004 | 914, 237 | -10 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| karus2004 | 926, 202 | -4 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| karus2004 | 945, 228 | -5 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| karus2004 | 945, 176 | -5 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| karus2004 | 987, 925 | 11 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| karus2004 | 1033, 927 | 20 | obj_ka_bindpoint_magic | obj_ka_bindpoint_topbowl |
| karus2004 | 1368, 1851 | 23 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| karus2004 | 1709, 864 | -22 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| karus2004 | 1734, 896 | -16 | obj_ka_bindpoint_magic | obj_ka_bindpoint_topbowl |
| karus2004 | 1858, 162 | 18 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| karus2004 | 1909, 390 | 5 | obj_dunb_fx_bsmog01 | obj_dun_gob_lion01_tooth |
| karus2004 | 1913, 404 | 8 | obj_dunb_fx_bsmog01 | obj_dun_gob_lion01_tooth |
| newfreezone_b | 1642, 1612 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| newfreezone_b | 1658, 1657 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| newfreezone_b | 1663, 1577 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| newfreezone_b | 1722, 1657 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| newfreezone_b | 1722, 1578 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| newfreezone_b | 1740, 1618 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_bwl |
| old_elmo | 112, 1164 | 253 | obj_el_transmark00_magic | obj_el_transmark00_water |
| old_elmo | 465, 1947 | 167 | obj_el_transmark00_magic | obj_el_transmark00_water |
| old_elmo | 689, 1698 | 273 | obj_el_bindpoint01_magic | obj_el_bindpoint01_stairs |
| old_elmo | 720, 1740 | 272 | obj_el_transmark00_magic | obj_el_transmark00_water |
| old_elmo | 1067, 1110 | 314 | obj_el_bindpoint01_magic | obj_el_bindpoint01_stairs |
| old_elmo | 1079, 1146 | 311 | obj_el_transmark00_magic | obj_el_transmark00_water |
| old_elmo | 1125, 760 | 319 | obj_el_bindpoint01_magic | etc_obj_b_obj_el_01_fence_stone |
| old_elmo | 1622, 400 | 356 | obj_el_transmark00_magic | obj_el_transmark00_water |
| old_elmo | 1641, 422 | 357 | obj_el_bindpoint01_magic | obj_el_bindpoint01_stairs |
| old_elmo | 1819, 1472 | 325 | obj_el_transmark00_magic | obj_el_transmark00_water |
| ronark | 622, 911 | 14 | obj_el_transmark00_magic | obj_el_transmark00_water |
| ronark | 1375, 1085 | 14 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| ronark | 1649, 1614 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_bwl |
| ronark | 1666, 1649 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| ronark | 1668, 1582 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| ronark | 1716, 1651 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| ronark | 1717, 1582 | 14 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| ronark | 1730, 1618 | 13 | obj_dunb_fx_bsmog01 | obj_dunb_firpot02_wtr |
| war_a | 437, 784 | 81 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| war_a | 461, 249 | 85 | obj_ka_transmark00_magic | obj_ka_transmark00_post |
| war_a | 553, 252 | 86 | obj_el_transmark00_magic | obj_el_transmark00_water |
| war_a | 572, 784 | 82 | obj_el_transmark00_magic | obj_el_transmark00_water |

## Kaldırılmayanlar: geçit ateşi `el_transgate01_fire` (14)

Siyah kare çıkarmıyor (turuncu alev, saydam). Kullanıcı isterse kaldırılabilir.

| Harita | Konum (x, z) | Yükseklik | Parça | Altındaki nesne (otomatik) |
|---|---|---|---|---|
| 14th_oldmoradon | 28, 23 | 5 | obj_el_transgate01_fire00 | obj_el_transgate01_firestone |
| 14th_oldmoradon | 30, 21 | 5 | obj_el_transgate01_fire01 | obj_el_transgate01_firestone |
| elmo2004 | 152, 1892 | 32 | obj_el_transgate01_fire01 | obj_el_transgate01_firestone |
| elmo2004 | 157, 1896 | 32 | obj_el_transgate01_fire00 | obj_el_transgate01_firestone |
| freezone | 188, 953 | 80 | obj_el_transgate01_fire01 | obj_el_transgate01_firestone |
| freezone | 193, 953 | 80 | obj_el_transgate01_fire00 | obj_el_transgate01_firestone |
| freezone_a | 188, 953 | 80 | obj_el_transgate01_fire01 | obj_el_transgate01_firestone |
| freezone_a | 193, 953 | 80 | obj_el_transgate01_fire00 | obj_el_transgate01_firestone |
| freezone_a_event2012 | 163, 554 | 80 | obj_el_transgate01_fire00 | obj_el_transgate01_firestone |
| freezone_a_event2012 | 163, 549 | 80 | obj_el_transgate01_fire01 | obj_el_transgate01_firestone |
| old_elmo | 495, 1988 | 171 | obj_el_transgate01_fire01 | obj_el_transgate01_firestone |
| old_elmo | 498, 1984 | 171 | obj_el_transgate01_fire00 | obj_el_transgate01_firestone |
| warfreezone_a_event2012 | 163, 554 | 80 | obj_el_transgate01_fire00 | obj_el_transgate01_firestone |
| warfreezone_a_event2012 | 163, 549 | 80 | obj_el_transgate01_fire01 | obj_el_transgate01_firestone |
