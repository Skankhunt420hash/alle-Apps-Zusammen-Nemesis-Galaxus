// Rotator (CloneForge, OmniBrain, Employee): günstiges Bezahl-Modell zuerst, Gratis-Modelle als Reserve,
// Wechsel bei jedem Ausfall, Reparatur bewusst durch ein anderes Modell, Tageslimit in Dollar.
// Alles läuft direkt vom Gerät zum Anbieter. Modellnamen kommen live aus den Katalogen.
import { heute, type Ki } from './typen';

export type Art = 'idee' | 'denken' | 'code' | 'reparatur' | 'text' | 'chat';
export type Nachricht = { role: 'user' | 'assistant'; content: string };
export type Anfrage = { art: Art; system: string; verlauf: Nachricht[]; temperatur?: number; max?: number; meide?: string[]; onText?: (t: string) => void; signal?: AbortSignal };
export type Antwort = { text: string; modell: string; kosten: number; abgeschnitten: boolean; /** Freiwillig am Zeilenende aufgehört, nicht mitten im Wort */ teil?: boolean };
export type Quelle = (a: Anfrage) => Promise<Antwort>;
export class KiFehler extends Error { /** nach: in so vielen Millisekunden lohnt sich der nächste Versuch */ constructor(m: string, public ende = false, public nach = 0) { super(m); } }

export type Anbieter = 'openrouter' | 'groq' | 'gemini';
type Kandidat = { anbieter: Anbieter; id: string; rein: number; raus: number; grenze?: number };
export type Modell = { id: string; context_length?: number; pricing?: { prompt?: string; completion?: string }; architecture?: { output_modalities?: string[] }; top_provider?: { max_completion_tokens?: number | null } };
const URLS = { openrouter: 'https://openrouter.ai/api/v1', groq: 'https://api.groq.com/openai/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta/openai' };
const BEZAHLT: Record<'code' | 'rest', RegExp[]> = { code: [/^deepseek\/deepseek-(v\d|chat)/, /^qwen\/qwen[\d.]*-coder/, /^google\/gemini-[\d.]+-flash/], rest: [/^deepseek\/deepseek-(v\d|chat)/, /^google\/gemini-[\d.]+-flash/] };
const GRATIS: Record<'code' | 'rest', RegExp[]> = { code: [/qwen.*coder/, /nemotron/, /gpt-oss-120b/, /laguna/, /./], rest: [/nemotron/, /gpt-oss-120b/, /cohere/, /qwen/, /./] };
const RAUS = /preview|image|audio|tts|whisper|guard|embed|vision|-vl|lyria|live|safeguard|orpheus|compound/;

