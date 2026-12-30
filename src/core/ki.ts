// Rotator (CloneForge, OmniBrain, Employee): günstiges Bezahl-Modell zuerst, Gratis-Modelle als Reserve,
// Wechsel bei jedem Ausfall, Reparatur bewusst durch ein anderes Modell, Tageslimit in Dollar.
// Alles läuft direkt vom Gerät zum Anbieter. Modellnamen kommen live aus den Katalogen.
import { heute, type Ki } from './typen';

export type Art = 'idee' | 'denken' | 'code' | 'reparatur' | 'text' | 'chat';
export type Nachricht = { role: 'user' | 'assistant'; content: string };
export type Anfrage = { art: Art; system: string; verlauf: Nachricht[]; temperatur?: number; max?: number; meide?: string[]; onText?: (t: string) => void; signal?: AbortSignal };
export type Antwort = { text: string; modell: string; kosten: number; abgeschnitten: boolean };
export type Quelle = (a: Anfrage) => Promise<Antwort>;
export class KiFehler extends Error { constructor(m: string, public ende = false) { super(m); } }

type Kandidat = { anbieter: 'openrouter' | 'groq' | 'gemini'; id: string; rein: number; raus: number };
export type Modell = { id: string; context_length?: number; pricing?: { prompt?: string; completion?: string }; architecture?: { output_modalities?: string[] } };
const URLS = { openrouter: 'https://openrouter.ai/api/v1', groq: 'https://api.groq.com/openai/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta/openai' };
const BEZAHLT: Record<'code' | 'rest', RegExp[]> = { code: [/^deepseek\/deepseek-(v\d|chat)/, /^qwen\/qwen[\d.]*-coder/, /^google\/gemini-[\d.]+-flash/], rest: [/^deepseek\/deepseek-(v\d|chat)/, /^google\/gemini-[\d.]+-flash/] };
const GRATIS: Record<'code' | 'rest', RegExp[]> = { code: [/qwen.*coder/, /nemotron/, /gpt-oss-120b/, /laguna/, /./], rest: [/nemotron/, /gpt-oss-120b/, /cohere/, /qwen/, /./] };
const RAUS = /preview|image|audio|tts|whisper|guard|embed|vision|-vl|lyria|live|safeguard|orpheus|compound/;

