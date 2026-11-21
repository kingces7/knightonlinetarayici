// Resmî giriş ekranı düzeni: ka_login_intro_us / el_login_intro_us (V1299 UILogin'in beklediği Group_LogIn, Edit_ID, btn_ok… yerleşimi) →
// donusturulmus/web/arayuz/giris_orijinal.json (Karus) ve giris_orijinal_el.json (El Morad).
// Önce:  node arayuz/giris-orijinal.ts  (orijinal_giris_arka.png üretir; bu Karus). El Morad arka planı bu betikte üretilir.
//   node arayuz/giris-orijinal-uif.ts
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { dxtOku, rgbayaCevir } from '../doku/dxt.ts';
import { pngKodla } from '../ortak/png.ts';

const od = new OyunDosyalari(path.resolve(DEPO_KOKU, '..', 'Knight All in one', 'Original USKO Client v1298', 'Client v1298'));
const arayuz = path.join(CIKTI_DIZINI, 'web', 'arayuz'), doku = path.join(arayuz, 'doku');
const W = 1024, H = 768;
for (const [ulus, cikti] of [['ka', 'giris_orijinal'], ['el', 'giris_orijinal_el']] as const) {
  const arka = `${cikti}_arka.dxt`;
  if (ulus === 'el') { // arka plan resmi: 01 sol üst, 02 sağ üst, 03'ün üst yarısı sol alt, alt yarısı sağ alt
    const c = new Uint8Array(W * H * 4);
    const parca = (n: number) => rgbayaCevir(dxtOku(od.oku(`UI_US/el_login0${n}_img_us.dxt`)));
    const kopyala = (k: Uint8Array, sy: number, h: number, dx: number, dy: number) => { for (let y = 0; y < h; y++) for (let x = 0; x < 512; x++) { const s = ((sy + y) * 512 + x) * 4, d = ((dy + y) * W + dx + x) * 4; c[d] = k[s]; c[d + 1] = k[s + 1]; c[d + 2] = k[s + 2]; c[d + 3] = 255; } };
    kopyala(parca(1), 0, 512, 0, 0); kopyala(parca(2), 0, 512, 512, 0); const u = parca(3); kopyala(u, 0, 256, 0, 512); kopyala(u, 256, 256, 512, 512);
    fs.writeFileSync(path.join(doku, 'giris_orijinal_el_arka.png'), pngKodla(W, H, c));
  } else fs.copyFileSync(path.join(doku, 'orijinal_giris_arka.png'), path.join(doku, 'giris_orijinal_arka.png'));
  const j = JSON.parse(fs.readFileSync(path.join(arayuz, `${ulus}_login_intro_us.json`), 'utf8').replace(/^﻿/, '')) as { ad: string; dokular: Record<string, { w: number; h: number }>; kok: { c: Record<string, unknown>[] } };
  // ilk dört görsel düğümü (login01..03_img) tek bir 1024x768 arka plana birleşir
  const resimler = j.kok.c.filter((n) => typeof n.d === 'string' && /^(ka|el)?_?login0\d_img/i.test(n.d as string));
  const ilk = resimler[0]; Object.assign(ilk, { d: arka, k: [0, 0, W, H], uv: [0, 0, 1, 1] });
  j.kok.c = j.kok.c.filter((n) => !resimler.includes(n) || n === ilk);
  j.dokular[arka] = { w: W, h: H }; j.ad = cikti;
  fs.writeFileSync(path.join(arayuz, `${cikti}.json`), JSON.stringify(j));
  console.log(`${cikti}.json yazıldı (${resimler.length} resim düğümü → 1)`);
}
