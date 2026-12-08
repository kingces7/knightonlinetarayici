// Bot beyni testleri: sahte bağlantıyla sunucu paketleri verilir, botun yolladığı paketler denetlenir. Moradon haritası (donusturulmus) yoksa atlanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PaketOkuyucu, PaketYazici } from '../kopru/protokol/ikili.ts';
import { WIZ } from '../kopru/protokol/opcode.ts';
import { ALTIN_NO, KUTU_OMRU_SN } from '../kopru/protokol/ganimet.ts';
import { BECERI_KOMUTU, beceriIstegi } from '../kopru/protokol/beceri.ts';
import type { BenimBilgim } from '../kopru/protokol/paketler.ts';
import type { BotBaglantisi } from './baglanti.ts';
import { BotBeyni, dinlenmeEsigi, hedefSec, seviyeToleransi, type CanavarKaydi, type OrtakHedefler } from './durum-makinesi.ts';
import { Dunya } from './dunya.ts';
import { HARITA_KLASORU, type BotHesabi } from './ortak.ts';

const haritaVar = fs.existsSync(path.join(HARITA_KLASORU, '14th_oldmoradon', 'arazi.bin'));
const SOKET = 7;

test('hedef seçimi: en yakın, canlı, seviyesi uygun, kalabalık değil, ulaşılabilir', () => {
  const c = (id: number, x: number, seviye: number, olu = false): CanavarKaydi => ({ id, protoNo: 100, seviye, x, z: 0, olu, gorulme: 0 });
  const l = [c(1, 30, 1), c(2, 10, 9), c(3, 12, 2, true), c(4, 15, 2), c(5, 5, 1)];
  assert.equal(hedefSec(l, 0, 0, 1, 0.5, 50, () => true, () => false)?.id, 5);
  assert.equal(hedefSec(l, 0, 0, 1, 0.5, 50, () => true, (k) => k.id === 5)?.id, 4); // 5'te zaten 2 bot var
  assert.equal(hedefSec(l, 0, 0, 1, 0.1, 50, (k) => k.id !== 5, () => false)?.id, 4); // tolerans 1: seviye 2 olur, 9 olmaz
  assert.equal(hedefSec(l, 0, 0, 1, 0.5, 4, () => true, () => false), null); // yarıçap dışında
  assert.equal(seviyeToleransi(0.9), 3); assert.ok(dinlenmeEsigi(0.1) > dinlenmeEsigi(0.9));
  assert.equal(hedefSec(l, 0, 0, 1, 0.5, 50, () => true, () => false, 2)?.id, 4); // alt sınır 2: seviye 1'ler atlanır
  assert.equal(hedefSec(l, 0, 0, 1, 0.5, 50, () => true, () => false, 0, (k) => k.id === 5)?.id, 4); // yasaklı tür
});

test('av noktası: uzaktaysa oraya yürür, orada hedef çıkmazsa "hedef-yok" yazıp bırakır', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 3_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti(), olaylar: Array<[string, unknown]> = [];
  const bas = d.enYakinYurunebilir(264, 302)!, nokta = { bolge: 21, x: 251, z: 275, protoNo: 751, seviye: 1, adet: 5 };
  let dolu = 0;
  const beyin = new BotBeyni(hesap, s.b, benim(bas.x, bas.z), 21, (tur, bilgi) => olaylar.push([tur, bilgi?.neden]), ortak,
    { noktalar: [nokta], doluluk: () => dolu, al: () => { dolu++; }, birak: () => { dolu--; } });
  const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); beyin.tik(); } };
  ilerlet(12000);
  assert.ok(Math.hypot(beyin.x - nokta.x, beyin.z - nokta.z) < Math.hypot(bas.x - nokta.x, bas.z - nokta.z) - 5, 'noktaya yaklaşmalı');
  assert.equal(dolu, 1);
  ilerlet(30000);
  assert.deepEqual(olaylar.find((o) => o[0] === 'hedef-yok'), ['hedef-yok', 'bos']);
  assert.equal(dolu, 0);
});

