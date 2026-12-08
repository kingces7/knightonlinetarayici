// Bot partisi ve av hakkı testleri. Beyin testi Moradon haritası (donusturulmus) yoksa atlanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PaketOkuyucu, PaketYazici } from '../kopru/protokol/ikili.ts';
import { WIZ } from '../kopru/protokol/opcode.ts';
import { PARTI } from '../kopru/protokol/parti.ts';
import type { BenimBilgim } from '../kopru/protokol/paketler.ts';
import type { BotBaglantisi } from './baglanti.ts';
import { AvHakki, AV_HAKKI } from './av.ts';
import { BotPartisi, DavetDefteri, takimSec, toplanma, type Sosyal } from './parti.ts';
import { PANO } from '../kopru/protokol/partiPanosu.ts';
import { BotBeyni } from './durum-makinesi.ts';
import { Dunya } from './dunya.ts';
import { HARITA_KLASORU, type BotHesabi } from './ortak.ts';

const BEN = 7, KULLANICI = 20, BASKA = 30;
const davet = (kimden: number) => new PaketYazici().u8(PARTI.DAVET_IZNI).u16(kimden).yazi('Kullanici').baytlar();
const uye = (id: number, ad = 'Uye', seviye = 1) => new PaketYazici().u8(PARTI.EKLE).i16(id).u8(1).yazi(ad).i16(100).i16(100).u8(seviye).u16(101).i16(50).i16(50).u8(1).baytlar();
const cikti = (id: number) => new PaketYazici().u8(PARTI.CIKAR).i16(id).baytlar();

test('parti: davete %60; seviye kuralı tutmuyorsa ya da ölüyken hayır', () => {
  const p = new BotPartisi();
  assert.equal(p.paket(davet(KULLANICI), BEN, 0), 'davet');
  assert.equal(p.davet?.ad, 'Kullanici');
  assert.equal(p.cevap(500, false, true, 0), null); // hemen cevap vermez
  assert.equal(p.cevap(5000, false, true, 0.59), true);
  p.sifirla(); p.paket(davet(KULLANICI), BEN, 0); assert.equal(p.cevap(5000, false, true, 0.61), false);
  p.sifirla(); p.paket(davet(KULLANICI), BEN, 0); assert.equal(p.cevap(5000, false, false, 0), false);
  p.sifirla(); p.paket(davet(KULLANICI), BEN, 0); assert.equal(p.cevap(5000, true, true, 0), false);
});

test('parti: katılınca davet edeni izler; o çıkınca biter. Kurduğu partiye kullanıcı gelince liderliği verir', () => {
  const p = new BotPartisi();
  p.paket(davet(KULLANICI), BEN, 0); p.cevap(5000, false, true, 0);
  assert.equal(p.paket(uye(KULLANICI), BEN, 5100), 'katildi');
  p.paket(uye(BEN), BEN, 5100); p.paket(uye(BASKA), BEN, 5100);
  assert.equal(p.izlenen, KULLANICI); assert.ok(!p.kurucu);
  assert.equal(p.paket(cikti(BASKA), BEN, 6000), null);
  assert.equal(p.paket(cikti(KULLANICI), BEN, 7000), 'bitti');

  const k = new BotPartisi();
  k.davetGonderildi(KULLANICI, true, 0);
  assert.ok(!k.yalnizKaldi(10_000)); assert.ok(k.yalnizKaldi(31_000)); // cevapsız davet geri çekilir
  assert.equal(k.paket(uye(KULLANICI), BEN, 2000), 'devret');
  assert.deepEqual([k.izlenen, k.kurucu], [KULLANICI, false]);

  const r = new BotPartisi();
  r.davetGonderildi(KULLANICI, true, 0);
  assert.equal(r.paket(new PaketYazici().u8(PARTI.EKLE).i16(-1).baytlar(), BEN, 3000), 'reddedildi');
  assert.ok(!r.partide);
});

test('davet sıklığı: aynı bot 3 dk\'da bir; iki botun arasında 30 sn', () => {
  const d = new DavetDefteri();
  d.yollandi('a', 'Kral', 0);
  assert.ok(!d.uygun('b', 'Kral', 10_000)); assert.ok(d.uygun('b', 'Kral', 30_000));
  assert.ok(!d.uygun('a', 'Kral', 170_000)); assert.ok(d.uygun('a', 'Kral', 180_000));
});

