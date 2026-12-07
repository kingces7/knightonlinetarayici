// Canlı dünya (Aşama 5): sunucudan gelen NPC/canavar ve diğer oyuncu paketlerini sahneye yansıtır.
//   Canavarlar : 0x1D NPC listesi (bölgeye girince/oyun başlarken), 0x0A giriş/çıkış/yeniden doğuş, 0x0B hareket.
//   Oyuncular  : 0x16 oyuncu listesi, 0x07 giriş/çıkış, 0x06 hareket.
// Şimdilik yalnızca CANAVARLAR sunucudan gelir (tür 1); sabit dost NPC'ler (tür 2) yerel npc.json'dan görünmeye devam eder (aynı veritabanından, hareket etmezler).
// Sunucu canavarında hasar/ölüm henüz sunucuya bağlı değil (saldırı paketleri sonraki adım).
import * as THREE from 'three';
import { Canavar, DigerOyuncu, type Npc, type Oyuncu, YON_OFSET } from './varliklar';
import { YAY_TURLERI, bolgeVergisiAyarla, canavarTuruSid, esyaKaynagi, esyaTablo, irkModeli, premiumDurumu } from './veri';
import type { Hud } from '../arayuz/hud';
import type { Paket } from '../ag/sunucu';
import {
  GIRIS_CIKIS, gorunumDegisti, kullaniciGirisCikis, kullaniciHareketi, kullaniciListesi, npcGirisCikis, npcHareket, npcListesi, npcBolgesi, kullaniciBolgesi, kimlikIstegi,
  type KullaniciBilgisi, type NpcBilgisi,
} from '../../../kopru/protokol/paketler.ts';
import { WIZ } from '../../../kopru/protokol/opcode.ts';
import { orsDuyurusu, orsPaketi, type OrsPaketi } from '../../../kopru/protokol/yukseltme.ts';
import { donusPaketi } from '../../../kopru/protokol/hareket.ts';
import { partiCanYazisi, partiPaketi, type PartiPaketi } from '../../../kopru/protokol/parti.ts';
import { duyguAnimNo } from '../../../kopru/protokol/komut.ts';
import { takasPaketi, type TakasPaketi } from '../../../kopru/protokol/takas.ts';
import { beceriEfektiPaketi, beceriPaketi, bitenBuffTuru, manaDegisti, spSinifi, type BeceriPaketi } from '../../../kopru/protokol/beceri.ts';
import { bankaCevabi, type BankaCevabi } from '../../../kopru/protokol/banka.ts';
import { DURUM, STAT_ANAHTARLARI, durumPaketi, gorusYaricapi, statCevabi } from '../../../kopru/protokol/karakter.ts';
import { magazaCevabi, type MagazaCevabi } from '../../../kopru/protokol/magaza.ts';
import { ozelHedefCevabi, sohbetPaketi, type SohbetPaketi } from '../../../kopru/protokol/sohbet.ts';
import { isinlanmaPaketi, warpKonumu, type IsinlanmaPaketi } from '../../../kopru/protokol/isinlanma.ts';
import { saldiriYorumu } from '../../../kopru/protokol/digerSavas.ts';
import { skillPuaniReddi } from '../../../kopru/protokol/skillPuani.ts';
import { altinDegisti, sinifDegisti, ulusPuaniDegisti } from '../../../kopru/protokol/sinif.ts';
import { oldurmeBildirimi, type OldurmeBildirimi } from '../../../kopru/protokol/oldurme.ts';
import { gorevPaketi, type GorevPaketi } from '../../../kopru/protokol/gorev.ts';
import { dostPaketi, type DostPaketi } from '../../../kopru/protokol/dost.ts';
import { mektupPaketi, type MektupPaketi } from '../../../kopru/protokol/mektup.ts';
import { pazarPaketi, pazarYenilenecekler, type PazarPaketi } from '../../../kopru/protokol/pazar.ts';
import { pusPaketi } from '../../../kopru/protokol/pus.ts';
import { degisimPaketi, type DegisimPaketi } from '../../../kopru/protokol/degisim.ts';
import { panoListesi, type PanoListesi } from '../../../kopru/protokol/partiPanosu.ts';
import { KLAN_LIDER, klanKurmaPaketi, klanPaketi, pelerinCevabi, yetkiDegisti, type KlanKurmaPaketi, type KlanPaketi } from '../../../kopru/protokol/klan.ts';
import { KRAL_PELERINLERI, klansizPelerin } from '../dunya/pelerinDoku.ts';
import { bolgePaketi, bolgeUyarisi, duyuruPaketi, etkinlikPaketi, type BolgePaketi, type DuyuruPaketi } from '../../../kopru/protokol/duyuru.ts';
import { secimMesaji, type SecimMesaji } from '../../../kopru/protokol/diyalog.ts';
import { dayanimDegisti, esyaTamirCevabi, esyaAdediDegisti, esyaSilmeCevabi, esyaTasimaCevabi, premiumPaketi, type TasimaCevabi } from '../../../kopru/protokol/envanter.ts';
import { almaCevabi, kutuIcerigi, type AlmaCevabi, type KutuIcerigi } from '../../../kopru/protokol/ganimet.ts';
import {
  SALDIRI_SONUCU, esyaDustu, canDegisti, deneyimDegisti, hedefCan, olum, saldiriSonucu, seviyeDegisti, yenidenDogusCevabi, agirlikDegisti,
} from '../../../kopru/protokol/savas.ts';

