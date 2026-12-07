// Canavar döngüsü raporu (yalnız okur): erişilebilir haritalarda seviye bandı başına canavar sayısı, doğuş süresi ve taşıdığı kişi sayısı.
// Çalıştır (araclar klasöründe): node tarama/canavar-dongu.ts
import assert from 'node:assert/strict';
import { sqlSorgu } from './sql.ts';

/** Kişi başı öldürme/dk: 50 botluk gerçek koşuda ölçülen (2026-11-28/29, 2,3); canavarların en çok yarısı aynı anda ölü olsun. */
const TALEP = 2.3, DOLULUK = 0.5, OLDURME_SN = 4;
export const kisi = (adet: number, dogus: number) => (adet * 60 / (dogus + OLDURME_SN)) * DOLULUK / TALEP;
assert.ok(Math.abs(kisi(23, 26) - 10) < 0.01);

/** Girişi doğrulanan haritalar: [bölge, ad, en düşük oyuncu seviyesi]. Abyss/Bifrost/Krowaz girişi doğrulanmadığı için sayılmaz. */
const HARITA: [number, string, number][] = [[21, 'Moradon', 1], [1, 'Luferson (Karus)', 20], [2, 'El Morad Castle', 20], [71, 'Colony Zone (PvP)', 35], [11, 'Eslant', 60]];
const satirlar = sqlSorgu(`SELECT p.ZoneID, p.NpcID, m.sLevel, p.RegTime, p.NumNPC FROM K_NPCPOS1098 p JOIN K_MONSTER m ON m.sSid = p.NpcID
  WHERE p.ActType < 100 AND p.NumNPC > 0 AND m.iExp > 0 AND NOT (p.RegenType = 2) AND p.ZoneID IN (${HARITA.map((h) => h[0]).join(',')})`)
  .map(([z, sid, sev, reg, n]) => ({ z: +z, sid: +sid, sev: +sev, reg: +reg, n: +n }));

console.log('Harita | canavar | seviye | doğuş (sn) | türü 5\'ten az');
for (const [z, ad] of HARITA) {
  const l = satirlar.filter((s) => s.z === z), tur = new Map<number, number>();
  for (const s of l) tur.set(s.sid, (tur.get(s.sid) ?? 0) + s.n);
  const reg = l.map((s) => s.reg);
  console.log(`${ad} | ${l.reduce((a, s) => a + s.n, 0)} | ${Math.min(...l.map((s) => s.sev))}-${Math.max(...l.map((s) => s.sev))} | ${Math.min(...reg)}-${Math.max(...reg)} | ${[...tur].filter(([, n]) => n < 5).map(([sid, n]) => `${sid}×${n}`).join(' ') || '-'}`);
}

// Oyuncu seviye bandı: kendi seviyesinin 5 altından 3 üstüne kadar olan canavarlar "uygun" sayılır (band ortasına göre).
console.log('\nOyuncu seviyesi | uygun canavar (harita: adet@ort. doğuş) | toplam | rahat taşır (kişi)');
for (let alt = 1; alt <= 80; alt += alt === 1 ? 4 : 5) {
  const ust = alt === 1 ? 4 : Math.min(alt + 4, 80), orta = Math.round((alt + ust) / 2);
  const [dusuk, yuksek] = alt === 1 ? [1, 4] : [orta - 5, orta + 3];
  const parca: string[] = []; let toplam = 0, k = 0;
  for (const [z, ad, enAz] of HARITA) {
    if (enAz > alt) continue;
    const l = satirlar.filter((s) => s.z === z && s.sev >= dusuk && s.sev <= yuksek); if (!l.length) continue;
    const n = l.reduce((a, s) => a + s.n, 0), reg = l.reduce((a, s) => a + s.reg * s.n, 0) / n;
    parca.push(`${ad.split(' ')[0]} ${n}@${reg.toFixed(0)}`); toplam += n; k += l.reduce((a, s) => a + kisi(s.n, s.reg), 0);
  }
  console.log(`${alt}-${ust} (canavar ${dusuk}-${yuksek}) | ${parca.join(', ') || 'YOK'} | ${toplam} | ${k.toFixed(0)}`);
}
