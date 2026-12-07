// Bot beyni testleri: sahte bağlantıyla sunucu paketleri verilir, botun yolladığı paketler denetlenir. Moradon haritası (donusturulmus) yoksa atlanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PaketOkuyucu, PaketYazici } from '../kopru/protokol/ikili.ts';
import { WIZ } from '../kopru/protokol/opcode.ts';
import { ALTIN_NO } from '../kopru/protokol/ganimet.ts';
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

test('canlı akış: canavarı görür, yürür, vurur, öldürür, ganimeti alır, ölür ve yeniden doğar', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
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
  assert.ok(ac, 'torbayı açmalı'); assert.equal(new PaketOkuyucu(ac!.govde).u32(), 777);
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

  // ölüm → bekler → yeniden doğma ister → cevapla şehirde belirir
  beyin.paketIsle({ opcode: WIZ.OLUM, govde: new PaketYazici().u16(SOKET).baytlar() });
  assert.equal(beyin.durum, 'oldu'); assert.ok(olaylar.includes('oldu'));
  s.giden.length = 0;
  ilerlet(11000);
  assert.equal(s.giden.filter((g) => g.op === WIZ.YENIDEN_DOGUS).length, 1);
  beyin.paketIsle({ opcode: WIZ.YENIDEN_DOGUS, govde: new PaketYazici().u16(p10(bas.x)).u16(p10(bas.z)).u16(0).baytlar() });
  assert.notEqual(beyin.durum, 'oldu');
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
  for (let i = 1; yol && i < yol.length; i++) assert.ok(d.duzGorus(yol[i - 1].x, yol[i - 1].z, yol[i].x, yol[i].z));
});