/** Savaş olaylarında ana döngünün yapacağı yan işler (ses, ayağa kalkma, arayüz yenileme). */
export interface SavasKancalari {
  /** Sunucuya paket yollar (bölge listesindeki bilmediğimiz NPC/oyuncuların ayrıntısını istemek için). */
  gonder?: (opcode: number, govde: Uint8Array) => void;
  canavarSaldirdi?: (c: Canavar) => void;
  canavarVuruldu?: (c: Canavar, hasar: number) => void;
  /** Sunucudaki dost NPC'nin ekrandaki (yerel npc.json) eşi. */
  dostGoruntu?: (n: NpcBilgisi) => Npc | undefined;
  /** Kendi canımız değişti (düştüyse `hasar` > 0). */
  oyuncuVuruldu?: (hasar: number) => void;
  seviyeAtlandi?: () => void;
  /** Bir oyuncu (biz ya da başkası) seviye atladı: orijinal yalnız efekt oynatır. */
  seviyeEfekti?: (v: { ulus: number; grup: THREE.Object3D }) => void;
  yenidenDogdu?: (x: number, z: number) => void;
  /** Sunucu bizi aynı bölgede ışınladı (WIZ_WARP). */
  isinlandi?: (x: number, z: number) => void;
  takas?: (p: TakasPaketi) => void;
  /** Sunucudan parti paketi geldi (davet, hata…). */
  parti?: (p: PartiPaketi) => void;
  /** Sunucudan skill paketi geldi (bölgedeki biri skill kullandı ya da reddedildi). */
  beceri?: (p: BeceriPaketi) => void;
  /** WIZ_EFFECT: oyuncunun üstünde skill efekti (Boldness). */
  beceriEfekti?: (id: number, no: number) => void;
  /** Sunucu bizdeki bu türden süreli etkiyi kaldırdı (süresi doldu ya da temizlendi). */
  buffBitti?: (tur: number) => void;
  /** Canavar ganimet bıraktı: torba no ve (biliniyorsa) canavarın yeri. */
  ganimetDustu?: (torbaNo: number, konum: { x: number; z: number; yaricap: number } | null, canavar: Canavar | null, zarli: boolean) => void;
  /** Kutu içeriği (0x24) ve alma cevabı (0x26) geldi. */
  kutuIcerigi?: (k: KutuIcerigi) => void;
  almaCevabi?: (a: AlmaCevabi) => void;
  /** Eşya taşıma/giyme isteğinin sonucu (0x1F). */
  tasimaCevabi?: (c: TasimaCevabi) => void;
  esyaSilindi?: (tamam: boolean) => void;
  /** Yığın adedi değişti (ok atınca…): çanta yuvası, eşya, yeni adet. */
  esyaAdedi?: (l: { yuva: number; no: number; adet: number; dayanim: number; yeni: boolean }[]) => void;
  /** Dayanıklılık değişti (yuva 0-13 giyili, 14+ çanta). */
  dayanim?: (yuva: number, dayanim: number) => void;
  /** Tamir cevabı. */
  tamirCevabi?: (c: { basarili: boolean; altin: number }) => void;
  /** Sohbet mesajı geldi; özel sohbet alıcı sorgusunun sonucu (bulundu mu). */
  magaza?: (c: MagazaCevabi) => void;
  statDegisti?: () => void;
  banka?: (c: BankaCevabi) => void;
  /** NPC diyalog menüsü (Lua SelectMsg, 0x55). */
  diyalog?: (m: SecimMesaji) => void;
  /** Görev paketi (0x64): liste/durum/NPC konuşması. */
  gorev?: (g: GorevPaketi) => void;
  /** Oyuncu öldürme bildirimi (PK bölgesi). */
  oldurme?: (o: OldurmeBildirimi) => void;
  /** Başka bir oyuncu öldü (soket no): PvP öldürme sayacı için. */
  oyuncuOldu?: (id: number) => void;
  /** Oyuncu terfi etti (yeni sınıf numarası). */
  sinifDegisti?: (sinif: number) => void;
  /** Skill sıfırlama cevabı: 1 başarılı (puanlar güncellendi), 2 sıfırlanacak puan yok, 0 olmadı. */
  skillSifirlandi?: (sonuc: number, fiyat?: number) => void;
  /** Stat sıfırlama cevabı: 1 başarılı (statlar güncellendi), 2 zaten sıfır, 4 üzerinde eşya var, 0 olmadı. */
  statSifirlandi?: (sonuc: number, fiyat?: number) => void;
  /** Sunucu sıfırlama penceresini açtırdı / sorulan sıfırlamanın fiyatını bildirdi. */
  sifirlamaPenceresi?: () => void;
  sifirlamaFiyati?: (fiyat: number) => void;
  /** Sunucu skill puanı dağıtımını reddetti (ağaç, o ağaçtaki gerçek puan). */
  skillPuaniReddedildi?: (agac: number, puan: number) => void;
  sohbet?: (s: SohbetPaketi) => void;
  /** Sunucu duyurusu (0x2E). `sohbette`: başlıklı (klan/etkinlik) duyurular sohbete de yazılır. */
  duyuru?: (satirlar: string[], sohbette: boolean) => void;
  /** PK/kuşatma bölgesine girildi (0x5E alt 1). */
  bolgeUyarisi?: (metin: string) => void;
  /** Zehir, hastalık vb. başladı ya da bitti (yalnız değişince); `aktif`: süren durumlar. */
  durumDegisti?: (durum: number, basladi: boolean, aktif: ReadonlySet<number>) => void;
  /** Zamanlı etkinlik açıldı (0x5F). */
  etkinlik?: (ad: string, kalanSn: number) => void;
  /** Dost listesi cevabı (0x49). */
  dost?: (p: DostPaketi) => void;
  /** "Seeking party" panosu listesi (WIZ_PARTY_BBS). */
  partiPanosu?: (l: PanoListesi) => void;
  /** Klan kurma sonucu (yalnız kendimizinki). */
  klanKuruldu?: (p: KlanKurmaPaketi) => void;
  /** Mektup cevapları ve "yeni mektup" bildirimi (0x6A alt 6). */
  mektup?: (p: MektupPaketi) => void;
  /** Satıcı pazarı cevapları ve bölgedeki pazar açılış/kapanışları (0x68). */
  pazar?: (p: PazarPaketi) => void;
  /** Bu satıcıların tabelası (yeniden) istenmeli (0x69). */
  pazarYenile?: (kimlikler: number[]) => void;
  /** Power Up Store listesi ve kategorileri (0xE9; oyuna girişte bir kez). */
  pus?: (p: NonNullable<ReturnType<typeof pusPaketi>>) => void;
  /** "Traveller" eşya değişimi: liste ve sonuç (0xF1). */
  degisim?: (p: DegisimPaketi) => void;
  /** Klan üyeliği: liste, davet, katılma, ayrılma, görev, retler. */
  klan?: (p: KlanPaketi) => void;
  ozelHedef?: (bulundu: boolean) => void;
  /** Işınlanma kapısı: kapı listesi / sonuç (WIZ_WARP_LIST), bölge değişimi (WIZ_ZONE_CHANGE), nesne olayı reddi (WIZ_OBJECT_EVENT). */
  isinlanma?: (p: IsinlanmaPaketi) => void; bolgeDegisimi?: (govde: Uint8Array) => void; nesneOlayi?: (govde: Uint8Array) => void;
  /** Örs penceresi/sonucu (WIZ_ITEM_UPGRADE) ve sunucu çapında yükseltme duyurusu (WIZ_LOGOSSHOUT). */
  ors?: (p: OrsPaketi) => void; orsDuyurusu?: (d: { basarili: boolean; ad: string; no: number }) => void;
}

/** Sunucu: ABNORMAL_BLINKING = 4 (WIZ_STATE_CHANGE tür 3; ya da kullanıcı kaydındaki anormal durum), BLINK_TIME = 3 sn (KnightEmpire; Define.h); süre dolunca sunucu normal (1) durumunu yollar. */
const ABNORMAL_BLINKING = 4, BLINK_SURESI = 3;
const blinkBitisi = (anormal: number) => (anormal === ABNORMAL_BLINKING ? performance.now() / 1000 + BLINK_SURESI : 0);

