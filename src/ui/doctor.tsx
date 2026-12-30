import { Component, useEffect, useState, type ReactNode } from 'react';
import { Activity, ArrowRight, Check, HeartPulse, LoaderCircle, Stethoscope, TriangleAlert, Wrench } from 'lucide-react';
import { useVisite, visite, type Diagnose, type Stand } from '../doctor';
import { useLage } from '../laufzeit';
import { teilen } from '../plattform';
import { aendere, akte, flicke, holeSchatten, schattenListe, sicherung, useDaten, VORSCHAU, type Schatten } from '../speicher';
import { heute, type Eintrag } from '../core/typen';
import { frage, gehe, Haken, Robo, Seite, toast, versuche } from './teile';

export const DOC = { name: 'Doctor', farbe: '#f4efe0', dna: { neugier: 95, kreativ: 40, analyse: 100, mut: 60, geschaeft: 80, fuehrung: 70 } };
const BILD: Record<Stand, typeof Check> = { offen: Activity, laeuft: LoaderCircle, gut: Check, geheilt: Wrench, hinweis: TriangleAlert, krank: HeartPulse };
const WORT: Record<Stand, string> = { offen: 'Wartet', laeuft: 'Wird untersucht', gut: 'Gesund', geheilt: 'Geheilt', hinweis: 'Hinweis', krank: 'Braucht Hilfe' };
const FACH = { stunde: 'Letzte Stunde', tag: 'Letzter Tag', woche: 'Letzte Woche' };
const ART: Record<Eintrag['art'], string> = { geheilt: 'Geheilt', befund: 'Befund', absturz: 'Absturz' };
const wann = (t: number) => new Date(t).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const Zeile = ({ d }: { d: Diagnose }) => { const I = BILD[d.stand]; const innen = <><span className={'lampe ' + d.stand}><I size={20} aria-hidden="true" /></span><span className="diag"><b>{d.name}</b><small>{d.stand === 'offen' || d.stand === 'laeuft' ? WORT[d.stand] : `${d.stand === 'gut' ? '' : WORT[d.stand] + ': '}${d.text}`}</small></span></>; return d.ziel ? <button className="posten" onClick={() => gehe(d.ziel!)}>{innen}<ArrowRight size={20} aria-hidden="true" /></button> : <div className="posten">{innen}</div>; };
export function DoctorSeite() {
  const v = useVisite(), d = useDaten(), l = useLage(); const [s, setS] = useState<Schatten[]>([]); useEffect(() => { if (!v.laeuft) void schattenListe().then(setS); }, [v.laeuft, d.akte]);
  const n = (x: Stand) => v.liste.filter(y => y.stand === x).length, krank = n('krank'), hinweis = n('hinweis'), geheilt = n('geheilt'), offen = n('offen') + n('laeuft');
  const farbe = v.laeuft || !v.am ? '#7fd4ff' : krank ? '#ff5c38' : hinweis ? '#ffb52e' : '#c8ff2e';
  const satz = v.laeuft ? `Noch ${offen} ${offen === 1 ? 'Untersuchung' : 'Untersuchungen'}` : !v.am ? 'Einmal alles abhören?' : krank ? `${krank} ${krank === 1 ? 'Patient braucht' : 'Patienten brauchen'} dich` : geheilt ? `${geheilt} ${geheilt === 1 ? 'Sache' : 'Sachen'} geheilt` : hinweis ? `Läuft, mit ${hinweis} ${hinweis === 1 ? 'Hinweis' : 'Hinweisen'}` : 'Alles kerngesund';
  return <Seite titel="Doctor" zurueck="mehr"><section className="praxis" style={{ background: farbe }}><Robo a={DOC} g={128} /><div className="st"><h2 aria-live="polite">{satz}</h2><p>{v.am && !v.laeuft ? `Visite von ${wann(v.am)}. ` : ''}Er prüft Daten, Speicher, Team, KI, Galaxie und startet jede deiner Apps wirklich. Was er ohne KI flicken kann, flickt er sofort und gratis.</p><button className="btn" disabled={v.laeuft} onClick={() => void visite()}><Stethoscope size={19} />{v.laeuft ? 'Visite läuft …' : 'Grosse Visite starten'}</button></div></section>
    {v.liste.length > 0 && <div className="liste">{v.liste.map(x => <Zeile key={x.id} d={x} />)}</div>}
    <Haken l="Unterbrochene Missionen beim Start von selbst weiterfliegen (kostet KI wie sonst auch, nie über dem Tageslimit)" an={d.doctor.auto} setze={auto => aendere(x => ({ ...x, doctor: { ...x.doctor, auto } }))} />
    <h2>Schattenkopien</h2><p>{VORSCHAU ? 'In der Vorschau gibt es keine. Die richtige App legt sie von selbst an.' : 'Der Doctor legt sie im Hintergrund an. Geht etwas schief, holst du dein Imperium hier zurück.'}</p>{s.length > 0 && <div className="liste">{s.map(x => <div className="posten" key={x.fach}><span><b>{FACH[x.fach]}</b><small>{wann(x.am)}, {x.firmen} {x.firmen === 1 ? 'Firma' : 'Firmen'}, {x.agenten} Agenten</small></span><button className="btn klein" disabled={!!l.firma} onClick={async () => { if (await frage(`Stand vom ${wann(x.am)} zurückholen? Der jetzige Stand wird ersetzt.`, 'Zurückholen')) void versuche(async () => { await holeSchatten(x.fach); toast('Zurückgeholt.'); }); }}>Zurückholen</button></div>)}</div>}
    <div className="zw"><h2>Krankenakte</h2>{d.akte.length > 0 && <button className="btn klein" onClick={() => aendere(x => ({ ...x, akte: [] }))}>Leeren</button>}</div>{d.akte.length ? <ol className="akte">{d.akte.map(e => <li key={e.id} className={e.art}><b>{ART[e.art]}: {e.was}</b><span>{e.tat}</span><small>{wann(e.am)}</small></li>)}</ol> : <p className="klein">Leer. Noch nie etwas passiert.</p>}</Seite>;
}

