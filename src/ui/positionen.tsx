import { useState } from 'react';
import { AlertTriangle, BookOpen, Plus, Trash2 } from 'lucide-react';
import { chf, summen } from '../core/basis';
import { EINHEITEN, neueId, type Einheit, type Position } from '../core/typen';
import { useDaten } from '../speicher';
import { Blatt, Zahl } from './teile';

export function Positionen({ pos, setze }: { pos: Position[]; setze: (p: Position[]) => void }) {
  const d = useDaten(); const [kat, setKat] = useState(false); const [q, setQ] = useState('');
  const mach = (id: string, x: Partial<Position>) => setze(pos.map(p => p.id === id ? { ...p, ...x, hinweis: (x.menge ?? p.menge) && (x.preis ?? p.preis) ? undefined : p.hinweis } : p));
  return <section className="st"><h2>Positionen</h2>
    {pos.map((p, i) => <div className="pos" key={p.id}>
      <div style={{ display: 'flex', gap: 4 }}><input aria-label={`Position ${i + 1}`} value={p.text} placeholder="Was wird gemacht?" onChange={e => mach(p.id, { text: e.target.value })} /><button className="ico" aria-label={`Position ${i + 1} löschen`} onClick={() => setze(pos.filter(x => x.id !== p.id))}><Trash2 size={20} /></button></div>
      <div className="g3"><Zahl l="Menge" wert={p.menge} setze={menge => mach(p.id, { menge })} /><label>Einheit<select value={p.einheit} onChange={e => mach(p.id, { einheit: e.target.value as Einheit })}>{EINHEITEN.map(e => <option key={e}>{e}</option>)}</select></label><Zahl l="Preis CHF" wert={p.preis} setze={preis => mach(p.id, { preis })} /></div>
      <div className="zw">{p.hinweis ? <span className="hin"><AlertTriangle size={16} />{p.hinweis}</span> : <span />}<b className="r">{chf(p.menge * p.preis)}</b></div>
    </div>)}
    <div className="reihe"><button className="btn leise" onClick={() => setKat(true)}><BookOpen size={19} />Aus Katalog</button><button className="btn leise" onClick={() => setze([...pos, { id: neueId(), text: '', menge: 1, einheit: 'Pauschal', preis: 0, einkauf: 0, zeit: 0 }])}><Plus size={19} />Freie Position</button></div>
    {kat && <Blatt titel="Aus dem Katalog" zu={() => setKat(false)}><input aria-label="Katalog durchsuchen" placeholder="Suchen" value={q} onChange={e => setQ(e.target.value)} />
      <div className="liste">{d.leistungen.filter(l => l.name.toLowerCase().includes(q.toLowerCase())).map(l => <button key={l.id} onClick={() => { setze([...pos, { id: neueId(), text: l.name, menge: 1, einheit: l.einheit, preis: l.preis, einkauf: l.einkauf, zeit: l.zeit }]); setKat(false); }}><span className="fz">{l.name}</span><span className="r mut">{chf(l.preis)} / {l.einheit}</span></button>)}</div></Blatt>}
  </section>;
}
export function Total({ x }: { x: { positionen: Position[]; rabatt: number; mwstSatz: number } }) {
  const s = summen(x); const Z = ({ a, b }: { a: string; b: number }) => <div className="zw kl"><span className="mut">{a}</span><span className="r">{chf(b)}</span></div>;
  return <div className="st eng">{(s.rabatt || x.mwstSatz) ? <Z a="Zwischentotal" b={s.zwischen} /> : null}{s.rabatt ? <Z a={`Rabatt ${x.rabatt}%`} b={-s.rabatt} /> : null}{x.mwstSatz ? <Z a={`MWST ${x.mwstSatz}%`} b={s.mwst} /> : null}{s.rundung ? <Z a="Rundung" b={s.rundung} /> : null}<div className="zw"><h2>Total</h2><h2 className="r">CHF {chf(s.total)}</h2></div></div>;
}