/** Bu uzaklıktan (m) fazla geride kalan varlık varış noktasına ışınlanır (sekme/bağlantı gecikmesi). */
const ISINLAMA_ESIGI = 15; // canavar: ancak bu kadar uzaksa anında atlar (orijinalde hiç yok); daha azında yumuşak yetişir
const OYUNCU_ISINLAMA_ESIGI = 15;

export class SunucuDunyasi {
  /** Sunucudaki kimlik → sahnedeki canavar. */
  readonly canavarlar = new Map<number, Canavar>();
  /** Sunucudaki soket numarası → sahnedeki diğer oyuncu. */
  readonly oyuncular = new Map<number, DigerOyuncu>();
  /** İstemcide tanımı olmadığı için gösterilemeyen canavar prototip numaraları (sonraki iş: tür listesini genişletmek). */
  readonly bilinmeyenTurler = new Set<number>();
  /** Gelen paket sayıları (hata ayıklama). */
  readonly sayac = { liste: 0, giris: 0, cikis: 0, hareket: 0, oyuncuGiris: 0, oyuncuCikis: 0, oyuncuHareket: 0 };
  private sahne: THREE.Scene;
  private liste: Canavar[];
  private oyuncuListesi: DigerOyuncu[];
  private hud: Hud;
  private benimSoketNo: number;
  private oyuncu: Oyuncu | null;
  private kancalar: SavasKancalari;
  /** Sunucunun bildirdiği son can (yerel can yenilenmesi kesirli değer üretir; hasar bu değere göre hesaplanır). */
  private sonSunucuCan: number | null = null;
  private sonSunucuMana: number | null = null;

  /** `liste`/`oyuncuListesi`: oyun döngüsünün gezdiği diziler (varlıklar yüklenince buraya eklenir, kalkınca çıkarılır). */
  constructor(sahne: THREE.Scene, liste: Canavar[], oyuncuListesi: DigerOyuncu[], hud: Hud, benimSoketNo: number, oyuncu: Oyuncu | null = null, kancalar: SavasKancalari = {}) {
    this.sahne = sahne; this.liste = liste; this.oyuncuListesi = oyuncuListesi; this.hud = hud; this.benimSoketNo = benimSoketNo;
    this.oyuncu = oyuncu; this.kancalar = kancalar;
  }