/** Fängt Abstürze einer Seite ab. Erst flickt der Doctor die Daten und versucht es nochmal, dann fragt er. */
export class Fang extends Component<{ children: ReactNode; ganz?: boolean }, { fehler: string; versuche: number }> {
  state = { fehler: '', versuche: 0 };
  static getDerivedStateFromError(e: any) { return { fehler: String(e?.message ?? e) || 'Unbekannter Fehler' }; }
  componentDidCatch(e: any) {
    const b = flicke(); if (b.length && this.state.versuche < 2) { akte('geheilt', 'Eine Seite ist abgestürzt', b.join(' ')); this.setState(s => ({ fehler: '', versuche: s.versuche + 1 })); }
    else akte('absturz', String(e?.message ?? e).slice(0, 200), location.hash || '#galaxie');
  }
  neu = (ort?: string) => { if (ort) gehe(ort); this.setState({ fehler: '', versuche: 0 }); };
  render() {
    if (!this.state.fehler) return this.props.children;
    return <main className="seite"><section className="praxis" style={{ background: '#ff5c38' }}><Robo a={DOC} g={110} /><div className="st"><h1>Diese Seite ist abgestürzt</h1><p>Deine Daten sind noch da. Der Doctor hat den Absturz notiert: {this.state.fehler.slice(0, 160)}</p></div></section><div className="reihe"><button className="btn sig" onClick={() => this.neu()}>Nochmal versuchen</button>{this.props.ganz ? <button className="btn" onClick={() => location.reload()}>App neu starten</button> : <button className="btn" onClick={() => this.neu('doctor')}>Zum Doctor</button>}<button className="btn" onClick={() => versuche(() => teilen(new Blob([sicherung()], { type: 'application/json' }), `nemesis-empire-${heute()}.json`))}>Sicherung speichern</button></div>{this.props.ganz && <Rettung fertig={() => this.neu('galaxie')} />}</main>;
  }
}
function Rettung({ fertig }: { fertig: () => void }) { const [s, setS] = useState<Schatten[]>([]); useEffect(() => { void schattenListe().then(setS); }, []); return <div className="liste">{s.map(x => <button key={x.fach} className="posten" onClick={async () => { try { await holeSchatten(x.fach); fertig(); } catch (e: any) { alert(e.message); } }}><span className="diag"><b>Schattenkopie vom {wann(x.am)} zurückholen</b><small>{x.firmen} Firmen, {x.agenten} Agenten</small></span></button>)}</div>; }
