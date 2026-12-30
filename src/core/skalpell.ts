// Skalpell: Die KI schreibt nur die geänderten Stellen statt der ganzen App.
// Das ist billiger und schneller, und lange Apps werden nicht mehr mitten im Code abgeschnitten.
const BLOCK = /<{5,}\s*SUCHE[^\n]*\n([\s\S]*?)\n?={5,}[^\n]*\n([\s\S]*?)\n?>{5,}\s*ERSETZE/g;
export type Schnitt = { html: string; treffer: number; daneben: string[] };
export function schneide(html: string, antwort: string): Schnitt {
  let h = html, treffer = 0; const daneben: string[] = [];
  for (const [, suche, neu] of antwort.replace(/\r\n/g, '\n').matchAll(BLOCK)) {
    const ort = finde(h, suche); if (!ort) { daneben.push(suche.trim().slice(0, 80)); continue; }
    h = h.slice(0, ort[0]) + neu + h.slice(ort[1]); treffer++;
  }
  return { html: h, treffer, daneben };
}
/** Genau eine Fundstelle, sonst nichts. Einrückung und Leerzeichen am Rand dürfen abweichen. */
function finde(h: string, s: string): [number, number] | null {
  if (!s.trim()) return null; const i = h.indexOf(s); if (i >= 0) return h.indexOf(s, i + 1) < 0 ? [i, i + s.length] : null;
  const z = h.split('\n'), q = s.split('\n').map(x => x.trim()); while (q.length && !q[0]) q.shift(); while (q.length && !q[q.length - 1]) q.pop();
  let fund = -1; for (let k = 0; k + q.length <= z.length; k++) if (q.every((x, n) => z[k + n].trim() === x)) { if (fund >= 0) return null; fund = k; }
  if (fund < 0) return null; const von = z.slice(0, fund).join('\n').length + (fund ? 1 : 0); return [von, von + z.slice(fund, fund + q.length).join('\n').length];
}
