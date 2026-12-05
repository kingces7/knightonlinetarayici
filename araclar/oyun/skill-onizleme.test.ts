// Skill görünüşü ortak kuralları (client/src/oyun/beceriGosterim.ts) ve Skill Editor önizleme seçimleri.
import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error araclar'da three yok; client'ın kopyası yüklenir (dogus-tasi.test.ts gibi)
import * as THREE from '../../client/node_modules/three/build/three.module.js';
import { EfektYoneticisi } from '../../client/src/dunya/efekt.ts';
import { beceriAnimSec, etkiEfektleri, fazOynat, komboOynat, okAcilari, UcanEfektler, ucusSuresi } from '../../client/src/oyun/beceriGosterim.ts';
import { hedefTuru, sayfaSinifi, secilebilirIrklar, silahSec, SILAH_TURU, varsayilanMeslek } from '../../client/src/skill/onizlemeKurali.ts';

test('animasyon: Warrior 1. ağacındaki değişiklikler (skill no + eldeki silah)', () => {
  assert.equal(beceriAnimSec(105505, 131, 22), 113); // Hoodwink: silahtan bağımsız
  assert.equal(beceriAnimSec(206525, 114, 22), 129); // Carving: Thrust'ınki
  for (const no of [106520, 106557, 205560, 206570]) assert.equal(beceriAnimSec(no, 113, 22), 135, `${no} iki elli kılıç`);
  assert.equal(beceriAnimSec(105557, 113, 31), 113); // balta B
  assert.equal(beceriAnimSec(205520, 126, 0), 131); // silah tanınmazsa
  assert.equal(beceriAnimSec(106555, 129, 22), 129); // Thrust değişmedi
  assert.equal(beceriAnimSec(105005, 126, 31), 126);
});

test('izleyen: arbalette 28/29, hazırlıklı büyüde duruş hazırlık boyunca kilitli', () => {
  const izle = (arbalet: boolean, tip: number, hazirlik: number) => {
    const iz: string[] = [];
    const o = { grup: {} as never, model: null, olu: false, arbalet, beceriAnimOynat: (an: number | undefined) => { iz.push(`anim ${an}`); return 1; }, hazirlikKilidi: (sn: number) => void iz.push(`kilit ${sn}`) };
    const g = { tip, hazirlik, animNo: tip === 2 ? 26 : 16, tabloAnim: 16, vurusAnim: undefined, kombo: undefined, parsomen: false, efekt: { kendi: null, hedef: null, ucan: null, kendi2: null, parcaKendi: 0, parcaHedef: 0 } };
    for (const faz of ['hazirlik', 'ucus'] as const) fazOynat(faz, g, o, {} as never, () => {});
    return iz;
  };
  assert.deepEqual(izle(true, 2, 0), ['anim 28', 'anim 29']);
  assert.deepEqual(izle(false, 2, 0), ['anim 26', 'anim 27']);
  assert.deepEqual(izle(false, 3, 19), ['anim 16', 'kilit 1.9000000000000001']);
});

test('etki: anlık skill’de atanın kendi efekti oynamaz (yalnız hedef); hareketsiz iksir/parşömende oynar', () => {
  const izle = (aksiyonsuz: boolean, hazirlik: number) => {
    const iz: number[] = [], efektler = { oynat: (no: number) => void iz.push(no) } as never, kok = { parent: {} } as never;
    etkiEfektleri(efektler, { kendi: 2601, hedef: 701, ucan: null, kendi2: null, parcaKendi: 0, parcaHedef: -1, aksiyonsuz }, { tip: 4, hazirlik, tip4: {} }, kok, kok, null, () => 0);
    return iz;
  };
  assert.deepEqual(izle(false, 0), [701]);
  assert.deepEqual(izle(true, 0), [2601, 701]);
  assert.deepEqual(izle(false, 15), [701]);
});

test('uçan efekt: okun ucu (efektin +Z’si, sahnede −Z) her ok için kendi uçuş yönüne bakar', () => {
  const nesneler: any[] = [], sahne = { add: (n: unknown) => void nesneler.push(n), remove: () => {} } as never;
  const kaynak = new THREE.Object3D(), hedef = new THREE.Object3D(); hedef.position.set(10, 0, 0);
  new UcanEfektler(sahne, { oynat: async () => true } as never).oynat(10064, kaynak as never, hedef as never, 3);
  const uc: any[] = nesneler.map((n) => new THREE.Vector3(0, 0, -1).applyQuaternion(n.quaternion));
  assert.ok(uc[0].distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-9);
  for (const u of uc.slice(1)) assert.ok(Math.abs(u.angleTo(uc[0]) - Math.PI / 12) < 1e-6);
});

