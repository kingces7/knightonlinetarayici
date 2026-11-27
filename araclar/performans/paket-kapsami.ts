// bold — protokol kapsama taraması: sunucunun GameServer kaynağında paketlenip client'a GİDEBİLEN opcode'lar ile client'ın bildiği/işlediği opcode'ların karşılaştırması.
// Kullanım (depo kökünden):  node araclar/performans/paket-kapsami.ts [--json dosya]
// Kaynaklar: oyun-dosyalari/derleme/LILITH_Game-Server/shared/packets.h (ad ↔ değer), GameServer/*.cpp (`Packet result(WIZ_X` = sunucunun ürettiği paketler),
//            kopru/protokol/opcode.ts (client'ın bildiği), client/src/oyun/sunucuDunyasi.ts (`case WIZ.X:` = client'ın işlediği), docs/protokol.md (belgelenen).
// Not: "sunucu üretiyor" kaba bir yaklaşımdır (isteğe cevap mı, yayın mı ayrımı yok; istemciden gelen paketleri yeniden paketleyen satırlar da sayılır).
import fs from 'node:fs';
import path from 'node:path';

const kok = path.resolve(import.meta.dirname, '../..');
const sunucu = path.join(kok, 'oyun-dosyalari/derleme/LILITH_Game-Server');
const oku = (p: string) => fs.readFileSync(p, 'utf8');

// 1) packets.h: WIZ_AD → değer
const deger = new Map<string, number>();
for (const m of oku(path.join(sunucu, 'shared/packets.h')).matchAll(/^#define\s+(WIZ_[A-Z0-9_]+)\s+(0x[0-9A-Fa-f]+)/gm)) deger.set(m[1], parseInt(m[2], 16));

// 2) sunucunun ürettiği paketler: GameServer/*.cpp içinde `Packet <ad>(WIZ_X` ve `result.Initialize(WIZ_X`
const uretilen = new Map<string, number>();
const klasor = path.join(sunucu, 'GameServer');
for (const f of fs.readdirSync(klasor).filter((x) => x.endsWith('.cpp'))) {
  const s = oku(path.join(klasor, f));
  for (const m of s.matchAll(/(?:Packet\s+\w+\s*\(\s*|\.Initialize\s*\(\s*)(WIZ_[A-Z0-9_]+)/g)) uretilen.set(m[1], (uretilen.get(m[1]) ?? 0) + 1);
}

// 3) client'ın opcode.ts'i (ad → değer) ve işlediği case'ler
const istemciAd = new Map<number, string>();
for (const m of oku(path.join(kok, 'kopru/protokol/opcode.ts')).slice(oku(path.join(kok, 'kopru/protokol/opcode.ts')).indexOf('export const WIZ')).matchAll(/^\s*([A-Z0-9_]+):\s*(0x[0-9A-Fa-f]+)/gm)) istemciAd.set(parseInt(m[2], 16), m[1]);
const isleyen = new Set<number>();
// ad → değer doğrudan opcode.ts'ten (aynı değeri paylaşan adlar birbirini ezmesin); LS (giriş sunucusu) bölümü atlanır: `WIZ = {` bloğundan sonrası
const opcodeMetin = oku(path.join(kok, 'kopru/protokol/opcode.ts')); const wizBlok = opcodeMetin.slice(opcodeMetin.indexOf('export const WIZ'));
const adDeger = new Map<string, number>(); for (const m of wizBlok.matchAll(/^\s*([A-Z0-9_]+):\s*(0x[0-9A-Fa-f]+)/gm)) adDeger.set(m[1], parseInt(m[2], 16));
for (const m of oku(path.join(kok, 'client/src/oyun/sunucuDunyasi.ts')).matchAll(/case\s+WIZ\.([A-Z0-9_]+)\s*:/g)) { const d = adDeger.get(m[1]); if (d !== undefined) isleyen.add(d); }
// client'ın HERHANGİ bir yerde (client/src altındaki tüm dosyalar, kopru/protokol) kullandığı opcode'lar (işleme ya da gönderme)
const agKullanilan = new Set<number>();
const tara = (klasor: string, ele: (f: string) => boolean) => {
  for (const ad of fs.readdirSync(klasor, { withFileTypes: true })) {
    const yol = path.join(klasor, ad.name);
    if (ad.isDirectory()) { if (ad.name !== 'node_modules') tara(yol, ele); continue; }
    if (!ad.name.endsWith('.ts') || !ele(ad.name)) continue;
    for (const m of oku(yol).matchAll(/WIZ\.([A-Z0-9_]+)/g)) { const d = adDeger.get(m[1]); if (d !== undefined) agKullanilan.add(d); }
  }
};
tara(path.join(kok, 'client/src'), () => true);
tara(path.join(kok, 'kopru/protokol'), (f) => !f.endsWith('.test.ts') && f !== 'opcode.ts');
const belge = oku(path.join(kok, 'docs/protokol.md')).toLowerCase();
const belgeli = (d: number) => belge.includes('0x' + d.toString(16).padStart(2, '0')) || belge.includes('0x' + d.toString(16).toUpperCase().padStart(2, '0').toLowerCase());

const satirlar = [...uretilen.entries()].map(([ad, say]) => { const d = deger.get(ad) ?? -1; return { ad, deger: d, hex: d >= 0 ? '0x' + d.toString(16).padStart(2, '0') : '?', sunucuKullanim: say, clientBilir: istemciAd.has(d), clientIsler: isleyen.has(d), agVeProtokol: agKullanilan.has(d), belgeli: d >= 0 && belgeli(d) }; }).sort((a, b) => b.sunucuKullanim - a.sunucuKullanim);
const isleyenAd = satirlar.filter((s) => s.clientIsler);
const eksik = satirlar.filter((s) => !s.agVeProtokol);
console.log(`sunucunun ürettiği opcode: ${satirlar.length} | client'ın bildiği (opcode.ts): ${istemciAd.size} | sunucuDunyasi'nda işlenen: ${isleyenAd.length} | client/protokol'de kullanılan: ${satirlar.filter((s) => s.agVeProtokol).length}`);
console.log(`client'ta HİÇ işlenmeyen sunucu paketi: ${eksik.length}  (aşağıda sunucudaki üretim satırı sayısına göre)`);
for (const s of eksik.slice(0, 60)) console.log(`  ${s.hex.padEnd(5)} ${s.ad.padEnd(34)} sunucu ${String(s.sunucuKullanim).padStart(3)}x  belgeli=${s.belgeli ? 'evet' : 'HAYIR'}`);
const ji = process.argv.indexOf('--json'); if (ji >= 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify({ tarih: new Date().toISOString(), satirlar }, null, 1));
