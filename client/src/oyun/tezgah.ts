// Pazarı açık oyuncunun önündeki tezgâh: orijinal model (araclar `npm run tezgah`).
// KnightOnline.exe 0x599584: karakterin baktığı yöne 0,8 × yarıçap ileride, karakterle aynı yöne dönük.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { PazarTabelasi } from './varliklar';

export interface TezgahSahibi { grup: THREE.Group; model?: unknown; pazarTabela?: PazarTabelasi | null }

const modeller = new Map<string, Promise<THREE.Object3D | null>>();
const modelAl = (tur: string): Promise<THREE.Object3D | null> => {
  let m = modeller.get(tur);
  if (!m) {
    m = new GLTFLoader().loadAsync(`/esya/tezgah-${tur}.glb`).then((g) => g.scene, (e) => { console.warn('Pazar tezgâhı yüklenemedi', tur, e); return null; });
    modeller.set(tur, m);
  }
  return m;
};

/** Orijinal CN3Chr::FindMinMax: eklem kutusunun yarı köşegeni (0,5 m'den dar kenar 0,5 genişletilir). */
function yaricap(grup: THREE.Object3D): number {
  grup.updateWorldMatrix(true, true);
  const kutu = new THREE.Box3(), p = new THREE.Vector3();
  grup.traverse((o) => { if ((o as THREE.Bone).isBone) kutu.expandByPoint(grup.worldToLocal(o.getWorldPosition(p))); });
  const [x, y, z] = kutu.getSize(p).toArray().map((d) => (d < 0.5 ? d + 0.5 : d));
  return Math.hypot(x!, y!, z!) / 2;
}

const kurulu = new WeakMap<THREE.Group, { tur: string; nesne?: THREE.Object3D }>();

/** Her karede çağrılır: tabelaya göre tezgâhı koyar, değiştirir ya da kaldırır. */
export function tezgahGuncelle(v: TezgahSahibi): void {
  const t = v.pazarTabela;
  const tur = t && v.model ? (t.premium ? 'premium' : t.alis ? 'alis' : 'satis') : null;
  const eski = kurulu.get(v.grup);
  if ((eski?.tur ?? null) === tur) return;
  if (eski) { if (eski.nesne) v.grup.remove(eski.nesne); kurulu.delete(v.grup); }
  if (!tur) return;
  const kayit: { tur: string; nesne?: THREE.Object3D } = { tur };
  kurulu.set(v.grup, kayit);
  const uzaklik = 0.8 * yaricap(v.grup);
  void modelAl(tur).then((m) => {
    if (!m || kurulu.get(v.grup) !== kayit) return; // yüklenirken pazar kapandı
    kayit.nesne = m.clone();
    kayit.nesne.name = 'pazarTezgahi';
    kayit.nesne.position.z = -uzaklik; // karakterin ileri yönü grup içinde -z
    v.grup.add(kayit.nesne);
  });
}
