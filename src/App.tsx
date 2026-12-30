import { useEffect } from 'react';
import { Building2, Dna, Menu, Orbit } from 'lucide-react';
import { useLage } from './laufzeit';
import { uebernimm, useDauerhaft, useMeins, VORSCHAU } from './speicher';
import { DOC, DoctorSeite, Fang } from './ui/doctor';
import { FirmaSeite, Firmen } from './ui/firma';
import { Galaxie } from './ui/galaxie';
import { AgentSeite, Chat, Labor } from './ui/labor';
import { Betreiber, Boerse, Gehirn, KiSeite, Mehr, Pro, Sicherung } from './ui/mehr';
import { gehe, Meldungen, Robo, useOrt } from './ui/teile';
const TABS = [['galaxie', 'Galaxie', Orbit], ['firmen', 'Firmen', Building2], ['labor', 'Labor', Dna], ['mehr', 'Mehr', Menu]] as const;
const HEIM: Record<string, string> = { firma: 'firmen', agent: 'labor', chat: 'labor', ki: 'mehr', gehirn: 'mehr', boerse: 'mehr', pro: 'mehr', sicherung: 'mehr', doctor: 'mehr', betreiber: 'mehr' };
export function App() {
  const { seite, id } = useOrt(), l = useLage(), ok = useDauerhaft(), meins = useMeins(); useEffect(() => { document.querySelector('.seite')?.scrollTo(0, 0); }, [seite, id]); const tab = HEIM[seite] ?? seite, vorn = !TABS.some(t => t[0] === tab && t[0] !== 'galaxie');
  if (!meins) return <main className="seite"><section className="praxis" style={{ background: '#ffb52e' }}><Robo a={DOC} g={110} /><div className="st"><h1>Dein Imperium ist schon offen</h1><p>Es läuft in einem anderen Fenster. Zwei gleichzeitig würden sich die Daten überschreiben.</p><button className="btn" onClick={() => void uebernimm()}>Hier weitermachen</button></div></section></main>;
  return <div className="app"><Fang><Galaxie vorn={vorn} /></Fang><Fang key={seite + id}>{seite === 'firmen' && <Firmen />}{seite === 'firma' && <FirmaSeite id={id} key={id} />}{seite === 'labor' && <Labor />}{seite === 'agent' && <AgentSeite id={id} key={id} />}{seite === 'chat' && <Chat id={id} key={id} />}{seite === 'mehr' && <Mehr />}{seite === 'ki' && <KiSeite />}{seite === 'gehirn' && <Gehirn />}{seite === 'boerse' && <Boerse />}{seite === 'pro' && <Pro />}{seite === 'sicherung' && <Sicherung />}{seite === 'betreiber' && <Betreiber />}{seite === 'doctor' && <DoctorSeite />}</Fang>
    {!ok && !VORSCHAU && <p className="warn" role="alert">Dieser Browser speichert nichts dauerhaft. Mach unter Mehr eine Sicherung.</p>}<nav aria-label="Hauptmenü">{TABS.map(([k, n, I]) => <button key={k} aria-current={(vorn ? 'galaxie' : tab) === k ? 'page' : undefined} onClick={() => gehe(k)}><I size={23} />{n}{k === 'galaxie' && l.firma && <i className="puls" />}</button>)}</nav><Meldungen /></div>;
}
