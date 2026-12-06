// Orijinal arayüz pencerelerini (LilithACS/*.lilith = şifreli UIF) web için dışa aktarır (araclar/ klasöründe):
//   npm run arayuz                          -> varsayılan pencere listesi
//   npm run arayuz -- re_el_page_state ...  -> belirtilen pencereler
//   npm run arayuz -- hepsi                 -> oyundaki bütün pencereler (LilithACS/*.lilith + paketteki ui/*.uif)
//   npm run arayuz -- usko_<ad>             -> orijinal USKO istemcisindeki UI_US/<ad>.uif (dokuları da oradan, usko_ önekiyle yazılır)
// Çıktı: donusturulmus/web/arayuz/<pencere>.json (sadeleştirilmiş ağaç) ve donuşturulmus/web/arayuz/doku/<ad>.png
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, OYUN_DIZINI, USKO_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { dokuPng } from '../model/dokuYardim.ts';
import { lilithOku, uifOku, type UiDugum } from './uif.ts';

const VARSAYILAN = ['re_el_hpbar', 're_el_taskbar_main', 're_el_page_state', 're_el_skill', 're_el_inventory', 're_el_chatting_box', 're_el_information_box', 'co_login_us', 'usko_el_messagebox_us', 'usko_el_characterselect_us', 'usko_ka_characterselect_us', 'usko_co_help_us', 'usko_co_loading_us', 'usko_co_upgradeselect_us', 'usko_co_itemupgrade_us', 'usko_co_ringupgrade_us', 'usko_el_inventory_us', 'usko_ka_inventory_us']; // usko_*_inventory: eşya silme sorusu; usko_co_*upgrade*: örs (1098 görünümü); usko_co_loading_us: ortak yükleme afişi; usko_el_messagebox_us: ölüm kutusu (Myko'nun düğme resminde "Confirm" gömülü, orijinalde "O K")
const USKO = 'usko_';

/** İstemcinin kullandığı sade düğüm. */
interface Sade {
  t: number; id?: string; st?: number; tp?: string; k: [number, number, number, number]; m?: [number, number, number, number]; r?: number;
  d?: string; uv?: [number, number, number, number];
  y?: { b: number; c: number; f: number; s: string; font: string };
  tk?: [number, number, number, number]; c?: Sade[];
}

const BOLU = String.fromCharCode(92);
const ad = (yol: string) => yol.toLowerCase().replaceAll(BOLU, "/").split("/").pop()!;

function sadeLestir(d: UiDugum, dokular: Set<string>, onek = ''): Sade {
  const s: Sade = { t: d.tur, k: d.kutu };
  if (d.id) s.id = d.id;
  if (d.stil) s.st = d.stil;
  if (d.ipucu) s.tp = d.ipucu;
  if (d.tasi.some((v) => v)) s.m = d.tasi;
  if (d.ayrik) s.r = d.ayrik;
  if (d.doku) { s.d = onek + ad(d.doku).replace('failbar00001', 'failbar0001'); dokular.add(s.d); s.uv = d.uv; } // orijinal ItemUpgrade'in bir ışık karesinde doku adı yazım hatalı
  if (d.yazi) s.y = { b: d.yazi.boy, c: d.yazi.renk, f: d.yazi.bayrak, s: d.yazi.metin, font: d.yazi.font };
  if (d.tikla && d.tikla.some((v) => v)) s.tk = d.tikla;
  if (d.cocuklar.length) s.c = d.cocuklar.map((c) => sadeLestir(c, dokular, onek));
  return s;
}

function main(argv: string[]): number {
  const od = new OyunDosyalari();
  const usko = new OyunDosyalari(USKO_DIZINI);
  let liste = argv.length ? argv : VARSAYILAN;
  if (argv[0] === 'hepsi') {
    const adlar = new Set<string>();
    for (const f of fs.readdirSync(path.join(OYUN_DIZINI, 'LilithACS'))) if (/.lilith$/i.test(f)) adlar.add(f.replace(/.lilith$/i, ''));
    for (const y of od.listele('.uif')) adlar.add(ad(y).replace(/.uif$/i, ''));
    liste = [...adlar].sort().concat(VARSAYILAN.filter((a) => a.startsWith(USKO)));
  }
  const hedef = path.join(CIKTI_DIZINI, 'web', 'arayuz');
  fs.mkdirSync(path.join(hedef, 'doku'), { recursive: true });
  const yazilan = new Map<string, { w: number; h: number }>();
  for (const pencere of liste) {
    // Önce LilithACS/<ad>.lilith (şifreli), yoksa paket içindeki ui/<ad>.uif (düz)
    const dosya = path.join(OYUN_DIZINI, 'LilithACS', `${pencere}.lilith`);
    const duzYol = `ui/${pencere}.uif`;
    const orijinal = pencere.startsWith(USKO), uskoYol = `UI_US/${pencere.slice(USKO.length)}.uif`;
    if (orijinal ? !usko.var(uskoYol) : !fs.existsSync(dosya) && !od.var(duzYol)) { console.log(`! ${pencere}: dosya yok`); continue; }
    const dokular = new Set<string>();
    let kok: Sade;
    try { kok = sadeLestir(orijinal ? uifOku(usko.oku(uskoYol)) : fs.existsSync(dosya) ? lilithOku(fs.readFileSync(dosya)) : uifOku(od.oku(duzYol)), dokular, orijinal ? USKO : ''); }
    catch (e) { console.log(`! ${pencere}: okunamadı (${(e as Error).message.slice(0, 80)})`); continue; }
    const boyutlar: Record<string, { w: number; h: number }> = {};
    for (const dk of dokular) {
      if (!yazilan.has(dk)) {
        const p = dk.startsWith(USKO) ? dokuPng(usko, `UI_US/${dk.slice(USKO.length)}`, 4096)
          : dokuPng(od, "ui" + BOLU + dk, 4096) ?? dokuPng(usko, `UI_US/${dk}`, 4096); // giriş çubuğunun (co_login_us) resmi Myko paketinde yok
        if (!p) { console.log(`  uyarı: ${pencere}: doku ${dk} bulunamadı`); continue; }
        fs.writeFileSync(path.join(hedef, 'doku', dk.replace(/\.dxt$/i, '.png')), p.png);
        yazilan.set(dk, { w: p.png.readUInt32BE(16), h: p.png.readUInt32BE(20) });
      }
      boyutlar[dk] = yazilan.get(dk) ?? { w: 1, h: 1 };
    }
    fs.writeFileSync(path.join(hedef, `${pencere}.json`), JSON.stringify({ ad: pencere, dokular: boyutlar, kok }));
    console.log(`${pencere}: ${kok.k.join(',')} · ${[...dokular].join(', ')}`);
  }
  return 0;
}

try { process.exit(main(process.argv.slice(2))); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); }
