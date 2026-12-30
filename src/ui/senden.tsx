import { useState } from 'react';
import { Copy, Mail, MessageCircle, Share2 } from 'lucide-react';
import { findeKunde, waNummer } from '../core/basis';
import { adresseVollstaendig, ibanGueltig } from '../core/qr';
import { aktiv, GRATIS } from '../core/lizenz';
import type { Daten, Kunde, Offerte, Rechnung } from '../core/typen';
import { aendere, jetzt, useDaten, useLizenz } from '../speicher';
import { kopiere, oeffne, teilen } from '../plattform';
import { Blatt, gehe, toast } from './teile';

/** Was fehlt noch, bevor das Dokument raus darf? */
export function fehlt(d: Daten, x: Offerte | Rechnung): { t: string; ziel: string }[] {
  const b = d.betrieb, re = 'faellig' in x, hier = (re ? 'rechnung-' : 'offerte-') + x.id, l: { t: string; ziel: string }[] = [];
  if (!findeKunde(d, x.kundeId)) l.push({ t: 'Kunde auswählen', ziel: hier });
  if (!x.titel.trim()) l.push({ t: 'Titel eintragen', ziel: hier });
  if (!x.positionen.length) l.push({ t: 'Mindestens eine Position', ziel: hier });
  else if (x.positionen.some(p => !p.text.trim() || !p.menge || !p.preis)) l.push({ t: 'Menge und Preis bei allen Positionen', ziel: hier });
  if (!adresseVollstaendig({ name: b.firma, ...b })) l.push({ t: 'Name und Adresse deines Betriebs', ziel: 'betrieb' });
  if (re && !ibanGueltig(b.iban)) l.push({ t: 'Gültige IBAN für die QR-Rechnung', ziel: 'betrieb' });
  if (x.mwstSatz > 0 && !b.uid) l.push({ t: 'UID-Nummer, weil du MWST verrechnest', ziel: 'betrieb' });
  return l;
}

export function Nachricht({ titel, text, kunde, fertig, zu, knopf = 'Als erledigt abhaken' }: { titel: string; text: string; kunde?: Kunde; fertig: () => void; zu: () => void; knopf?: string }) {
  const [t, setT] = useState(text); const wa = waNummer(kunde?.telefon ?? '');
  return <Blatt titel={titel} zu={zu}>
    <label>Nachricht<textarea rows={11} value={t} onChange={e => setT(e.target.value)} /></label>
    <div className="reihe">
      {wa && <button className="btn" onClick={() => oeffne(`https://wa.me/${wa}?text=${encodeURIComponent(t)}`)}><MessageCircle size={19} />WhatsApp</button>}
      {kunde?.email && <button className="btn" onClick={() => oeffne(`mailto:${kunde.email}?subject=${encodeURIComponent(jetzt().betrieb.firma)}&body=${encodeURIComponent(t.replace(/\n/g, '\r\n'))}`)}><Mail size={19} />E-Mail</button>}
      <button className="btn leise" onClick={async () => toast(await kopiere(t) ? 'Text kopiert' : 'Kopieren nicht möglich')}><Copy size={19} />Kopieren</button>
    </div>
    <button className="btn sig" onClick={() => { fertig(); zu(); }}>{knopf}</button>
  </Blatt>;
}

export function DokumentSenden({ x, text, fertig, zu }: { x: Offerte | Rechnung; text: string; fertig: () => void; zu: () => void }) {
  const d = useDaten(), liz = useLizenz(), k = findeKunde(d, x.kundeId), offen = fehlt(d, x), neu = x.status === 'entwurf';
  const [t, setT] = useState(text); const [laeuft, setL] = useState(false); const [raus, setRaus] = useState(false);
  // Gezählt wird nur das erste Verschicken einer Offerte oder einer Rechnung ohne Offerte.
  const zaehlt = neu && !d.demo && !('offerteId' in x && x.offerteId) && !('gesendetAm' in x && x.gesendetAm);
  if (offen.length) return <Blatt titel="Das fehlt noch" zu={zu}><div className="liste">{offen.map(o => <button key={o.t} onClick={() => { zu(); gehe(o.ziel); }}><span className="fz">{o.t}</span><b style={{ color: 'var(--blau)' }}>Ergänzen</b></button>)}</div></Blatt>;
  if (zaehlt && !aktiv(liz) && d.verbraucht >= GRATIS) return <Blatt titel={`Deine ${GRATIS} Gratis-Dokumente sind aufgebraucht`} zu={zu}><p>Mit Pro verschickst du unbegrenzt Offerten und QR-Rechnungen. Alles, was du erfasst hast, bleibt erhalten.</p><button className="btn sig" onClick={() => { zu(); gehe('pro'); }}>Pro ansehen</button></Blatt>;
  const markiere = () => { if (zaehlt) aendere(d => ({ ...d, verbraucht: d.verbraucht + 1 })); if (neu) fertig(); zu(); };
  const pdf = async () => {
    setL(true);
    try { const { dokument } = await import('../pdf'); const p = dokument(jetzt(), x); if (await teilen(p.blob, p.name, t)) { setRaus(true); if (!neu) toast('PDF erstellt'); } }
    catch (e: any) { toast('PDF nicht erstellt: ' + e.message); } finally { setL(false); }
  };
  const wa = waNummer(k?.telefon ?? '');
  return <Blatt titel={`${'faellig' in x ? 'Rechnung' : 'Offerte'} verschicken`} zu={zu}>
    {import.meta.env.MODE === 'vorschau' && <p className="feld">In dieser Vorschau ist der PDF-Export gesperrt. In der richtigen App geht hier das Teilen-Menü auf.</p>}
    <label>Begleittext<textarea rows={8} value={t} onChange={e => setT(e.target.value)} /></label>
    <button className={'btn' + (raus ? ' leise' : '')} disabled={laeuft} onClick={pdf}><Share2 size={19} />{laeuft ? 'PDF wird erstellt' : 'PDF teilen oder speichern'}</button>
    <div className="reihe">
      {wa && <button className="btn leise klein" onClick={() => oeffne(`https://wa.me/${wa}?text=${encodeURIComponent(t)}`)}><MessageCircle size={18} />Chat öffnen</button>}
      {k?.email && <button className="btn leise klein" onClick={() => oeffne(`mailto:${k.email}?subject=${encodeURIComponent(x.nr + ' ' + x.titel)}&body=${encodeURIComponent(t.replace(/\n/g, '\r\n'))}`)}><Mail size={18} />E-Mail öffnen</button>}
      <button className="btn leise klein" onClick={async () => toast(await kopiere(t) ? 'Text kopiert' : 'Kopieren nicht möglich')}><Copy size={18} />Text</button>
    </div>
    <p className="kl mut">Chat und E-Mail enthalten nur den Text. Das PDF hängst du an oder teilst es direkt.</p>
    {neu && <button className={'btn' + (raus ? ' sig' : ' leise')} onClick={markiere}>Ist verschickt</button>}
    {zaehlt && !aktiv(liz) && <p className="kl mut">Noch {GRATIS - d.verbraucht} von {GRATIS} Gratis-Dokumenten.</p>}
  </Blatt>;
}
