import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bolgeAdiGuncelle } from '../../client/src/oyun/kapiAdlari.ts';

test('Ronark Land oyunda Colony Zone görünür, Ronark Land Base aynen kalır', () => {
  assert.equal(bolgeAdiGuncelle("Go to Ronark Land. Ronarkland's war, Ronark Land Base, Ronarkland Base, Ronark Knight"),
    "Go to Colony Zone. Colony Zone's war, Ronark Land Base, Ronarkland Base, Ronark Knight");
});
