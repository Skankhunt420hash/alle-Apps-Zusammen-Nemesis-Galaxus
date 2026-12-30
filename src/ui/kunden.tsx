import { useState } from 'react';
import { Mail, Phone, Plus } from 'lucide-react';
import { kundeName, summen } from '../core/basis';
import { neueId, type Kunde } from '../core/typen';
import { aendere, useDaten } from '../speicher';
import { oeffne } from '../plattform';
import { Betrag, Blatt, frage, Leer, Leiste, Text, toast } from './teile';

export function KundeBlatt({ k, zu, fertig }: { k: Kunde; zu: () => void; fertig?: (id: string) => void }) {
  const d = useDaten(); const [x, setX] = useState(k); const s = (y: Partial<Kunde>) => setX({ ...x, ...y }); const alt = d.kunden.some(y => y.id === k.id), benutzt = d.offerten.some(o => o.kundeId === k.id) || d.rechnungen.some(r => r.kundeId === k.id);
  const umsatz = d.rechnungen.filter(r => r.kundeId === k.id && r.status === 'bezahlt').reduce((a, r) => a + summen(r).total, 0);
  return <Blatt titel={alt ? kundeName(k) : 'Neuer Kunde'} zu={zu}>
    {alt && <div className="reihe">{k.telefon && <button className="btn leise klein" onClick={() => oeffne('tel:' + k.telefon.replace(/[^\d+]/g, ''))}><Phone size={18} />Anrufen</button>}{k.email && <button className="btn leise klein" onClick={() => oeffne('mailto:' + k.email)}><Mail size={18} />E-Mail</button>}</div>}
    {umsatz > 0 && <div className="zw"><span className="mut">Bezahlt bisher</span><Betrag x={umsatz} /></div>}
    <Text l="Vor- und Nachname" wert={x.name} setze={name => s({ name })} autoComplete="off" /><Text l="Firma (falls vorhanden)" wert={x.firma} setze={firma => s({ firma })} autoComplete="off" />
    <div className="g31"><Text l="Strasse" wert={x.strasse} setze={strasse => s({ strasse })} /><Text l="Nr." wert={x.nr} setze={nr => s({ nr })} /></div><div className="g13"><Text l="PLZ" inputMode="numeric" wert={x.plz} setze={plz => s({ plz })} /><Text l="Ort" wert={x.ort} setze={ort => s({ ort })} /></div>
    <Text l="Handy" type="tel" wert={x.telefon} setze={telefon => s({ telefon })} /><Text l="E-Mail" type="email" wert={x.email} setze={email => s({ email })} />
    <button className="btn sig" disabled={!x.name.trim() && !x.firma.trim()} onClick={() => { aendere(d => ({ ...d, kunden: alt ? d.kunden.map(y => y.id === x.id ? x : y) : [x, ...d.kunden] })); fertig?.(x.id); zu(); toast('Gespeichert'); }}>Speichern</button>
    {alt && !benutzt && <button className="btn rot" onClick={async () => { if (await frage('Kunde löschen?', 'Löschen')) { aendere(d => ({ ...d, kunden: d.kunden.filter(y => y.id !== k.id) })); zu(); } }}>Kunde löschen</button>}</Blatt>;
}
export function KundenSeite() {
  const d = useDaten(); const [k, setK] = useState<Kunde | null>(null); const [q, setQ] = useState(''); const neu = () => setK({ id: neueId(), name: '', firma: '', strasse: '', nr: '', plz: '', ort: '', telefon: '', email: '' });
  return <><Leiste titel="Kunden" zurueck="mehr"><button className="ico" aria-label="Neuer Kunde" onClick={neu}><Plus /></button></Leiste><main><div className="in">{d.kunden.length > 0 && <input aria-label="Kunden durchsuchen" placeholder="Suchen" value={q} onChange={e => setQ(e.target.value)} />}{d.kunden.length ? <div className="liste">{d.kunden.filter(k => (k.name + k.firma + k.ort).toLowerCase().includes(q.toLowerCase())).map(k => <button key={k.id} onClick={() => setK(k)}><span className="fz"><b>{kundeName(k)}</b><span className="kl mut">{[k.firma && k.name, k.ort].filter(Boolean).join(', ')}</span></span></button>)}</div> : <Leer t="Noch keine Kunden." k="Kunde erfassen" tu={neu} />}</div></main>{k && <KundeBlatt k={k} zu={() => setK(null)} />}</>;
}
