// bold — ağ gidiş-dönüşü (tarayıcı → köprü → sunucu → geri): (1) giriş fazı: WebSocket kancası ile her istek→cevap, (2) oyun fazı: sohbet satırının sunucudan geri gelme süresi.
// Kullanım: KO_HESAP=varuna KO_SIFRE=<şifre> node scripts/boldAg.mjs
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const e = await edgeAc();
await e.ctx.addInitScript(() => {
  const Asil = window.WebSocket; window.__ws = [];
  window.WebSocket = function (url, p) { const w = new Asil(url, p); const kayit = { url: String(url), giden: [], gelen: [] }; window.__ws.push(kayit);
    const gonder = w.send.bind(w); w.send = (d) => { kayit.giden.push({ t: performance.now(), n: d.byteLength ?? d.length ?? 0 }); return gonder(d); };
    w.addEventListener('message', (ev) => kayit.gelen.push({ t: performance.now(), n: ev.data.byteLength ?? 0 })); return w; };
  window.WebSocket.prototype = Asil.prototype; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
});
const { s } = await haritaAc(e.ctx, '14th_oldmoradon');
await sunucuyaBaglan(s); await bekle(2000);
// (1) giriş fazı: /giris soketinde istek→ilk cevap (istekler arası bekleme yok sayılır; yalnız her gidenden sonraki ilk gelen)
const giris = await s.evaluate(() => { const k = window.__ws.find((x) => /giris/.test(x.url)); if (!k) return null; const r = []; for (const g of k.giden) { const c = k.gelen.find((x) => x.t > g.t); if (c) r.push(+(c.t - g.t).toFixed(1)); } return r; });
console.log('giriş fazı istek→cevap (ms):', JSON.stringify(giris));
// (2) oyun fazı: sohbet yankısı
await s.evaluate(() => { window.__sohbet = []; window.__belirtec = null; new MutationObserver(() => { const b = window.__belirtec; if (b && !window.__sohbet.some((x) => x.b === b) && document.body.innerText.includes(b)) window.__sohbet.push({ t: performance.now(), b }); }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
const olcum = [];
for (let i = 0; i < 25; i++) {
  const belirtec = `ping${i}x${(Math.random() * 1e4) | 0}`; await s.evaluate((b) => { window.__belirtec = null; window.__bek = b; }, belirtec);
  await s.evaluate(() => document.querySelector('[data-id=edit0] input')?.focus());
  await s.keyboard.type(belirtec); await s.evaluate((b) => { window.__belirtec = b; }, belirtec); /* yazılan metin kutuda görünür: önce gönderim, sonra bekle */ const t0 = await s.evaluate(() => performance.now()); await s.keyboard.press('Enter');
  await bekle(350);
  const r = await s.evaluate(([b, t0]) => { const x = window.__sohbet.find((y) => y.b === b); return x ? x.t - t0 : null; }, [belirtec, t0]);
  if (r !== null) olcum.push(+r.toFixed(1));
}
olcum.sort((a, b) => a - b);
console.log('oyun fazı sohbet yankısı (ms), n=' + olcum.length, olcum.length ? JSON.stringify({ min: olcum[0], p50: olcum[olcum.length >> 1], p90: olcum[Math.floor(olcum.length * 0.9)], max: olcum[olcum.length - 1] }) : 'yankı gelmedi');
await e.kapat();
