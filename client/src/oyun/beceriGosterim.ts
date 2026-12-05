// Skill'in GÖRÜNÜŞÜ (animasyon seçimi, kombo, hazırlık/vuruş/uçan efekt): oyun (main.ts) ve Skill Editor önizlemesi (skill/onizleme.ts) aynı kodu kullanır.
import * as THREE from 'three';
import type { EfektYoneticisi } from '../dunya/efekt.ts';
import { beceriAnimFazi } from '../../../kopru/protokol/digerSavas.ts';

/** Skill'in efekt numaraları (fx.tbl) ve bağlandığı eklemler. */
export interface EfektNolari { kendi: number | null; hedef: number | null; ucan: number | null; kendi2: number | null; parcaKendi: number; parcaHedef: number; /** iksir/parşömen: karakter hareketi yok (tablo iSelfAnimID1 < 0) */ aksiyonsuz?: boolean; /** aynı anda atılan ok (yelpaze) */ okSayisi?: number }
export type KemikliModel = { kemikBul(i: number): THREE.Object3D | null };
export type EfektSahibi = { grup: THREE.Object3D; model: KemikliModel | null };
/** `sn` saniye sonra çalıştırır; çağıran isterse zamanlayıcıyı tutup iptal eder. */
export type Sonra = (is: () => void, sn: number) => void;
const zamanla: Sonra = (is, sn) => void setTimeout(is, sn * 1000);

/** Sprint (tüm sınıf ve terfi sayfalarında xx2002, hız buff'ı): altın toplanma efekti yok, yalnız rüzgâr izi (kullanıcı kararı). */
export const sprintMi = (no: number, v: { tip4?: { turu: number } } | undefined): boolean => no % 1000 === 2 && v?.tip4?.turu === 6;

const SILAH_AILESI_ANIM: Record<number, number> = { 11: 116, 21: 128, 31: 112, 41: 120, 51: 126, 22: 134, 32: 132, 42: 122, 52: 124 }; // silah türü (tip) → ailenin A animasyonu
/** Warrior 1. ağacında (x055 terfi, x065 usta) tablodan farklı vuruş animasyonları (kullanıcı kararı). 'aile' = eldeki silahın ailesinin B animasyonu. */
const WARRIOR_ANIM: Record<number, number | 'aile'> = {
  505: 113, // Hoodwink: Ruin'in vuruşu (skill_axe01_B), silahtan bağımsız
  520: 'aile', // Leg cutting
  525: 129, // Carving: Thrust'ın vuruşu
  557: 'aile', 560: 'aile', 570: 'aile', // Sword aura, Sword dancing, Howling Sword
};
/**
 * Skill animasyonu. Oyuncu iskeletinde yakın dövüş skill animasyonları silah ailesine göre ayrılır (112–135: axe, dagger, dual, blunt, polearm, spear, sword, twoH_axe, twoH_sword; çift numara A, tek numara B).
 * `tabloAnim` tablodaki anim ya da vuruş animasyonu olabilir: WARRIOR_ANIM'daki skill'de ikisinin de yerine geçer, diğerlerinde aynen döner.
 */
export function beceriAnimSec(no: number, tabloAnim: number | undefined, silahTip: number): number | undefined {
  const kural = [1055, 1065, 2055, 2065].includes(Math.floor(no / 100)) ? WARRIOR_ANIM[no % 1000] : undefined;
  if (kural === undefined) return tabloAnim;
  if (kural !== 'aile') return kural;
  const aile = SILAH_AILESI_ANIM[silahTip];
  return aile !== undefined ? aile + 1 : 131; // silah tanınmazsa 131 (sword02_B)
}

/** Çok vuruşlu skill'de orijinaldeki gibi iAct[0..2] art arda oynar; kombo yoksa yalnız `animNo`. Toplam süreyi (sn) döndürür. */
export function komboOynat(animNo: number | undefined, kombo: number[] | undefined, oynat: (an: number | undefined) => number | undefined, sureAl: (an: number) => number | undefined, sonra: Sonra): number {
  if (!kombo || kombo.length < 2) return oynat(animNo) || 0.8;
  let toplam = oynat(kombo[0]) || 0.8;
  for (let i = 1; i < kombo.length; i++) {
    const an = kombo[i];
    sonra(() => void oynat(an), toplam);
    toplam += sureAl(an) || 0.8;
  }
  return toplam;
}

/** Orijinal eklem kuralı (CN3FXBundleGame): −1 ayak; ≥ 0 o eklem; modelde yoksa gövde (0). */
export const eklemNoktasi = (v: { model: KemikliModel | null }, parca: number): THREE.Object3D | null => (parca < 0 ? null : v.model?.kemikBul(parca) ?? v.model?.kemikBul(0) ?? null);

