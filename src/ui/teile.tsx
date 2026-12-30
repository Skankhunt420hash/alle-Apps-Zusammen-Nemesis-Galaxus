import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowLeft, Copy, X } from 'lucide-react';
import type { Agent } from '../core/typen';
import { kopiere } from '../plattform';
export const gehe = (s: string) => { location.hash = s; };
/** Schliesst ein offenes Fenster. Für die Zurück-Taste auf Android. */
export const schliesse = () => { if (!document.querySelector('.dl,.vollbild')) return false; dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; };
export const useOrt = () => { const h = useSyncExternalStore(f => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, () => location.hash.slice(1)) || 'galaxie'; const i = h.indexOf('-'); return i < 0 ? { seite: h, id: '' } : { seite: h.slice(0, i), id: h.slice(i + 1) }; };
let zeige: (t: string) => void = () => {}, frag: (x: Frage | null) => void = () => {}; type Frage = { t: string; ja: string; ok: (v: boolean) => void };
export const toast = (t: string) => zeige(t); export const frage = (t: string, ja = 'Ja') => new Promise<boolean>(ok => frag({ t, ja, ok }));
/** Führt etwas aus und zeigt Fehler als Meldung. Fehlt Pro, geht es zur Pro-Seite. */
export const versuche = async (f: () => unknown) => { try { await f(); } catch (e: any) { toast(e?.message ?? 'Das hat nicht geklappt.'); if (e?.pro) gehe('pro'); } };
export function Meldungen() {
  const [t, setT] = useState(''), [f, setF] = useState<Frage | null>(null); const uhr = useRef(0); useEffect(() => { zeige = x => { setT(x); clearTimeout(uhr.current); uhr.current = window.setTimeout(() => setT(''), 2800); }; frag = setF; }, []); const ende = (v: boolean) => { f?.ok(v); setF(null); };
  return <>{t && <div className="toast" role="status">{t}</div>}{f && <Blatt titel={f.t} zu={() => ende(false)}><div className="reihe"><button className="btn" onClick={() => ende(false)}>Abbrechen</button><button className="btn sig" onClick={() => ende(true)}>{f.ja}</button></div></Blatt>}</>;
}
export function Blatt({ titel, zu, children }: { titel: string; zu: () => void; children: ReactNode }) {
  const r = useRef<HTMLDivElement>(null), z = useRef(zu); z.current = zu; useEffect(() => { const vor = document.activeElement as HTMLElement | null; r.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') z.current(); }; addEventListener('keydown', k); return () => { removeEventListener('keydown', k); vor?.focus?.(); }; }, []);
  return <div className="dl" onClick={e => { if (e.target === e.currentTarget) zu(); }}><div role="dialog" aria-modal="true" aria-label={titel} tabIndex={-1} ref={r}><div className="zw"><h2>{titel}</h2><button className="ico" aria-label="Schliessen" onClick={zu}><X /></button></div>{children}</div></div>;
}
export const Seite = ({ titel, zurueck, rechts, children }: { titel: string; zurueck?: string; rechts?: ReactNode; children: ReactNode }) => <main className="seite"><header>{zurueck && <button className="ico" aria-label="Zurück" onClick={() => gehe(zurueck)}><ArrowLeft /></button>}<h1>{titel}</h1>{rechts}</header>{children}</main>;
export const Feld = ({ l, wert, setze, viel, ...r }: { l: string; wert: string; setze: (s: string) => void; viel?: number } & Record<string, any>) => <label>{l}{viel ? <textarea rows={viel} value={wert} onChange={e => setze(e.target.value)} {...r} /> : <input value={wert} onChange={e => setze(e.target.value)} {...r} />}</label>;
export const Haken = ({ l, an, setze }: { l: ReactNode; an: boolean; setze: (b: boolean) => void }) => <label className="hak"><input type="checkbox" role="switch" checked={an} onChange={e => setze(e.target.checked)} /><span>{l}</span></label>;
export const Wahl = <X extends string>({ werte, wert, setze, l }: { werte: [X, string][]; wert: X; setze: (t: X) => void; l: string }) => <div className="wahl" role="group" aria-label={l}>{werte.map(([k, n]) => <button key={k} aria-pressed={k === wert} onClick={() => setze(k)}>{n}</button>)}</div>;
export const Kopie = ({ t }: { t: string }) => <button className="btn klein" onClick={async () => toast(await kopiere(t) ? 'Kopiert' : 'Kopieren geht hier nicht')}><Copy size={16} />Kopieren</button>;
/** Jeder Agent bekommt sein Gesicht aus seiner DNA. */
export function Robo({ a, g = 72 }: { a: Pick<Agent, 'dna' | 'farbe' | 'name'>; g?: number }) {
  const { dna: d, farbe: f } = a, b = 48 + d.fuehrung * .16, h = 40 + d.analyse * .14, x = 50 - b / 2, y = 56 - h / 2, r = 6 + d.kreativ * .15, augen = d.neugier > 86 ? 3 : 2, ag = 5 + d.neugier * .035, zick = d.mut > 80;
  return <svg className="robo" width={g} height={g} viewBox="0 0 100 100" aria-hidden="true">
    <path d={zick ? 'M50 30 42 20h14L48 6' : 'M50 30V12'} stroke={f} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx={zick ? 48 : 50} cy="8" r="5" fill="#f4efe0" />
    <rect x={x - 6} y={y + h * .35} width="8" height={h * .34} rx="3" fill={f} opacity=".65" /><rect x={x + b - 2} y={y + h * .35} width="8" height={h * .34} rx="3" fill={f} opacity=".65" />
    <rect x={x} y={y} width={b} height={h} rx={r} fill={f} /><rect x={x + 6} y={y + 8} width={b - 12} height={h * .46} rx={r * .7} fill="#08201f" />
    {Array.from({ length: augen }, (_, i) => <circle key={i} cx={50 + (i - (augen - 1) / 2) * (b - 18) / augen} cy={y + 8 + h * .23} r={augen > 2 ? ag * .72 : ag} fill="#f4efe0" />)}
    <path d={d.geschaeft > 70 ? `M42 ${y + h * .78}q8 7 16 0` : `M43 ${y + h * .8}h14`} stroke="#08201f" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M30 98q2-12 20-12t20 12z" fill={f} opacity=".7" />
  </svg>;
}
export const usd = (n: number) => n === 0 ? '$0' : n < .01 ? 'unter $0.01' : '$' + n.toFixed(2);