interface Sahte { b: BotBaglantisi; giden: Array<{ op: number; govde: Uint8Array }> }
function sahteBaglanti(): Sahte {
  const giden: Sahte['giden'] = [];
  const b = { ad: 'test', kapandi: false, kapanmaNedeni: '', dinleyici: null, gonder: (op: number, govde = new Uint8Array(0)) => { giden.push({ op, govde }); }, kuyruguBosalt: () => [], kapat: () => {} };
  return { b: b as unknown as BotBaglantisi, giden };
}
const hesap: BotHesabi = {
  id: 'b01', hesap: 'deneme1987', sifre: 'x', karakter: 'Deneme', ulus: 1, irk: 1, meslek: 1, sinif: 101,
  statlar: { str: 70, sta: 70, dex: 60, int: 50, cha: 50 }, kisilik: { cesaret: 0.5, merak: 0.5, sosyallik: 0.5, sabir: 0.5, acgozluluk: 0.5 },
};
const benim = (x: number, z: number) => ({ soketNo: SOKET, x, z, y: 0, can: 100, azamiCan: 100, mana: 10, azamiMana: 10, seviye: 1, deneyim: 0n, altin: 0 }) as unknown as BenimBilgim;
const ortak: OrtakHedefler = { kacBot: () => 0, al: () => {}, birak: () => {} };
const p10 = (m: number) => Math.round(m * 10);
/** WIZ_REQ_NPCIN (0x1D) gövdesi: tek canavar. */
function npcPaketi(id: number, x: number, z: number, seviye: number): Uint8Array {
  return new PaketYazici().u16(1).u16(id).u16(150).u8(1).u16(150).u32(0).u8(0).u32(0).u16(100).u32(0).u32(0).u8(0).u8(seviye)
    .u16(p10(x)).u16(p10(z)).u16(0).u32(0).u8(0).u16(0).u16(0).i16(0).baytlar();
}

test('koşu hızı: uzağa yürürken Sprint atar, kabul edilince hızlanır, etki bitmeden yinelemez', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 7_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti(), bas = d.enYakinYurunebilir(264, 302)!, nokta = { bolge: 21, x: 350, z: 250, protoNo: 751, seviye: 1, adet: 5 };
  const sprint = { no: 101002, ad: 'Sprint', tur: 'hiz' as const, sayfa: 1010, seviye: 1, msp: 5, tip: 4, moral: 1, hazirlik: 0, yenidenKullanim: 60, menzil: 0, buffTuru: 6, sure: 10, hiz: 150 };
  const beyin = new BotBeyni(hesap, s.b, benim(bas.x, bas.z), 21, () => {}, ortak, { noktalar: [nokta], doluluk: () => 0, al: () => {}, birak: () => {} }, undefined, [sprint]);
  const atis = () => s.giden.filter((g) => g.op === WIZ.BECERI).length;
  const yuru = (tik: number) => { let yol = 0; for (let i = 0; i < tik; i++) { const { x, z } = beyin; t.mock.timers.tick(125); beyin.tik(); yol += Math.hypot(beyin.x - x, beyin.z - z); } return yol; };
  for (let i = 0; i < 100 && !atis(); i++) yuru(1);
  assert.equal(atis(), 1);
  assert.ok(yuru(8) < 5, 'sunucu kabul etmeden hızlanmaz');
  beyin.paketIsle({ opcode: WIZ.BECERI, govde: beceriIstegi(BECERI_KOMUTU.ETKI, sprint.no, SOKET, SOKET) });
  assert.ok(yuru(8) > 6, 'Sprint ile 4,5 yerine 6,75 m/sn');
  yuru(36);
  assert.equal(atis(), 1);
  beyin.paketIsle({ opcode: WIZ.BECERI, govde: new Uint8Array([BECERI_KOMUTU.BUFF_TURU, 6]) });
  assert.ok(yuru(4) < 3, 'etki bitince normal hız');
  assert.equal(atis(), 2);
});