test('takım seçimi: aynı ulus, haritanın neresinde olursa olsun, en yüksek-en düşük fark 5\'i geçmez, 2–5 kişi', () => {
  const b = (ad: string, seviye: number, ulus = 1) => ({ ad, seviye, ulus });
  assert.deepEqual(takimSec([b('lider', 10), b('ust', 15), b('alt', 6), b('uzak', 30), b('dusman', 10, 2)], () => 0)?.map((a) => a.ad), ['lider', 'alt']); // boy 2
  // alt (6) girince üst (15) artık giremez: fark 9 olurdu
  assert.deepEqual(takimSec([b('lider', 10), b('ust', 15), b('alt', 6), b('yakin', 11)], (() => { const z = [0, 0.99]; return () => z.shift()!; })())?.map((a) => a.ad), ['lider', 'yakin', 'alt']);
  assert.equal(takimSec([b('tek', 10)]), null);
  assert.equal(takimSec([b('a', 10), b('b', 16)], () => 0), null);
  assert.equal(takimSec([0, 1, 2, 3, 4, 5, 6].map((i) => b(`b${i}`, 10)), () => 0.99)?.length, 5);
});

test('toplanma: iki kişide düşük seviyeli yükseğe; kalabalıkta azınlık çoğunluğa', () => {
  const u = (ad: string, seviye: number, x: number, bolge = 21) => ({ ad, seviye, x, z: 0, bolge });
  const sonuc = (...l: ReturnType<typeof u>[]) => { const t = toplanma(l); return t && [t.hedef.ad, ...t.gidecekler.map((a) => a.ad)]; };
  assert.deepEqual(sonuc(u('dusuk', 10, 0), u('yuksek', 14, 500)), ['yuksek', 'dusuk']);
  assert.deepEqual(sonuc(u('dusuk', 10, 0, 21), u('yuksek', 14, 0, 1)), ['yuksek', 'dusuk']); // aynı koordinat, başka harita
  assert.equal(sonuc(u('a', 10, 0), u('b', 14, 20)), null); // zaten yan yana
  assert.deepEqual(sonuc(u('a', 10, 0), u('b', 11, 10), u('c', 15, 900, 1)), ['b', 'c']); // çoğunluk (a, b) yerinde kalır
  assert.deepEqual(sonuc(u('a', 10, 0), u('b', 11, 400), u('c', 15, 900)), ['c', 'a', 'b']);
  assert.equal(sonuc(u('tek', 10, 0)), null);
});

test('av hakkı: başkasının canavarı ve kullanıcının av yeri', () => {
  const h = new AvHakki(), korunan = (o: number) => o === KULLANICI, bizden = (o: number) => o === BEN;
  h.kaydet(5001, BASKA, 0);
  assert.ok(h.baskasinda(5001, 1000, bizden)); assert.ok(!h.korunaninCanavari(5001, 1000, korunan));
  assert.ok(!h.baskasinda(5001, AV_HAKKI.baskasiMs, bizden));
  h.kaydet(5002, KULLANICI, 0);
  assert.ok(h.korunaninCanavari(5002, 15_000, korunan));
  const konum = () => ({ x: 100, z: 100 });
  assert.ok(h.korunanYeri(110, 100, 30_000, korunan, konum)); assert.ok(!h.korunanYeri(130, 100, 30_000, korunan, konum));
  assert.ok(!h.korunanYeri(110, 100, AV_HAKKI.avMs, korunan, konum));
});

// ---------------------------------------------------------------- beyin
const haritaVar = fs.existsSync(path.join(HARITA_KLASORU, '14th_oldmoradon', 'arazi.bin'));
const hesap: BotHesabi = {
  id: 'b01', hesap: 'x', sifre: 'x', karakter: 'Deneme', ulus: 1, irk: 1, meslek: 1, sinif: 101,
  statlar: { str: 70, sta: 70, dex: 60, int: 50, cha: 50 }, kisilik: { cesaret: 0.5, merak: 0.5, sosyallik: 0.5, sabir: 0.5, acgozluluk: 0.5 },
};
const p10 = (m: number) => Math.round(m * 10);
const npc = (id: number, x: number, z: number) => new PaketYazici().u16(1).u16(id).u16(150).u8(1).u16(150).u32(0).u8(0).u32(0).u16(100).u32(0).u32(0).u8(0).u8(1)
  .u16(p10(x)).u16(p10(z)).u16(0).u32(0).u8(0).u16(0).u16(0).i16(0).baytlar();