  paketIsle(p: Paket): void {
    switch (p.opcode) {
      case WIZ.NPC_BOLGESI: this.npcBolgesi(npcBolgesi(p.govde)); break;
      case WIZ.KULLANICI_BOLGESI: { const l = kullaniciBolgesi(p.govde); if (l) this.oyuncuBolgesi(l); break; }
      case WIZ.NPC_LISTESI: { this.sayac.liste++; for (const n of npcListesi(p.govde).npcler) this.ekle(n); break; }
      case WIZ.NPC_GIRIS_CIKIS: {
        const g = npcGirisCikis(p.govde);
        if (g.tur === GIRIS_CIKIS.CIKIS) { this.sayac.cikis++; this.kaldir(g.id); } else if (g.npc) { this.sayac.giris++; this.ekle(g.npc); }
        break;
      }
      case WIZ.NPC_HAREKET: { this.sayac.hareket++; const h = npcHareket(p.govde); this.hareket(h.id, h.x, h.z, h.hiz); break; }
      case WIZ.KULLANICI_LISTESI: { for (const k of kullaniciListesi(p.govde).oyuncular) this.oyuncuEkle(k); break; }
      case WIZ.KULLANICI_GIRIS_CIKIS: {
        const g = kullaniciGirisCikis(p.govde);
        if (g.tur === GIRIS_CIKIS.CIKIS) { this.sayac.oyuncuCikis++; this.oyuncuKaldir(g.id); } else if (g.oyuncu) { this.sayac.oyuncuGiris++; this.oyuncuEkle(g.oyuncu); }
        break;
      }
      case WIZ.GORUNUM_DEGISTI: { // başka oyuncu silah/zırh giydi, çıkardı ya da silahsızlaştırıldı
        const g = gorunumDegisti(p.govde), o = this.oyuncular.get(g.id), k = o && this.kayitlar.get(o);
        if (o && k && g.yuva) { k.esyalar[g.yuva] = { no: g.no, dayaniklilik: g.dayaniklilik, bayrak: 0 }; this.gorunumUygula(o); }
        break;
      }
      case WIZ.HAREKET: { this.sayac.oyuncuHareket++; const h = kullaniciHareketi(p.govde); this.oyuncuHareketi(h.id, h.x, h.z, h.hiz, h.yanki); break; }
      case WIZ.DONUS: { const d = donusPaketi(p.govde); const o = this.oyuncular.get(d.id); o?.bak(new THREE.Vector2(o.konum.x + Math.cos(d.bakis), o.konum.y + Math.sin(d.bakis))); break; }
      case WIZ.BECERI: { const tur = bitenBuffTuru(p.govde); if (tur === null) this.kancalar.beceri?.(beceriPaketi(p.govde)); else this.kancalar.buffBitti?.(tur); break; }
      case WIZ.EFEKT: { const e = beceriEfektiPaketi(p.govde); this.kancalar.beceriEfekti?.(e.id, e.no); break; }
      case WIZ.MANA_DEGISTI: this.manaGeldi(manaDegisti(p.govde)); break;
      case WIZ.ESYA_DUSTU: { const d = esyaDustu(p.govde); const c = this.canavarlar.get(d.canavarId); this.kancalar.ganimetDustu?.(d.torbaNo, c ? { x: c.konum.x, z: c.konum.y, yaricap: c.secimYaricapi } : null, c ?? null, d.zarli); break; }
      case WIZ.KUTU_AC: this.kancalar.kutuIcerigi?.(kutuIcerigi(p.govde)); break;
      case WIZ.ESYA_AL: this.kancalar.almaCevabi?.(almaCevabi(p.govde)); break;
      case WIZ.DAYANIM: { const d = dayanimDegisti(p.govde); this.kancalar.dayanim?.(d.yuva, d.dayanim); break; }
      case WIZ.ESYA_TAMIR: this.kancalar.tamirCevabi?.(esyaTamirCevabi(p.govde)); break;
      case WIZ.PREMIUM: Object.assign(premiumDurumu, premiumPaketi(p.govde)); break; // tamir ücreti ipucu premium indirimini gösterir
      case WIZ.ESYA_ADEDI: this.kancalar.esyaAdedi?.(esyaAdediDegisti(p.govde)); break;
      case WIZ.ESYA_SIL: this.kancalar.esyaSilindi?.(esyaSilmeCevabi(p.govde)); break;
      case WIZ.ESYA_TASI: this.kancalar.tasimaCevabi?.(esyaTasimaCevabi(p.govde)); break;
      case WIZ.BANKA: this.kancalar.banka?.(bankaCevabi(p.govde)); break;
      case WIZ.SINIF_DEGISTI: {
        const s = sinifDegisti(p.govde);
        if (s.alt === 6 && s.id === this.benimSoketNo && s.sinif !== undefined && this.oyuncu) { this.oyuncu.sinif = s.sinif; this.kancalar.sinifDegisti?.(s.sinif); }
        else if (s.alt === 4 && this.oyuncu) { // skill sıfırlama cevabı (yalnız bize gelir)
          if (s.sonuc === 1) { this.oyuncu.altin = s.altin!; this.oyuncu.skillPuanlari = this.oyuncu.skillPuanlari.map((_, i) => (i === 0 ? s.skillPuani! : 0)); }
          this.kancalar.skillSifirlandi?.(s.sonuc!, s.fiyat);
        } else if (s.alt === 3 && this.oyuncu) { // stat sıfırlama cevabı
          const o = this.oyuncu;
          if (s.sonuc === 1) { o.altin = s.altin!; o.stat = s.stat!; o.bonusPuan = s.puan!; o.enCok = s.enCokCan!; o.enCokMana = s.enCokMana!; o.can = Math.min(o.can, o.enCok); o.mana = Math.min(o.mana, o.enCokMana); o.azamiAgirlik = s.azamiAgirlik!; this.sonSunucuCan = Math.round(o.can); this.sonSunucuMana = Math.round(o.mana); }
          this.kancalar.statSifirlandi?.(s.sonuc!, s.fiyat);
        } else if (s.alt === 1) this.kancalar.sifirlamaPenceresi?.();
        else if (s.alt === 5) this.kancalar.sifirlamaFiyati?.(s.fiyat!);
        break;
      }
      case WIZ.ULUS_PUANI: { const u = ulusPuaniDegisti(p.govde); if (u && this.oyuncu) { const fark = u.puan - this.oyuncu.ulusPuani; this.oyuncu.ulusPuani = u.puan; if (fark > 0) this.hud.mesaj(`Earned ${fark} national points. `, 'ulus'); else if (fark < 0) this.hud.mesaj(`You have lost ${-fark} country CONT.`, 'hasar'); } break; }
      case WIZ.ALTIN_DEGISTI: { // orijinal MsgRecv_NoahChange: 1 kazanç, 2 kayıp, 3 harcama; 5 (jackpot, şans) bilerek sessiz. Yerden alınan altın bu paketle gelmez.
        const a = altinDegisti(p.govde); if (!this.oyuncu) break; this.oyuncu.altin = a.toplam;
        if (a.tur === 1) this.hud.mesaj(`Earned ${a.degisim} Coins.`, 'iyilesme'); else if (a.tur === 2) this.hud.mesaj(`Lost ${a.degisim} Coins. `, 'hasar'); else if (a.tur === 3) this.hud.mesaj(`Used ${a.degisim} Coins.`, 'hasar');
        break; }
      case WIZ.SKILL_PUANI: { const r = skillPuaniReddi(p.govde); this.kancalar.skillPuaniReddedildi?.(r.agac, r.puan); break; }
      case WIZ.OLDURME: this.kancalar.oldurme?.(oldurmeBildirimi(p.govde)); break;
      case WIZ.GOREV: this.kancalar.gorev?.(gorevPaketi(p.govde)); break;
      case WIZ.SECIM_MESAJI: this.kancalar.diyalog?.(secimMesaji(p.govde)); break;
      case WIZ.STAT_DEGISTI: { // stat puanı harcandı: sunucu yeni değeri ve türev değerleri bildirir
        const s = statCevabi(p.govde), o = this.oyuncu; if (!o) break;
        o.stat[STAT_ANAHTARLARI[s.statNo - 1]] = s.deger; o.bonusPuan = Math.max(0, o.bonusPuan - 1);
        o.sunucuVurus = s.vurus; o.enCok = s.azamiCan; o.enCokMana = s.azamiMana; o.can = s.can; o.mana = s.mana; this.sonSunucuCan = s.can; this.sonSunucuMana = s.mana; this.kancalar.statDegisti?.(); break;
      }
      case WIZ.ESYA_ALIM_SATIM: this.kancalar.magaza?.(magazaCevabi(p.govde)); break;
      case WIZ.ISINLANMA_LISTESI: this.kancalar.isinlanma?.(isinlanmaPaketi(p.govde)); break;
      case WIZ.BOLGE_DEGISIMI: this.kancalar.bolgeDegisimi?.(p.govde); break;
      case WIZ.NESNE_OLAYI: this.kancalar.nesneOlayi?.(p.govde); break;
      case WIZ.ESYA_YUKSELT: { const z = orsPaketi(p.govde); if (z) this.kancalar.ors?.(z); break; }
      case WIZ.LOGOS: { const d = orsDuyurusu(p.govde); if (d) this.kancalar.orsDuyurusu?.(d); break; }
      case WIZ.SOHBET: this.kancalar.sohbet?.(sohbetPaketi(p.govde)); break;
      case WIZ.SOHBET_HEDEFI: this.kancalar.ozelHedef?.(ozelHedefCevabi(p.govde).bulundu); break;
      case WIZ.PARTI: this.kancalar.parti?.(partiPaketi(p.govde)); break;
      case WIZ.PARTI_CAN_YAZISI: { const c = partiCanYazisi(p.govde); if (c) this.kancalar.parti?.(c); break; }
      case WIZ.SALDIRI: this.saldiri(saldiriSonucu(p.govde)); break;
      case WIZ.HEDEF_CAN: this.hedefCan(hedefCan(p.govde)); break;
      case WIZ.CAN_DEGISTI: this.canDegisti(canDegisti(p.govde)); break;
      case WIZ.OLUM: this.olum(olum(p.govde).id); break;
      case WIZ.DENEYIM_DEGISTI: this.deneyim(deneyimDegisti(p.govde)); break;
      case WIZ.SEVIYE_DEGISTI: this.seviye(seviyeDegisti(p.govde)); break;
      case WIZ.AGIRLIK_DEGISTI: if (this.oyuncu) this.oyuncu.agirlik = agirlikDegisti(p.govde).agirlik; break; // karakter penceresindeki Weight
      case WIZ.DURUM_DEGISTI: { // tür 3 = anormal durum, tür 4 = selam/kışkırtma (orijinal MsgRecv_UserState / StateChange)
        const d = durumPaketi(p.govde); const v = d.id === this.benimSoketNo ? this.oyuncu : this.oyuncular.get(d.id);
        if (d.tur === 1 && v && v !== this.oyuncu) (v as DigerOyuncu).oturuyor = d.durum === DURUM.OTURUYOR;
        if (d.tur === 3 && v) { v.blinkBitis = blinkBitisi(d.durum); if (v.blinkBitis) v.gizli = false; } // ışınlanınca sunucu gizliliği ayrıca bildirmeden kaldırır
        if (d.tur === 7 && v) v.gizli = d.durum !== 0;
        if (d.tur === 2 && v) v.partiArayisi = d.durum;
        const anim = d.tur === 4 ? duyguAnimNo(d.durum) : 0;
        if (anim && v?.model && !v.olu) { v.animKilidi = v.model.numaraOynat(anim) || 0; if (v !== this.oyuncu) (v as DigerOyuncu).duyguda = true; }
        break;
      }
      case WIZ.GIZLENME_GORME: this.gorus = gorusYaricapi(p.govde); break;
      case WIZ.TAKAS: this.kancalar.takas?.(takasPaketi(p.govde)); break;
      case WIZ.ISINLA: { const w = warpKonumu(p.govde); this.kancalar.isinlandi?.(w.x, w.z); break; } // eskiden işlenmiyordu: sunucu bizi ışınlayınca client yerinde kalıyor, iki taraf ayrışıyordu
      case WIZ.YENIDEN_DOGUS: { const y = yenidenDogusCevabi(p.govde); this.kancalar.yenidenDogdu?.(y.x, y.z); break; }
      case WIZ.DUYURU: this.duyuru(duyuruPaketi(p.govde)); break;
      case WIZ.BOLGE_YETENEGI: this.bolgeYetenegi(bolgePaketi(p.govde)); break;
      case WIZ.KLAN: {
        const k = klanKurmaPaketi(p.govde);
        if (k) { // başarı paketi bölgedeki herkese gider
          if (k.id === undefined || k.id === this.benimSoketNo) this.kancalar.klanKuruldu?.(k);
          else this.klanEtiketi({ tur: 'katildi', id: k.id, klanNo: k.klanNo!, gorev: KLAN_LIDER, ad: k.ad!, derece: k.derece! });
        } else { const u = klanPaketi(p.govde); if (u) { this.klanEtiketi(u); this.kancalar.klan?.(u); } }
        break;
      }
      case WIZ.ALISVERIS_MERKEZI: { const m = mektupPaketi(p.govde); if (m) this.kancalar.mektup?.(m); break; }
      case WIZ.PAZAR_GIRIS_CIKIS: this.kancalar.pazarYenile?.(pazarYenilenecekler(p.govde)); break;
      case WIZ.PAZAR: { const z = pazarPaketi(p.govde); if (z) this.kancalar.pazar?.(z); break; }
      case WIZ.DEGISIM: { const d = degisimPaketi(p.govde); if (d) this.kancalar.degisim?.(d); break; }
      case WIZ.PELERIN: { const u = pelerinCevabi(p.govde); if (u) { this.klanEtiketi(u); this.kancalar.klan?.(u); } break; }
      case WIZ.YETKI: { const u = yetkiDegisti(p.govde); if (u) { this.klanEtiketi(u); this.kancalar.klan?.(u); } break; }
      case WIZ.PARTI_PANOSU: { const l = panoListesi(p.govde); if (l) this.kancalar.partiPanosu?.(l); break; }
      case WIZ.DOST: { const d = dostPaketi(p.govde);if (d) this.kancalar.dost?.(d); break; }
      case WIZ.ETKINLIK: { const e = etkinlikPaketi(p.govde); if (e) this.kancalar.etkinlik?.(e.ad, e.kalanSn); break; }
      case WIZ.OZEL_XSAFE: { const m = pusPaketi(p.govde); if (m) this.kancalar.pus?.(m); break; } // XSafe'in hile koruması kısmı kullanılmaz; yalnız Power Up Store listesi
      case WIZ.KARSILAMA: case WIZ.ARAZI_ETKILERI: case WIZ.HIKAYE: case WIZ.BASARIM: break; // karşılama girişte gösterildi; arazi efekti tarayıcıda kullanılmaz; 0x81/0x99: docs/protokol.md
      default: { const g = ((window as unknown as { __op?: string[] }).__op ??= []); if (g.length < 500) g.push(`${p.opcode.toString(16)}:${Array.from(p.govde.slice(0, 16)).map((x) => x.toString(16)).join(" ")}`); break; } // diğer paketler sonraki adımlarda; günlük 500 kayıtla sınırlı (uzun oturumda sınırsız büyümesin — bold)
    }
  }

