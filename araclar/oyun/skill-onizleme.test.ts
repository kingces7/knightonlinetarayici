// Skill görünüşü ortak kuralları (client/src/oyun/beceriGosterim.ts) ve Skill Editor önizleme seçimleri.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beceriAnimSec, fazOynat, komboOynat, ucusSuresi } from '../../client/src/oyun/beceriGosterim.ts';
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

test('kombo: vuruşlar art arda zamanlanır, tek vuruşta yalnız animasyon', () => {
  const oynanan: (number | undefined)[] = [], zamanlar: number[] = [];
  const sure = komboOynat(1, [10, 11, 12], (an) => { oynanan.push(an); return 0.5; }, () => 0.4, (is, sn) => { zamanlar.push(sn); is(); });
  assert.deepEqual(oynanan, [10, 11, 12]);
  assert.deepEqual(zamanlar, [0.5, 0.9]);
  assert.ok(Math.abs(sure - 1.3) < 1e-9);
  assert.equal(komboOynat(7, undefined, () => 0, () => 0, () => assert.fail('zamanlama yok')), 0.8);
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
