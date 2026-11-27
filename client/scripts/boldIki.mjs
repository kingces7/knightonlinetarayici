// bold — iki hesaplı ağ trafiği: KoBoldA (varuna hesabı) ve KoBoldB (tangaroa hesabı) aynı noktada; saniyedeki paket/bayt (WebSocket kancası), diğer oyuncunun görünmesi ve iki taraftaki kare süresi.
// Kullanım: KO_HESAP=varuna KO_SIFRE=... KO_HESAP2=tangaroa KO_SIFRE2=... node scripts/boldIki.mjs
import { edgeAc, haritaAc, sunucuyaBaglan, olcEnjekte, bekle } from './_bold.mjs';
const e = await edgeAc();
await e.ctx.addInitScript(() => {
  const Asil = window.WebSocket; window.__ws = [];
  window.WebSocket = function (url, p) { const w = new Asil(url, p); const k = { url: String(url), giden: [], gelen: [] }; window.__ws.push(k);
    const g = w.send.bind(w); w.send = (d) => { k.giden.push({ t: performance.now(), n: d.byteLength ?? d.length ?? 0 }); return g(d); };
    w.addEventListener('message', (ev) => k.gelen.push({ t: performance.now(), n: ev.data.byteLength ?? 0 })); return w; };
  window.WebSocket.prototype = Asil.prototype; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
});
const ac = async (ek, ad) => { const { s } = await haritaAc(e.ctx, '14th_oldmoradon'); await sunucuyaBaglan(s, { karakter: ad, ek }); return s; };
const A = await ac('', 'KoBoldA'); const B = await ac('2', 'KoBoldB');
// İkisini şehir merkezinde yan yana getir (canavarsız, yalnız oyuncu trafiği)
for (const s of [A, B]) await s.evaluate(() => window.ke.sunucuIsinla(340, 380)); await bekle(4000);
const trafik = (s, bas, bit) => s.evaluate(([bas, bit]) => { const k = window.__ws.find((x) => /oyun/.test(x.url)); const f = (l) => l.filter((x) => x.t >= bas && x.t < bit); const g = f(k.giden), a = f(k.gelen); const sn = (bit - bas) / 1000; return { gidenPaketSn: +(g.length / sn).toFixed(1), gidenKBsn: +(g.reduce((t, x) => t + x.n, 0) / 1024 / sn).toFixed(2), gelenPaketSn: +(a.length / sn).toFixed(1), gelenKBsn: +(a.reduce((t, x) => t + x.n, 0) / 1024 / sn).toFixed(2) }; }, [bas, bit]);
const zaman = async (s) => s.evaluate(() => performance.now());
console.log('digerOyuncu sayisi: A=', await A.evaluate(() => window.ke.digerOyuncular.length), 'B=', await B.evaluate(() => window.ke.digerOyuncular.length));
// 1) iki oyuncu da duruyor (20 sn)
let a0 = await zaman(A), b0 = await zaman(B); await bekle(20000); let a1 = await zaman(A), b1 = await zaman(B);
console.log('DURAN   A:', JSON.stringify(await trafik(A, a0, a1)), ' B:', JSON.stringify(await trafik(B, b0, b1)));
// 2) ikisi de koşuyor (25 sn) + A tarafında kare süresi
const KOS = (ofs) => `(() => { const o = ke.oyuncu; const bas = { x: 340, y: 380 }; let aci = ${ofs}, son = -9999; return (t) => { if (t - son > 1800) { son = t; aci += 1.1; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 25, bas.y + Math.sin(aci) * 25); } }; })()`;
a0 = await zaman(A); b0 = await zaman(B);
const [fa, fb] = await Promise.all([A.evaluate(olcEnjekte, [25, KOS(0)]), B.evaluate(olcEnjekte, [25, KOS(2)])]);
a1 = await zaman(A); b1 = await zaman(B);
console.log('KOŞUYOR A:', JSON.stringify(await trafik(A, a0, a1)), ' B:', JSON.stringify(await trafik(B, b0, b1)));
console.log('Kare A:', JSON.stringify({ fps: fa.fps, p99: fa.p99, enUzun: fa.enUzun }), ' Kare B:', JSON.stringify({ fps: fb.fps, p99: fb.p99, enUzun: fb.enUzun }));
// 3) ikisi de sohbet gönderiyor: sohbet gecikmesi B'den A'ya (B yazar, A'da görünme süresi; saatler farklı sayfa olduğundan Date.now kullanılır)
await A.evaluate(() => { window.__g = []; new MutationObserver(() => { const m = document.body.innerText.match(/bold\d+x\d+/g); if (m) for (const x of m) if (!window.__g.some((y) => y.b === x)) window.__g.push({ b: x, t: Date.now() }); }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
const gec = [];
for (let i = 0; i < 15; i++) { const b = `bold${i}x${(Math.random() * 1e4) | 0}`; await B.evaluate(() => document.querySelector('[data-id=edit0] input')?.focus()); await B.keyboard.type(b); const t0 = Date.now(); await B.keyboard.press('Enter'); await bekle(500); const t = await A.evaluate((b) => window.__g.find((y) => y.b === b)?.t ?? null, b); if (t) gec.push(t - t0); }
gec.sort((a, b) => a - b); console.log('B→A sohbet (ms) n=' + gec.length, gec.length ? JSON.stringify({ min: gec[0], p50: gec[gec.length >> 1], max: gec[gec.length - 1] }) : 'yok (yakın çevre sohbeti A\'ya gelmiyor olabilir)');
console.log('A görünen diğer oyuncu:', await A.evaluate(() => window.ke.digerOyuncular.length), ' B:', await B.evaluate(() => window.ke.digerOyuncular.length));
for (const [ad, s] of [['A', A], ['B', B]]) console.log('bilinmeyen paketler ' + ad + ':', JSON.stringify(await s.evaluate(() => { const g = {}; for (const x of (window.__op ?? [])) { const [op, ...b] = x.split(':'); const k = g[op] ??= { adet: 0, ornek: b.join(':') }; k.adet++; } return g; })));
for (const s of [A, B]) await s.evaluate(() => window.ke.sunucudanAyril?.()).catch(() => {});
await e.kapat();
