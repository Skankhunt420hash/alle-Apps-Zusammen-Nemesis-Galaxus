/** Erste Hilfe ohne KI und ohne Kosten: nur Dinge, bei denen die richtige Lösung eindeutig ist. */
export function ersteHilfe(html: string, name = 'App'): { html: string; taten: string[] } {
  let h = html.trim(); const t: string[] = []; const sicher = name.replace(/[<>&"]/g, '');
  const kopf = (x: string) => { h = /<head(?:\s[^>]*)?>/i.test(h) ? h.replace(/<head(?:\s[^>]*)?>/i, m => m + x) : h.replace(/<html(?:\s[^>]*)?>/i, m => `${m}<head>${x}</head>`); };
  if (!/<html[\s>]/i.test(h)) return { html, taten: [] };
  if (!/^<!doctype html/i.test(h)) { h = '<!DOCTYPE html>\n' + h.replace(/^[\s\S]*?(?=<html[\s>])/i, ''); t.push('Dokumenttyp ergänzt'); }
  if (!/<\/html>\s*$/i.test(h) && /<\/script>\s*(<\/body>)?\s*$/i.test(h)) { h += (/<\/body>\s*$/i.test(h) ? '' : '\n</body>') + '\n</html>'; t.push('Fehlendes Ende ergänzt'); }
  if (!/name=["']?viewport/i.test(h)) { kopf('<meta name="viewport" content="width=device-width,initial-scale=1">'); t.push('Handy-Ansicht eingeschaltet'); }
  if (!/<title>[^<]{2,}<\/title>/i.test(h)) { h = h.replace(/<title>[^<]*<\/title>/i, ''); kopf(`<title>${sicher}</title>`); t.push('Titel gesetzt'); }
  const vor = h; h = h.replace(/<link\b[^>]*href\s*=\s*["'](?:https?:)?\/\/[^>]*>/gi, '').replace(/@import\s+(?:url\()?\s*["']?(?:https?:)?\/\/[^;]*;/gi, ''); if (h !== vor) t.push('Verweise ins Internet entfernt');
  return t.length ? { html: h, taten: t } : { html, taten: [] };
}
