// Yeniden başlatma sırası: sahte adımlarla (sunucuya, botlara, veritabanına dokunmaz).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guvenliYenidenBaslat, type Adimlar } from './yeniden-baslat.ts';

function sahte(o: { oyunda?: string[][]; bot?: string | null; kes?: boolean; sunucu?: boolean }) {
  const iz: string[] = [], oyunda = o.oyunda ?? [[]];
  let n = 0;
  const a: Adimlar = {
    oyundakiler: async () => oyunda[Math.min(n++, oyunda.length - 1)],
    botlar: async () => o.bot ?? null,
    botlariDurdur: async () => { iz.push('botDur'); },
    botlariAc: async (s) => { iz.push(`botAc ${s}`.trim()); },
    kes: async () => { iz.push('kes'); return o.kes ?? true; },
    sunucu: async () => { iz.push('sunucu'); return { tamam: o.sunucu ?? true, cikti: 'x' }; },
    bekle: async () => {},
  };
  return { a, iz };
}

test('botlar durur, oyuncular düşer, liste boşalınca sunucu başlar, botlar aynı seçenekle geri gelir', async () => {
  const { a, iz } = sahte({ oyunda: [['Ali', 'Veli'], ['Ali'], []], bot: '--adet 10' });
  const r = await guvenliYenidenBaslat(a);
  assert.deepEqual(iz, ['botDur', 'kes', 'sunucu', 'botAc --adet 10']);
  assert.deepEqual([r.tamam, r.engel], [true, []]);
});

test('oyunda kimse yok, bot çalışmıyor: yalnız sunucu', async () => {
  const { a, iz } = sahte({});
  assert.equal((await guvenliYenidenBaslat(a)).tamam, true);
  assert.deepEqual(iz, ['sunucu']);
});

test('karakter listeden çıkmazsa sunucu kapatılmaz (botlar geri açılır); zorla ile kapatılır', async () => {
  const ilk = sahte({ oyunda: [['Ali']], kes: false, bot: '' });
  const r = await guvenliYenidenBaslat(ilk.a);
  assert.deepEqual(ilk.iz, ['botDur', 'kes', 'botAc']);
  assert.deepEqual([r.tamam, r.engel], [false, ['Ali']]);
  assert.match(r.kayit.join('\n'), /Köprü oyuncuları düşüremedi/);
  const zorla = sahte({ oyunda: [['Ali']] });
  assert.equal((await guvenliYenidenBaslat(zorla.a, true)).tamam, true);
  assert.deepEqual(zorla.iz, ['kes', 'sunucu']);
});

test('sunucu açılmazsa botlar başlatılmaz', async () => {
  const { a, iz } = sahte({ bot: '', sunucu: false });
  assert.equal((await guvenliYenidenBaslat(a)).tamam, false);
  assert.deepEqual(iz, ['botDur', 'sunucu']);
});