  // ---------------------------------------------------------------- duyurular, bölge kuralları, durumlar
  private readonly basliklar = new Map<string, string>(); // başlıklı duyurular yeniden yollanabilir: aynı metin bir kez yazılır
  private readonly durumlar = new Set<number>();

  private duyuru(d: DuyuruPaketi | null): void {
    if (d?.tur === 'satirlar') { if (d.satirlar.length) this.kancalar.duyuru?.(d.satirlar, false); }
    else if (d?.tur === 'baslikSil') this.basliklar.delete(d.baslik);
    else if (d && this.basliklar.get(d.baslik) !== d.metin) { this.basliklar.set(d.baslik, d.metin); this.kancalar.duyuru?.([`${d.baslik}: ${d.metin}`], true); }
  }

  private bolgeYetenegi(b: BolgePaketi | null): void {
    if (b?.alt === 1) { bolgeVergisiAyarla(b.vergi); const uyari = bolgeUyarisi(b.bolgeTuru); if (uyari) this.kancalar.bolgeUyarisi?.(uyari); return; }
    if (!b || this.durumlar.has(b.durum) === b.basladi) return; // sunucu hiç başlamamış durum için de "bitti" yollar (girişte, yeniden doğuşta)
    if (b.basladi) this.durumlar.add(b.durum); else this.durumlar.delete(b.durum);
    this.kancalar.durumDegisti?.(b.durum, b.basladi, this.durumlar);
  }

  // ---------------------------------------------------------------- canavarlar
  /** Sunucudaki dost NPC'ler (mağaza, banka…): client'ın yerel NPC'leri bunlarla (K_NPC no + konum) eşleştirilir; alım/satım sunucu kimliğiyle yapılır. */
  readonly dostNpclar = new Map<number, NpcBilgisi>();
  /** Dost NPC de vurabilir (ör. düşman başkentte): saldırısı yerel görüntüsünde oynar, adı ölüm iletisine yazılır. */
  private dost(id: number): Npc | undefined { const n = this.dostNpclar.get(id); return n && this.kancalar.dostGoruntu?.(n); }
  private ekle(n: NpcBilgisi): void {
    if (n.tur !== 1) { this.dostNpclar.set(n.id, n); return; } // dost NPC: görüntüsü yerelde, kimliği burada
    const var_ = this.canavarlar.get(n.id);
    if (var_) { if (var_.olu) var_.agCanlan(n.x, n.z); else { var_.konum.set(n.x, n.z); var_.yuksek = null; var_.agHedef = null; } return; } // zaten var: yeniden doğdu ya da yeni konum
    const tur = canavarTuruSid(n.protoNo, 1);
    if (!tur) { this.bilinmeyenTurler.add(n.protoNo); return; }
    const c = new Canavar(tur, n.x, n.z);
    c.agKimlik = n.id; c.yonYumusat = true; c.donusHizi = 4.5; // sunucu canavarı yönünü yumuşak çevirir (rad/sn); anlık dönüş yapay görünüyordu
    const r = (n.yon * Math.PI) / 180;
    c.yon = Math.atan2(Math.cos(r), Math.sin(r)) + YON_OFSET;
    this.canavarlar.set(n.id, c);
    c.modelYukle().then(() => {
      if (this.canavarlar.get(n.id) !== c) return; // yüklenirken sunucu çıkış yolladıysa ekleme
      this.sahne.add(c.grup); this.liste.push(c);
    }).catch((e) => { console.warn('Canavar modeli yüklenemedi', tur.ad, e); this.canavarlar.delete(n.id); });
  }