test('efekt: mesh dokusu D3D yönünde, tekrarlı ve akar; zemin parçası döner ve karışımı uygular', async () => {
  const sahne: any = new THREE.Scene(), em: any = new EfektYoneticisi(sahne, new THREE.PerspectiveCamera() as never);
  em.yukleyici = { load: () => new THREE.Texture() };
  const ortak = { baslangic: 0, omur: 2, hiz: [0, 0, 0], ivme: [0, 0, 0], konum: [0, 0, 0], dokuFps: 0, kaynakKarisim: 5, hedefKarisim: 2, solmaGiris: 0, solmaCikis: 0, cizimBayraklari: 0 };
  em.onbellek.set(1, Promise.resolve({ id: 1, omur: 2, parcalar: [
    { ...ortak, tur: 3, konum: [1, 2, 3], meshFps: 30, sekil: { donus: [0, 0, 0, 1], olcek: [1, 1, 1], anahtar: [null, null, { hiz: 30, d: Array.from({ length: 20 }, (_, i) => [i + 1, i + 1, i + 1]).flat() }] }, donusHizi: [0, 0, 0], dokular: [], dokuYonu: 1, u: 0, v: 2, meshler: [{ konum: [0, 0, 0, 1, 0, 0, 0, 1, 0], uv: [0, 0, 1, 0, 0, 1], indeks: [0, 1, 2], dokular: ['a.png'], fps: 0 }] },
    { ...ortak, tur: 4, donusHizi: [0, 3, 0], dokular: [], boyutX: 1, boyutZ: 1, kaynakKarisim: 3 },
  ] }));
  await em.oynat(1, new THREE.Object3D()); em.guncelle(0.5);
  const [kap, zemin] = sahne.children[0].children, sekil = kap.children[0].children[0], mesh = sekil.children[0], uv = mesh.geometry.getAttribute('uv');
  // şekil: ölçek anahtarı 30/sn, 0,5 sn × 30 fps = 15. kare; konum anahtarı yok → parça konumu (z ters)
  assert.deepEqual([sekil.scale.toArray(), sekil.position.toArray()], [[16, 16, 16], [1, 2, -3]]);
  assert.deepEqual([uv.getX(1), uv.getY(1), uv.getY(2)], [1, 1, 2]);
  assert.deepEqual([mesh.material.map.flipY, mesh.material.map.wrapT], [false, THREE.RepeatWrapping]);
  assert.equal(zemin.rotation.z, -1.5);
  assert.deepEqual([zemin.material.blending, zemin.material.blendSrc, zemin.material.blendDst], [THREE.CustomBlending, THREE.SrcColorFactor, THREE.OneFactor]); // SrcColor/One: siyah zemin görünmez
});

