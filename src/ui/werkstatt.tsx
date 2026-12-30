// Werkzeuge, die eine fertige Firma besser machen: Härtetest, Nachtschicht, Mutagen-Tank.
import { useState } from 'react';
import { Check, Dna, FlaskConical, HeartPulse, Moon, Skull, X } from 'lucide-react';
import { aktive } from '../core/mission';
import { crashtest, ueberlebt } from '../core/pruefstand';
import type { Crash, Firma, Szene } from '../core/typen';
import { gruende, kiBereit, operiereFirma, starteNacht, useLage } from '../laufzeit';
import { aendereFirma, akte, istPro, useDaten, VORSCHAU } from '../speicher';
import { abflug } from './galaxie';
import { Feld, gehe, toast, versuche } from './teile';

export const brauchtKi = () => { if (kiBereit()) return; if (!VORSCHAU) gehe('ki'); throw new Error(VORSCHAU ? 'Die KI der Vorschau ist noch nicht bereit.' : 'Zuerst einen KI-Schlüssel eintragen.'); };
const SZENEN = ['schmal', 'breit', 'neustart', 'kaputt', 'voll', 'muell', 'hektik'];
export function Werkstatt({ f }: { f: Firma }) {
  const l = useLage(), v = aktive(f)!; const [live, setL] = useState<Szene[] | null>(null), [runden, setR] = useState(3); const c: Crash | undefined = v.crash, szenen = live ?? c?.szenen, laeuft = l.firma === f.id;
  const test = () => versuche(async () => { setL([]); try { const r = await crashtest(v.html, setL); aendereFirma(f.id, y => ({ ...y, versionen: y.versionen.map(x => x.nr === v.nr ? { ...x, crash: r } : x) })); const n = ueberlebt(r); akte('befund', `Härtetest ${f.name}, Version ${v.nr}`, `${n} von ${r.szenen.length} überlebt.`); toast(`${n} von ${r.szenen.length} überlebt`); } finally { setL(null); } });
  const befunde = c?.szenen.filter(s => !s.ok).flatMap(s => s.befunde.map(b => `Szene «${s.name}»: ${b}`)) ?? [];
  const heile = () => versuche(async () => { brauchtKi(); const r = await operiereFirma(f.id, befunde); toast(r.besser ? `Geheilt: ${r.crash ? `${ueberlebt(r.crash)} von ${r.crash.szenen.length} überlebt` : `${r.bericht.punkte} Punkte`}` : 'Keine Verbesserung. Die alte Version bleibt.'); });
  const nacht = () => versuche(async () => { if (!istPro()) return gehe('pro'); brauchtKi(); const r = await starteNacht(f.id, runden); toast(`${r.filter(x => x.behalten).length} von ${r.length} Verbesserungen eingebaut`); });
  return <div className="zwei"><section className="kasten"><h2>Härtetest</h2><p>Sieben fiese Szenen für Version {v.nr}: kaputter Spielstand, voller Speicher, Unsinn in jedem Feld, Dauerfeuer auf alle Knöpfe. Gratis und ohne KI.</p><button className="btn sig" disabled={!!live || !!l.firma} onClick={test}><Skull size={19} />{live ? `${live.length} von ${SZENEN.length} …` : c ? 'Nochmal quälen' : 'Härtetest starten'}</button>
      {szenen && szenen.length > 0 && <ul className="szene">{szenen.map(s => <li key={s.id}><span className={'lampe ' + (s.ok ? 'gut' : 'krank')}>{s.ok ? <Check size={18} aria-label="Überlebt" /> : <X size={18} aria-label="Gescheitert" />}</span><span><b>{s.name}</b>{s.befunde.map(b => <small key={b}>{b}</small>)}</span></li>)}</ul>}
      {!live && befunde.length > 0 && <button className="btn" disabled={!!l.firma} onClick={heile}><HeartPulse size={19} />{laeuft && l.art === 'doctor' ? 'Wird operiert …' : 'Vom Doctor heilen lassen'}</button>}</section>
    <section className="kasten nacht"><h2>Nachtschicht</h2><p>Dein CEO sucht die Verbesserung, die am meisten bringt. Der Bauer setzt sie um, dann laufen Prüfstand und Härtetest. Eingebaut wird nur, was mindestens so gut besteht wie vorher.</p><label>Runden: {runden}<input type="range" min={1} max={6} value={runden} disabled={!!l.firma} onChange={e => setR(+e.target.value)} /></label><button className="btn sig" disabled={!!l.firma || !!live} onClick={nacht}><Moon size={19} />{laeuft && l.art === 'nacht' ? `Runde ${l.nacht.length + 1} von ${runden} …` : 'Nachtschicht starten'}</button><p className="klein">Die App muss offen bleiben. Jede Runde braucht etwa drei KI-Aufrufe, das Tageslimit gilt.</p>
      {(laeuft || l.nacht.length > 0) && <ol className="akte">{l.nacht.map((r, i) => <li key={i} className={r.behalten ? 'geheilt' : 'befund'}><b>{r.wunsch}</b><span>{r.text}</span>{r.grund && <small>{r.grund}</small>}</li>)}</ol>}</section>
    {laeuft && l.text && <pre className="live">{l.text.slice(-420)}</pre>}</div>;
}
/** Mutagen-Tank: zwei oder drei fertige Apps werden zu einer neuen Firma. */
export function Mutagen() {
  const d = useDaten(), l = useLage(); const [w, setW] = useState<string[]>([]), [t, setT] = useState(''); const fs = d.firmen.filter(f => f.versionen.length && f.plan); if (fs.length < 2) return fs.length ? <p className="klein">Ab zwei fertigen Firmen öffnet sich hier der Mutagen-Tank: Er verschmilzt Apps zu einer neuen.</p> : null;
  const nimm = (id: string) => setW(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id].slice(-3)); const da = w.filter(id => fs.some(f => f.id === id));
  return <section className="tank mutagen"><div className="st"><h2>Mutagen-Tank</h2><p>Wähl zwei oder drei Firmen. Das Team verschmilzt ihre Regeln und ihren Code zu einer neuen App.</p><div className="proben" role="group" aria-label="Firmen zum Verschmelzen">{fs.map(f => <button key={f.id} aria-pressed={da.includes(f.id)} onClick={() => nimm(f.id)}><i style={{ background: f.farbe }} />{f.name}</button>)}</div></div><div className="st"><Feld l="Wunsch (freiwillig)" wert={t} setze={setT} placeholder="z. B. Es soll sich wie ein Boxkampf anfühlen" /><button className="btn sig" disabled={da.length < 2 || !!l.firma} onClick={() => versuche(() => { brauchtKi(); const id = gruende(t, { eltern: da }); setW([]); setT(''); void abflug(id); })}>{da.length < 2 ? <FlaskConical size={18} /> : <Dna size={18} />}{da.length < 2 ? 'Mindestens zwei wählen' : `${da.length} Firmen verschmelzen`}</button></div></section>;
}
