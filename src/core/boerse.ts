// Börse: vier Strategien aus deinem Krypto-Bot (vereinfacht, nur Kauf), Rückblick-Test mit Gebühren. Nur Spielgeld, kein Handel.
export type Kerze = { t: number; o: number; h: number; l: number; c: number; v: number };
const ema = (x: number[], n: number) => { const k = 2 / (n + 1), r: number[] = []; let e = x[0]; for (const y of x) r.push(e = y * k + e * (1 - k)); return r; };
const wilder = (x: number[], n: number) => { const r: number[] = []; let e = x[0]; for (const y of x) r.push(e = (e * (n - 1) + y) / n); return r; };
export const rsi = (c: number[], n = 14) => { const d = c.map((x, i) => i ? x - c[i - 1] : 0), g = wilder(d.map(x => Math.max(x, 0)), n), v = wilder(d.map(x => Math.max(-x, 0)), n); return g.map((x, i) => v[i] === 0 ? (x === 0 ? 50 : 100) : 100 - 100 / (1 + x / v[i])); };
const mittel = (x: number[], i: number, n: number) => { let s = 0; for (let j = i - n + 1; j <= i; j++) s += x[j]; return s / n; };
const streu = (x: number[], i: number, n: number) => { const m = mittel(x, i, n); let s = 0; for (let j = i - n + 1; j <= i; j++) s += (x[j] - m) ** 2; return Math.sqrt(s / n); };
function werte(k: Kerze[]) { const c = k.map(x => x.c), h = k.map(x => x.h), l = k.map(x => x.l); const tr = k.map((x, i) => i ? Math.max(x.h - x.l, Math.abs(x.h - c[i - 1]), Math.abs(x.l - c[i - 1])) : x.h - x.l); const lang = ema(c, 26), m = ema(c, 12).map((x, i) => x - lang[i]); return { c, h, l, v: k.map(x => x.v), atr: wilder(tr, 14), rsi: rsi(c), e9: ema(c, 9), e20: ema(c, 20), e21: ema(c, 21), e50: ema(c, 50), e100: ema(c, 100), m }; }
type W = ReturnType<typeof werte>; type Signal = { stop: number; ziel: number } | null;
export const BOTS: { id: string; name: string; art: string; f: (w: W, i: number, hist: number[]) => Signal }[] = [
  { id: 'pullback', name: 'Pullback', art: 'kauft den Rücksetzer im Aufwärtstrend', f: (w, i) => w.e20[i] > w.e50[i] && w.e50[i] > w.e100[i] && w.c[i] / w.c[i - 20] > 1.015 && w.rsi[i - 1] >= 38 && w.rsi[i - 1] <= 58 && w.c[i] > Math.max(...w.h.slice(i - 5, i)) * .999 ? { stop: w.c[i] - 1.5 * w.atr[i], ziel: w.c[i] + 3 * w.atr[i] } : null },
  { id: 'range', name: 'Range', art: 'kauft unten im Seitwärtsband', f: (w, i) => { const m = mittel(w.c, i, 20), s = streu(w.c, i, 20); return w.c[i] <= (m - 2 * s) * 1.002 && w.rsi[i] < 38 && Math.abs(w.e20[i] / w.e50[i] - 1) < .02 ? { stop: m - 2 * s - w.atr[i], ziel: m } : null; } },
  { id: 'trend', name: 'Trend', art: 'reitet den Trend weiter', f: (w, i, h) => w.e9[i] > w.e21[i] && w.e21[i] > w.e50[i] && h[i] > 0 && h[i] > h[i - 1] && w.l[i] <= w.e9[i] * 1.001 && w.c[i] > w.e9[i] ? { stop: w.e21[i] - .65 * w.atr[i], ziel: w.c[i] + 2.5 * (w.c[i] - w.e21[i] + .65 * w.atr[i]) } : null },
  { id: 'ausbruch', name: 'Ausbruch', art: 'kauft den Ausbruch nach der Ruhe', f: (w, i) => { const b = (j: number) => 4 * streu(w.c, j, 20) / mittel(w.c, j, 20); let s = 0; for (let j = i - 20; j < i; j++) s += b(j); const hoch = Math.max(...w.h.slice(i - 20, i)), tief = Math.min(...w.l.slice(i - 20, i)); return b(i - 1) < s / 20 && w.c[i] > hoch && w.v[i] > 1.3 * mittel(w.v, i, 20) ? { stop: Math.max(w.c[i] - w.atr[i], tief), ziel: w.c[i] + 2.5 * (hoch - tief) } : null; } },
];
export type Lauf = { id: string; name: string; art: string; rendite: number; trades: number; treffer: number; tief: number; kurve: number[] };
/** Einstieg zum nächsten Eröffnungskurs, Stop vor Ziel, 0.1 % Gebühr je Seite, 2 % Risiko pro Trade. */
export function teste(k: Kerze[], gebuehr = .001): { laeufe: Lauf[]; halten: number; haltenKurve: number[] } {
  const w = werte(k), sig = ema(w.m, 9), hist = w.m.map((x, i) => x - sig[i]), ab = 110;
  const laeufe = BOTS.map(b => {
    let geld = 1000, stueck = 0, stop = 0, ziel = 0, ein = 0, n = 0, gut = 0, hoch = 1000, tief = 0; const kurve: number[] = []; let auf: Signal = null;
    for (let i = ab; i < k.length; i++) {
      if (auf && !stueck) { const p = k[i].o, r = p - auf.stop; if (r > 0 && auf.ziel > p) { stueck = Math.min(geld * .02 / r, geld / (p * (1 + gebuehr))); ein = p * (1 + gebuehr); geld -= stueck * ein; stop = auf.stop; ziel = auf.ziel; } auf = null; }
      if (stueck) { const raus = k[i].l <= stop ? Math.min(stop, k[i].o) : k[i].h >= ziel ? Math.max(ziel, k[i].o) : 0; if (raus) { const e = raus * (1 - gebuehr); geld += stueck * e; n++; if (e > ein) gut++; stueck = 0; } }
      if (!stueck) auf = b.f(w, i, hist); const wert = geld + stueck * k[i].c; hoch = Math.max(hoch, wert); tief = Math.max(tief, 1 - wert / hoch); kurve.push(wert);
    }
    return { id: b.id, name: b.name, art: b.art, rendite: kurve.at(-1)! / 10 - 100, trades: n, treffer: n ? gut / n * 100 : 0, tief: tief * 100, kurve };
  }).sort((a, b) => b.rendite - a.rendite);
  const hk = k.slice(ab).map(x => x.c / k[ab].c * 1000); return { laeufe, halten: hk.at(-1)! / 10 - 100, haltenKurve: hk };
}
export const MAERKTE = { BTC: 'BTCUSDT', ETH: 'ETHUSDT', SOL: 'SOLUSDT' } as const;
export async function kurse(m: keyof typeof MAERKTE, hole: typeof fetch = (...x) => fetch(...x)): Promise<Kerze[]> {
  const r = await hole(`https://data-api.binance.vision/api/v3/klines?symbol=${MAERKTE[m]}&interval=4h&limit=1000`, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error('Kurse nicht erreichbar');
  return ((await r.json()) as any[]).map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] })).filter(x => x.c > 0);
}
/** Erzeugte Testkurse für die Vorschau ohne Netz. Kein echter Markt. */
export function testkurse(saat = 7, n = 1000): Kerze[] { let s = saat; const z = () => (s = s * 16807 % 2147483647) / 2147483647; let p = 100, d = 0; return Array.from({ length: n }, (_, i) => { if (i % 90 === 0) d = (z() - .42) * .006; const o = p; p = Math.max(5, p * (1 + d + (z() - .5) * .026)); return { t: i * 144e5, o, c: p, h: Math.max(o, p) * (1 + z() * .008), l: Math.min(o, p) * (1 - z() * .008), v: 100 + z() * 160 }; }); }
