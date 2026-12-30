import { useState } from 'react';
import { Check, FileText, Plus, Send } from 'lucide-react';
import { chf, datum, findeKunde, heute, kundeName, naechsteNr, plusTage, summen } from '../core/basis';
import { mahnText, rechnungText } from '../core/team';
import { neueId, type Rechnung } from '../core/typen';
import { aendere, jetzt, useDaten } from '../speicher';
import { KundeWahl } from './offerte';
import { Positionen, Total } from './positionen';
import { DokumentSenden, Nachricht } from './senden';
import { Betrag, frage, gehe, Leer, Leiste, ReTag, Text, toast, Wahl } from './teile';

export const rechnungAendern = (id: string, x: Partial<Rechnung>) => aendere(d => ({ ...d, rechnungen: d.rechnungen.map(r => r.id === id ? { ...r, ...x } : r) }));
export function neueRechnung() {
  const d = jetzt(), t = heute(); const r: Rechnung = { id: neueId(), nr: naechsteNr('RE', d.rechnungen.map(x => x.nr), t.slice(0, 4)), kundeId: '', titel: '', datum: t, faellig: plusTage(t, d.betrieb.zahlungsfrist), art: 'rechnung', positionen: [], rabatt: 0, mwstSatz: d.betrieb.mwst ? d.betrieb.mwstSatz : 0, status: 'entwurf', mahnungen: [] };
  aendere(d => ({ ...d, rechnungen: [r, ...d.rechnungen] })); gehe('rechnung-' + r.id);
}
export function RechnungSeite({ id }: { id: string }) {
  const d = useDaten(), r = d.rechnungen.find(x => x.id === id), t = heute(); const [s, setS] = useState(false); const [m, setM] = useState(false);
  if (!r) return <><Leiste titel="Rechnung" zurueck="rechnungen" /><main><div className="in"><Leer t="Diese Rechnung gibt es nicht mehr." /></div></main></>;
  const mach = (x: Partial<Rechnung>) => rechnungAendern(id, x), k = findeKunde(d, r.kundeId);
  return <><Leiste titel={r.nr} zurueck="rechnungen"><ReTag r={r} tag={t} /></Leiste><main><div className="in">
    {r.status === 'entwurf' ? <>{r.offerteId ? <div className="st eng"><h1>{r.titel}</h1><p className="mut">{kundeName(k)}</p></div> : <div className="st"><KundeWahl id={r.kundeId} setze={kundeId => mach({ kundeId })} /><Text l="Titel" wert={r.titel} setze={titel => mach({ titel })} placeholder="Reparatur Küche" /></div>}
      <div className="g2"><Text l="Datum" type="date" wert={r.datum} setze={x => x && mach({ datum: x, faellig: plusTage(x, d.betrieb.zahlungsfrist) })} /><Text l="Zahlbar bis" type="date" wert={r.faellig} setze={x => x && mach({ faellig: x })} /></div>
      {r.art === 'anzahlung' || r.positionen.some(p => p.preis < 0) ? <div className="liste">{r.positionen.map(p => <div key={p.id}><span className="fz">{p.text}</span><span className="r">{chf(p.menge * p.preis)}</span></div>)}</div> : <Positionen pos={r.positionen} setze={positionen => mach({ positionen })} />}<Total x={r} />
      <button className="btn sig" onClick={() => setS(true)}><Send size={19} />QR-Rechnung verschicken</button><button className="btn rot" onClick={async () => { if (await frage(`Entwurf ${r.nr} löschen?`, 'Löschen')) { aendere(d => ({ ...d, rechnungen: d.rechnungen.filter(x => x.id !== id) })); gehe('rechnungen', true); } }}>Entwurf löschen</button></>
      : <><div className="st eng"><div className="gross">{chf(summen(r).total)}</div><p>{r.titel}, {kundeName(k)}</p><p className="mut">{r.status === 'bezahlt' ? `Bezahlt am ${datum(r.bezahltAm!)}` : `Vom ${datum(r.datum)}, zahlbar bis ${datum(r.faellig)}`}</p></div>
        {r.status === 'offen' && <button className="btn sig" onClick={() => { mach({ status: 'bezahlt', bezahltAm: heute() }); toast('Geld ist da.'); }}><Check size={19} />Zahlung ist eingegangen</button>}
        <div className="reihe"><button className="btn leise" onClick={() => setS(true)}><FileText size={19} />PDF</button>{r.status === 'offen' && r.faellig < t && <button className="btn" onClick={() => setM(true)}>Erinnern</button>}</div>
        <div className="liste">{r.positionen.map(p => <div key={p.id}><span className="fz">{p.text}</span><span className="r">{chf(p.menge * p.preis)}</span></div>)}</div><Total x={r} />
        {r.mahnungen.length > 0 && <p className="mut">Erinnert am {r.mahnungen.map(datum).join(', ')}</p>}
        <div className="reihe">{r.offerteId && <button className="btn leise" onClick={() => gehe('offerte-' + r.offerteId)}>Zur Offerte</button>}{r.status === 'bezahlt' && <button className="btn leise" onClick={() => mach({ status: 'offen', bezahltAm: undefined })}>Doch nicht bezahlt</button>}{r.status === 'offen' && <button className="btn rot" onClick={async () => { if (await frage(`${r.nr} stornieren? Die Nummer bleibt belegt.`, 'Stornieren')) mach({ status: 'storniert' }); }}>Stornieren</button>}</div></>}
  </div></main>
    {s && <DokumentSenden x={r} text={rechnungText(d, id)} zu={() => setS(false)} fertig={() => { mach({ status: 'offen' }); toast('Max behält das Zahlungsdatum im Auge.'); }} />}
    {m && <Nachricht titel="Zahlung erinnern" text={mahnText(d, id)} kunde={k} zu={() => setM(false)} knopf="Erinnerung ist verschickt" fertig={() => mach({ mahnungen: [...r.mahnungen, heute()] })} />}</>;
}
export function RechnungenListe() {
  const d = useDaten(), t = heute(); const [f, setF] = useState<'alle' | 'offen' | 'spaet' | 'bezahlt'>('alle');
  const l = d.rechnungen.filter(r => f === 'alle' || (f === 'spaet' ? r.status === 'offen' && r.faellig < t : r.status === f));
  return <><Leiste titel="Rechnungen"><button className="ico" aria-label="Rechnung ohne Offerte" onClick={neueRechnung}><Plus /></button></Leiste><main><div className="in">{d.rechnungen.length > 0 && <Wahl werte={[['alle', 'Alle'], ['offen', 'Offen'], ['spaet', 'Überfällig'], ['bezahlt', 'Bezahlt']]} wert={f} setze={setF} />}
    {l.length ? <div className="liste">{l.map(r => <button key={r.id} onClick={() => gehe('rechnung-' + r.id)}><span className="fz"><b>{kundeName(findeKunde(d, r.kundeId))}</b><span className="kl mut">{r.titel || 'Ohne Titel'}, {r.nr}</span></span><span className="st eng" style={{ alignItems: 'flex-end' }}><Betrag x={summen(r).total} /><ReTag r={r} tag={t} /></span></button>)}</div> : d.rechnungen.length ? <Leer t="Keine Rechnungen in dieser Ansicht." /> : <Leer t="Rechnungen entstehen aus angenommenen Offerten. Für kleine Arbeiten geht es auch direkt." k="Rechnung ohne Offerte" tu={neueRechnung} />}</div></main></>;
}