test('efekt: tahta sabit eğim ve boyut ivmesi uygular; dik tahta zemine oturur; döngüsüz doku bitince kaybolur', async () => {
  const sahne: any = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(), em: any = new EfektYoneticisi(sahne, kamera as never);
  kamera.position.set(10, 5, 0);
  em.yukleyici = { load: () => new THREE.Texture() };
  const ortak = { tur: 2, baslangic: 0, omur: 2, hiz: [0, 0, 0], ivme: [0, 0, 0], konum: [0, 1, 0], donusHizi: [0, 0, 0], dokuFps: 0, dokular: ['a.png'], kaynakKarisim: 5, hedefKarisim: 2, solmaGiris: 0, solmaCikis: 0, cizimBayraklari: 0, adet: 1 };
  em.onbellek.set(1, Promise.resolve({ id: 1, omur: 2, parcalar: [
    { ...ortak, boyutX: 2, boyutY: 4, olcekHizX: 1, olcekIvmeX: 2, matris: [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
    { ...ortak, boyutX: 2, boyutY: 2, sadeceYDonus: true, yerde: true, yaricap: 1, dokuFps: 10, dokular: ['a.png', 'b.png'] },
  ] }));
  await em.oynat(1, new THREE.Object3D()); em.guncelle(0.5);
  const [egik, dik] = sahne.children[0].children, nokta = (k: any, x: number, y: number) => new THREE.Vector3(x, y, 0).applyMatrix4(k.children[0].matrix).toArray().map((v: number) => +v.toFixed(3));
  assert.deepEqual(nokta(egik, 0.5, 0), [0, 2.375, 0]); // genişlik 2 + 1·0,5 + ½·2·0,25 = 2,75; 90° eğim: sağ kenar yukarı
  assert.deepEqual([nokta(dik, 0, -0.5), nokta(dik, 0.5, 0)], [[0.928, 0, 0], [0.928, 1, -1]]); // alt kenar zeminde, yatayda kameraya yarıçap kadar yakın, yüzü kameraya
  assert.deepEqual([egik.visible, dik.visible], [true, false]); // 2 kare 10/sn: 0,2 sn'de biter
});

test('efekt: mesh’li yayıcı parçacığı etrafta döndürür; saçılma yönü yayıcının gidişine döner', async () => {
  const sahne: any = new THREE.Scene(), em: any = new EfektYoneticisi(sahne, new THREE.PerspectiveCamera() as never);
  em.yukleyici = { load: () => new THREE.Texture() };
  const ortak = { tur: 1, baslangic: 0, omur: 2, hiz: [0, 0, 0], ivme: [0, 0, 0], konum: [0, 0, 0], donusHizi: [0, 0, 0], dokuFps: 0, dokular: ['a.png'], kaynakKarisim: 5, hedefKarisim: 2, solmaGiris: 0, solmaCikis: 0, cizimBayraklari: 0, adet: 1, olusumAraligi: 0, parcacikOmru: [5, 5], yon: [0, 0, 1], parcacikHizi: 0, yayilimTuru: 0 };
  const y = 0.7071068; // 30 anahtar/sn: 0°, 90°, 180°, 270° (Y ekseni)
  em.onbellek.set(1, Promise.resolve({ id: 1, omur: 2, parcalar: [
    { ...ortak, yayici: { merkez: [-0.75, 0, 0], fps: 30, konum: [0, 0, 0], donus: [0, 0, 0, 1], olcek: [1, 1, 1], anahtar: [null, { hiz: 30, d: [0, 0, 0, 1, 0, y, 0, y, 0, 1, 0, 0, 0, y, 0, -y] }, null] } },
    { ...ortak, hiz: [0, -1, 0], yayilimTuru: 1, yayilimAcisi: 0, parcacikHizi: 3 },
  ] }));
  const konum = async (kare: number) => { em.temizle(); sahne.clear(); await em.oynat(1, new THREE.Object3D()); em.guncelle(kare / 30); return sahne.children[0].children.map((c: any) => c.position.toArray().map((v: number) => +v.toFixed(2) || 0)); };
  assert.deepEqual([(await konum(1))[0], (await konum(2))[0], (await konum(5))[0]], [[0, 0, -0.75], [0.75, 0, 0], [0, 0, -0.75]]); // döner ve başa sarar
  await konum(1); em.guncelle(0.1);
  assert.deepEqual(sahne.children[0].children[1].position.toArray().map((v: number) => +v.toFixed(2) || 0), [0, -0.13, 0]); // aşağı giden yayıcı: parçacık da aşağı saçılır
});

test('kombo: vuruşlar art arda zamanlanır, tek vuruşta yalnız animasyon', () => {
  const oynanan: (number | undefined)[] = [], zamanlar: number[] = [];
  const sure = komboOynat(1, [10, 11, 12], (an) => { oynanan.push(an); return 0.5; }, () => 0.4, (is, sn) => { zamanlar.push(sn); is(); });
  assert.deepEqual(oynanan, [10, 11, 12]);
  assert.deepEqual(zamanlar, [0.5, 0.9]);
  assert.ok(Math.abs(sure - 1.3) < 1e-9);
  assert.equal(komboOynat(7, undefined, () => 0, () => 0, () => assert.fail('zamanlama yok')), 0.8);
  assert.deepEqual(okAcilari(1), [0]);
  assert.deepEqual(okAcilari(5).map((a) => Math.round((a * 180) / Math.PI)), [0, -15, 15, -30, 30]);
  assert.equal(ucusSuresi(1), 0.25); assert.equal(ucusSuresi(14), 0.5); assert.equal(ucusSuresi(99), 0.7);
});

test('önizleme: sayfadan sınıf, ırk, silah ve kukla', () => {
  assert.deepEqual(sayfaSinifi(2050), { ulus: 2, meslek: 1 });
  assert.deepEqual(sayfaSinifi(1100), { ulus: 1, meslek: 3 });
  assert.deepEqual(sayfaSinifi(2129), { ulus: 2, meslek: 4 });
  assert.deepEqual(sayfaSinifi(undefined), { ulus: 0, meslek: 0 });
  assert.deepEqual(secilebilirIrklar(1, 3), [3, 4]);
  assert.deepEqual(secilebilirIrklar(2, 1), [11, 12, 13]);
  assert.equal(secilebilirIrklar(0, 0).length, 7);
  assert.equal(varsayilanMeslek(3), 3);
  assert.equal(SILAH_TURU[silahSec(2, 'grup:7').sol!], 70);
  assert.equal(SILAH_TURU[silahSec(1, 'ciftElli').sag!], 22);
  assert.equal(hedefTuru(1, 7), 'dusman'); assert.equal(hedefTuru(3, 2), 'dost'); assert.equal(hedefTuru(4, 1), 'kendi'); assert.equal(hedefTuru(5, 25), 'kendi');
});
