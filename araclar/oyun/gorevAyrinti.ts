// Görev sayfası için av hedefi ve ödül (ross):  npm run gorev-ayrinti  -> donusturulmus/web/oyun/gorev-ayrinti.json
// { "<görev no>": { hedefler: [{ grup, adlar, sidler, adet }], oduller: [{ no, ad, adet, simge? }], exp?, coin?, np?, degisken? } }
// Hedef: QUEST_MONSTER (sQuestNum = görev no = QUEST_HELPER.sEventDataIndex). Ödül: sunucunun Lua betiklerinde görevi "tamamlandı"
// (QUEST_HELPER.bEventStatus = 2; tekrarlanabilir görevlerde 4) olarak kaydeden EVENT bloğundaki çağrılar. (Okunan 72 takasın 72'si QUEST_HELPER.nExchangeIndex ile aynı çıktı.) Ödül sınıfa/ulusa/seçime göre değişiyorsa ya da
// güvenle okunamıyorsa yazılmaz, degisken: true konur.
import fs from 'node:fs';
import path from 'node:path';
import { sqlSorgu } from '../tarama/sql.ts';
import { CIKTI_DIZINI, DEPO_KOKU } from '../ortak/yollar.ts';

const LUA_DIZINI = path.join(DEPO_KOKU, 'oyun-dosyalari', 'derleme', 'calistir', 'Quests');
const OZEL = { coin: 900000000, exp: 900001000, np: 900002000, beceri: 900007000, np2: 900003000, av: 900005000 };

export interface Blok { kayitlar: number[]; takaslar: { no: number | null; secmeli: boolean }[]; verilen: [number, number][]; exp: number; coin: number; dallanan: boolean }

