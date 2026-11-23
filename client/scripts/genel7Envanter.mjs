// Genel test turu 7: envanter (giy/çıkar, sınıf uyumsuz, +N, yığın, çöp), mağaza al/sat, tamir ücreti, depo. KoGenA (kotestg1) — eşyalar önceden SQL ile verilir:
// ekipman 6: Short Sword (dayanım 100 → tamir gerekli); çanta 0: Short Sword, 1: Wood Staff (büyücü), 2: Priest Cap (rahip), 3: Short Sword +5, 4: Arrow.
import { sonuc, hesap, tarayici, sayfa, baglan, bekle } from './_genel.mjs';
const [b, ctx] = await tarayici(); const [h, p] = hesap('kotestg1'); const KLASOR = process.env.KO_KLASOR;
const s = await sayfa(ctx, 'envanter'); await baglan(s, h, p, { karakter: 'KoGenA' });
await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
const msj = async () => { const m = await s.evaluate(() => window.__m.slice()); await s.evaluate(() => { window.__m.length = 0; }); return m.join(' | '); };
const env = () => s.evaluate(() => window.ke.oyuncu.envanter.map((e, i) => (e ? `${i}:${e.ad}${(e.adet ?? 1) > 1 ? ' x' + e.adet : ''}` : null)).filter(Boolean));
const ekp = () => s.evaluate(() => window.ke.oyuncu.ekipman.map((e, i) => (e ? `${i}:${e.ad}` : null)).filter(Boolean));
const bul = (ad) => s.evaluate((ad) => window.ke.oyuncu.envanter.findIndex((e) => e && e.ad.startsWith(ad)), ad);
const altin = () => s.evaluate(() => window.ke.oyuncu.altin);
console.log('başlangıç çanta', JSON.stringify(await env()), 'ekipman', JSON.stringify(await ekp()), 'altın', await altin());
// 7a çıkar / giy
const e0 = await ekp(); await s.evaluate(() => window.ke.arayuz().b.esyaCikar(6)); await bekle(1800); const e1 = await ekp(), c1 = await env(); const m7a = await msj();
sonuc('7a eşya çıkar (sağ el)', !e1.some((x) => x.startsWith('6:')) && c1.length > 0 ? 'GEÇTİ' : 'KALDI', `ekipman ${e0.join(',')} → ${e1.join(',') || '-'}; çanta ${c1.join(',')}; mesaj ${m7a}`);
const kilic = await bul('Short Sword'); await s.evaluate((i) => window.ke.hud.esyaKusan(i), kilic); await bekle(1800); const e2 = await ekp(); const m7b = await msj();
sonuc('7a eşya giy (çift tık)', e2.some((x) => x.startsWith('6:Short Sword')) ? 'GEÇTİ' : 'KALDI', `ekipman → ${e2.join(',')}; mesaj ${m7b}`);
// 7b sınıf uyumsuz
const asa = await bul('Wood Staff'); await s.evaluate((i) => window.ke.hud.esyaKusan(i), asa); await bekle(1200); const m7c = await msj(); const e3 = await ekp();
sonuc('7b sınıf uyumsuz eşya (savaşçı → büyücü asası)', /only be used by|cannot equip/i.test(m7c) && !e3.some((x) => /Wood Staff/.test(x)) ? 'GEÇTİ' : 'KALDI', `mesaj: ${m7c}; ekipman ${e3.join(',')}`);
const kep = await bul('Priest Cap'); await s.evaluate((i) => window.ke.hud.esyaKusan(i), kep); await bekle(1200); const m7d = await msj();
sonuc('7b sınıf uyumsuz zırh (savaşçı → rahip kepi)', /only be used by|cannot equip/i.test(m7d) ? 'GEÇTİ' : 'KALDI', `mesaj: ${m7d}`);
// 7c +N
const nBilgi = await s.evaluate(() => { const l = window.ke.oyuncu.envanter.filter((e) => e && /Short Sword/.test(e.ad)); return l.map((e) => ({ ad: e.ad, no: e.sunucuNo ?? e.no, hasar: e.hasar, dayanim: e.dayanim })); });
const arti = nBilgi.find((x) => x.no % 1000 === 5), duz = nBilgi.find((x) => x.no % 1000 === 0);
sonuc('7c (+N) eşya değerleri', arti && /\+5/.test(arti.ad) && (!duz || arti.hasar > duz.hasar) ? 'GEÇTİ' : 'KALDI', `çantadaki kılıçlar: ${JSON.stringify(nBilgi)}`);
// 7e çöp (yok etme)
const cOnce = await env(); const kep2 = await bul('Priest Cap'); await s.evaluate((i) => window.ke.arayuz().b.esyaAt({ tur: 'c', i }), kep2); await bekle(2000); const cSonra = await env(); const m7e = await msj();
sonuc('7e çöp / eşya yok etme', cSonra.length === cOnce.length - 1 && !cSonra.some((x) => /Priest Cap/.test(x)) ? 'GEÇTİ' : 'KALDI', `çanta ${cOnce.length} → ${cSonra.length} (${cSonra.join(',')}); mesaj ${m7e}`);
// mağaza: Moradon satıcısı
const npcler = await s.evaluate(() => window.ke.npcler.map((n, i) => ({ i, ad: n.ad, satis: n.tanim.satis, tur: n.tanim.tur, x: Math.round(n.konum.x), z: Math.round(n.konum.y) })));
const satici = npcler.find((n) => /Potion|Sundries/i.test(n.ad) && n.satis > 0) ?? npcler.find((n) => n.satis > 0 && n.satis !== 999000);
const demirci = npcler.find((n) => /Weapon|Armor/i.test(n.ad) && n.satis > 0);
const npcyeGit = async (n) => { await s.evaluate((n) => { window.ke.sunucuIsinla(n.x + 1.2, n.z); }, n); await bekle(1500); await s.evaluate((i) => window.ke.npcTikla(window.ke.npcler[i]), n.i); await bekle(1200); };
const yaziTikla = async (metin) => { const k = await s.evaluate((m) => { const e = [...document.querySelectorAll('span,div,button')].filter((x) => x.children.length === 0 && x.textContent.trim() === m && x.getBoundingClientRect().width > 0); const r = e.at(-1)?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, metin); if (k) await s.mouse.click(k.x, k.y); return !!k; };
if (satici) {
  await npcyeGit(satici); const ac = await yaziTikla('I want to trade.'); await bekle(1500); await s.screenshot({ path: `${KLASOR}/o7_magaza.png` });
  const ucuz = await s.evaluate(async () => { const m = await (await fetch('/magaza/magaza.json')).json(); return m; }).then(() => null).catch(() => null);
  // satın al: mağazanın ilk sayfasındaki en ucuz yığılabilir eşya
  const al = await s.evaluate(async (grup) => { const m = await (await fetch('/magaza/magaza.json')).json(); const nolar = (m.gruplar[String(grup)] ?? []).flat().filter(Boolean); const e = nolar.map((no) => ({ ...m.esyalar[String(no)], no })).filter((e) => e && e.ad).sort((a, b) => (b.sayilabilir ? 1 : 0) - (a.sayilabilir ? 1 : 0) || a.fiyat - b.fiyat)[0]; return e; }, satici.satis);
  const a0 = await altin(); const c0 = await env();
  for (let k = 0; k < 2; k++) { await s.evaluate((e) => window.ke.arayuz().b.magazaSatinAl({ ...e, simge: '/esya/' + e.simge }), al); await bekle(1800); }
  const a1 = await altin(); const c2 = await env(); const m7g = await msj();
  sonuc('7g mağaza: satın alma', a1 < a0 ? 'GEÇTİ' : 'KALDI', `${satici.ad} açıldı=${ac}; alınan ${al?.ad} (fiyat ${al?.fiyat}, yığılabilir=${al?.sayilabilir}) ×2; altın ${a0} → ${a1}; çanta ${c0.length} → ${c2.length} (${c2.join(',')}); mesaj ${m7g}`);
  if (al?.sayilabilir) sonuc('7d yığın (aynı eşya iki kez alınca tek yuvada)', c2.filter((x) => x.includes(al.ad)).length === 1 && c2.some((x) => x.includes(al.ad) && / x2/.test(x)) ? 'GEÇTİ' : 'KALDI', `çanta: ${c2.filter((x) => x.includes(al.ad)).join(',')}`);
  // sat: Wood Staff
  const asaYuva = await bul('Wood Staff'); const a2 = await altin(); await s.evaluate((i) => window.ke.arayuz().b.magazaSat(i), asaYuva); await bekle(2000); const a3 = await altin(); const m7s = await msj();
  sonuc('7g mağaza: satış', a3 > a2 && (await bul('Wood Staff')) < 0 ? 'GEÇTİ' : 'KALDI', `Wood Staff satıldı: altın ${a2} → ${a3}; mesaj ${m7s}`);
  await s.keyboard.press('Escape'); await bekle(800);
} else sonuc('7g mağaza', 'KALDI', 'haritada satıcı NPC bulunamadı');
// tamir (dayanımı düşük kılıç ekipmanda)
if (demirci) {
  await npcyeGit(demirci); const acT = await yaziTikla('I want to repair.'); await bekle(1200);
  const d0 = await s.evaluate(() => { const e = window.ke.oyuncu.ekipman[6]; return e ? { suru: e.suru, dayanim: e.dayanim, ad: e.ad } : null; }); const a4 = await altin();
  await s.evaluate(() => window.ke.arayuz().b.tamirEt({ tur: 'e', i: 6 })); await bekle(2000); const a5 = await altin(); const d1 = await s.evaluate(() => { const e = window.ke.oyuncu.ekipman[6]; return e ? { suru: e.suru, dayanim: e.dayanim } : null; }); const m7t = await msj();
  sonuc('7h tamir ücreti', a5 < a4 && d1?.suru === d1?.dayanim ? 'GEÇTİ' : 'KALDI', `${demirci.ad} tamir menüsü=${acT}; kılıç dayanım ${JSON.stringify(d0)} → ${JSON.stringify(d1)}; altın ${a4} → ${a5} (ücret ${a4 - a5}); mesaj ${m7t}`);
  await s.keyboard.press('Escape'); await bekle(500);
} else sonuc('7h tamir', 'KALDI', 'demirci NPC bulunamadı');
// depo (Inn Hostess)
const han = npcler.find((n) => n.tur === 31);
if (han) {
  await npcyeGit(han); const acD = await yaziTikla('Access Storage.'); await bekle(2500); await s.screenshot({ path: `${KLASOR}/o7_depo.png` });
  const depoAcik = await s.evaluate(() => [...document.querySelectorAll('.ui-pencere')].some((p) => p.offsetWidth > 0 && /warehouse|storage|inn/i.test(p.innerText)));
  const m7f = await msj(); sonuc('7f depo (Inn Hostess → Access Storage)', acD && depoAcik ? 'GEÇTİ' : 'BİLGİ', `menü tıklandı=${acD}; depo penceresi görünür=${depoAcik}; mesaj ${m7f} (eşya koyma/alma sürükle-bırakla; ayrı bankaSunucuTesti mevcut)`);
} else sonuc('7f depo', 'KALDI', 'Inn Hostess bulunamadı');
console.log('son çanta', JSON.stringify(await env()));
await s.close(); await b.close();