export function rangliste(kat: Partial<Record<Kandidat['anbieter'], Modell[]>>, art: Art, nurGratis: boolean, siege: Record<string, number> = {}): Kandidat[] {
  const k = art === 'code' || art === 'reparatur' ? 'code' : 'rest';
  const p = (m: Modell, f: 'prompt' | 'completion') => Number(m.pricing?.[f] ?? NaN) * 1e6;
  const or = (kat.openrouter ?? []).filter(m => !RAUS.test(m.id) && (m.context_length ?? 1e6) >= 32000 && (m.architecture?.output_modalities ?? ['text']).join() === 'text');
  const neu = (x: Modell[]) => [...x].sort((q, r) => (siege[r.id] ?? 0) - (siege[q.id] ?? 0) || r.id.localeCompare(q.id, 'en', { numeric: true }));
  const nimm = (ms: Modell[], rs: RegExp[], je: number, anbieter: Kandidat['anbieter'], gratis: boolean): Kandidat[] => rs.flatMap(r => neu(ms.filter(m => r.test(m.id))).slice(0, je)).map(m => ({ anbieter, id: m.id, rein: gratis ? 0 : p(m, 'prompt'), raus: gratis ? 0 : p(m, 'completion'), ...(m.top_provider?.max_completion_tokens ? { grenze: m.top_provider.max_completion_tokens } : {}) }));
  const bezahlt = nurGratis ? [] : nimm(or.filter(m => p(m, 'prompt') > 0 && p(m, 'prompt') <= 1 && p(m, 'completion') <= 4), BEZAHLT[k], 2, 'openrouter', false);
  const frei = [...nimm(or.filter(m => /:free$/.test(m.id)), GRATIS[k], 1, 'openrouter', true), ...nimm((kat.gemini ?? []).map(m => ({ ...m, id: m.id.replace(/^models\//, '') })).filter(m => !RAUS.test(m.id)), [/^gemini-[\d.]+-flash(-lite)?$/], 2, 'gemini', true), ...nimm((kat.groq ?? []).filter(m => !RAUS.test(m.id)), [/gpt-oss-120b/, /qwen/, /llama.*70b/], 1, 'groq', true)];
  return [...bezahlt, ...frei].filter((x, i, l) => l.findIndex(y => y.id === x.id && y.anbieter === x.anbieter) === i);
}

export type Zustand = Record<Anbieter, 'leer' | 'ok' | 'abgelehnt' | 'weg'>;
export type Direkt = Quelle & { /** Vergisst Pausen und Kataloge und prüft jeden Schlüssel echt. */ untersuche: () => Promise<{ zustand: Zustand; code: number; text: number }> };
const ALLE = ['openrouter', 'groq', 'gemini'] as const;
export function direkt(holeKi: () => { ki: Ki; siege: Record<string, number>; heute: number }, bucheKosten: (usd: number) => void, hole: typeof fetch = (...x) => fetch(...x)): Direkt {
  type Fach = { schluessel: string; am: number; ms?: Modell[]; stand: 'ok' | 'abgelehnt' | 'weg' };
  const kat: Partial<Record<Anbieter, Fach>> = {}, laeuft: Partial<Record<Anbieter, Promise<void>>> = {}, pause = new Map<string, number>();
  const frage = async (url: string, k: string) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { return await hole(url, { headers: { Authorization: 'Bearer ' + k }, signal: c.signal }); } finally { clearTimeout(t); } };
  const katalog = (a: Anbieter, k: string) => laeuft[a] ??= (async () => {
    const alt = kat[a]?.schluessel === k ? kat[a]!.ms : undefined;
    try { const r = await frage(URLS[a] + '/models', k); const ms = r.ok ? (await r.json()).data : undefined; kat[a] = { schluessel: k, am: Date.now(), ms: Array.isArray(ms) ? ms : alt, stand: r.ok ? 'ok' : [400, 401, 403].includes(r.status) ? 'abgelehnt' : 'weg' }; }
    catch { kat[a] = { schluessel: k, am: Date.now(), ms: alt, stand: 'weg' }; }
  })().finally(() => { delete laeuft[a]; });
  // Gleichzeitige Anfragen teilen sich denselben Abruf. Ein ausgefallener Anbieter wird nach einer Minute wieder gefragt, nicht erst nach einer Stunde.
  const kataloge = (ki: Ki) => Promise.all(ALLE.filter(a => ki[a]).map(async a => { const k = kat[a]; if (k?.schluessel === ki[a] && Date.now() - k.am < (k.stand === 'ok' ? 36e5 : 6e4)) return; await laeuft[a]; if (kat[a]?.schluessel !== ki[a] || kat[a] === k) await katalog(a, ki[a]); }));
  const modelle = (ki: Ki) => Object.fromEntries(ALLE.filter(a => ki[a] && kat[a]?.schluessel === ki[a] && kat[a]!.ms).map(a => [a, kat[a]!.ms!])) as Partial<Record<Anbieter, Modell[]>>;
  const rufe: Quelle = async a => {
    const { ki, siege, heute: aus } = holeKi();
    if (!ki.openrouter && !ki.groq && !ki.gemini) throw new KiFehler('Noch kein KI-Schlüssel eingetragen.', true);
    await kataloge(ki); if (a.signal?.aborted) throw new KiFehler('Gestoppt.', true);
    const leer = aus >= ki.limit; const alle = rangliste(modelle(ki), a.art, ki.nurGratis || leer, siege);
    const frisch = (k: Kandidat) => (pause.get(k.anbieter + k.id) ?? 0) < Date.now();
    const naechstes = (l: Kandidat[]) => Math.max(1000, Math.min(...l.map(k => pause.get(k.anbieter + k.id) ?? 0)) - Date.now() + 500);
    const plan = [...alle.filter(k => frisch(k) && !a.meide?.includes(k.id)), ...alle.filter(k => frisch(k) && a.meide?.includes(k.id))].slice(0, 8);
    if (!plan.length) {
      if (leer) throw new KiFehler('Dein Tageslimit ist erreicht und gerade ist kein Gratis-Modell frei.', true);
      if (alle.length) throw new KiFehler('Alle Modelle machen gerade Pause.', false, naechstes(alle));
      const eingetragen = ALLE.filter(x => ki[x]); throw eingetragen.every(x => kat[x]?.stand === 'abgelehnt') ? new KiFehler('Dein KI-Schlüssel wird abgelehnt. Trag ihn unter Mehr neu ein.', true) : new KiFehler('KI nicht erreichbar. Prüf Internet und Schlüssel.');
    }
    let letzter = '', tote = 0; const tot = new Set<string>();
    for (const m of plan) {
      if (tot.has(m.anbieter)) continue;
      const stop = new AbortController(); const weg = () => stop.abort(); a.signal?.addEventListener('abort', weg); let uhr = setTimeout(weg, 60000), ruhe = 9e4;
      let text = '', usd = -1, gebucht = false, nutz: any;
      const buche = () => { if (gebucht) return; gebucht = true; if (usd < 0) usd = m.rein || m.raus ? ((nutz?.prompt_tokens ?? (text ? (a.system.length + a.verlauf.reduce((n, x) => n + x.content.length, 0)) / 3.6 : 0)) * m.rein + (nutz?.completion_tokens ?? text.length / 3.6) * m.raus) / 1e6 : 0; if (usd > 0) bucheKosten(usd); };
      try {
        const r = await hole(URLS[m.anbieter] + '/chat/completions', { method: 'POST', signal: stop.signal, headers: { Authorization: 'Bearer ' + ki[m.anbieter], 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m.id, stream: true, max_tokens: Math.min(a.max ?? 4000, m.grenze ?? 1e9), temperature: a.temperatur ?? .6, messages: [{ role: 'system', content: a.system }, ...a.verlauf], ...(m.anbieter === 'openrouter' ? { usage: { include: true } } : { stream_options: { include_usage: true } }) }) });
        if (r.status === 401 || r.status === 403) { tot.add(m.anbieter); tote++; throw new Error('Schlüssel abgelehnt'); }
        if (r.status === 402) { for (const k of alle) if (k.rein && k.anbieter === m.anbieter) pause.set(k.anbieter + k.id, Date.now() + 6e5); throw new Error('Guthaben leer'); }
        if (r.status === 429) ruhe = Math.max(ruhe, Math.min(36e5, (Number(r.headers.get('retry-after')) || 0) * 1000));
        if (r.status >= 500) ruhe = 2e4; if (!r.ok || !r.body) throw new Error('Fehler ' + r.status);
        const l = r.body.getReader(), dec = new TextDecoder(); let puffer = '', ende = '', leben = Date.now();
        const zeile = (s: string) => {
          const x = s.trim(); if (!x.startsWith('data:') || x === 'data: [DONE]') return; let j: any; try { j = JSON.parse(x.slice(5)); } catch { return; }
          if (j.usage) { nutz = j.usage; if (typeof j.usage.cost === 'number') usd = j.usage.cost; } if (j.error) throw new Error(j.error.message ?? 'Abbruch');
          const c = j.choices?.[0]; if (c?.delta?.content || c?.delta?.reasoning || c?.delta?.reasoning_content) leben = Date.now(); if (c?.delta?.content) { text += c.delta.content; a.onText?.(text); } if (c?.finish_reason) ende = c.finish_reason;
        };
        for (;;) {
          const { done, value } = await l.read(); if (done) { zeile(puffer); break; } clearTimeout(uhr); uhr = setTimeout(weg, 60000);
          puffer += dec.decode(value, { stream: true }); const z = puffer.split('\n'); puffer = z.pop()!; z.forEach(zeile);
          // Manche Anbieter senden nur Lebenszeichen und nie Text. Das zählt nicht als Antwort.
          if (Date.now() - leben > 12e4) { stop.abort(); throw new Error('keine Antwort'); }
        }
        buche(); if (!text.trim()) throw new Error('leere Antwort');
        return { text, modell: m.id, kosten: usd, abgeschnitten: ende === 'length' };
      } catch (e: any) {
        buche(); if (a.signal?.aborted) throw new KiFehler('Gestoppt.', true);
        letzter = e.name === 'AbortError' ? 'keine Antwort' : e.message; pause.set(m.anbieter + m.id, Math.max(pause.get(m.anbieter + m.id) ?? 0, Date.now() + ruhe)); a.onText?.('');
      } finally { clearTimeout(uhr); a.signal?.removeEventListener('abort', weg); }
    }
    throw new KiFehler('Kein Modell hat geliefert (' + letzter + ').', tote > 0 && plan.every(m => tot.has(m.anbieter)), naechstes(alle));
  };
  return Object.assign(rufe, {
    untersuche: async () => {
      const { ki } = holeKi(); pause.clear(); for (const a of ALLE) delete kat[a]; await kataloge(ki); const zustand = { openrouter: 'leer', groq: 'leer', gemini: 'leer' } as Zustand; for (const a of ALLE) if (ki[a]) zustand[a] = kat[a]?.stand ?? 'weg';
      // Die Modell-Liste von OpenRouter ist öffentlich und sagt nichts über den Schlüssel aus.
      if (zustand.openrouter === 'ok') try { const r = await frage(URLS.openrouter + '/key', ki.openrouter); if (r.status === 401 || r.status === 403) zustand.openrouter = 'abgelehnt'; } catch { /* Netz eben weg, der Katalog kam aber */ }
      const gut = Object.fromEntries(Object.entries(modelle(ki)).filter(([a]) => zustand[a as Anbieter] === 'ok')); return { zustand, code: rangliste(gut, 'code', ki.nurGratis).length, text: rangliste(gut, 'denken', ki.nurGratis).length };
    },
  });
}
const TEILE = '\n\nLIEFERUNG IN TEILEN: Schreib pro Antwort höchstens etwa 130 Zeilen und hör am Ende einer vollständigen Zeile auf. Danach bekommst du «weiter» und schreibst mit der nächsten Zeile fort. Fang sofort mit dem Code an. Halte die App kompakt, höchstens etwa 450 Zeilen. Die letzte Antwort endet mit </html>.';
const STILLE = 33e4;
/** In der Claude-Vorschau antwortet Claude selbst, ganz ohne Schlüssel. Jede Antwort ist dort auf etwa fünf Minuten begrenzt,
 *  und manche Geräte zeigen den Text erst am Schluss. Darum entstehen ganze Apps in kurzen Teilen. */
export function claude(sample: any, stille = STILLE): Quelle {
  return async a => {
    const ganz = (a.art === 'code' || a.art === 'reparatur') && (a.max ?? 0) >= 16000;
    const v = a.verlauf.map((m, i) => i ? m : { ...m, content: a.system + '\n\n---\n\n' + m.content + (ganz ? TEILE : '') });
    const frage = async (stufe: string) => {
      const c = new AbortController(), weg = () => c.abort(); a.signal?.addEventListener('abort', weg); let teil = '', leben = Date.now(), still: () => void = () => {};
      // Wird das Handy weggelegt, reisst die Verbindung manchmal ohne Meldung ab. Dann nicht ewig warten.
      const tot = new Promise<never>((_, nein) => { still = () => { c.abort(); nein({ code: 'upstream_error', message: 'keine Antwort' }); }; }), wache = setInterval(() => { if (Date.now() - leben > stille) still(); }, Math.min(5000, stille / 2));
      try { const r = await Promise.race([sample(v, { signal: c.signal, modelTier: stufe, ...(a.art === 'code' || a.art === 'reparatur' ? { effort: 'low' } : {}), cache: false, onText: ({ text }: { text: string }) => { teil = text; leben = Date.now(); a.onText?.(text); } }), tot]) as any; return { text: String(r.text), modell: 'Claude (Vorschau)', kosten: 0, abgeschnitten: !!r.truncated || ganz && !/<\/html>/i.test(r.text), teil: !r.truncated }; }
      catch (e: any) { const t = e?.code === 'refused' ? '' : e?.text || teil; if (ganz && !a.signal?.aborted && t.length > 400) return { text: t, modell: 'Claude (Vorschau)', kosten: 0, abgeschnitten: true }; throw e; }
      finally { clearInterval(wache); a.signal?.removeEventListener('abort', weg); }
    };
    const leer = (e: any) => !a.signal?.aborted && ['upstream_error', 'empty_completion'].includes(e?.code);
    try { try { return await frage('default'); } catch (e) { if (!ganz || !leer(e)) throw e; return await frage('quick'); } }
    catch (e: any) { if (a.signal?.aborted) throw new KiFehler('Gestoppt.', true); throw new KiFehler(e?.reason === 'usage_limit' ? 'Dein Claude-Kontingent ist gerade aufgebraucht. Drück später auf «Weitermachen».' : e?.code === 'rate_limited' ? 'Claude braucht eine Pause.' : e?.code === 'not_granted' ? 'Du hast der Vorschau die KI nicht erlaubt.' : leer(e) ? 'Claude hat nicht geantwortet.' : 'KI-Fehler: ' + (e?.message ?? e?.code ?? 'unbekannt'), e?.reason === 'usage_limit' || !(e?.code === 'rate_limited' || leer(e)), e?.code === 'rate_limited' ? 3e4 : 0); }
  };
}
/** Schreibt lange Antworten weiter, bis sie fertig sind. Fällt ein Teil aus, bleibt alles Bisherige und nur dieser Teil kommt nochmal. */
export async function lang(q: Quelle, a: Anfrage, fertig: (t: string) => boolean): Promise<Antwort> {
  let r = await q(a), t = r.text, k = r.kosten, pannen = 0;
  for (let i = 0; i < 9 && !fertig(t) && (r.abgeschnitten || t.length > 3000); i++) {
    const vor = t.replace(/\n?```\s*$/, ''), ganzeZeile = !!r.teil; a.onText?.(vor);
    try { r = await q({ ...a, verlauf: [...a.verlauf, { role: 'assistant', content: vor }, { role: 'user', content: ganzeZeile ? 'weiter: Schreib mit der nächsten Zeile fort. Keine Wiederholung, keine Erklärung, kein Codeblock-Zeichen.' : 'Du wurdest abgeschnitten. Schreib exakt ab dem letzten Zeichen weiter. Keine Wiederholung, keine Erklärung, kein Codeblock-Zeichen.' }], onText: x => a.onText?.(vor + (ganzeZeile ? '\n' : '') + x) }); }
    catch (e: any) { if (e?.ende || ++pannen > 2) throw e; continue; }
    const neu = r.text.replace(/^\s*```\w*\n?/, ''); t = naht(vor, neu); if (ganzeZeile && t === vor + neu) t = vor + '\n' + neu; k += r.kosten;
  }
  return { ...r, text: t, kosten: k };
}
export function naht(a: string, b: string) { for (let n = Math.min(400, a.length, b.length); n > 11; n--) if (a.endsWith(b.slice(0, n))) return a + b.slice(n); return a + b; }
/** Findet das grösste gültige JSON-Objekt, auch zwischen Geplauder, Denknotizen und Codeblöcken. */
export function json(t: string): any {
  const x = t.replace(/<think>[\s\S]*?<\/think>/gi, ''); let bestes: any, laenge = 0;
  for (let i = x.indexOf('{'); i >= 0; i = x.indexOf('{', i + 1)) {
    let tief = 0, inText = false, j = i; for (; j < x.length; j++) { const c = x[j]; if (inText) { if (c === '\\') j++; else if (c === '"') inText = false; } else if (c === '"') inText = true; else if (c === '{') tief++; else if (c === '}' && !--tief) break; }
    if (j >= x.length) continue; const s = x.slice(i, j + 1); let r: any;
    try { r = JSON.parse(s); } catch { try { r = JSON.parse(s.replace(/,\s*([}\]])/g, '$1').replace(/[\u0000-\u001f]+/g, ' ')); } catch { continue; } }
    if (s.length > laenge) { bestes = r; laenge = s.length; } i = j;
  }
  if (!laenge) throw new Error('Antwort ohne JSON'); return bestes;
}
export function htmlAus(t: string) { const i = t.search(/<!doctype html|<html[\s>]/i); if (i < 0) return ''; const j = t.toLowerCase().lastIndexOf('</html>'); return (j < 0 ? t.slice(i).replace(/```\s*$/, '') : t.slice(i, j + 7)).trim(); }
export const tagesausgabe = (a: { tag: string; usd: number }) => a.tag === heute() ? a.usd : 0;
