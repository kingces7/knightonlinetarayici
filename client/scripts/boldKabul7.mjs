// bold — kabul testi madde 7: bot paneli (botlar.html), canlı veri
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, ctx } = await baglan();
const s = ctx.pages().find((x) => x.url().includes('localhost:5173')) ?? await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 900 });
const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 160))); s.on('console', (m) => { if (m.type() === 'error') hatalar.push('console: ' + m.text().slice(0, 160)); });
for (const [etiket, url] of [['canli', 'http://localhost:5173/botlar.html'], ['ornek', 'http://localhost:5173/botlar.html?ornek=1']]) {
  await s.goto(url); await bekle(4000);
  const m = await s.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 1500));
  console.log(`== ${etiket}:`, m);
  await s.screenshot({ path: `${GORSEL}/70-botlar-${etiket}.png`, fullPage: true });
}
const j = await (await fetch('http://localhost:5173/botlar/durum.json')).json().catch((e) => e.message);
console.log('durum.json:', JSON.stringify(j).slice(0, 400));
console.log('hatalar', JSON.stringify(hatalar.slice(0, 5)));
await tarayici.close().catch(() => {});
