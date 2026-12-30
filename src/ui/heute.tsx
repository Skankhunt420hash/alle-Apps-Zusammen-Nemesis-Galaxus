import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { chf, findeKunde, heute, kundeName, summen } from '../core/basis';
import { aufgaben, TEAM, type Aufgabe } from '../core/team';
import { finanzen } from '../core/finanzen';
import { useDaten } from '../speicher';
import { offerteAendern, starteOfferte } from './offerte';
import { rechnungAendern } from './rechnung';
import { Nachricht } from './senden';
import { gehe, toast } from './teile';

export function Heute() {
  const d = useDaten(), t = heute(), f = finanzen(d, t), a = aufgaben(d, t); const [n, setN] = useState<Aufgabe | null>(null); const [alle, setAlle] = useState(false);
  const arbeit = d.offerten.filter(o => o.status === 'angenommen' && !o.erledigtAm);
  const tu = (x: Aufgabe) => x.art === 'post' ? gehe('werbung-' + x.offerteId) : x.text ? setN(x) : gehe(x.rechnungId ? 'rechnung-' + x.rechnungId : 'offerte-' + x.offerteId);
  const knopf = { entwurf: 'Fertig machen', nachfassen: 'Nachricht ansehen', mahnen: 'Erinnerung ansehen', rechnung: 'Zur Rechnung', post: 'Bild machen', bewertung: 'Nachricht ansehen' };
  const erledigt = (x: Aufgabe) => { if (x.art === 'nachfassen') { const o = d.offerten.find(o => o.id === x.offerteId)!; offerteAendern(o.id, { nachgefasst: [...o.nachgefasst, t] }); } if (x.art === 'mahnen') { const r = d.rechnungen.find(r => r.id === x.rechnungId)!; rechnungAendern(r.id, { mahnungen: [...r.mahnungen, t] }); } if (x.art === 'bewertung') rechnungAendern(x.rechnungId!, { bewertungAm: t }); toast('Erledigt'); };
  return <main><header className="kopf"><div className="in"><p>{d.betrieb.firma || 'Mein Betrieb'}</p><div><p>Offene Rechnungen, CHF</p><div className="gross">{chf(f.offen, 0)}</div></div><div className="zahlen"><div><b>{chf(f.ueberfaellig, 0)}</b>überfällig</div><div><b>{chf(f.pipeline, 0)}</b>in Offerten draussen</div><div><b>{chf(f.bezahltJahr, 0)}</b>bezahlt {t.slice(0, 4)}</div></div></div></header>
    <div className="in">
      <section className="st"><div className="st eng"><h2>{a.length ? `Dein Büro-Team hat ${a.length} ${a.length === 1 ? 'Sache' : 'Sachen'} vorbereitet` : 'Alles erledigt'}</h2>{!a.length && <p className="mut">{d.offerten.length ? 'Sobald etwas ansteht, meldet sich dein Team hier.' : 'Erstell deine erste Offerte. Danach übernehmen Nora, Max, Rita und Lia das Nachhaken.'}</p>}</div>
        {!d.offerten.length && !a.length && <button className="btn sig" onClick={() => starteOfferte()}>Erste Offerte erstellen</button>}
        {a.slice(0, alle ? 99 : 5).map(x => <article className="aufg" key={x.id}><span className={'kpf ' + x.wer} aria-hidden="true">{TEAM[x.wer].name[0]}</span><div className="st eng"><h3>{x.titel}</h3><p className="kl mut">{TEAM[x.wer].name} {TEAM[x.wer].rolle}. {x.grund}</p></div><button className="btn klein" onClick={() => tu(x)}>{knopf[x.art]}</button></article>)}
        {a.length > 5 && !alle && <button className="btn leise" onClick={() => setAlle(true)}>Alle {a.length} zeigen</button>}</section>
      {arbeit.length > 0 && <section><h2>Aufträge in Arbeit</h2><div className="liste">{arbeit.map(o => <button key={o.id} onClick={() => gehe('offerte-' + o.id)}><span className="fz"><b>{o.titel}</b><span className="kl mut">{kundeName(findeKunde(d, o.kundeId))}, CHF {chf(summen(o).total)}</span></span><ChevronRight size={20} /></button>)}</div></section>}
    </div>{n && <Nachricht titel={n.titel} text={n.text} kunde={n.kunde} zu={() => setN(null)} fertig={() => erledigt(n)} knopf="Ist verschickt" />}</main>;
}