test('canlı akış: canavarı görür, yürür, vurur, öldürür, ganimeti alır, ölür ve yeniden doğar',{ skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti(), olaylar: string[] = [];
  const bas = d.enYakinYurunebilir(264, 302)!;
  // aynı bileşende, 12 m ötede yürünebilir bir canavar noktası
  let can = { x: bas.x + 12, z: bas.z };
  for (let a = 0; a < 16 && !(d.yurunebilir(can.x, can.z) && d.duzGorus(bas.x, bas.z, can.x, can.z)); a++) can = { x: bas.x + 12 * Math.cos(a), z: bas.z + 12 * Math.sin(a) };
  const beyin = new BotBeyni(hesap, s.b, benim(bas.x, bas.z), 21, (tur) => olaylar.push(tur), ortak);
  beyin.paketIsle({ opcode: WIZ.NPC_LISTESI, govde: npcPaketi(5001, can.x, can.z, 1) });
  assert.equal(beyin.canavarlar.size, 1);

  const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); beyin.tik(); } };
  ilerlet(12000); // giriş beklemesi (≤ 6 sn) + yürüme + vuruş
  assert.ok(s.giden.some((g) => g.op === WIZ.HAREKET), 'hareket paketi gitmeli');
  const saldiri = s.giden.filter((g) => g.op === WIZ.SALDIRI);
  assert.ok(saldiri.length >= 1, 'saldırı gitmeli');
  const o = new PaketOkuyucu(saldiri[0].govde);
  assert.deepEqual([o.u8(), o.u8(), o.i16(), o.i16(), o.i16(), o.u8()], [1, 0, 5001, 110, 10, 0]);
  assert.ok(Math.hypot(beyin.x - can.x, beyin.z - can.z) <= 2.5, 'vururken canavarın yanında olmalı');
  assert.equal(beyin.durum, 'savas');

  // sunucu: hedef öldü (WIZ_ATTACK sonuç 2, saldıran biz) + ölüm + ganimet torbası
  beyin.paketIsle({ opcode: WIZ.SALDIRI, govde: new PaketYazici().u8(1).u8(2).u16(SOKET).u16(5001).u8(0).baytlar() });
  beyin.paketIsle({ opcode: WIZ.OLUM, govde: new PaketYazici().u16(5001).baytlar() });
  beyin.paketIsle({ opcode: WIZ.ESYA_DUSTU, govde: new PaketYazici().u16(5001).u32(777).u8(12).baytlar() });
  assert.equal(beyin.oldurme, 1); assert.ok(olaylar.includes('oldur'));
  s.giden.length = 0;
  ilerlet(1500);
  const ac = s.giden.find((g) => g.op === WIZ.KUTU_AC);
  assert.ok(ac, 'torbayı açmalı'); assert.equal(new PaketOkuyucu(ac!.govde).u32(), 777); assert.equal(ac!.govde[4], 1, 'tıklama işareti');
  // kutu içeriği: 37 altın + bir eşya
  const kutu = new PaketYazici().u32(777).u8(1).u32(ALTIN_NO).u16(37).u32(389010000).u16(1);
  for (let i = 2; i < 8; i++) kutu.u32(0).u16(0);
  beyin.paketIsle({ opcode: WIZ.KUTU_AC, govde: kutu.baytlar() });
  ilerlet(500);
  const al = s.giden.filter((g) => g.op === WIZ.ESYA_AL);
  assert.equal(al.length, 2); assert.equal(new PaketOkuyucu(al[0].govde).ham(8)[4], ALTIN_NO & 0xff); // önce altın
  beyin.paketIsle({ opcode: WIZ.ESYA_AL, govde: new PaketYazici().u8(1).u32(777).i8(-1).u32(ALTIN_NO).u16(37).u32(37).u16(0).baytlar() });
  beyin.paketIsle({ opcode: WIZ.ESYA_AL, govde: new PaketYazici().u8(1).u32(777).i8(0).u32(389010000).u16(1).u32(37).u16(1).baytlar() });
  assert.equal(beyin.kazanilanCoin, 37); assert.equal(beyin.esyalar.get(389010000), 1);
  assert.ok(olaylar.includes('coin') && olaylar.includes('esya'));

  // süresi dolan torba sunucuda da yoktur: bot açmaya çalışmaz
  beyin.paketIsle({ opcode: WIZ.ESYA_DUSTU, govde: new PaketYazici().u16(5001).u32(778).u8(12).baytlar() });
  t.mock.timers.tick(KUTU_OMRU_SN * 1000 + 1);
  s.giden.length = 0;
  ilerlet(1500);
  assert.ok(!s.giden.some((g) => g.op === WIZ.KUTU_AC), 'süresi dolan torba açılmaz');

  // ölüm → bekler → yeniden doğma ister → cevapla şehirde belirir
  beyin.paketIsle({ opcode: WIZ.OLUM, govde: new PaketYazici().u16(SOKET).baytlar() });
  assert.equal(beyin.durum, 'oldu'); assert.ok(olaylar.includes('oldu'));
  s.giden.length = 0;
  ilerlet(11000);
  assert.equal(s.giden.filter((g) => g.op === WIZ.YENIDEN_DOGUS).length, 1);
  beyin.paketIsle({ opcode: WIZ.YENIDEN_DOGUS, govde: new PaketYazici().u16(p10(bas.x)).u16(p10(bas.z)).u16(0).baytlar() });
  assert.notEqual(beyin.durum, 'oldu');
});

