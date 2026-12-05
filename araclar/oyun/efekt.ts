// Skill efektleri: .fxb paketlerini (fxb.ts, OpenKO kaynağından) web biçimine çevirir.
//   npm run efekt            -> dört sınıfın temel ve terfi skill sayfalarındaki efektler
//   npm run efekt -- 2601 701  -> belirtilen fx.tbl numaraları
// Çıktı: donusturulmus/web/efekt/fx/<numara>.json + efekt/doku/<ad>.png (parça doku kareleri). Mesh parçaları (tür 3): .n3shape → .n3pmesh geometrisi JSON'a gömülür.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { tbldenOku } from '../tbl/tablo.ts';
import { dokuPng } from '../model/dokuYardim.ts';
import { dokuKareleri, fxbOku, type FxParca } from './fxb.ts';
import { pmeshOku, shapeAnimasyonu, shapeOku } from '../model/n3.ts';

const SAYFALAR = [2010, 2020, 2030, 2040, 1010, 1020, 1030, 1040]; // dört sınıfın temel skill sayfaları
const terfiSayfasi = (p: number) => (p >= 1050 && p <= 1129) || (p >= 2050 && p <= 2129); // terfi sayfaları (beceriler.ts ile aynı)
const guvenli = (yol: string) => yol.toLowerCase().replace(/\.dxt$/, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

const r4 = (a: ArrayLike<number>) => Array.from(a, (v) => Math.round(v * 10000) / 10000);
/** Bazı shape'ler mesh/doku için eski klasörü yazıyor; dosya shape'in kendi klasöründe duruyor. */
const bulucu = (od: OyunDosyalari, shapeYolu: string) => (y: string) => (od.var(y) ? y : shapeYolu.replace(/[^\\/]*$/, '') + y.replace(/^.*[\\/]/, ''));

/** Parçacık yayıcısı olan shape: parçacıklar mesh'in merkezinden çıkar (orijinal CN3FXShape::CenterPos), şeklin animasyonu merkezi gezdirir. */
function yayiciOku(od: OyunDosyalari, shapeYolu: string, fps: number): Record<string, unknown> {
  const bul = bulucu(od, shapeYolu), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const sp of shapeOku(od.oku(shapeYolu)).parcalar) {
    const m = pmeshOku(od.oku(bul(sp.mesh)));
    for (let i = 0; i < m.konum.length; i++) { const k = i % 3, v = m.konum[i] + sp.pivot[k]; mn[k] = Math.min(mn[k], v); mx[k] = Math.max(mx[k], v); }
  }
  const sekil = shapeAnimasyonu(od.oku(shapeYolu));
  for (const k of sekil.anahtar) if (k) k.d = r4(k.d);
  return { merkez: r4(mn.map((v, k) => (v + mx[k]) / 2)), fps, konum: r4(sekil.konum), donus: r4(sekil.donus), olcek: r4(sekil.olcek), anahtar: sekil.anahtar };
}

/** FX mesh parçası: .n3shape'in her parçasının .n3pmesh geometrisi ve doku kareleri. */
function meshOku(od: OyunDosyalari, shapeYolu: string, hedef: string, yazilan: Set<string>): unknown[] {
  const sh = shapeOku(od.oku(shapeYolu)), bul = bulucu(od, shapeYolu);
  return sh.parcalar.map((sp) => {
    const m = pmeshOku(od.oku(bul(sp.mesh)));
    const dokular: string[] = [];
    for (const d of sp.dokular) {
      if (!d) continue;
      const ad = guvenli(d);
      if (!yazilan.has(ad)) { const png = dokuPng(od, bul(d), 256); if (png) fs.writeFileSync(path.join(hedef, 'doku', `${ad}.png`), png.png); yazilan.add(ad); }
      dokular.push(`efekt/doku/${ad}.png`);
    }
    return { konum: r4(m.konum), uv: r4(m.uv), indeks: Array.from(m.indeks), dokular, fps: sp.fps, pivot: sp.pivot };
  });
}

