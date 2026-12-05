// node --test client/scripts/uyariRengi.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { uyariRengi } from '../src/arayuz/uyariRengi.ts';

test('uyarılar orijinal renkte, olağan iletiler uyarı sayılmaz', () => {
  const kirmizi = ['You cannot carry any more.', 'Not enough coins.', 'Takas sırasında envanter açılamaz.', 'Bağırmak için MP yetmiyor (10 MP gerekiyor).'];
  for (const m of kirmizi) assert.equal(uyariRengi(m), '#ff3b3b', m);
  assert.equal(uyariRengi('You are too far away from the NPC.'), '#ff8080');
  assert.equal(uyariRengi('You do not have enough money for the repair.'), '#ff00ff');
  for (const m of ['item upgrade succeeded', 'You received 120 noah.', 'Bifrost etkinliği başlıyor (henüz katılınamıyor).']) assert.equal(uyariRengi(m), null, m);
});
