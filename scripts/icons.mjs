// Zeichnet die App-Symbole. Braucht Playwright: node scripts/icons.mjs
import { createRequire } from 'node:module'; import { mkdirSync, existsSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const bild = (r, f) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="display:block;width:100vw;height:100vh">${f ? `<rect width="100" height="100" rx="${r}" fill="#1a3fb0"/>` : ''}<g transform="translate(50 50) scale(${r || !f ? .92 : .8}) translate(-50 -50)"><path d="M22 76V26h13l15 24 15-24h13v50H65V48L50 71 35 48v28z" fill="#fff"/><circle cx="76" cy="75" r="14" fill="#ff5b1f"/><path d="M69.500 75.500l5 5 8.500-9.500" fill="none" stroke="#1c0a02" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
const b = await chromium.launch(), p = await b.newPage();
const mach = async (n, s, svg) => { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<body style="margin:0;background:transparent">${svg}`); await p.screenshot({ path: n, omitBackground: true }); };
await mach('public/icon-192.png', 192, bild(20, 1)); await mach('public/icon-512.png', 512, bild(20, 1)); await mach('public/icon-maskable.png', 512, bild(0, 1));
const A = 'android/app/src/main/res'; if (existsSync(A)) for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) { mkdirSync(`${A}/mipmap-${d}`, { recursive: true }); await mach(`${A}/mipmap-${d}/ic_launcher.png`, s, bild(20, 1)); await mach(`${A}/mipmap-${d}/ic_launcher_round.png`, s, bild(50, 1)); await mach(`${A}/mipmap-${d}/ic_launcher_foreground.png`, s * 108 / 48, bild(0, 0).replace('scale(0.92)', 'scale(0.62)')); }
await b.close();