const vurus = (saldiran: number, hedef: number) => new PaketYazici().u8(1).u8(1).u16(saldiran).u16(hedef).u8(0).baytlar();

function kur(t: import('node:test').TestContext, sosyal?: Sosyal) {
  t.mock.timers.enable({ apis: ['Date'], now: 5_000_000 });
  const d = Dunya.yukle(21), giden: Array<{ op: number; govde: Uint8Array }> = [];
  const bas = d.enYakinYurunebilir(264, 302)!;
  const uzakta = (m: number) => { for (let a = 0; a < 64; a++) { const x = bas.x + m * Math.cos(a / 10), z = bas.z + m * Math.sin(a / 10); if (d.yurunebilir(x, z) && d.duzGorus(bas.x, bas.z, x, z)) return { x, z }; } throw new Error('yürünebilir yer yok'); };
  const b = { ad: 't', kapandi: false, dinleyici: null, gonder: (op: number, govde = new Uint8Array(0)) => { giden.push({ op, govde }); }, kuyruguBosalt: () => [], kapat: () => {} } as unknown as BotBaglantisi;
  const benim = { soketNo: BEN, x: bas.x, z: bas.z, y: 0, can: 100, azamiCan: 100, mana: 10, azamiMana: 10, seviye: 1, deneyim: 0n, altin: 0 } as unknown as BenimBilgim;
  const beyin = new BotBeyni(hesap, b, benim, 21, () => {}, { kacBot: () => 0, al: () => {}, birak: () => {} }, undefined, undefined, [], sosyal);
  const oyuncu = (id: number, ad: string, k: { x: number; z: number }) => beyin.oyuncular.set(id, { ad, x: k.x, z: k.z, seviye: 1, ulus: 1, bolge: 21, zaman: Date.now() });
  const ilerlet = (ms: number) => { for (let i = 0; i < ms / 125; i++) { t.mock.timers.tick(125); const o = beyin.oyuncular.get(KULLANICI); if (o) o.zaman = Date.now(); beyin.tik(); } };
  const saldirilar = () => giden.filter((g) => g.op === WIZ.SALDIRI).map((g) => { const o = new PaketOkuyucu(g.govde); o.u8(); o.u8(); return o.i16(); });
  return { beyin, giden, sosyal, bas, uzakta, oyuncu, ilerlet, saldirilar, isle: (op: number, govde: Uint8Array) => beyin.paketIsle({ opcode: op, govde }) };
}

test('beyin: davete cevap verir, davet edenin peşinden gider ve onun vurduğuna vurur', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.method(Math, 'random', () => 0.1);
  const s = kur(t), lider = s.uzakta(15);
  s.isle(WIZ.PARTI, davet(KULLANICI));
  s.oyuncu(KULLANICI, 'Kral', lider);
  s.ilerlet(4000);
  const cevap = s.giden.find((g) => g.op === WIZ.PARTI);
  assert.deepEqual(cevap && [...cevap.govde], [PARTI.DAVET_IZNI, 1]);
  s.isle(WIZ.PARTI, uye(KULLANICI)); s.isle(WIZ.PARTI, uye(BEN));
  s.ilerlet(6000);
  assert.ok(Math.hypot(s.beyin.x - lider.x, s.beyin.z - lider.z) <= 5, 'liderin yanına gelmeli');
  const c = s.uzakta(25);
  s.isle(WIZ.NPC_LISTESI, npc(5001, c.x, c.z));
  s.isle(WIZ.SALDIRI, vurus(KULLANICI, 5001));
  s.ilerlet(5000);
  assert.ok(s.saldirilar().includes(5001), 'liderin hedefine vurmalı');
});