  /**
   * Bölge değişince sunucu yalnızca bölgedeki NPC KİMLİKLERİNİ yollar (0x1C); ayrıntı client'tan istenir (0x1D). Yeni bölgedeki canavarlar böyle görünür,
   * listede olmayanlar (bölgeden çıkılanlar) kaldırılır; ölüler (ganimeti beklenen) kalır.
   */
  private npcBolgesi(idler: number[]): void {
    const liste = new Set(idler);
    for (const [id, c] of [...this.canavarlar]) if (!liste.has(id) && !c.olu) this.kaldir(id);
    // Sunucu bölge listesine ve ayrıntı isteğine ölü canavarı koymaz: listedeki ama bizde ölü olan canavar yeniden doğmuştur (doğuş paketi bölge dışındayken kaçtı); ayrıntı istenir, agCanlan ile görünür.
    const eksik = idler.filter((id) => (!this.canavarlar.has(id) || this.canavarlar.get(id)!.olu) && !this.dostNpclar.has(id));
    if (eksik.length) this.kancalar.gonder?.(WIZ.NPC_LISTESI, kimlikIstegi(eksik));
  }
  /** Aynısı oyuncular için (0x15 → 0x16). */
  private oyuncuBolgesi(idler: number[]): void {
    const liste = new Set(idler);
    for (const id of [...this.oyuncular.keys()]) if (!liste.has(id)) this.oyuncuKaldir(id);
    const eksik = idler.filter((id) => id !== this.benimSoketNo && !this.oyuncular.has(id));
    if (eksik.length) this.kancalar.gonder?.(WIZ.KULLANICI_LISTESI, kimlikIstegi(eksik));
  }

  private kaldir(id: number): void {
    const c = this.canavarlar.get(id); if (!c) return;
    this.canavarlar.delete(id);
    this.sahne.remove(c.grup); c.bellekSalla(); // GPU belleği (bold)
    const i = this.liste.indexOf(c); if (i >= 0) this.liste.splice(i, 1);
    this.hud.etiketKaldir(c);
  }

  private hareket(id: number, x: number, z: number, hiz: number): void {
    const c = this.canavarlar.get(id); if (!c) return;
    const hedef = new THREE.Vector2(x, z);
    if (c.konum.distanceTo(hedef) > ISINLAMA_ESIGI) { c.konum.copy(hedef); c.yuksek = null; c.agHedef = null; return; }
    // Hız 0 = "varış noktası şurası": sunucu çoğu hareketten hemen sonra aynı noktaya bir de hız-0 paketi yollar (Npc.cpp: "Move to target... then stop").
    // Orijinal client bunda durmaz: yalnızca hedefi günceller ve önceki hızla yürümeye devam eder (PlayerNPC::MoveTo/Tick). Durursak canavar donup sonra yürür.
    if (hiz > 0) c.agHiz = hiz; else if (c.agHiz <= 0) c.agHiz = Math.max(0.5, c.konum.distanceTo(hedef)); // hiç hızı yoksa kalan yolu 1 sn'de alır (orijinal)
    c.agHedef = hedef;
  }

  // ---------------------------------------------------------------- diğer oyuncular
  /** Satıcının üstündeki pazar tabelası (null: kaldır). */
  pazarTabelasiAyarla(id: number, tabela: DigerOyuncu['pazarTabela']): void { const o = this.oyuncular.get(id); if (o) o.pazarTabela = tabela; }

  /** Çevredeki oyuncuların klan adı, pelerini ve kolluğu: katılma, ayrılma/atılma/dağıtma, görev (lider) değişimi. Kendimizinkini main.ts tutar. */
  private klanEtiketi(p: KlanPaketi): void {
    // Klanın pelerini değişti: görüşteki üyeler yeni pelerini giyer. Sunucu bunu yalnız klan üyelerine yollar; klan dışındakiler üyeyi yeniden görünce öğrenir.
    if (p.tur === 'pelerin') {
      if (!p.klanNo) return;
      for (const o of this.oyuncular.values()) {
        const k = this.kayitlar.get(o);
        if (k?.klanNo !== p.klanNo || KRAL_PELERINLERI.includes(k.pelerinNo)) continue; // kral kendi pelerinini taşır
        k.pelerinNo = p.pelerinNo; k.pelerinRengi = p.pelerinRengi; this.gorunumUygula(o);
      }
      return;
    }
    if (!('id' in p)) return;
    const o = this.oyuncular.get(p.id); if (!o) return;
    const k = this.kayitlar.get(o);
    if (p.tur === 'katildi') {
      o.klan = { ad: p.ad, gorev: p.gorev, derece: p.derece };
      if (k) k.klanNo = p.klanNo;
      if (k && p.pelerinNo !== undefined) { k.pelerinNo = p.pelerinNo; k.pelerinRengi = p.pelerinRengi ?? 0; }
    } else if (p.tur === 'ayrildi' || p.klanNo === 0) {
      o.klan = null;
      if (k) { k.klanNo = 0; k.pelerinNo = klansizPelerin(k.pelerinNo); }
    } else { if (o.klan) o.klan = { ...o.klan, gorev: p.gorev }; return; }
    this.gorunumUygula(o);
  }

  private oyuncuEkle(k: KullaniciBilgisi): void {
    if (k.id === this.benimSoketNo) return; // kendimiz
    const var_ = this.oyuncular.get(k.id);
    const klan = k.klan ? { ad: k.klan.ad, gorev: k.fame, derece: k.klan.derece } : null;
    if (var_) { var_.klan = klan; var_.konum.set(k.x, k.z); var_.agHedef = null; var_.oturuyor = k.canDurumu === DURUM.OTURUYOR;var_.ad = k.ad; var_.seviye = k.seviye; var_.partiArayisi = k.partiArayisi; var_.gizli = k.gizli !== 0; var_.blinkBitis = blinkBitisi(k.anormalDurum); if (var_.olu) var_.canlan(); this.kayitlar.set(var_, k); this.gorunumUygula(var_); return; } // ölüyken yeniden doğduysa ayağa kalkar
    const o = new DigerOyuncu(k.id, k.ad, k.seviye, k.ulus, k.x, k.z);
    this.oyuncular.set(k.id, o); o.blinkBitis = blinkBitisi(k.anormalDurum); o.partiArayisi = k.partiArayisi; o.gizli = k.gizli !== 0;
    o.gm = k.yetki === 0; o.klan = klan; o.oturuyor = k.canDurumu === DURUM.OTURUYOR; // kayıttaki can durumu: 1 ayakta, 2 oturuyor, 3 ölü
    const bakis = Math.PI / 2 - k.yon / 100; o.bak(new THREE.Vector2(k.x + Math.cos(bakis), k.z + Math.sin(bakis))); // görüşe giren oyuncunun yönü (WIZ_ROTATE birimi): tezgâhı doğru tarafta dursun
    this.kayitlar.set(o, k);
    o.modelYukle(irkModeli(k.irk)).then(() => {
      if (this.oyuncular.get(k.id) !== o) return;
      this.gorunumUygula(o);
      this.sahne.add(o.grup); this.oyuncuListesi.push(o);
    }).catch((e) => { console.warn('Oyuncu modeli yüklenemedi', k.ad, e); this.oyuncular.delete(k.id); });
  }