/** Lua betiğini üst düzey `if EVENT == N` bloklarına ayırıp her bloktaki kayıt ve ödül çağrılarını okur. */
export function bloklariOku(lua: string): Blok[] {
  const bloklar: string[][] = [];
  for (const ham of lua.split(/\r?\n/)) {
    const satir = ham.replace(/--.*$/, '');
    if (/^\s*(else)?if\s*\(?\s*EVENT\s*==\s*\d+/.test(satir)) bloklar.push([]);
    bloklar.at(-1)?.push(satir);
  }
  return bloklar.map((b) => {
    // ilk satırdaki "elseif" bloğun kendisidir, dallanma sayılmaz
    const m = b.join('\n'), govde = b.slice(1).join('\n');
    return {
      kayitlar: [...m.matchAll(/SaveEvent\s*\(\s*UID\s*,\s*(\d+)\s*\)/g)].map((x) => Number(x[1])),
      takaslar: [...m.matchAll(/RunQuestExchange\s*\(\s*UID\s*,\s*(\w+)\s*(?:,\s*(\w+))?/g)].map((x) => ({ no: /^\d+$/.test(x[1]) ? Number(x[1]) : null, secmeli: x[2] !== undefined })),
      verilen: [...m.matchAll(/GiveItem\s*\(\s*UID\s*,\s*(\d+)\s*(?:,\s*(\d+))?/g)].map((x) => [Number(x[1]), Number(x[2] ?? 1)] as [number, number]),
      exp: [...m.matchAll(/ExpChange\s*\(\s*UID\s*,\s*(\d+)\s*\)/g)].reduce((t, x) => t + Number(x[1]), 0),
      coin: [...m.matchAll(/(?:GoldGain|NoahGain)\s*\(\s*UID\s*,\s*(\d+)\s*\)/g)].reduce((t, x) => t + Number(x[1]), 0),
      dallanan: /\belse(if)?\b/.test(govde),
    };
  });
}

export interface Odul { esyalar: [number, number][]; exp: number; coin: number; np: number; degisken: boolean }

/** Bir tamamlama bloğunun verdiği ödül. takas: ITEM_EXCHANGE no → [eşya, adet][]; secmeliler: ek seçmeli ödülü olan takas numaraları. */
export function blokOdulu(b: Blok, takas: Map<number, { rastgele: number; verilen: [number, number][] }>, secmeliler: Set<number>): Odul {
  const o: Odul = { esyalar: [], exp: b.exp, coin: b.coin, np: 0, degisken: false };
  const cagri = b.takaslar.length + b.verilen.length;
  if (b.dallanan && cagri > 1) return { esyalar: [], exp: 0, coin: 0, np: 0, degisken: true }; // dala göre farklı ödül
  const ekle = (no: number, adet: number) => {
    if (!adet || no === OZEL.beceri || no === OZEL.av) return;
    if (no === OZEL.exp) o.exp += adet; else if (no === OZEL.coin) o.coin += adet; else if (no === OZEL.np || no === OZEL.np2) o.np += adet; else o.esyalar.push([no, adet]);
  };
  for (const t of b.takaslar) {
    const x = t.no === null ? undefined : takas.get(t.no);
    if (!x || x.rastgele === 20 || x.rastgele === 30) { o.degisken = true; continue; } // numara değişkenden ya da premium'a göre
    for (const [no, adet] of x.verilen) ekle(no, adet);
    if (t.secmeli && secmeliler.has(t.no!)) o.degisken = true; // buna ek olarak oyuncunun seçtiği ödül var
  }
  for (const [no, adet] of b.verilen) ekle(no, adet);
  return o;
}

function main(): void {
  const gorevler = new Map<number, { hedefler: { grup: number; adlar: string[]; sidler: number[]; adet: number }[]; oduller: Map<string, Odul> }>();
  const al = (no: number) => gorevler.get(no) ?? gorevler.set(no, { hedefler: [], oduller: new Map() }).get(no)!;

  const canavarAdi = new Map(sqlSorgu("SELECT sSid, ISNULL(strName, '') FROM K_MONSTER").map((r) => [Number(r[0]), r[1].trim()]));
  const sutun = [1, 2, 3, 4].flatMap((g) => [...'abcd'].map((h) => `sNum${g}${h}`).concat(`sCount${g}`)).join(', ');
  for (const r of sqlSorgu(`SELECT sQuestNum, ${sutun} FROM QUEST_MONSTER`)) {
    for (let g = 0; g < 4; g++) {
      const parca = r.slice(1 + g * 5, 6 + g * 5).map(Number), sidler = parca.slice(0, 4).filter((s) => s > 0), adet = parca[4];
      const adlar = [...new Set(sidler.map((s) => canavarAdi.get(s)).filter((a): a is string => !!a))];
      if (adet > 0 && adlar.length) al(Number(r[0])).hedefler.push({ grup: g + 1, adlar, sidler, adet }); // grup: sunucunun sayaç numarası (WIZ_QUEST), boş grup atlansa da kaymaz
    }
  }

  // tamamlandı (2) ya da tekrar alınabilir (4) durumundaki yardımcı satırları: satır no → görev no
  const tamam = new Map(sqlSorgu('SELECT nIndex, sEventDataIndex FROM QUEST_HELPER WHERE bEventStatus IN (2, 4) AND sEventDataIndex > 0').map((r) => [Number(r[0]), Number(r[1])]));
  const takas = new Map(sqlSorgu(`SELECT nIndex, bRandomFlag, ${[1, 2, 3, 4, 5].map((i) => `nExchangeItemNum${i}, nExchangeItemCount${i}`).join(', ')} FROM ITEM_EXCHANGE`)
    .map((r) => [Number(r[0]), { rastgele: Number(r[1]), verilen: [0, 1, 2, 3, 4].map((i) => [Number(r[2 + i * 2]), Number(r[3 + i * 2])] as [number, number]).filter(([no, n]) => no && n) }]));
  const secmeliler = new Set(sqlSorgu('SELECT nIndex FROM ITEM_EXCHANGE_EXP').map((r) => Number(r[0])));
  for (const dosya of fs.readdirSync(LUA_DIZINI).filter((f) => f.toLowerCase().endsWith('.lua'))) {
    for (const b of bloklariOku(fs.readFileSync(path.join(LUA_DIZINI, dosya), 'latin1'))) {
      const biten = [...new Set(b.kayitlar.map((k) => tamam.get(k)).filter((x): x is number => x !== undefined))];
      if (!biten.length || (!b.takaslar.length && !b.verilen.length && !b.exp && !b.coin)) continue;
      const odul = blokOdulu(b, takas, secmeliler);
      for (const g of biten) al(g).oduller.set(JSON.stringify(odul), odul);
    }
  }

  const tum = new Map((JSON.parse(fs.readFileSync(path.join(CIKTI_DIZINI, 'web', 'esya', 'tum.json'), 'utf8')) as { no: number; ad: string; simge: string }[]).map((e) => [e.no, e]));
  const dbAdi = new Map(sqlSorgu("SELECT Num, REPLACE(REPLACE(ISNULL(strName, ''), CHAR(13), ' '), CHAR(10), ' ') FROM ITEM WHERE Num IS NOT NULL").map((r) => [Number(r[0]), r[1].trim()]));
  const esya = (no: number, adet: number) => {
    const t = tum.get(no) ?? tum.get(no - (no % 1000)), arti = /\(\+\d+\)/.exec(dbAdi.get(no) ?? '')?.[0] ?? '';
    const ad = t ? t.ad + (t.ad.includes('(+') ? '' : arti) : dbAdi.get(no) || `Item ${no}`;
    return { no, ad, adet, ...(t?.simge ? { simge: `/esya/${t.simge}` } : {}) };
  };
  const cikti: Record<number, unknown> = {};
  let odullu = 0, degisken = 0;
  for (const [no, g] of [...gorevler].sort((a, b) => a[0] - b[0])) {
    const farkli = [...g.oduller.values()];
    const o = farkli.length === 1 ? farkli[0] : null; // birden çok farklı ödül = ulusa/sınıfa göre
    const belirsiz = farkli.length > 1 || !!o?.degisken;
    cikti[no] = { hedefler: g.hedefler, oduller: (o?.esyalar ?? []).map(([e, n]) => esya(e, n)), ...(o?.exp ? { exp: o.exp } : {}), ...(o?.coin ? { coin: o.coin } : {}), ...(o?.np ? { np: o.np } : {}), ...(belirsiz ? { degisken: true } : {}) };
    if (o && (o.esyalar.length || o.exp || o.coin || o.np)) odullu++;
    if (belirsiz) degisken++;
  }
  const hedef = path.join(CIKTI_DIZINI, 'web', 'oyun', 'gorev-ayrinti.json');
  fs.writeFileSync(hedef, JSON.stringify(cikti));
  console.log(`gorev-ayrinti.json: ${gorevler.size} görev; av hedefli ${[...gorevler.values()].filter((g) => g.hedefler.length).length}, ödülü okunan ${odullu}, değişken ${degisken}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) main();