test('puan harcar; seviye 10 + 3000 coinle Kunabarl\'a gidip terfiyi onaylar', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 4_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti(), olaylar: string[] = [];
  const kunabarl = d.enYakinYurunebilir(465, 287)!, bas = d.enYakinYurunebilir(455, 287)!;
  const beyin = new BotBeyni(hesap, s.b, { ...benim(bas.x, bas.z), seviye: 10, altin: 5000, sinif: 101, bosPuan: 3, skillPuanlari: [2, 0, 0, 0, 0, 0, 0, 0, 0] } as BenimBilgim, 21, (tur) => olaylar.push(tur), ortak);
  beyin.dostlar.set(9000, { id: 9000, protoNo: 18004, x: kunabarl.x, z: kunabarl.z });
  const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); beyin.tik(); } };
  ilerlet(2500);
  assert.deepEqual(s.giden.filter((g) => g.op === WIZ.STAT_DEGISTI).map((g) => g.govde[0]), [1, 1, 2]);
  assert.equal(s.giden.filter((g) => g.op === WIZ.SKILL_PUANI).length, 0); // terfisiz skill puanı verilmez
  const olay = s.giden.find((g) => g.op === WIZ.NPC_OLAYI);
  assert.ok(olay, 'Kunabarl\'a konuşmalı'); assert.ok(Math.hypot(beyin.x - kunabarl.x, beyin.z - kunabarl.z) <= 8.5);
  const menu = new PaketYazici().i16(18004).u8(2).i32(-1).i32(4064); for (let i = 0; i < 12; i++) menu.i32(-1);
  beyin.paketIsle({ opcode: WIZ.SECIM_MESAJI, govde: menu.yazi('18004_Kaisan.lua', false).baytlar() });
  assert.equal(s.giden.find((g) => g.op === WIZ.SECIM_MESAJI)?.govde[0], 0);
  beyin.paketIsle({ opcode: WIZ.SINIF_DEGISTI, govde: new PaketYazici().u8(6).u16(105).u16(SOKET).baytlar() });
  ilerlet(1000);
  assert.ok(olaylar.includes('terfi')); assert.equal(beyin.sinif, 105);
  assert.deepEqual(s.giden.filter((g) => g.op === WIZ.SKILL_PUANI).map((g) => g.govde[0]), [5, 5]);
});

