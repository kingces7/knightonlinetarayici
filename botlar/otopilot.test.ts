// Otopilot: izlerken susar; devralınca puan harcamaz, eşya giymez/satmaz, yalnız iksir alır; geri verince durumu yazar. Moradon haritası yoksa atlanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PaketYazici } from '../kopru/protokol/ikili.ts';
import { WIZ } from '../kopru/protokol/opcode.ts';
import { otopilotGonderebilir } from '../kopru/protokol/otopilot.ts';
import { Dunya } from './dunya.ts';
import { HARITA_KLASORU } from './ortak.ts';
import { OtopilotOturumu, davetAdayi, type OtopilotOrtami, type SekmeIletisi } from './otopilot.ts';
import { DavetDefteri } from './parti.ts';

const haritaVar = fs.existsSync(path.join(HARITA_KLASORU, '14th_oldmoradon', 'arazi.bin'));
const IKSIR = 389010000, KILIC = 111, COP = 222;

test('sekme süzgeci: satış, eşya taşıma, puan, sohbet geçmez; alım geçer', () => {
  assert.ok(otopilotGonderebilir(WIZ.ESYA_ALIM_SATIM, new Uint8Array([1])));
  assert.ok(!otopilotGonderebilir(WIZ.ESYA_ALIM_SATIM, new Uint8Array([2])));
  for (const op of [WIZ.ESYA_TASI, WIZ.STAT_DEGISTI, WIZ.SKILL_PUANI, WIZ.SOHBET, WIZ.SECIM_MESAJI, WIZ.NPC_OLAYI, WIZ.BOLGE_DEGISIMI, WIZ.TAKAS, WIZ.ESYA_SIL, WIZ.BANKA]) assert.ok(!otopilotGonderebilir(op, new Uint8Array([1])), `0x${op.toString(16)}`);
});

test('davet adayı: aynı ulus, seviye farkı en çok 5, partide değil', () => {
  const bot = (adı: string, ırkı: 'Karus' | 'El Morad', seviye: number) => ({ adı, ırkı, seviye });
  const botlar = [bot('a', 'El Morad', 10), bot('b', 'Karus', 30), bot('c', 'Karus', 12), bot('d', 'Karus', 11)];
  assert.equal(davetAdayi(botlar, 1, 10, new Set(['d']), 0), 'c');
  assert.equal(davetAdayi(botlar, 1, 50, new Set(), 0), null);
});

test('izlerken paket yollamaz; devralınca satmaz, giymez, puan harcamaz; geri verince durumu yazar', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 9_000_000 });
  const d = Dunya.yukle(21), npc = d.enYakinYurunebilir(348, 295)!, bas = d.enYakinYurunebilir(345, 295)!;
  const esya = (no: number, o: object) => [no, { no, tur: 21, yuva: 0, sinif: 1, vurus: 5, savunma: 0, seviye: 0, seviyeMax: 83, str: 0, sta: 0, dex: 0, int: 0, cha: 0, fiyat: 100, ek: 0, gecikme: 150, menzil: 8, dayanim: 5000, ...o }] as const;
  const ortam: OtopilotOrtami = {
    av: { noktalar: [], doluluk: () => 0, al: () => {}, birak: () => {} },
    pazar: { esyalar: new Map([esya(KILIC, {}), esya(COP, { tur: 97, yuva: 17, vurus: 0 }), esya(IKSIR, { tur: 97, yuva: 17, vurus: 0, fiyat: 70 })]),
      saticilar: [{ bolge: 21, sid: 13005, x: npc.x, z: npc.z, grup: 253000, urunler: [{ no: IKSIR, sayfa: 0, sira: 0 }] }] },
    beceriler: [], kullaniciAdlari: () => new Set(), botlar: () => [], oturumlar: new Set(), defter: new DavetDefteri(),
  };
  const giden: Uint8Array[] = [], metin: Array<Record<string, unknown>> = [];
  const o = new OtopilotOturumu(ortam, (v) => { if (typeof v === 'string') metin.push(JSON.parse(v)); else giden.push(v); });
  const envanter = Array.from({ length: 75 }, (_, i) => ({ no: i === 14 ? KILIC : i === 15 ? COP : 0, adet: 1 }));
  const stat = { deger: 60, bonus: 0 };
  o.ileti({ tur: 'giris', bolge: 21, benim: { soketNo: 7, ad: 'Deneme', x: bas.x, z: bas.z, y: 0, ulus: 1, irk: 1, sinif: 101, seviye: 1, bosPuan: 3, skillPuanlari: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    can: 100, azamiCan: 100, mana: 10, azamiMana: 10, deneyim: '0', azamiDeneyim: '100', altin: 5000, envanter, statlar: { str: stat, sta: stat, dex: stat, int: stat, cha: stat } } } as unknown as SekmeIletisi);
  o.paket({ opcode: WIZ.NPC_BOLGESI, govde: new PaketYazici().u16(1).u16(5001).baytlar() }); // beyin normalde NPC listesi ister
  t.mock.timers.tick(3000);
  assert.equal(giden.length, 0, 'sekme görünürken hiç paket yok');
  o.beyin!.dostlar.set(9001, { id: 9001, protoNo: 13005, x: npc.x, z: npc.z });

  const yigin = (no: number) => ({ no, adet: 1 });
  o.ileti({ tur: 'devral', anlik: { x: bas.x, z: bas.z, can: 100, canMax: 100, mana: 10, manaMax: 10, seviye: 1, altin: 5000, sinif: 101, olu: false,
    canta: [yigin(KILIC), yigin(COP), ...Array(26).fill(null)], ustunde: Array(14).fill(null), dayanim: Array(14).fill(0), skill: [0, 0, 0, 0, 0, 0, 0, 0, 0], parti: [], partiKapali: false } });
  for (let i = 0; i < 25_000 / 125; i++) t.mock.timers.tick(125);
  const turler = new Set(giden.map((v) => v[0]));
  for (const yasak of [WIZ.STAT_DEGISTI, WIZ.SKILL_PUANI, WIZ.ESYA_TASI, WIZ.SOHBET, WIZ.NPC_OLAYI]) assert.ok(!turler.has(yasak), `0x${yasak.toString(16)} gitmemeli`);
  const takas = giden.filter((v) => v[0] === WIZ.ESYA_ALIM_SATIM);
  assert.ok(takas.length, 'dükkâna gidip alım yapmalı');
  assert.ok(takas.every((v) => v[1] === 1), 'yalnız alım, satış yok');
  assert.deepEqual(giden.filter((v) => !otopilotGonderebilir(v[0], v.subarray(1))).map((v) => v[0]), [], 'beynin yolladığı her şey sekme süzgecinden geçer');
  assert.ok(metin.some((m) => m.tur === 'durum' && m.son === false), 'oynarken konum yazılır');

  o.ileti({ tur: 'dur' });
  const son = metin.at(-1)!;
  assert.equal(son.son, true);
  assert.equal((son.canta as unknown[]).length, 28);
  const adet = giden.length;
  t.mock.timers.tick(10_000);
  assert.equal(giden.length, adet, 'geri verince susar');
  o.kapat();
  assert.equal(ortam.oturumlar.size, 0);
});
