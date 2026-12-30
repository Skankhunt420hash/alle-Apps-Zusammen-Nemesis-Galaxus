import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { chf, zahl } from '../core/basis';
import type { OffertStatus, Rechnung } from '../core/typen';
import { foto } from '../speicher';

// ---- Navigation über den Hash, damit die Zurück-Taste überall funktioniert
export const gehe = (s: string, ersetze = false) => { if (ersetze) history.replaceState(null, '', '#' + s); else location.hash = s; dispatchEvent(new Event('ort')); };
const abo = (f: () => void) => { addEventListener('hashchange', f); addEventListener('ort', f); return () => { removeEventListener('hashchange', f); removeEventListener('ort', f); }; };
export const useOrt = () => { const h = useSyncExternalStore(abo, () => location.hash.slice(1)) || 'heute'; const i = h.indexOf('-'); return i < 0 ? { seite: h, id: '' } : { seite: h.slice(0, i), id: h.slice(i + 1) }; };

// ---- Hinweis und Rückfrage
let zeige: (t: string) => void = () => {}; let frag: (x: Frage | null) => void = () => {};
type Frage = { t: string; ja: string; ok: (v: boolean) => void };
export const toast = (t: string) => zeige(t);
export const frage = (t: string, ja = 'Ja') => new Promise<boolean>(ok => frag({ t, ja, ok }));
export function Meldungen() {
  const [t, setT] = useState(''); const [f, setF] = useState<Frage | null>(null); const uhr = useRef(0);
  useEffect(() => { zeige = x => { setT(x); clearTimeout(uhr.current); uhr.current = window.setTimeout(() => setT(''), 3800); }; frag = setF; }, []);
  const ende = (v: boolean) => { f?.ok(v); setF(null); };
  return <>{t && <div className="toast" role="status">{t}</div>}{f && <Blatt titel={f.t} zu={() => ende(false)}><div className="reihe"><button className="btn leise" onClick={() => ende(false)}>Abbrechen</button><button className="btn" onClick={() => ende(true)}>{f.ja}</button></div></Blatt>}</>;
}
export function Blatt({ titel, zu, children }: { titel: string; zu: () => void; children: ReactNode }) {
  const r = useRef<HTMLDivElement>(null); const z = useRef(zu); z.current = zu;
  useEffect(() => { const vor = document.activeElement as HTMLElement | null; r.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') z.current(); }; addEventListener('keydown', k); return () => { removeEventListener('keydown', k); vor?.focus?.(); }; }, []);
  return <div className="dl" onClick={e => { if (e.target === e.currentTarget) zu(); }}><div role="dialog" aria-modal="true" aria-label={titel} tabIndex={-1} ref={r} style={{ outline: 0 }}><div className="zw"><h2>{titel}</h2><button className="ico" aria-label="Schliessen" onClick={zu}><X /></button></div>{children}</div></div>;
}

export const Leiste = ({ titel, zurueck, children }: { titel: string; zurueck?: string; children?: ReactNode }) =>
  <header className="leiste">{zurueck && <button className="ico" aria-label="Zurück" onClick={() => gehe(zurueck)}><ArrowLeft /></button>}<h2 style={{ paddingLeft: zurueck ? 0 : 10 }}>{titel}</h2>{children}</header>;

export function Text({ l, wert, setze, ...r }: { l: string; wert: string; setze: (s: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return <label>{l}<input value={wert} onChange={e => setze(e.target.value)} {...r} /></label>;
}
/** Zahlenfeld, das Komma, Punkt und Hochkomma versteht und beim Tippen nicht springt */
export function Zahl({ l, wert, setze, stellen = 2, ...r }: { l: string; wert: number; setze: (n: number) => void; stellen?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [t, setT] = useState<string | null>(null);
  const aus = wert ? (Number.isInteger(wert) || !stellen ? String(wert) : wert.toFixed(stellen).replace(/0$/, stellen > 1 ? '0' : '')) : '';
  return <label>{l}<input inputMode="decimal" value={t ?? aus} placeholder="0" onFocus={e => e.target.select()} onChange={e => { setT(e.target.value); setze(Math.max(0, zahl(e.target.value))); }} onBlur={() => setT(null)} {...r} /></label>;
}
export const Haken = ({ l, an, setze }: { l: string; an: boolean; setze: (b: boolean) => void }) => <label className="hak"><input type="checkbox" checked={an} onChange={e => setze(e.target.checked)} />{l}</label>;
export const Wahl = <T extends string>({ werte, wert, setze }: { werte: [T, string][]; wert: T; setze: (t: T) => void }) => <div className="wahl">{werte.map(([k, n]) => <button key={k} aria-pressed={k === wert} onClick={() => setze(k)}>{n}</button>)}</div>;
export const Leer = ({ t, k, tu }: { t: string; k?: string; tu?: () => void }) => <div className="feld st"><p>{t}</p>{k && <button className="btn" onClick={tu}>{k}</button>}</div>;
export const Betrag = ({ x }: { x: number }) => <span className="r">CHF {chf(x)}</span>;

export const OffTag = ({ s, fertig }: { s: OffertStatus; fertig?: boolean }) => <span className={'tag ' + ({ entwurf: '', versendet: 'b', angenommen: 'g', abgelehnt: 'r' })[s]}>{fertig ? 'Fertig' : ({ entwurf: 'Entwurf', versendet: 'Versendet', angenommen: 'Angenommen', abgelehnt: 'Abgelehnt' })[s]}</span>;
export const ReTag = ({ r, tag }: { r: Rechnung; tag: string }) => { const spaet = r.status === 'offen' && r.faellig < tag; return <span className={'tag ' + (spaet ? 'r' : ({ entwurf: '', offen: 'b', bezahlt: 'g', storniert: '' })[r.status])}>{spaet ? 'Überfällig' : ({ entwurf: 'Entwurf', offen: 'Offen', bezahlt: 'Bezahlt', storniert: 'Storniert' })[r.status]}</span>; };

export function useFoto(id: string) { const [u, setU] = useState<string>(); useEffect(() => { let da = true; setU(undefined); if (id) void foto(id).then(x => { if (da) setU(x); }); return () => { da = false; }; }, [id]); return u; }
export const Foto = ({ id, alt }: { id: string; alt: string }) => { const u = useFoto(id); return u ? <img src={u} alt={alt} /> : null; };