/**
 * Hazırlık efekti (iSelfFX1): hazırlık boyunca eklemde oynar, hazırlık bitince söner, bozulunca durdurulur (orijinal MsgSend_MagicProcess TriggerBundle → SuccessCast/FailCast Stop).
 * iSelfPart1 iki eklem taşıyabilir (7012 = 12 ve 7: iki el).
 */
export function hazirlikEfekti(efektler: EfektYoneticisi, e: EfektNolari, v: EfektSahibi, sn: number): void {
  if (!e.kendi) return;
  const ikinci = Math.trunc(Math.abs(e.parcaKendi) / 1000);
  for (const p of ikinci ? [e.parcaKendi % 1000, ikinci] : [e.parcaKendi % 1000]) void efektler.oynat(e.kendi, v.grup, { sure: sn, azamiSure: sn, nokta: eklemNoktasi(v, p), zeminKokte: true });
}
/** İkinci kendi efekti (iSelfFX2, yalnız bazı ok skill'leri; tabloda eklemi hep 0): ok bırakılırken. */
export function birakmaEfekti(efektler: EfektYoneticisi, e: EfektNolari, v: EfektSahibi): void {
  if (e.kendi2) void efektler.oynat(e.kendi2, v.grup, { nokta: eklemNoktasi(v, 0), zeminKokte: true });
}

/** Merminin hedefe varma süresi (sn). */
export const ucusSuresi = (mesafe: number): number => Math.max(0.25, Math.min(0.7, mesafe / 28));
/** Çoklu ok açıları (radyan): ortadaki hedefe, diğerleri 15°'lik adımlarla iki yana (orijinal MagicSkillMng::FlyingType2). */
export const okAcilari = (adet: number): number[] => [0, ...Array.from({ length: (adet - 1) >> 1 }, (_, i) => [-(i + 1), i + 1]).flat().map((k) => (k * Math.PI) / 12)];

/** Uçan efektler (kaynaktan hedefe giden küre): kaynak noktası, varış noktası, geçen süre. */
export class UcanEfektler {
  private liste: { nesne: THREE.Object3D; bas: THREE.Vector3; bit: THREE.Vector3; t: number; sure: number }[] = [];
  private sahne: THREE.Scene;
  private efektler: EfektYoneticisi;
  constructor(sahne: THREE.Scene, efektler: EfektYoneticisi) { this.sahne = sahne; this.efektler = efektler; }
  /** Merminin hedefe varma süresini (sn) döndürür, uçan efekt yoksa 0. */
  oynat(efektNo: number | null, kaynak: THREE.Object3D | null, hedef: THREE.Object3D | null, adet = 1): number {
    if (!efektNo || !kaynak || !hedef) return 0;
    const bas = kaynak.position.clone().add(new THREE.Vector3(0, 1.3, 0)), bit = hedef.position.clone().add(new THREE.Vector3(0, 1.0, 0));
    const sure = ucusSuresi(bas.distanceTo(bit));
    for (const aci of okAcilari(adet)) {
      const nesne = new THREE.Object3D(), yanBit = bit.clone().sub(bas).applyAxisAngle(new THREE.Vector3(0, 1, 0), aci).add(bas);
      // Efektin +Z'si (okun ucu) uçuş yönüne dönsün; shortcut: yalnız yatay dönüş, yüksek farklı hedeflerde eğim gerekirse eklenir.
      nesne.position.copy(bas); nesne.rotation.y = Math.atan2(yanBit.x - bas.x, yanBit.z - bas.z) + Math.PI; this.sahne.add(nesne); void this.efektler.oynat(efektNo, nesne, { sure: 0.7 });
      this.liste.push({ nesne, bas, bit: yanBit, t: 0, sure });
    }
    return sure;
  }
  guncelle(dt: number): void {
    for (let i = this.liste.length - 1; i >= 0; i--) { const u = this.liste[i]; u.t += dt; u.nesne.position.lerpVectors(u.bas, u.bit, Math.min(1, u.t / u.sure)); if (u.t > u.sure + 0.6) { this.sahne.remove(u.nesne); this.liste.splice(i, 1); } }
  }
  temizle(): void { for (const u of this.liste) this.sahne.remove(u.nesne); this.liste = []; }
}

/** Skill'i oynatan: oyunda başka bir oyuncu (DigerOyuncu), önizlemede seçili model. */
export interface Oynatan {
  grup: THREE.Object3D;
  model: (KemikliModel & { numaraOynat(no: number): number; numaraSure(no: number): number }) | null;
  olu: boolean;
  arbalet?: boolean;
  beceriAnimOynat(animNo: number | undefined, yay?: boolean): number;
  hazirlikKilidi(sn: number): void;
}
export interface BeceriGorunumu {
  tip: number; /** CastTime, 0,1 sn */ hazirlik: number; animNo: number | undefined; /** tablodaki animasyon (kombo yalnız bununla) */ tabloAnim: number | undefined;
  vurusAnim: number | undefined; kombo: number[] | undefined; parsomen: boolean; efekt: EfektNolari;
}

