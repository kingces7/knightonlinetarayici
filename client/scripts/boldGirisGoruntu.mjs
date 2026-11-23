import { edgeAc } from './_bold.mjs';
const e = await edgeAc({ en: 1280, boy: 720 });
const s = await e.ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch {} });
await s.goto('http://localhost:5173/?giris=1&sessiz'); await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(3000);
await s.screenshot({ path: process.argv[2] });
console.log(JSON.stringify(await s.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => ({ id: c.id, w: c.width, h: c.height, op: getComputedStyle(c).opacity, z: getComputedStyle(c).zIndex, vis: getComputedStyle(c).visibility, disp: getComputedStyle(c).display })))));
await e.kapat();
