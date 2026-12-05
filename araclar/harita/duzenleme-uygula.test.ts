// duzenleme-uygula.ts'in iki özel kuralı, gerçek veritabanında (--sina / --dene: hiçbir şey kalıcı yazılmaz; SQL Server ve dönüştürülmüş haritalar gerekir):
//  - "bolge" alanı olmayan, birden çok bölgenin kullandığı haritada npc.json'un bölgesi seçilir (karus2004 → 1)
//  - bölgede hiç örneği ve aynı türü olmayan NPC (Moradon'a "Guard" 571) yerinde duran bir NPC satırından kopyalanır
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { canavarTabani, npcTabani } from '../../client/src/duzenleyici/duzenlemeDenetle.ts';
import { KOK } from '../../botlar/ortak.ts';

function calistir(harita: string, mod: string, npc: object[], canavar: object[]): string {
  const web = (ad: string) => JSON.parse(fs.readFileSync(path.join(KOK, 'donusturulmus', 'web', 'harita', harita, ad), 'utf8').replace(/^﻿/, ''));
  const dosya = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ke-duzenleme-')), `${harita}.json`);
  fs.writeFileSync(dosya, JSON.stringify({ surum: 1, harita, nesneler: { degisti: [], silindi: [], eklendi: [] }, npc, canavar, npcTaban: npcTabani(web('npc.json').npc), canavarTaban: canavarTabani(web('canavar.json').yerlesim) }));
  const r = spawnSync(process.execPath, [path.join(KOK, 'araclar', 'harita', 'duzenleme-uygula.ts'), harita, mod, '--dosya', dosya], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

test('bolge alanı yoksa npc.json bölgesi kullanılır', () => {
  assert.match(calistir('karus2004', '--dene', [], [{ islem: 'ekle', sid: 501, x: 569, z: 1454, alan: 10, adet: 1, dogus: 30 }]), /bölge 1 \(/);
});

test('Moradon\'a yeni muhafız eklenebilir (yerinde duran NPC satırından)', () => {
  const cikti = calistir('14th_oldmoradon', '--sina', [{ islem: 'ekle', sid: 571, x: 301, z: 349, yon: 0 }], []);
  assert.match(cikti, /sid 571, ActType 100, RegenType 0/);
  assert.match(cikti, /veritabanı DEĞİŞMEDİ/);
});

test('canavar yönü eklemede ve değiştirmede veritabanına yazılır', () => {
  const k = (JSON.parse(fs.readFileSync(path.join(KOK, 'donusturulmus', 'web', 'harita', '14th_oldmoradon', 'canavar.json'), 'utf8').replace(/^﻿/, '')).yerlesim as Record<string, number>[]).findIndex((b) => b.alan > 0);
  const b = JSON.parse(fs.readFileSync(path.join(KOK, 'donusturulmus', 'web', 'harita', '14th_oldmoradon', 'canavar.json'), 'utf8').replace(/^﻿/, '')).yerlesim[k];
  const eski = { sid: b.sid, x: b.x, z: b.z, alan: b.alan, adet: b.adet, dogus: b.dogus };
  const cikti = calistir('14th_oldmoradon', '--sina', [], [{ islem: 'degistir', kayit: k, eski, ...eski, yon: 300 }, { islem: 'ekle', ...eski, x: eski.x + 3, yon: 270 }]);
  assert.match(cikti, /#1 satır ID .*yön 300,/);
  assert.match(cikti, /#2 satır ID .*yön 270,/);
  assert.match(cikti, /veritabanı DEĞİŞMEDİ/);
});
