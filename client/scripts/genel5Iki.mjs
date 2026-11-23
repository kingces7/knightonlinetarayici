// Genel test turu 5: iki hesap (kotestg1 + kotestg2, aynı ulus): sohbet (genel/özel/bağırma/parti), parti (davet, kabul, lider, atma, çıkma), diğer oyuncunun saldırı/skill/ölüm görünümü.
import { sonuc, hesap, tarayici, sayfa, baglan, sohbet, sohbetSatirlari, bekle, temizle } from './_genel.mjs';
const [b, ctx] = await tarayici();
const [h1, p1] = hesap('kotestg1'), [h2, p2] = hesap('kotestg2'), [h3, p3] = hesap('kotestg3');
try { temizle(); } catch { /* devam */ }
const KLASOR = process.env.KO_KLASOR;
const A = await sayfa(ctx, 'A', { width: 1100, height: 700 }), B = await sayfa(ctx, 'B', { width: 1100, height: 700 }), C = await sayfa(ctx, 'C', { width: 1100, height: 700 });
await baglan(A, h1, p1, { olustur: [{ ad: 'KoGenA', irk: 12, sinif: 201 }], karakter: 'KoGenA' });
await baglan(B, h2, p2, { olustur: [{ ad: 'KoGenB', irk: 12, sinif: 202 }], karakter: 'KoGenB' });
await baglan(C, h3, p3, { olustur: [{ ad: 'KoGenC', irk: 12, sinif: 204 }], karakter: 'KoGenC' });
for (const s of [A, B, C]) await s.evaluate(() => { window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, tur) => { window.__m.push(m); o(m, tur); }; });
await A.evaluate(() => window.ke.sunucuIsinla(264, 304)); await B.evaluate(() => window.ke.sunucuIsinla(266, 304)); await C.evaluate(() => window.ke.sunucuIsinla(262, 304)); await bekle(3500);
const gor = (s) => s.evaluate(() => window.ke.digerOyuncular.map((d) => d.ad));
const gA = await gor(A), gB = await gor(B);
sonuc('5a iki oyuncu birbirini görüyor', gA.includes('KoGenB') && gB.includes('KoGenA') ? 'GEÇTİ' : 'KALDI', `A'nın gördükleri: ${gA.join(',')}; B'nin gördükleri: ${gB.join(',')}`);
// ---- sohbet
const sat = async (s) => (await sohbetSatirlari(s)).join(' ¶ ');
await sohbet(A, 'merhaba genel'); await bekle(1200); const aG = await sat(B);
sonuc('5b chat: genel (Normal)', /KoGenA.*merhaba genel/.test(aG) ? 'GEÇTİ' : 'KALDI', `B'de: ${aG.split(' ¶ ').filter((x) => /merhaba/.test(x)).join(' | ') || '(yok)'}`);
await sohbet(A, '/KoGenB ozel mesaj'); await bekle(1500); const aO = await sat(B);
sonuc('5b chat: özel (/ad mesaj)', /ozel mesaj/.test(aO) ? 'GEÇTİ' : 'KALDI', `B'de: ${aO.split(' ¶ ').filter((x) => /ozel/.test(x)).join(' | ') || '(yok)'}`);
// bağırma: sohbet sekmesi/mod seçimi arayüzde; sunucuya doğrudan paket yerine arayüz butonu
const baglama = await A.evaluate(() => { const e = [...document.querySelectorAll('span,div')].find((x) => x.children.length === 0 && x.textContent.trim() === 'Shout' && x.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
if (baglama) { await A.mouse.click(baglama.x, baglama.y); await bekle(300); await sohbet(A, 'bagirma testi'); await bekle(1500); const aS = await sat(B); sonuc('5b chat: bağırma (Shout)', /bagirma testi/.test(aS) ? 'GEÇTİ' : 'KALDI', `B'de: ${aS.split(' ¶ ').filter((x) => /bagirma/.test(x)).join(' | ') || '(yok)'}`); } else sonuc('5b chat: bağırma (Shout)', 'KALDI', 'Shout sekmesi bulunamadı');
// ---- parti
const partiDurum = (s) => s.evaluate(() => window.ke.partiUyeleri().map((u) => u.ad));
await A.evaluate(() => { const d = window.ke.digerOyuncular.find((x) => x.ad === 'KoGenB'); window.ke.secilenAyarla(d); }); await A.evaluate(() => window.ke.arayuz().b.partiDavet()); await bekle(2500);
await bekle(1500); const aParti = await partiDurum(A), bParti = await partiDurum(B);
sonuc('5c parti daveti → otomatik kabul (confirm kutusu kabul)', aParti.length === 2 && bParti.length === 2 ? 'GEÇTİ' : 'KALDI', `A parti=${aParti.join(',')}; B parti=${bParti.join(',')}`);
await A.screenshot({ path: `${KLASOR}/o5_parti_A.png` });
await sohbet(A, 'parti sohbeti'); // modu parti yapmak için arayüzde Party sekmesi
const pm = await A.evaluate(() => { const e = [...document.querySelectorAll('span,div')].find((x) => x.children.length === 0 && x.textContent.trim() === 'Party' && x.getBoundingClientRect().width > 0 && x.getBoundingClientRect().y > 500); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
if (pm) { await A.mouse.click(pm.x, pm.y); await bekle(300); await sohbet(A, 'sadece parti'); await bekle(1500); const bS = await sat(B); sonuc('5b chat: parti', /sadece parti/.test(bS) ? 'GEÇTİ' : 'KALDI', `B'de: ${bS.split(' ¶ ').filter((x) => /sadece/.test(x)).join(' | ') || '(yok)'}`); } else sonuc('5b chat: parti', 'KALDI', 'Party sekmesi bulunamadı');
// 3. üye: C davet edilir
const davetEt = async (kim, hedefAd) => { await kim.evaluate((ad) => { const d = window.ke.digerOyuncular.find((x) => x.ad === ad); window.ke.secilenAyarla(d); window.ke.arayuz().b.partiDavet(); }, hedefAd); await bekle(3500); };
await davetEt(A, 'KoGenC'); const aP = await partiDurum(A), cP = await partiDurum(C);
sonuc('5c 3. üye daveti (liderden)', aP.length === 3 && cP.length === 3 ? 'GEÇTİ' : 'KALDI', `A=${aP.join(',')}; C=${cP.join(',')}`);
const lider = aP[0]; sonuc('5c parti lideri (kurucu başta)', lider === 'KoGenA' ? 'GEÇTİ' : 'KALDI', `liste başı=${lider}`);
const idB = await A.evaluate(() => window.ke.partiUyeleri().find((u) => u.ad === 'KoGenB')?.id);
await A.evaluate((id) => window.ke.arayuz().b.partiLider(id), idB); await bekle(2500);
const aL = await partiDurum(A), bL = await partiDurum(B);
sonuc('5c lider devri (A → B)', aL[0] === 'KoGenB' && bL[0] === 'KoGenB' ? 'GEÇTİ' : 'KALDI', `A listesi: ${aL.join(',')}; B listesi: ${bL.join(',')}`);
const idC = await B.evaluate(() => window.ke.partiUyeleri().find((u) => u.ad === 'KoGenC')?.id);
await B.evaluate((id) => window.ke.arayuz().b.partiAyril(id), idC); await bekle(2500);
const aK = await partiDurum(A), bK = await partiDurum(B), cK = await partiDurum(C);
sonuc('5c parti: lider üyeyi atar (B, C yi)', aK.length === 2 && bK.length === 2 && cK.length === 0 ? 'GEÇTİ' : 'KALDI', `A=${aK.join(',')}; B=${bK.join(',')}; C=${cK.join(',') || '-'}`);
const idBen = await A.evaluate(() => window.ke.arayuz().b.parti().benimId);
await A.evaluate((id) => window.ke.arayuz().b.partiAyril(id), idBen); await bekle(2500);
const aC = await partiDurum(A), bC = await partiDurum(B);
sonuc('5c parti: üye çıkınca 2 kişilik parti dağılır', aC.length === 0 && bC.length === 0 ? 'GEÇTİ' : 'KALDI', `A=${aC.join(',') || '-'}; B=${bC.join(',') || '-'}`);
// ---- diğer oyuncunun saldırı/skill/ölüm görünümü: B canavara saldırır, A izler
await A.evaluate(() => window.ke.sunucuIsinla(430, 217)); await B.evaluate(() => window.ke.sunucuIsinla(431, 217)); await bekle(3500);
const bHedef = await B.evaluate(() => { const o = window.ke.oyuncu; const l = window.ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, c) => a.tur.seviye - c.tur.seviye); if (!l.length) return null; const c = l[0]; o.hedef = c; o.isinla(c.konum.x + 1.6, c.konum.y, window.ke.arazi); return c.ad; });
await bekle(1500); await B.keyboard.press('KeyR');
const anim = []; for (let i = 0; i < 14; i++) { await bekle(500); anim.push(await A.evaluate(() => { const d = window.ke.digerOyuncular.find((x) => x.ad === 'KoGenB'); return d ? (d.model?.aktifAd ?? '?') : null; })); }
await A.screenshot({ path: `${KLASOR}/o5_digerSavas.png` });
sonuc('5d diğer oyuncunun saldırı animasyonu (A ekranında B)', anim.some((x) => /saldir|attack/i.test(String(x))) ? 'GEÇTİ' : 'KALDI', `B ${bHedef ?? '?'} canavarına saldırırken A'da B'nin klipleri: ${[...new Set(anim)].join(',')}`);
await B.keyboard.press('KeyR'); await B.evaluate(() => { window.__m.length = 0; window.ke.beceriKullan(207001); }); await bekle(1500); const bSkillMsj = await B.evaluate(() => window.__m.slice());
const sk = await A.evaluate(() => { const d = window.ke.digerOyuncular.find((x) => x.ad === 'KoGenB'); return d?.model?.aktifAd ?? null; });
sonuc('5d diğer oyuncunun skill animasyonu', 'BİLGİ', `B (hırsız, stroke 207001) skill sonrası A'da klip: ${sk}; B'nin mesajları: ${JSON.stringify(bSkillMsj)} (çıplak göz kontrolü: efekt/animasyon görseli o5_digerSavas.png)`);
await A.close(); await B.close(); await C.close(); await b.close();
