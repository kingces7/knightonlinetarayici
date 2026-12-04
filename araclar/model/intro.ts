// Orijinal giriş ekranı sahnesi (GameProcLogIn.cpp): ay + baltalı canavar (Intro/Intro.n3chr, 21,67 sn'lik tek döngü: bakınır, kükrer) + müziği.
//   node model/intro.ts   (araclar/ klasöründen)  -> donusturulmus/web/giris/intro/
// Dosyalar resmî USKO 1298 istemcisinden okunur (Myko client'ında Intro/ yok); sesler Myko client'ından.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, USKO_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { plugOku, matrisDordey } from '../oyun/silahlar.ts';
import { Okuyucu, pmeshOku } from './n3.ts';
import { GlbYazici } from './gltf.ts';
import { dokuPng } from './dokuYardim.ts';
import { chrOku, type Animasyon } from './karakter.ts';
import { karakterGlb } from './karakterGlb.ts';
import { dxtOku } from '../doku/dxt.ts';

/**
 * Giriş sahnesinin .n3anim'i şifresizdir (karakter animasyonları DES'li):
 * i32 adet; kayıt: i32 (eski bellek adresi), f32 ilk, son, fps, f32×5 (iz/ses kareleri, geçiş), i32 bayrak, f32 vuruş×2, metin ad.
 */
export function duzAnimOku(b: Buffer): Animasyon[] {
  const r = new Okuyucu(b);
  const liste: Animasyon[] = [];
  for (let n = r.i32(); n > 0; n--) {
    r.i32();
    const bas = r.f32(), son = r.f32(), hiz = r.f32();
    r.o += 5 * 4 + 4;
    const vurus = r.f32(); r.f32();
    liste.push({ ad: r.str().replace(/\0+$/, ''), bas, son, hiz, vurus });
  }
  return liste;
}

export interface Isik { konum: number[]; renk: number[]; ortam: number[]; zayiflama: number[]; acik: boolean }

/** .n3light: ad, konum, dönüş, ölçek, 3 anahtar sayısı (0), D3DLIGHT9, BOOL açık, i32 sıra. */
export function isikOku(b: Buffer): Isik {
  const r = new Okuyucu(b);
  r.str();
  const konum = r.v3(); r.q4(); r.v3();
  for (let i = 0; i < 3; i++) if (r.i32() !== 0) throw new Error('hareketli ışık desteklenmiyor');
  r.i32(); // tür (1 = nokta)
  const renk = r.q4().slice(0, 3); r.q4(); const ortam = r.q4().slice(0, 3);
  r.v3(); r.v3(); r.f32(); r.f32(); // konum, yön, menzil, falloff
  const zayiflama = r.v3(); r.f32(); r.f32();
  return { konum, renk, ortam, zayiflama, acik: r.i32() !== 0 };
}

const SESLER = { giris: 'bgm_login.ogg', secim: 'bgm_el_battle.ogg' }; // sound.tbl 35 ve 20003

/** Oyun (sol el) koordinatı → glTF (sağ el): z ters. */
const gl = (v: number[]) => [v[0], v[1], -v[2]];

function main(): number {
  const usko = new OyunDosyalari(USKO_DIZINI), myko = new OyunDosyalari();
  const hedef = path.join(CIKTI_DIZINI, 'web', 'giris', 'intro'); fs.mkdirSync(hedef, { recursive: true });

  const chr = chrOku(usko.oku('Intro/Intro.n3chr'));
  const animasyonlar = duzAnimOku(usko.oku('Intro/intro.n3anim'));
  const { glb, rapor } = karakterGlb(usko, { ad: 'intro', iskelet: chr.iskelet, animasyon: '', animasyonlar, parcalar: chr.parcalar });
  if (rapor.parca !== chr.parcalar.length || !rapor.animasyonlar.length) throw new Error(`canavar eksik: ${rapor.parca}/${chr.parcalar.length} parça, ${rapor.animasyonlar.length} animasyon`);
  fs.writeFileSync(path.join(hedef, 'canavar.glb'), glb);

  const p = plugOku(usko.oku('Intro/Axe.n3cplug'));
  const mesh = pmeshOku(usko.oku(p.mesh));
  const doku = dokuPng(usko, p.doku);
  if (!doku) throw new Error(`balta dokusu okunamadı: ${p.doku}`);
  const g = new GlbYazici();
  const mz = g.malzeme(p.doku, doku.png, doku.alfa, doku.alfa !== 'OPAQUE');
  const mi = g.mesh('balta', [{ konum: mesh.konum, normal: mesh.normal, uv: mesh.uv, indeks: mesh.indeks, malzeme: mz }]);
  g.dugum({ ad: 'balta', mesh: mi, konum: p.konum, donus: matrisDordey(p.matris) }, true);
  fs.writeFileSync(path.join(hedef, 'balta.glb'), g.glb());

  const ayDoku = dxtOku(usko.oku('Intro/Moon.dxt'));
  const ay = dokuPng(usko, 'Intro/Moon.dxt', 1024);
  if (!ay) throw new Error('ay dokusu okunamadı');
  fs.writeFileSync(path.join(hedef, 'ay.png'), ay.png);

  for (const s of Object.values(SESLER)) fs.writeFileSync(path.join(hedef, s), myko.oku(`Snd/${s}`));

  const isiklar = [0, 1, 2].map((i) => isikOku(usko.oku(`Intro/${i}.n3light`))).map((l) => ({ ...l, konum: gl(l.konum) }));
  fs.writeFileSync(path.join(hedef, 'sahne.json'), JSON.stringify({
    // kamera ve ay yerleşimi dosyada değil, GameProcLogIn.cpp'de sabit (ay: 1024×768 ekranda, doku boyutu × 1,3)
    kamera: { goz: gl([0.22, 0.91, -1.63]), hedef: gl([-0.19, 1.1, 0.09]), aci: 55, yakin: 0.1, uzak: 32 },
    ay: { x: 100, y: 50, en: ayDoku.genislik * 1.3, boy: ayDoku.yukseklik * 1.3 },
    isiklar, balta: { eklem: p.eklem }, ses: SESLER,
  }));
  usko.kapat(); myko.kapat();
  console.log(`canavar: ${rapor.kemik} kemik, ${rapor.parca} parça, döngü ${rapor.animBilgi[rapor.animasyonlar[0]].sure.toFixed(2)} sn; balta eklem ${p.eklem}; ${isiklar.filter((l) => l.acik).length} açık ışık -> ${hedef}`);
  return 0;
}

if (process.argv[1]?.endsWith('intro.ts')) { try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); } }
