// Geliştirme aracı: karakter seçim sahnesinin ekran görüntüsü. KO_HESAP/KO_SIFRE (test hesabı) ile: node scripts/tahtGoruntu.mjs <png> [bekleme ms]
import { chromium } from 'playwright-core';
const { KO_HESAP: h, KO_SIFRE: p } = process.env;
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0]; const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.goto('http://localhost:5173/?giris=1&harita=14th_oldmoradon'); await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(800);
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1200); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 40000 }); await s.waitForTimeout(Number(process.argv[3] ?? 3500));
if (process.env.KO_KIRP) { const c = await ctx.newCDPSession(s); await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 3, mobile: false }); await s.waitForTimeout(800); const [x, y, w, hh] = process.env.KO_KIRP.split(',').map(Number); await s.screenshot({ path: process.argv[2], clip: { x, y, width: w, height: hh } }); } else await s.screenshot({ path: process.argv[2] }); await s.close(); await t.close();