test('dükkân: çantadakini giyer, kalanı satar, iksir alır; savaşta iksir içer', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 5_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti(), olaylar: string[] = [];
  const npc = d.enYakinYurunebilir(348, 295)!, bas = d.enYakinYurunebilir(345, 295)!;
  const esya = (no: number, o: object) => [no, { no, tur: 21, yuva: 0, sinif: 1, vurus: 5, savunma: 0, seviye: 0, seviyeMax: 83, str: 0, sta: 0, dex: 0, int: 0, cha: 0, fiyat: 100, gecikme: 150, menzil: 8, dayanim: 5000, ...o }] as const;
  const pazar = {
    esyalar: new Map([esya(111, {}), esya(222, { tur: 97, yuva: 17, vurus: 0 }), esya(389010000, { tur: 97, yuva: 17, vurus: 0, fiyat: 70 })]),
    saticilar: [{ bolge: 21, sid: 13005, x: npc.x, z: npc.z, grup: 253000, urunler: [{ no: 389010000, sayfa: 0, sira: 0 }] }],
  };
  const envanter = Array.from({ length: 75 }, (_, i) => ({ no: i === 14 ? 111 : i === 15 ? 222 : 0, adet: 1 }));
  const beyin = new BotBeyni(hesap, s.b, { ...benim(bas.x, bas.z), altin: 2000, envanter } as unknown as BenimBilgim, 21, (tur) => olaylar.push(tur), ortak, undefined, pazar);
  beyin.dostlar.set(9001, { id: 9001, protoNo: 13005, x: npc.x, z: npc.z });
  const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); beyin.tik(); } };
  ilerlet(500);
  const giy = s.giden.find((g) => g.op === WIZ.ESYA_TASI);
  assert.deepEqual(giy && [giy.govde[1], giy.govde[6], giy.govde[7]], [1, 0, 6]); // çanta 0 → sağ el
  const tasima = new PaketYazici().u8(1).u8(1).u16(10).u16(10).u32(100).u8(0).u8(0).u16(100).u16(20); // azami can 100 -> Holy water
  for (let i = 0; i < 11; i++) tasima.u16(0);
  tasima.u32(0); for (let i = 0; i < 7; i++) tasima.u16(0); tasima.u32(0).u16(100).u16(10);
  beyin.paketIsle({ opcode: WIZ.ESYA_TASI, govde: tasima.baytlar() });
  assert.ok(olaylar.includes('kusan'));
  const cevap = (altin: number) => beyin.paketIsle({ opcode: WIZ.ESYA_ALIM_SATIM, govde: new PaketYazici().u8(1).u32(altin).u32(10).u8(0).baytlar() });
  const takaslar = () => s.giden.filter((g) => g.op === WIZ.ESYA_ALIM_SATIM);
  ilerlet(3000);
  assert.equal(takaslar()[0]?.govde[0], 2); // önce satış (222)
  cevap(2016);
  ilerlet(1500);
  assert.equal(takaslar()[1]?.govde[0], 1); // sonra iksir
  cevap(1000);
  ilerlet(2000);
  assert.equal(takaslar().length, 2); assert.equal(olaylar.filter((o) => o === 'alisveris').length, 2);
  // savaş: canı yarının altında, saldırgan var → iksir
  beyin.paketIsle({ opcode: WIZ.NPC_LISTESI, govde: npcPaketi(5002, beyin.x + 1, beyin.z, 1) });
  beyin.paketIsle({ opcode: WIZ.CAN_DEGISTI, govde: new PaketYazici().i16(100).i16(30).u16(5002).baytlar() });
  ilerlet(500);
  const iksir = s.giden.find((g) => g.op === WIZ.BECERI);
  assert.ok(iksir, 'iksir içmeli'); assert.equal(new PaketOkuyucu(iksir!.govde).u8(), 3);
  // silahlıyken saldırı paketi silahın gecikmesini ve menzilini bildirir
  ilerlet(3000);
  const vurus = new PaketOkuyucu(s.giden.find((g) => g.op === WIZ.SALDIRI)!.govde);
  assert.deepEqual([vurus.u8(), vurus.u8(), vurus.i16(), vurus.i16(), vurus.i16()], [1, 0, 5002, 150, 8]);
});

test('kale: seviyesi kaledeki canavara yeten terfili bot kapıdan ulus kalesini seçer; yetmeyen gitmez', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 6_000_000 });
  const d = Dunya.yukle(21), bas = d.enYakinYurunebilir(284, 372)!;
  const av = { noktalar: [{ bolge: 1, x: 500, z: 500, protoNo: 1, seviye: 24, adet: 5 }], doluluk: () => 0, al: () => {}, birak: () => {} };
  for (const [seviye, gider] of [[24, false], [25, true]] as const) {
    const s = sahteBaglanti();
    const beyin = new BotBeyni(hesap, s.b, { ...benim(bas.x, bas.z), seviye, altin: 9000, sinif: 105 } as BenimBilgim, 21, () => {}, ortak, av);
    const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); beyin.tik(); } };
    ilerlet(4000);
    assert.equal(s.giden.some((g) => g.op === WIZ.NESNE_OLAYI), gider, `seviye ${seviye}`);
    if (!gider) continue;
    const liste = new PaketYazici().u8(1).u16(1).u16(2111).yazi('Luferson').yazi('').u16(1).u16(100).u32(5000);
    beyin.paketIsle({ opcode: WIZ.ISINLANMA_LISTESI, govde: liste.baytlar() });
    const secim = new PaketOkuyucu(s.giden.find((g) => g.op === WIZ.ISINLANMA_LISTESI)!.govde);
    assert.deepEqual([secim.u16(), secim.u16()], [4014, 2111]);
  }
});

