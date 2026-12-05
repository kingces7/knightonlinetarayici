// Yeniden doğma taşları: sunucu haritasındaki nesne olayı tür 0 (OBJECT_BIND). Orijinal client: taşa sağ tık → uzaksa uyarı,
// yakınsa Yes/No kutusu → WIZ_OBJECT_EVENT; cevap u8 tür, u8 sonuç. Ölünce sunucu karakteri kaydedilen taşta doğurur.
import * as THREE from 'three';

/** Sunucu sınırı 10 m (MAX_OBJECT_RANGE), taşın sunucudaki noktasına göre ölçülür. */
export const TAS_MENZILI = 9;
// Orijinal iletiler (Texts_us 3901, 1002, 1003, 1001; sondaki boşluklar dosyadaki gibi)
export const TAS_SORUSU = 'Would you like to designate this place as your re-spawn point? ';
export const TAS_UZAK = 'The re-spawn point is too far away. ';

export interface DogusTasi { indeks: number; konum: THREE.Vector2; kutu: THREE.Box3 }
export interface NesneOlayi { indeks: number; tur: number; durum: number; npc: number; x: number; y: number; z: number }

/** Haritadaki taşlar. Tıklama kutusu, noktanın 12 m yakınındaki taş modeli parçalarının birleşimidir (Luferson 102'de model noktadan 8,5 m ötede);
 *  model yoksa noktanın çevresi. npc != 0 satırları görünen taş değildir. */
export function dogusTaslari(olaylar: NesneOlayi[], modelKutulari: THREE.Box3[]): DogusTasi[] {
  return olaylar.filter((n) => n.tur === 0 && n.durum === 1 && !n.npc).map((n) => {
    const kutu = new THREE.Box3();
    for (const b of modelKutulari) if (Math.hypot((b.min.x + b.max.x) / 2 - n.x, (b.min.z + b.max.z) / 2 + n.z) < 12) kutu.union(b);
    if (kutu.isEmpty()) kutu.setFromCenterAndSize(new THREE.Vector3(n.x, n.y + 2.5, -n.z), new THREE.Vector3(5, 5, 5));
    // Modeli sunucu noktasından 5 m'den uzak taşta (Luferson 102) menzil modele göre ölçülür: veritabanı satırı model konumuna taşınır (araclar/sunucu/dogus-tasi-102-*.sql), sunucu.json (.smd) eski noktada kalır
    const m = kutu.getCenter(new THREE.Vector3()), kayik = Math.hypot(m.x - n.x, m.z + n.z) > 5;
    return { indeks: n.indeks, konum: kayik ? new THREE.Vector2(m.x, -m.z) : new THREE.Vector2(n.x, n.z), kutu };
  });
}

/** Işının değdiği en yakın taş. */
export function tiklananTas(taslar: DogusTasi[], isin: THREE.Ray): DogusTasi | null {
  let enYakin: DogusTasi | null = null, uzaklik = Infinity;
  const nokta = new THREE.Vector3();
  for (const t of taslar) {
    if (!isin.intersectBox(t.kutu, nokta)) continue;
    const d = nokta.distanceTo(isin.origin);
    if (d < uzaklik) { enYakin = t; uzaklik = d; }
  }
  return enYakin;
}

/** Sunucunun WIZ_OBJECT_EVENT cevabı taşa aitse (tür 0) iletisi; kapı vb. ise null. */
export function tasCevabi(govde: Uint8Array): string | null {
  if (govde[0] !== 0) return null;
  return govde[1] === 1 ? 'Successfully designated a re-spawn point. ' : 'Failed designating re-spawn point. ';
}
