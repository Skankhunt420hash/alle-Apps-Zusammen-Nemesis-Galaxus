import { useEffect } from 'react';
import { FileText, House, Menu, Plus, ReceiptText } from 'lucide-react';
import { aendere, allesLoeschen, useDaten, useDauerhaft } from './speicher';
import { GEWERKE } from './core/katalog';
import { Heute } from './ui/heute';
import { OffertenListe, OfferteSeite, starteOfferte } from './ui/offerte';
import { RechnungenListe, RechnungSeite } from './ui/rechnung';
import { KundenSeite } from './ui/kunden';
import { Werbung } from './ui/werbung';
import { Betreiber, BetriebSeite, Einrichten, Katalog, KiSeite, Mehr, Pro, Rechner, Sicherung, Zahlen } from './ui/mehr';
import { frage, gehe, Meldungen, useOrt } from './ui/teile';

export function App() {
  const d = useDaten(), da = useDauerhaft(), { seite, id } = useOrt();
  useEffect(() => { document.querySelector('main')?.scrollTo(0, 0); }, [seite, id]);
  if (!d.eingerichtet) return <div className="app"><Einrichten /><Meldungen /></div>;
  const S: Record<string, () => React.ReactNode> = { heute: () => <Heute />, offerten: () => <OffertenListe />, offerte: () => <OfferteSeite id={id} key={id} />, rechnungen: () => <RechnungenListe />, rechnung: () => <RechnungSeite id={id} key={id} />, kunden: () => <KundenSeite />, werbung: () => <Werbung id={id} key={id} />, mehr: () => <Mehr />, katalog: () => <Katalog />, zahlen: () => <Zahlen />, rechner: () => <Rechner />, betrieb: () => <BetriebSeite />, ki: () => <KiSeite />, sicherung: () => <Sicherung />, pro: () => <Pro />, betreiber: () => <Betreiber /> };
  const tab = seite.startsWith('offert') ? 'offerten' : seite.startsWith('rechnung') ? 'rechnungen' : seite === 'heute' ? 'heute' : 'mehr';
  const N = ({ s, t, I }: { s: string; t: string; I: typeof House }) => <button aria-current={tab === s ? 'page' : undefined} onClick={() => gehe(s)}><I size={23} />{t}</button>;
  return <div className="app">
    {!da && <div className="band">Dieses Gerät speichert nichts. Privatmodus ausschalten.</div>}
    {d.demo && <div className="band">Beispielbetrieb<button onClick={async () => { if (await frage('Beispiel löschen und deinen eigenen Betrieb einrichten?', 'Los')) { await allesLoeschen(); aendere(x => ({ ...x, betrieb: { ...x.betrieb, gewerk: Object.keys(GEWERKE)[0] } })); gehe('heute', true); } }}>Eigenen Betrieb einrichten</button></div>}
    {(S[seite] ?? S.heute)()}
    <nav aria-label="Hauptmenü"><N s="heute" t="Heute" I={House} /><N s="offerten" t="Offerten" I={FileText} /><button className="plus" aria-label="Neue Offerte" onClick={() => starteOfferte()}><Plus size={30} /></button><N s="rechnungen" t="Rechnungen" I={ReceiptText} /><N s="mehr" t="Mehr" I={Menu} /></nav><Meldungen />
  </div>;
}