test('beyin: partide değilken kullanıcının vurduğu canavara ve yanındakine vurmaz', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  const sosyal: Sosyal = { kullanici: (ad) => ad === 'Kral', korunan: (ad) => ad === 'Kral', partideki: () => true, cevrimici: () => [], defter: new DavetDefteri() };
  const s = kur(t, sosyal), c = s.uzakta(10);
  s.oyuncu(KULLANICI, 'Kral', c);
  s.isle(WIZ.NPC_LISTESI, npc(5001, c.x, c.z));
  s.isle(WIZ.NPC_LISTESI, npc(5002, c.x + 1, c.z));
  s.ilerlet(1000);
  for (let i = 0; i < 8; i++) { s.isle(WIZ.SALDIRI, vurus(KULLANICI, 5001)); s.isle(WIZ.SALDIRI, vurus(5001, BEN)); s.ilerlet(2000); }
  assert.deepEqual(s.saldirilar(), []);
});

test('beyin: yakındaki kullanıcıya davet yollar; partideyse yollamaz', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.method(Math, 'random', () => 0.1);
  let partide = true;
  const sosyal: Sosyal = { kullanici: (ad) => ad === 'Kral', korunan: (ad) => ad === 'Kral', partideki: () => partide, cevrimici: () => [], defter: new DavetDefteri() };
  const s = kur(t, sosyal);
  const davetler = () => s.giden.filter((g) => g.op === WIZ.PARTI && g.govde[0] === PARTI.OLUSTUR).length;
  const yanindaGec = (ms: number) => { for (let i = 0; i < ms / 1000; i++) { s.oyuncu(KULLANICI, 'Kral', { x: s.beyin.x + 3, z: s.beyin.z }); s.ilerlet(1000); } };
  yanindaGec(25_000);
  assert.equal(davetler(), 0);
  partide = false;
  yanindaGec(11_000);
  assert.equal(davetler(), 1);
  yanindaGec(40_000); // cevapsız: geri çeker, 3 dk dolmadan yenisini yollamaz
  assert.ok(s.giden.some((g) => g.op === WIZ.PARTI && g.govde[0] === PARTI.SIL));
  assert.equal(davetler(), 1);
});

const komutlar = (giden: Array<{ op: number; govde: Uint8Array }>) => giden.filter((g) => g.op === WIZ.SOHBET).map((g) => { const o = new PaketOkuyucu(g.govde); return [o.u8(), o.yazi()]; });
const kralSosyal = (cevrimici: ReturnType<Sosyal['cevrimici']> = []): Sosyal => ({ kullanici: (ad) => ad === 'Kral', korunan: (ad) => ad === 'Kral', partideki: () => false, cevrimici: () => cevrimici, defter: new DavetDefteri() });

test('beyin: partisine kullanıcı gelince peşine düşer, "+keyanina" yollar ve ışınlanma paketiyle yer değiştirir', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.method(Math, 'random', () => 0.1);
  const s = kur(t, kralSosyal());
  s.isle(WIZ.PARTI, uye(BEN)); s.isle(WIZ.PARTI, uye(BASKA, 'BaskaBot')); // bot lider, bir bot üye
  assert.equal(s.beyin.parti.kurucu, true);
  s.isle(WIZ.PARTI, uye(KULLANICI, 'Kral'));
  assert.equal(s.beyin.parti.izlenen, KULLANICI);
  assert.equal(s.beyin.izlenenAdi, 'Kral');
  assert.ok(s.giden.some((g) => g.op === WIZ.PARTI && g.govde[0] === PARTI.DEVRET), 'liderliği kullanıcıya verir');
  s.ilerlet(3000);
  assert.deepEqual(komutlar(s.giden), [[7, '+keyanina Kral']]);
  const yeni = s.uzakta(30);
  s.isle(WIZ.ISINLA, new PaketYazici().u16(p10(yeni.x)).u16(p10(yeni.z)).baytlar());
  assert.ok(Math.hypot(s.beyin.x - yeni.x, s.beyin.z - yeni.z) < 0.2);
  s.ilerlet(20_000);
  assert.equal(komutlar(s.giden).length, 1, 'ışınlanınca yeniden istemez');
});