  /** Oyuncunun son sunucu kaydı: görünen eşyalar model yüklenince ve eşya değişince (0x2D) buradan çizilir. */
  private readonly kayitlar = new WeakMap<DigerOyuncu, KullaniciBilgisi>();
  /** Zırh parçaları, eldeki silah/kalkan ve pelerin. Model henüz yüklenmediyse yüklenince yeniden çağrılır. */
  private gorunumUygula(o: DigerOyuncu): void {
    const k = this.kayitlar.get(o); if (!k) return;
    const e = k.esyalar, kaynak = (no: number) => (no ? esyaKaynagi(no) : 0);
    const sag = esyaTablo(e.sagEl.no), sol = esyaTablo(e.solEl.no);
    o.silahTipi = sag?.tip ?? 0;
    o.arbalet = sag?.tip === 71 || sol?.tip === 71;
    const m = o.model; if (!m) return;
    m.giyimUygula(k.irk, { bas: kaynak(e.kask.no), govde: kaynak(e.govde.no), bacak: kaynak(e.bacak.no), el: kaynak(e.eldiven.no), ayak: kaynak(e.ayak.no) });
    m.silahAyarla(sag?.tip ?? (sol && YAY_TURLERI.includes(sol.tip) ? sol.tip : 0), sol?.tip ?? 0, sag?.agirlik ?? 0); void m.plugTak('sag', sag?.no ?? 0); void m.plugTak('sol', sol?.no ?? 0); void m.pelerinTak(k.irk, k.pelerinNo, k.pelerinRengi); void m.kollukTak(k.irk, o.klan?.derece ?? 0);
  }

  /** Cat's/Lupine Eyes ile gizli düşmanların görüldüğü yarıçap (m); 0 = kapalı. */
  private gorus = 0;
  /**
   * Gizlenen düşman sahneden ve listeden çıkar (görünmez, hedeflenemez, adı ve mini harita noktası yok); kendi ulusumuz, GM ve gözü açık olan yarı saydam görür. Her karede çağrılır.
   * shortcut: arenadaki aynı ulustan rakip de görür; arena için ayrı kural istenirse buraya.
   */
  gizlilikGuncelle(): void {
    const ben = this.oyuncu; if (!ben) return;
    for (const o of this.oyuncular.values()) {
      if (!o.gizli && !o.saklandi) continue;
      const sakla = o.gizli && !ben.gm && o.ulus !== ben.ulus && !((o.agHedef ?? o.konum).distanceTo(ben.konum) < this.gorus);
      const i = this.oyuncuListesi.indexOf(o); // modeli henüz yüklenmemişse listede değildir; yüklenince sonraki karede saklanır
      if (sakla && i >= 0) { this.sahne.remove(o.grup); this.oyuncuListesi.splice(i, 1); this.hud.digerEtiketKaldir(o); o.saklandi = true; }
      else if (!sakla && o.saklandi) {
        o.saklandi = false;
        if (o.agHedef) { o.konum.copy(o.agHedef); o.agHedef = null; } // saklıyken yürütülmedi: son bildirilen yerde belirir
        this.sahne.add(o.grup); this.oyuncuListesi.push(o);
      }
    }
  }

  private oyuncuKaldir(id: number): void {
    const o = this.oyuncular.get(id); if (!o) return;
    this.oyuncular.delete(id);
    this.sahne.remove(o.grup); o.bellekSalla(); // GPU belleği (bold)
    const i = this.oyuncuListesi.indexOf(o); if (i >= 0) this.oyuncuListesi.splice(i, 1);
    this.hud.digerEtiketKaldir(o);
  }

  /** Yankı 0 = durdu (varış = şimdiki konum): oraya hızla yetişip durur; 1/3 = varış noktasına verilen hızla yürür. */
  private oyuncuHareketi(id: number, x: number, z: number, hiz: number, yanki: number): void {
    if (id === this.benimSoketNo) return; // sunucu kendi hareketimizi de yansıtır
    const o = this.oyuncular.get(id); if (!o) return;
    const hedef = new THREE.Vector2(x, z);
    if (o.konum.distanceTo(hedef) > OYUNCU_ISINLAMA_ESIGI) { o.konum.copy(hedef); o.agHedef = null; return; }
    o.agHedef = hedef; o.agHiz = yanki === 0 ? 6 : hiz;
    o.suruyor = yanki !== 0; o.sonPaketSn = performance.now() / 1000;
    const fark = hedef.clone().sub(o.konum); if (fark.lengthSq() > 1e-4) o.yonV.copy(fark.normalize());
  }

  // ---------------------------------------------------------------- savaş (sunucu belirler; biz yalnızca gösteririz)
  private saldiri(s: { tur: number; sonuc: number; saldiran: number; hedef: number }): void {
    const o = this.oyuncu;
    if (s.saldiran === this.benimSoketNo) { // bizim saldırımız
      const c = this.canavarlar.get(s.hedef);
      if (c && s.sonuc === SALDIRI_SONUCU.ISKA) this.hud.mesaj(`${c.tur.ad} Missed.`, 'bilgi');
      const dd = this.oyuncular.get(s.hedef); // PvP: başka oyuncuya temel saldırı
      if (dd && s.sonuc === SALDIRI_SONUCU.ISKA) this.hud.mesaj(`${dd.ad} Missed.`, 'bilgi');
      return;
    }
    const yorum = saldiriYorumu(s.sonuc);
    const hedefCanavar = this.canavarlar.get(s.hedef), hedefOyuncu = this.oyuncular.get(s.hedef);
    const saldiranOyuncu = this.oyuncular.get(s.saldiran);
    if (saldiranOyuncu) { // başka bir oyuncu saldırıyor (canavara, bize ya da başka bir oyuncuya): silahına göre saldırı animasyonu, vurulan taraf darbe animasyonu
      const hk = hedefCanavar?.konum ?? hedefOyuncu?.konum ?? (s.hedef === this.benimSoketNo ? o?.konum : undefined);
      saldiranOyuncu.saldiriOynat(hk);
      if (yorum.darbe) { hedefCanavar?.agDarbe(); hedefOyuncu?.darbeOynat(); }
      return;
    }
    const npc = this.dost(s.saldiran);
    if (npc) {
      const hk = s.hedef === this.benimSoketNo ? o?.konum : hedefOyuncu?.konum;
      if (hk) npc.saldir(hk);
      if (yorum.darbe) hedefOyuncu?.darbeOynat();
      return;
    }
    const c = this.canavarlar.get(s.saldiran);
    if (c && s.hedef === this.benimSoketNo && o) { // canavar bize saldırdı
      c.agSaldiriOynat(o.konum);
      this.kancalar.canavarSaldirdi?.(c);
    } else if (c && hedefOyuncu) { // canavar başka bir oyuncuya saldırdı
      c.agSaldiriOynat(hedefOyuncu.konum);
      if (yorum.darbe) hedefOyuncu.darbeOynat();
    }
  }