test('duvar dibine ya da kapalı cebe giren bot açık alana çıkar, oradan yol bulunur (canlıda botlar buralarda takılmıştı)', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 7_000_000 });
  const d = Dunya.yukle(21);
  for (const [x, z] of [[384.3, 281.3], [384.7, 280], [384.8, 279.5], [297, 325.5]]) {
    const beyin = new BotBeyni(hesap, sahteBaglanti().b, benim(x, z), 21, () => {}, ortak);
    for (let i = 0; i < 40; i++) { t.mock.timers.tick(125); beyin.tik(); }
    assert.ok(d.yol(beyin.x, beyin.z, 264, 302), `(${x}, ${z}) → (${beyin.x}, ${beyin.z}) şehre yol yok`);
  }
});

test('can azalınca oturur, dolunca kalkar; saldırı gelince kalkıp karşılık verir', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 2_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti();
  const bas = d.enYakinYurunebilir(264, 302)!;
  const beyin = new BotBeyni(hesap, s.b, benim(bas.x, bas.z), 21, () => {}, ortak);
  const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); beyin.tik(); } };
  beyin.paketIsle({ opcode: WIZ.CAN_DEGISTI, govde: new PaketYazici().i16(100).i16(20).u16(0xffff).baytlar() });
  ilerlet(500);
  const otur = s.giden.filter((g) => g.op === WIZ.DURUM_DEGISTI);
  assert.equal(otur.length, 1); assert.deepEqual([...otur[0].govde], [1, 2, 0, 0, 0]); // u8 1, u32 2 = oturuyor
  assert.equal(beyin.durum, 'dinlenme');
  beyin.paketIsle({ opcode: WIZ.CAN_DEGISTI, govde: new PaketYazici().i16(100).i16(99).u16(0xffff).baytlar() });
  ilerlet(250);
  const kalk = s.giden.filter((g) => g.op === WIZ.DURUM_DEGISTI);
  assert.equal(kalk.length, 2); assert.deepEqual([...kalk[1].govde], [1, 1, 0, 0, 0]);
});

test('Moradon ızgarası: doğum noktası yürünebilir, büyük bağlı alan var, duvarlar işaretli', { skip: !haritaVar && 'Moradon haritası yok' }, () => {
  const d = Dunya.yukle(21);
  assert.equal(d.ad, '14th_oldmoradon'); assert.equal(d.genislik, 512);
  assert.ok(d.yurunebilir(264, 302));
  const toplam = d.izgara.calisanAlanlar.length, acik = d.izgara.calisanAlanlar.reduce((a, b) => a + b, 0);
  assert.ok(acik > toplam * 0.5 && acik < toplam, `${acik}/${toplam}`);
  const yol = d.yol(264, 302, 350, 250);
  assert.ok(yol && yol.length >= 1);
  // son parça hariç: hedefin kendisi duvar dibinde olabilir (gövde payı sığmaz)
  for (let i = 1; yol && i < yol.length - 1; i++) assert.ok(d.duzGorus(yol[i - 1].x, yol[i - 1].z, yol[i].x, yol[i].z));
});

test('El Morad: kale çıkışındaki ince duvara takılmaz, kapalı cepten kurtarılır', { skip: !haritaVar && 'Moradon haritası yok' }, () => {
  const d = Dunya.yukle(2);
  let x = 1622.9, z = 387, y = d.zeminY(x, z);
  const yol = d.yol(x, z, 1622.3, 1877.7)!;
  for (let t = 0; t < 8000 && yol.length; t++) {
    if (Math.hypot(yol[0].x - x, yol[0].z - z) <= 0.8) yol.shift(); else ({ x, z, y } = d.ilerle(x, z, y, yol[0].x, yol[0].z, 0.56));
  }
  assert.equal(yol.length, 0, `takıldı: ${x.toFixed(1)},${z.toFixed(1)}`);
  assert.ok(d.yurunebilir(1567, 431) && !d.acikAlanda(1567, 431));
  assert.ok(d.enYakinYurunebilir(1567, 431));
});

