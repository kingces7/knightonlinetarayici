// Drop Editor "coinarttır": ini yazımı, geçmiş ve geri alma (geçici dosyalarda; veritabanına dokunmaz).
//   node --test oyun/coin-ayari.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ayar, coin, coinKaydet, coinSonraki, geriAl } from './ganimet-duzenle.ts';

test('coin: yalnız MONEY değişir, yedek alınır, geri alınır', () => {
  const klasor = fs.mkdtempSync(path.join(os.tmpdir(), 'coin-'));
  ayar.ini = path.join(klasor, 'GameServer.ini'); ayar.gecmis = path.join(klasor, 'gecmis.jsonl');
  const ini = '[BONUS]\r\nDROP=40\r\nEXP=0\r\nMONEY=200\r\nNP=0\r\n\r\n[CASTLE]\r\nNATION=1\r\n';
  fs.writeFileSync(ayar.ini, ini);

  assert.deepEqual(coin(), { money: 200, sonraki: { 5: 215, 10: 230 } });
  assert.equal(coinSonraki(0, 5), 5);
  assert.equal(coinSonraki(4900, 10), 5000);
  assert.throws(() => coinKaydet(7, 200), /5 ya da 10/);
  assert.throws(() => coinKaydet(5, 100), /yeniden|değişmiş/); // bayat sayfa: iki kez artırmaz

  const k = coinKaydet(10, 200)!;
  assert.equal(fs.readFileSync(ayar.ini, 'utf8'), ini.replace('MONEY=200', 'MONEY=230'));
  const yedek = fs.readdirSync(klasor).find((f) => f.startsWith('GameServer.ini.coin-'))!;
  assert.equal(fs.readFileSync(path.join(klasor, yedek), 'utf8'), ini);

  geriAl(k.no);
  assert.equal(fs.readFileSync(ayar.ini, 'utf8'), ini);
  assert.throws(() => geriAl(k.no), /yeniden değişmiş/);
  fs.rmSync(klasor, { recursive: true, force: true });
});