function main(): number {
  const od = new OyunDosyalari();
  const fx = new Map<number, string>();
  for (const s of tbldenOku(od.oku('Data/fx.tbl'), 'windows-1252').satirlar) fx.set(Number(s[0]), String(s[2]));
  let idler = process.argv.slice(2).map(Number).filter((n) => n > 0);
  if (!idler.length) {
    const kume = new Set<number>([603, 30401, 30402, 10100, 10101]); // 603: skill sıfırlama/terfi parlaması; 30401/30402: seviye atlama (Karus/El Morad); 10100/10101: örste eşya yandı / yükseldi
    for (const s of tbldenOku(od.oku('Data/SkillMagicTable_us.tbl'), 'windows-1252').satirlar) {
      if (!terfiSayfasi(Number(s[16])) && (!SAYFALAR.includes(Number(s[16])) || Number(s[15]) <= 0)) continue;
      for (const i of [7, 9, 11, 12]) if (Number(s[i]) > 0) kume.add(Number(s[i]));
    }
    idler = [...kume].sort((a, b) => a - b);
  }
  const hedef = path.join(CIKTI_DIZINI, 'web', 'efekt');
  fs.mkdirSync(path.join(hedef, 'fx'), { recursive: true });
  fs.mkdirSync(path.join(hedef, 'doku'), { recursive: true });
  const yazilan = new Set<string>();
  for (const id of idler) {
    const dosya = fx.get(id);
    if (!dosya) { console.log(`${id}: fx.tbl'de yok`); continue; }
    try {
      const { bundle } = fxbOku(od.oku(dosya));
      const parcalar: Record<string, unknown>[] = [];
      let atlanan = 0;
      for (const p of bundle.parcalar as FxParca[]) {
        const dokular: string[] = [];
        let mesh: Record<string, unknown> | undefined;
        if (p.tur === 3) {
          try {
            const meshler = meshOku(od, p.sekilDosyasi, hedef, yazilan), sekil = shapeAnimasyonu(od.oku(p.sekilDosyasi));
            for (const k of sekil.anahtar) if (k) k.d = r4(k.d);
            // orijinal CN3FXPartMesh::Load: sürüm 5'ten eski parçada birim ölçek şeklin ilk ölçek anahtarı ya da ölçeği
            mesh = { meshler, sekil: { donus: r4(sekil.donus), olcek: r4(sekil.olcek), anahtar: sekil.anahtar }, birimOlcek: p.birimOlcek ?? sekil.anahtar[2]?.d.slice(0, 3) ?? r4(sekil.olcek) };
          } catch { atlanan++; continue; }
        }
        if (p.tur === 1 && p.animasyonluMesh) { // dosyası yoksa parçacıklar parça konumundan çıkar
          try { mesh = { yayici: yayiciOku(od, p.animasyonluMesh.dosya, p.animasyonluMesh.fps) }; } catch { console.log(`${id}: yayıcı mesh okunamadı: ${p.animasyonluMesh.dosya}`); }
        }
        for (const k of dokuKareleri(p)) {
          const ad = guvenli(k);
          if (!yazilan.has(ad)) {
            const png = dokuPng(od, k, 256);
            if (png) fs.writeFileSync(path.join(hedef, 'doku', `${ad}.png`), png.png);
            yazilan.add(ad);
          }
          dokular.push(`efekt/doku/${ad}.png`);
        }
        const { dokuAdi: _a, hdrDokuAdi: _h, ...geri } = p as FxParca & { hdrDokuAdi: string };
        parcalar.push({ ...geri, dokular, ...mesh });
      }
      fs.writeFileSync(path.join(hedef, 'fx', `${id}.json`), JSON.stringify({ id, dosya, surum: bundle.surum, omur: bundle.omur, hiz: bundle.hiz, boyutaBagli: bundle.boyutaBagli, parcalar }));
      console.log(`${id}: ${dosya} -> ${parcalar.length} parça${atlanan ? ` (${atlanan} mesh atlandı)` : ''}`);
    } catch (e) { console.log(`${id}: ${dosya} ÇÖZÜLEMEDİ (${(e as Error).message})`); }
  }
  od.kapat();
  return 0;
}

try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); }