test('beyin: partisinde yer olan bot lider uzaktaki kullanıcıyı davet eder; seviye farkı 5\'ten büyükse etmez', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.method(Math, 'random', () => 0.1);
  const s = kur(t, kralSosyal([{ ad: 'Kral', seviye: 20, ulus: 1 }]));
  const davetler = () => s.giden.filter((g) => g.op === WIZ.PARTI && g.govde[0] === PARTI.EKLE).length;
  s.isle(WIZ.PARTI, uye(BEN)); s.isle(WIZ.PARTI, uye(BASKA, 'BaskaBot'));
  s.beyin.parti.bitis = Date.now() + 600_000;
  s.ilerlet(11_000);
  assert.equal(davetler(), 0);
  const s2seviye = [{ ad: 'Kral', seviye: 6, ulus: 1 }];
  s.beyin.parti.uyeler.get(BASKA)!.seviye = 1;
  (s.sosyal as Sosyal).cevrimici = () => s2seviye;
  s.ilerlet(11_000);
  assert.equal(davetler(), 1);
});

test('beyin: botlar arası partide fark açılınca yüksek seviyeli ayrılır; boştaki bot parti arama listesine yazılır', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.method(Math, 'random', () => 0.1);
  const s = kur(t, kralSosyal());
  const pano = () => s.giden.filter((g) => g.op === WIZ.PARTI_PANOSU && g.govde[1] === PANO.KAYDOL).length;
  s.ilerlet(20_000);
  assert.equal(pano(), 1);
  s.beyin.seviye = 20;
  s.isle(WIZ.PARTI, uye(BEN, 'Deneme', 20)); s.isle(WIZ.PARTI, uye(BASKA, 'BaskaBot', 14));
  s.beyin.parti.bitis = Date.now() + 600_000;
  s.ilerlet(500);
  assert.equal(s.beyin.parti.partide, false);
  assert.ok(s.giden.some((g) => g.op === WIZ.PARTI && g.govde[0] === PARTI.CIKAR));
});

test('beyin: kullanıcı yeniden bağlanınca (harita değişimi) davetini kesin kabul eder; dirilince yanına döner', { skip: !haritaVar && 'Moradon haritası yok' }, (t) => {
  t.mock.method(Math, 'random', () => 0.9); // %60 zarını aşar: normal davet reddedilirdi
  const s = kur(t, kralSosyal());
  const kralDaveti = new PaketYazici().u8(PARTI.DAVET_IZNI).u16(KULLANICI).yazi('Kral').baytlar();
  const cevaplar = () => s.giden.filter((g) => g.op === WIZ.PARTI && g.govde[0] === PARTI.DAVET_IZNI).map((g) => g.govde[1]);
  s.isle(WIZ.PARTI, kralDaveti); s.ilerlet(5000);
  assert.deepEqual(cevaplar(), [0]);
  s.isle(WIZ.PARTI, uye(BEN)); s.isle(WIZ.PARTI, uye(BASKA, 'BaskaBot')); s.isle(WIZ.PARTI, uye(KULLANICI, 'Kral'));
  s.isle(WIZ.PARTI, cikti(KULLANICI)); // kullanıcı çıktı (sayfa yeniden yükleniyor)
  assert.equal(s.beyin.parti.partide, false);
  assert.equal(s.beyin.partiyeUygun, false, 'dönüşünü bekler, başka partiye alınmaz');
  s.isle(WIZ.PARTI, kralDaveti); s.ilerlet(5000);
  assert.deepEqual(cevaplar(), [0, 1]);
  s.isle(WIZ.PARTI, uye(KULLANICI, 'Kral')); s.isle(WIZ.PARTI, uye(BEN));
  s.ilerlet(3000);
  s.isle(WIZ.ISINLA, new PaketYazici().u16(p10(s.bas.x)).u16(p10(s.bas.z)).baytlar());
  const once = komutlar(s.giden).filter(([tur]) => tur === 7).length;
  s.isle(WIZ.YENIDEN_DOGUS, new PaketYazici().u16(p10(s.bas.x)).u16(p10(s.bas.z)).u16(0).baytlar());
  s.ilerlet(3000);
  assert.deepEqual(komutlar(s.giden).filter(([tur]) => tur === 7).slice(once), [[7, '+keyanina Kral']]);
});