  private hedefCan(h: { id: number; enCok: number; can: number; hasar: number; iyilesme: number; saldiran: number }): void {
    const c = this.canavarlar.get(h.id);
    const adi = c?.tur.ad ?? this.oyuncular.get(h.id)?.ad;
    if (adi && h.iyilesme > 0 && h.saldiran === this.benimSoketNo) this.hud.mesaj(`${adi} received ${h.iyilesme} HP  `, 'iyilesme'); // Texts_us 3017
    if (!c) { // başka bir oyuncu (PvP): can çubuğu için can/azami can saklanır
      const d = this.oyuncular.get(h.id); if (!d) return;
      d.enCok = Math.max(1, h.enCok); d.can = h.can;
      if (h.hasar > 0 && h.saldiran === this.benimSoketNo) this.hud.mesaj(`${d.ad} received ${h.hasar} damage`, 'bilgi');
      return;
    }
    c.enCok = h.enCok; c.can = h.can;
    if (h.hasar > 0 && h.saldiran === this.benimSoketNo) {
      this.hud.mesaj(`${c.tur.ad} received ${h.hasar} damage`, 'bilgi');
      c.agDarbe(); this.kancalar.canavarVuruldu?.(c, h.hasar);
    }
  }

  private canDegisti(d: { enCok: number; can: number; saldiran: number }): void {
    const o = this.oyuncu; if (!o) return;
    const once = this.sonSunucuCan ?? Math.round(o.can);
    this.sonSunucuCan = d.can;
    o.enCok = d.enCok; o.can = d.can;
    const hasar = once - d.can;
    if (hasar > 0) {
      const c = this.canavarlar.get(d.saldiran);
      this.hud.mesaj(`${hasar} HP Damage`, 'hasar');
      const katil = c?.tur.ad ?? this.oyuncular.get(d.saldiran)?.ad ?? (this.dostNpclar.has(d.saldiran) ? this.dost(d.saldiran)?.ad ?? 'NPC' : undefined);
      if (d.can <= 0 && katil) this.hud.mesaj(`You've been killed by ${katil}`, 'hasar'); // Texts_us 3038
      this.kancalar.oyuncuVuruldu?.(hasar);
    } else if (hasar < 0) this.hud.mesaj(`${-hasar} HP Recovered`, 'iyilesme');
  }

  private manaGeldi(m: { enCok: number; mana: number }): void {
    const o = this.oyuncu; if (!o) return;
    const fark = m.mana - (this.sonSunucuMana ?? Math.round(o.mana));
    this.sonSunucuMana = m.mana; o.enCokMana = m.enCok; o.mana = m.mana;
    const ad = spSinifi(o.sinif) ? 'SP' : 'MP'; // orijinal MsgRecv_MyInfo_MSP: warrior ve rogue SP, mage ve priest MP
    if (fark < 0) this.hud.mesaj(`${-fark} ${ad} Used`, 'hasar'); else if (fark > 0) this.hud.mesaj(`${fark} ${ad} Recovered`, 'iyilesme');
  }

  private olum(id: number): void {
    if (id === this.benimSoketNo) { if (this.oyuncu && this.oyuncu.can > 0) { this.oyuncu.can = 0; this.kancalar.oyuncuVuruldu?.(0); } return; }
    this.canavarlar.get(id)?.agOlum();
    const d = this.oyuncular.get(id); if (d) { this.kancalar.oyuncuOldu?.(id); d.olumOynat(); } // başka bir oyuncu öldü
  }

  private deneyim(d: { tur: number; deneyim: bigint }): void {
    const o = this.oyuncu; if (!o || d.tur !== 1) return; // tür 2 = ikramiye duyurusu (bölgeye: soket, çarpan, exp), kendi toplam exp'imiz değil
    const yeni = Number(d.deneyim), fark = yeni - o.deneyim;
    o.deneyim = yeni;
    if (fark > 0) this.hud.mesaj(`Earned ${fark} Experience Points`, 'exp'); // orijinal: sarı, binlik ayırıcısız (%I64d)
    else if (fark < 0) this.hud.mesaj(`Lost ${-fark} Experience Points`, 'exp'); // orijinal client: IDS_MSG_FMT_EXP_LOST (aynı sarı renk) (seviye değişmediyse)
  }

  private seviye(s: { id: number; seviye: number; bosPuan: number; bosSkillPuani: number; azamiDeneyim: bigint; deneyim: bigint; enCokCan: number; can: number; enCokMana: number; mana: number; azamiAgirlik?: number; agirlik?: number }): void {
    if (s.id !== this.benimSoketNo) { const d = this.oyuncular.get(s.id); if (d) { if (s.seviye > d.seviye) this.kancalar.seviyeEfekti?.(d); d.seviye = s.seviye; } return; }
    const o = this.oyuncu; if (!o) return;
    const yukseldi = s.seviye > o.seviye;
    o.seviye = s.seviye; o.bonusPuan = s.bosPuan; o.skillPuanlari[0] = s.bosSkillPuani; o.azamiDeneyimSunucu = Number(s.azamiDeneyim); o.deneyim = Number(s.deneyim);
    o.enCok = s.enCokCan; o.can = s.can; o.enCokMana = s.enCokMana; o.mana = s.mana;
    this.sonSunucuCan = s.can; this.sonSunucuMana = s.mana; if (s.azamiAgirlik !== undefined) { o.azamiAgirlik = s.azamiAgirlik; o.agirlik = s.agirlik ?? o.agirlik; }
    if (yukseldi) this.kancalar.seviyeEfekti?.(o); // orijinal: bilgi penceresine ileti yok
    this.kancalar.seviyeAtlandi?.();
  }

  /** Bağlantı kapanırken ya da sunucudan ayrılırken: sunucudan gelen her şeyi sahneden kaldırır. */
  tumunuKaldir(): void {
    for (const id of [...this.canavarlar.keys()]) this.kaldir(id);
    for (const id of [...this.oyuncular.keys()]) this.oyuncuKaldir(id);
  }
}