export function rangliste(kat: Partial<Record<Kandidat['anbieter'], Modell[]>>, art: Art, nurGratis: boolean, siege: Record<string, number> = {}): Kandidat[] {
  const k = art === 'code' || art === 'reparatur' ? 'code' : 'rest';
  const p = (m: Modell, f: 'prompt' | 'completion') => Number(m.pricing?.[f] ?? NaN) * 1e6;
  const or = (kat.openrouter ?? []).filter(m => !RAUS.test(m.id) && (m.context_length ?? 1e6) >= 32000 && (m.architecture?.output_modalities ?? ['text']).join() === 'text');
  const neu = (x: Modell[]) => [...x].sort((q, r) => (siege[r.id] ?? 0) - (siege[q.id] ?? 0) || r.id.localeCompare(q.id, 'en', { numeric: true }));
  const nimm = (ms: Modell[], rs: RegExp[], je: number, anbieter: Kandidat['anbieter'], gratis: boolean): Kandidat[] => rs.flatMap(r => neu(ms.filter(m => r.test(m.id))).slice(0, je)).map(m => ({ anbieter, id: m.id, rein: gratis ? 0 : p(m, 'prompt'), raus: gratis ? 0 : p(m, 'completion') }));
  const bezahlt = nurGratis ? [] : nimm(or.filter(m => p(m, 'prompt') > 0 && p(m, 'prompt') <= 1 && p(m, 'completion') <= 4), BEZAHLT[k], 2, 'openrouter', false);
  const frei = [...nimm(or.filter(m => /:free$/.test(m.id)), GRATIS[k], 1, 'openrouter', true), ...nimm((kat.gemini ?? []).map(m => ({ ...m, id: m.id.replace(/^models\//, '') })).filter(m => !RAUS.test(m.id)), [/^gemini-[\d.]+-flash(-lite)?$/], 2, 'gemini', true), ...nimm((kat.groq ?? []).filter(m => !RAUS.test(m.id)), [/gpt-oss-120b/, /qwen/, /llama.*70b/], 1, 'groq', true)];
  return [...bezahlt, ...frei].filter((x, i, l) => l.findIndex(y => y.id === x.id && y.anbieter === x.anbieter) === i);
}

export function direkt(holeKi: () => { ki: Ki; siege: Record<string, number>; heute: number }, bucheKosten: (usd: number) => void, hole: typeof fetch = (...x) => fetch(...x)): Quelle {
  const kat: Partial<Record<Kandidat['anbieter'], Modell[]>> = {}; const pause = new Map<string, number>(); let geholt = 0, schluesselStand = '';
  const kataloge = async (ki: Ki) => {
    const stand = [ki.openrouter, ki.groq, ki.gemini].join();
    if (stand === schluesselStand && Date.now() - geholt < 36e5 && Object.keys(kat).length) return;
    for (const a of ['openrouter', 'groq', 'gemini'] as const) delete kat[a];
    await Promise.all((['openrouter', 'groq', 'gemini'] as const).filter(a => ki[a]).map(async a => { try { const r = await hole(URLS[a] + '/models', { headers: { Authorization: 'Bearer ' + ki[a] } }); if (r.ok) kat[a] = (await r.json()).data ?? []; } catch { /* nächster Anbieter */ } }));
    if (Object.keys(kat).length) { geholt = Date.now(); schluesselStand = stand; }
  };
  return async a => {
    const { ki, siege, heute: aus } = holeKi();
    if (!ki.openrouter && !ki.groq && !ki.gemini) throw new KiFehler('Noch kein KI-Schlüssel eingetragen.', true);
    await kataloge(ki);
    const leer = aus >= ki.limit; const alle = rangliste(kat, a.art, ki.nurGratis || leer, siege);
    const frisch = (k: Kandidat) => (pause.get(k.anbieter + k.id) ?? 0) < Date.now();
    const plan = [...alle.filter(k => frisch(k) && !a.meide?.includes(k.id)), ...alle.filter(k => frisch(k) && a.meide?.includes(k.id))].slice(0, 8);
    if (!plan.length) throw new KiFehler(leer ? 'Dein Tageslimit ist erreicht und gerade ist kein Gratis-Modell frei.' : alle.length ? 'Alle Modelle machen gerade Pause. Versuch es in 2 Minuten nochmal.' : 'KI nicht erreichbar. Prüf Internet und Schlüssel.');
    let letzter = ''; const tot = new Set<string>();
    for (const m of plan) {
      if (tot.has(m.anbieter)) continue;
      const stop = new AbortController(); const weg = () => stop.abort(); a.signal?.addEventListener('abort', weg); let uhr = setTimeout(weg, 60000);
      try {
        const r = await hole(URLS[m.anbieter] + '/chat/completions', { method: 'POST', signal: stop.signal, headers: { Authorization: 'Bearer ' + ki[m.anbieter], 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m.id, stream: true, max_tokens: a.max ?? 4000, temperature: a.temperatur ?? .6, messages: [{ role: 'system', content: a.system }, ...a.verlauf], ...(m.anbieter === 'openrouter' ? { usage: { include: true } } : { stream_options: { include_usage: true } }) }) });
        if (r.status === 401 || r.status === 403) { tot.add(m.anbieter); throw new Error('Schlüssel abgelehnt'); }
        if (r.status === 402) { for (const k of alle) if (k.rein && k.anbieter === m.anbieter) pause.set(k.anbieter + k.id, Date.now() + 6e5); throw new Error('Guthaben leer'); }
        if (!r.ok || !r.body) throw new Error('Fehler ' + r.status);
        const l = r.body.getReader(), dec = new TextDecoder(); let puffer = '', text = '', usd = -1, ende = '', nutz: any;
        for (;;) {
          const { done, value } = await l.read(); if (done) break; clearTimeout(uhr); uhr = setTimeout(weg, 60000);
          puffer += dec.decode(value, { stream: true }); const z = puffer.split('\n'); puffer = z.pop()!;
          for (const s of z) { const x = s.trim(); if (!x.startsWith('data:') || x === 'data: [DONE]') continue; let j: any; try { j = JSON.parse(x.slice(5)); } catch { continue; } if (j.error) throw new Error(j.error.message ?? 'Abbruch'); const c = j.choices?.[0]; if (c?.delta?.content) { text += c.delta.content; a.onText?.(text); } if (c?.finish_reason) ende = c.finish_reason; if (j.usage) { nutz = j.usage; if (typeof j.usage.cost === 'number') usd = j.usage.cost; } }
        }
        if (usd < 0) usd = ((nutz?.prompt_tokens ?? 0) * m.rein + (nutz?.completion_tokens ?? 0) * m.raus) / 1e6; if (usd > 0) bucheKosten(usd);
        if (!text.trim()) throw new Error('leere Antwort');
        return { text, modell: m.id, kosten: usd, abgeschnitten: ende === 'length' };
      } catch (e: any) {
        if (a.signal?.aborted) throw new KiFehler('Gestoppt.', true);
        letzter = e.name === 'AbortError' ? 'keine Antwort' : e.message; pause.set(m.anbieter + m.id, Math.max(pause.get(m.anbieter + m.id) ?? 0, Date.now() + 9e4)); a.onText?.('');
      } finally { clearTimeout(uhr); a.signal?.removeEventListener('abort', weg); }
    }
    throw new KiFehler('Kein Modell hat geliefert (' + letzter + ').', letzter === 'Schlüssel abgelehnt');
  };
}
/** In der Claude-Vorschau antwortet Claude selbst, ganz ohne Schlüssel. */
export function claude(sample: any): Quelle {
  return async a => {
    const v = a.verlauf.map((m, i) => i ? m : { ...m, content: a.system + '\n\n---\n\n' + m.content });
    try { const r = await sample(v, { signal: a.signal, modelTier: 'default', cache: false, onText: ({ text }: { text: string }) => a.onText?.(text) }); return { text: r.text, modell: 'Claude (Vorschau)', kosten: 0, abgeschnitten: !!r.truncated }; }
    catch (e: any) { if (a.signal?.aborted) throw new KiFehler('Gestoppt.', true); throw new KiFehler(e?.code === 'rate_limited' ? 'Claude braucht eine Pause. Versuch es gleich nochmal.' : e?.code === 'not_granted' ? 'Du hast der Vorschau die KI nicht erlaubt.' : 'KI-Fehler: ' + (e?.message ?? e?.code ?? 'unbekannt'), true); }
  };
}
/** Schreibt lange Antworten weiter, wenn das Modell mitten im Code abbricht. */
export async function lang(q: Quelle, a: Anfrage, fertig: (t: string) => boolean): Promise<Antwort> {
  let r = await q(a), t = r.text, k = r.kosten;
  for (let i = 0; i < 3 && !fertig(t) && (r.abgeschnitten || t.length > 3000); i++) {
    const vor = t; r = await q({ ...a, verlauf: [...a.verlauf, { role: 'assistant', content: vor }, { role: 'user', content: 'Du wurdest abgeschnitten. Schreib exakt ab dem letzten Zeichen weiter. Keine Wiederholung, keine Erklärung, kein Codeblock-Zeichen.' }], onText: x => a.onText?.(vor + x) });
    t = naht(vor, r.text.replace(/^```\w*\n?/, '')); k += r.kosten;
  }
  return { ...r, text: t, kosten: k };
}
export function naht(a: string, b: string) { for (let n = Math.min(400, a.length, b.length); n > 11; n--) if (a.endsWith(b.slice(0, n))) return a + b.slice(n); return a + b; }
export function json(t: string): any {
  const x = t.replace(/^[\s\S]*?```(?:json)?\s*\n(?=\s*\{)/, '').replace(/```[\s\S]*$/, ''); const i = x.indexOf('{'), j = x.lastIndexOf('}');
  if (i < 0 || j < i) throw new Error('Antwort ohne JSON'); const s = x.slice(i, j + 1);
  try { return JSON.parse(s); } catch { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1').replace(/[\u0000-\u001f]+/g, ' ')); }
}
export function htmlAus(t: string) { const i = t.search(/<!doctype html|<html[\s>]/i); if (i < 0) return ''; const j = t.toLowerCase().lastIndexOf('</html>'); return (j < 0 ? t.slice(i).replace(/```\s*$/, '') : t.slice(i, j + 7)).trim(); }
export const tagesausgabe = (a: { tag: string; usd: number }) => a.tag === heute() ? a.usd : 0;