test('skill: hazırlıklı büyüyü sırayla atar (hazırlık, uçuş, etki) ve büyüyle öldürmeyi bir kez sayar', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 5_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti(), bas = d.enYakinYurunebilir(264, 302)!;
  const buyu = { no: 109503, ad: 'Burn', tur: 'saldiri' as const, sayfa: 1090, seviye: 1, msp: 5, tip: 3, moral: 7, hazirlik: 10, yenidenKullanim: 0, menzil: 25, buffTuru: 0, sure: 0 };
  const beyin = new BotBeyni({ ...hesap, meslek: 3, sinif: 109 }, s.b, benim(bas.x, bas.z), 21, () => {}, ortak, undefined, undefined, [buyu]);
  beyin.paketIsle({ opcode: WIZ.NPC_LISTESI, govde: npcPaketi(5001, bas.x + 2, bas.z, 1) });
  for (let i = 0; i < 80; i++) { t.mock.timers.tick(125); beyin.tik(); } // girişte 6 sn'ye kadar etrafa bakar
  const atis = s.giden.filter((g) => g.op === WIZ.BECERI).slice(0, 3).map((g) => g.govde[0]);
  assert.deepEqual(atis, [1, 2, 3]);
  beyin.paketIsle({ opcode: WIZ.OLUM, govde: new PaketYazici().u16(5001).baytlar() });
  beyin.paketIsle({ opcode: WIZ.OLUM, govde: new PaketYazici().u16(5001).baytlar() });
  assert.equal(beyin.oldurme, 1);
});

test('banka: 3 değerli eşya birikince Inn Hostess\'e gider, açar ve tek tek yatırır', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 5_000_000 });
  const d = Dunya.yukle(21), s = sahteBaglanti();
  const npc = d.enYakinYurunebilir(348, 295)!, bas = d.enYakinYurunebilir(345, 295)!;
  const esya = (no: number) => [no, { no, tur: 11, yuva: 0, sinif: 2, vurus: 5, savunma: 0, seviye: 0, seviyeMax: 83, str: 0, sta: 0, dex: 0, int: 0, cha: 0, fiyat: 100, gecikme: 150, menzil: 8, dayanim: 5000, degerli: true }] as const;
  const pazar = { esyalar: new Map([esya(111), esya(222), esya(333)]), saticilar: [], bankalar: [{ bolge: 21, sid: 16096, x: npc.x, z: npc.z }] };
  const envanter = Array.from({ length: 75 }, (_, i) => ({ no: i === 14 ? 111 : i === 15 ? 222 : i === 16 ? 333 : 0, adet: 1 }));
  const beyin = new BotBeyni(hesap, s.b, { ...benim(bas.x, bas.z), envanter } as unknown as BenimBilgim, 21, () => {}, ortak, undefined, pazar);
  beyin.dostlar.set(9002, { id: 9002, protoNo: 16096, x: npc.x, z: npc.z });
  const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); beyin.tik(); } };
  const giden = () => s.giden.filter((g) => g.op === WIZ.BANKA).map((g) => [...g.govde]);
  ilerlet(3000);
  assert.deepEqual(giden()[0], [1]); // önce açılış
  const ac = new PaketYazici().u8(1).u8(1).u32(0);
  for (let i = 0; i < 192; i++) ac.u32(0).u16(0).u16(0).u8(0).u32(0).u32(0);
  beyin.paketIsle({ opcode: WIZ.BANKA, govde: ac.baytlar() });
  for (const [sira, no] of [111, 222, 333].entries()) {
    ilerlet(1500);
    const g = giden().at(-1)!;
    assert.deepEqual(g, [...new PaketYazici().u8(2).u16(9002).u32(no).u8(0).u8(sira).u8(sira).u32(1).baytlar()]);
    beyin.paketIsle({ opcode: WIZ.BANKA, govde: Uint8Array.of(2, 1) });
  }
  ilerlet(3000);
  assert.equal(giden().length, 4); // açılış + 3 yatırma, sonra biter
});