/**
 * Skill'in bir fazı (sunucu: 1 hazırlık, 2 uçuş, 3 etki) dışarıdan görünüşüyle: animasyon, hazırlık/bırakma/uçan efekt. Hedefteki efekt ayrı (etkiEfektleri).
 * Süreli ya da okçuluk skill'inde animasyon hazırlıkta, anlık skill'de etkide oynar.
 */
export function fazOynat(faz: 'hazirlik' | 'ucus' | 'etki', g: BeceriGorunumu, o: Oynatan, efektler: EfektYoneticisi, ucanOynat: () => void, sonra: Sonra = zamanla): void {
  const animFazi = beceriAnimFazi(g.tip !== 2 && g.vurusAnim ? 1 : g.tip, g.hazirlik);
  const zincir = (animNo: number, zorla = false) => komboOynat(animNo, zorla || animNo === g.tabloAnim ? g.kombo : undefined,
    (an) => o.beceriAnimOynat(an), (an) => o.model?.numaraSure(an), (is, sn) => sonra(() => { if (!o.olu) is(); }, sn));
  if (faz === 'hazirlik') {
    if (animFazi !== 'hazirlik') return;
    // arbalet: orijinal ANI_SHOOT_QUARREL_A/B (28/29), yay 26/27
    if (g.tip === 2) o.beceriAnimOynat(o.arbalet ? 28 : g.animNo ?? 26, true); else if (g.parsomen) o.model?.numaraOynat(g.animNo ?? 0); else o.beceriAnimOynat(g.animNo);
    if (g.tip !== 2) o.hazirlikKilidi(g.hazirlik * 0.1);
    hazirlikEfekti(efektler, g.efekt, o, g.tip === 2 ? 1.05 : g.hazirlik * 0.1);
  } else if (faz === 'ucus') {
    ucanOynat();
    if (g.tip === 2) { o.beceriAnimOynat(o.arbalet ? 29 : 27); birakmaEfekti(efektler, g.efekt, o); } // okçuluk: bırakma animasyonu
    if (g.tip === 1 && g.vurusAnim) zincir(g.vurusAnim, true);
  } else if (animFazi === 'etki' && g.animNo) zincir(g.animNo);
}

/** ETKİ anı: hedefteki efekt (atanın kendi efekti yalnız hareketsiz iksir/parşömende; orijinal anlık skill'de iSelfFX1 oynatmaz, hazırlıklıda hazırlıkta oynar). `vurusAni`: yakın dövüşte animasyonun vuruş karesi (sn). */
export function etkiEfektleri(efektler: EfektYoneticisi, e: EfektNolari, v: { tip: number; hazirlik?: number; tip4?: object } | undefined,
  kaynak: THREE.Object3D | null, hedefGrup: THREE.Object3D | null, hedefModel: KemikliModel | null | undefined, vurusAni: () => number, sonra: Sonra = zamanla): void {
  const hazirlikli = !!v && (v.tip === 2 || (v.hazirlik ?? 0) > 0);
  if (e.kendi && e.aksiyonsuz && kaynak && !hazirlikli) void efektler.oynat(e.kendi, kaynak, { sure: v?.tip4 ? 1.2 : 0.6 });
  const hedef = e.hedef;
  const kivilcim = hedef === 10002 && hedefGrup === kaynak; // tablodaki vuruş kıvılcımı, kendine uygulanan buff/iyileştirmede anlamsız: oynatılmaz
  if (!hedef || !hedefGrup || kivilcim) return;
  // Orijinal (PlayerBase::ProcessAttack, NeedStrike): yakın dövüş skill'inde vuruş efekti hedefte animasyonun vuruş karesinde çıkar, skill'in başlangıcında değil.
  const gecikme = v?.tip === 1 ? vurusAni() : 0;
  // orijinal iTargetPart: vurulanın eklemi; kendine uygulanan skill'de eklem yoksa (255) ayak
  const p = e.parcaHedef, nokta = !hedefModel || p < 0 ? null : hedefGrup === kaynak ? hedefModel.kemikBul(p) ?? null : eklemNoktasi({ model: hedefModel }, p);
  const oynat = () => { if (hedefGrup.parent) void efektler.oynat(hedef, hedefGrup, { ...(v?.tip4 ? { sure: 1.2 } : { sure: 0.15, azamiSure: 0.25 }), nokta, zeminKokte: true }); };
  if (gecikme > 0.02) sonra(oynat, gecikme); else oynat();
}
