import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Copy, Mic, PenLine, Plus, Send, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import { chf, datum, findeKunde, heute, kundeName, summen } from '../core/basis';
import { neueOfferte, rechnungAus } from '../core/aktionen';
import { ausText } from '../core/erfassen';
import { entwurf } from '../core/ki';
import { auftragsCheck } from '../core/kalkulation';
import { offertText } from '../core/team';
import { neueId, type Kunde, type Offerte } from '../core/typen';
import { aendere, foto, fotoSpeichern, fotoWeg, jetzt, useDaten, verkleinern } from '../speicher';
import { nativ } from '../plattform';
import { DokumentSenden } from './senden';
import { KundeBlatt } from './kunden';
import { Positionen, Total } from './positionen';
import { Betrag, Blatt, Foto, frage, gehe, Leer, Leiste, OffTag, Text, toast, Wahl, Zahl } from './teile';

export const offerteAendern = (id: string, x: Partial<Offerte>) => aendere(d => ({ ...d, offerten: d.offerten.map(o => o.id === id ? { ...o, ...x } : o) }));
export function starteOfferte(x: Partial<Offerte> = {}) { const o = neueOfferte(jetzt(), x); aendere(d => ({ ...d, offerten: [o, ...d.offerten] })); gehe('offerte-' + o.id); }

export function KundeWahl({ id, setze }: { id: string; setze: (id: string) => void }) {
  const d = useDaten(); const [auf, setAuf] = useState(false); const [neu, setNeu] = useState<Kunde | null>(null); const [q, setQ] = useState(''); const k = findeKunde(d, id);
  return <><button className="btn leise voll" style={{ justifyContent: 'space-between' }} onClick={() => setAuf(true)}><span>{k ? kundeName(k) : 'Kunde auswählen'}</span><span style={{ color: 'var(--blau)' }}>{k ? 'Ändern' : 'Wählen'}</span></button>
    {auf && <Blatt titel="Kunde" zu={() => setAuf(false)}><button className="btn" onClick={() => { setAuf(false); setNeu({ id: neueId(), name: '', firma: '', strasse: '', nr: '', plz: '', ort: '', telefon: '', email: '' }); }}><Plus size={19} />Neuer Kunde</button>{d.kunden.length > 5 && <input aria-label="Kunden durchsuchen" placeholder="Suchen" value={q} onChange={e => setQ(e.target.value)} />}<div className="liste">{d.kunden.filter(k => (k.name + k.firma + k.ort).toLowerCase().includes(q.toLowerCase())).map(k => <button key={k.id} onClick={() => { setze(k.id); setAuf(false); }}><span className="fz"><b>{kundeName(k)}</b><span className="kl mut">{k.ort}</span></span></button>)}</div></Blatt>}
    {neu && <KundeBlatt k={neu} zu={() => setNeu(null)} fertig={setze} />}</>;
}

function Fotos({ o }: { o: Offerte }) {
  const nimm = async (l: File[]) => { for (const f of l) try { const id = await fotoSpeichern(await verkleinern(f)); const j = jetzt().offerten.find(x => x.id === o.id); if (j) offerteAendern(o.id, { fotos: [...j.fotos, id] }); } catch (e: any) { toast(e.message); } };
  return <section className="st"><div className="zw"><h2>Fotos</h2><span className="kl mut">Vorher, nachher, Details</span></div><div className="fotos">{o.fotos.map((f, i) => <div key={f}><Foto id={f} alt={`Foto ${i + 1}`} /><button className="ico" aria-label={`Foto ${i + 1} löschen`} onClick={async () => { if (await frage('Foto löschen?', 'Löschen')) { offerteAendern(o.id, { fotos: o.fotos.filter(x => x !== f) }); void fotoWeg(f); } }}><X size={18} /></button></div>)}
    <label style={{ cursor: 'pointer', color: 'var(--blau)' }}><Camera size={28} /><span className="kl">Foto</span><input type="file" accept="image/*" multiple hidden onChange={e => { void nimm([...(e.target.files ?? [])]); e.target.value = ''; }} /></label></div></section>;
}

function Erfassen({ o }: { o: Offerte }) {
  const d = useDaten(); const [t, setT] = useState(''); const [hoert, setH] = useState(false); const [denkt, setD] = useState(false); const erk = useRef<any>(null);
  const SR = !nativ && ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition); const ki = d.ki.an && !!d.ki.schluessel;
  useEffect(() => () => erk.current?.abort?.(), []);
  const mikro = () => {
    if (hoert) { erk.current?.stop(); return; }
    const r = new SR(); erk.current = r; r.lang = 'de-CH'; r.continuous = true; r.interimResults = false;
    r.onresult = (e: any) => { let s = ''; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) s += e.results[i][0].transcript.trim(); if (s) setT(x => x ? x + ', ' + s : s); };
    r.onerror = (e: any) => { if (e.error !== 'aborted' && e.error !== 'no-speech') toast('Mikrofon geht hier nicht. Nimm das Mikrofon auf der Tastatur.'); }; r.onend = () => setH(false);
    try { r.start(); setH(true); } catch { toast('Mikrofon geht hier nicht. Nimm das Mikrofon auf der Tastatur.'); }
  };
  const uebernimm = (p: Offerte['positionen'], titel = '') => { if (!p.length) return toast('Keine Arbeit erkannt. Beispiel: 40 m2 Wände streichen'); const j = jetzt().offerten.find(x => x.id === o.id)!; offerteAendern(o.id, { positionen: [...j.positionen, ...p], titel: j.titel || titel || p[0].text }); setT(''); toast(`${p.length} ${p.length === 1 ? 'Position' : 'Positionen'} übernommen. Bitte prüfen.`); };
  const mitKi = async () => { setD(true); try { const b = (await Promise.all(o.fotos.slice(0, 4).map(foto))).filter(Boolean) as string[]; const r = await entwurf(d.ki, t, b, d.leistungen); uebernimm(r.positionen, r.titel); } catch (e: any) { toast(e.message); } finally { setD(false); } };
  return <section className="feld st"><h2>Was ist zu tun?</h2><textarea aria-label="Arbeit beschreiben" value={t} onChange={e => setT(e.target.value)} placeholder="45 m2 Wände streichen, 2 Türen lackieren und Anfahrt" />
    <div className="reihe">{SR && <button className={'btn ' + (hoert ? 'sig' : 'leise')} style={hoert ? {} : { background: 'var(--bg)' }} onClick={mikro}><Mic size={19} />{hoert ? 'Stopp' : 'Sprechen'}</button>}<button className="btn" disabled={!t.trim() || denkt} onClick={() => uebernimm(ausText(t, d.leistungen))}><Wand2 size={19} />Positionen erstellen</button></div>
    {ki ? <button className="btn leise" style={{ background: 'var(--bg)' }} disabled={denkt || (!t.trim() && !o.fotos.length)} onClick={mitKi}><Sparkles size={19} />{denkt ? 'KI liest Text und Fotos' : o.fotos.length ? 'Mit KI, liest auch die Fotos' : 'Mit KI erstellen'}</button> : <p className="kl mut">{nativ ? 'Tipp: Das Mikrofon auf der Tastatur schreibt für dich mit. ' : ''}Preise kommen aus deinem Katalog.</p>}</section>;
}

function Check_({ o }: { o: Offerte }) {
  const d = useDaten(); const [mehr, setMehr] = useState(0); const c = auftragsCheck(o, d.betrieb, mehr); if (!c.netto) return null;
  const teil = (x: number) => `${Math.max(0, Math.min(100, x / Math.max(c.netto, c.material + c.lohn) * 100))}%`;
  return <section className="feld st"><div className="zw"><h2>Lohnt sich der Auftrag?</h2><span className={'tag ' + ({ gut: 'g', knapp: 'b', verlust: 'r' })[c.urteil]}>{({ gut: 'Ja', knapp: 'Knapp', verlust: 'Nein' })[c.urteil]}</span></div>
    <div><div className={'gross ' + (c.gewinn < 0 ? 'rot' : '')} style={{ fontSize: 40 }}>{chf(c.gewinn, 0)}</div><p className="mut">CHF bleiben übrig, {chf(c.marge, 0)}% vom Preis ohne MWST</p></div>
    <div className="stapel" aria-hidden="true"><i style={{ width: teil(c.material), background: '#ffd23f' }} /><i style={{ width: teil(c.lohn), background: 'var(--blau)' }} /><i style={{ width: teil(c.gewinn), background: 'var(--gut)' }} /></div>
    <div className="g3 kl"><span>Material<br /><b>{chf(c.material, 0)}</b></span><span>Arbeit, {chf(c.stunden, 1)} Std.<br /><b>{chf(c.lohn, 0)}</b></span><span>Gewinn<br /><b>{chf(c.gewinn, 0)}</b></span></div>
    <label>Und wenn es {mehr}% länger dauert?<input type="range" min={0} max={100} step={5} value={mehr} onChange={e => setMehr(Number(e.target.value))} /></label>
    <p className="kl mut">{c.puffer > 0 ? `Du hast ${chf(c.puffer, 1)} Stunden Luft, bis du draufzahlst.` : 'So zahlst du drauf. Preis erhöhen oder ablehnen.'} Gerechnet mit CHF {chf(d.betrieb.kostenStunde, 0)} Selbstkosten pro Stunde.{c.lueckenhaft && ' Bei einzelnen Positionen fehlen Zeit und Materialkosten, der Gewinn ist darum zu hoch.'}</p></section>;
}

function Unterschrift({ o, zu }: { o: Offerte; zu: () => void }) {
  const c = useRef<HTMLCanvasElement>(null); const [da, setDa] = useState(false); const malt = useRef(false);
  useEffect(() => { const e = c.current!; e.width = e.clientWidth * 2; e.height = e.clientHeight * 2; const x = e.getContext('2d')!; x.scale(2, 2); x.lineWidth = 2.4; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#12161f'; }, []);
  const p = (e: React.PointerEvent) => { const r = c.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  return <Blatt titel="Kunde unterschreibt" zu={zu}><p>{o.titel}, <b>CHF {chf(summen(o).total)}</b></p><canvas ref={c} className="unter" onPointerDown={e => { malt.current = true; c.current!.setPointerCapture(e.pointerId); const x = c.current!.getContext('2d')!; x.beginPath(); x.moveTo(...p(e)); }} onPointerMove={e => { if (!malt.current) return; const x = c.current!.getContext('2d')!; x.lineTo(...p(e)); x.stroke(); setDa(true); }} onPointerUp={() => { malt.current = false; }} />
    <div className="reihe"><button className="btn leise" onClick={() => { c.current!.getContext('2d')!.clearRect(0, 0, 9999, 9999); setDa(false); }}>Neu ansetzen</button><button className="btn sig" disabled={!da} onClick={() => { offerteAendern(o.id, { unterschrift: c.current!.toDataURL('image/png'), status: 'angenommen', entschiedenAm: heute() }); toast('Offerte angenommen'); zu(); }}>Annehmen</button></div></Blatt>;
}

export function OfferteSeite({ id }: { id: string }) {
  const d = useDaten(), o = d.offerten.find(x => x.id === id); const [senden, setS] = useState(false); const [sign, setSign] = useState(false); const [anz, setAnz] = useState(false); const [pz, setPz] = useState(30);
  if (!o) return <><Leiste titel="Offerte" zurueck="offerten" /><main><div className="in"><Leer t="Diese Offerte gibt es nicht mehr." /></div></main></>;
  const mach = (x: Partial<Offerte>) => offerteAendern(id, x), entw = o.status === 'entwurf', k = findeKunde(d, o.kundeId), res = d.rechnungen.filter(r => r.offerteId === id);
  const rechnung = (p?: number) => { const r = rechnungAus(jetzt(), o, p); aendere(d => ({ ...d, rechnungen: [r, ...d.rechnungen] })); gehe('rechnung-' + r.id); };
  const schluss = res.some(r => r.art === 'rechnung' && r.status !== 'storniert');
  const loeschen = async () => { if (await frage(`${o.nr} löschen?`, 'Löschen')) { o.fotos.forEach(f => void fotoWeg(f)); aendere(d => ({ ...d, offerten: d.offerten.filter(x => x.id !== id) })); gehe('offerten', true); } };
  return <><Leiste titel={o.nr} zurueck="offerten"><OffTag s={o.status} fertig={!!o.erledigtAm} /></Leiste><main><div className="in">
    {entw ? <>
      <div className="st"><KundeWahl id={o.kundeId} setze={kundeId => mach({ kundeId })} /><Text l="Titel" wert={o.titel} setze={titel => mach({ titel })} placeholder="Wohnzimmer streichen" /></div>
      <Fotos o={o} /><Erfassen o={o} />
      <Positionen pos={o.positionen} setze={positionen => mach({ positionen })} />
      <div className="g2"><Zahl l="Rabatt %" wert={o.rabatt} setze={r => mach({ rabatt: Math.min(100, r) })} /><Text l="Gültig bis" type="date" wert={o.gueltigBis} setze={g => g && mach({ gueltigBis: g })} /></div>
      <label>Bemerkung auf der Offerte<textarea style={{ minHeight: 70 }} value={o.notiz} onChange={e => mach({ notiz: e.target.value })} /></label>
      <Check_ o={o} /><Total x={o} />
      <button className="btn sig" onClick={() => setS(true)}><Send size={19} />Offerte verschicken</button>
      <div className="reihe"><button className="btn leise" disabled={!o.positionen.length || !k} onClick={() => setSign(true)}><PenLine size={19} />Direkt unterschreiben</button><button className="btn rot" onClick={loeschen}><Trash2 size={19} />Löschen</button></div>
    </> : <>
      <div className="st eng"><h1>{o.titel}</h1><p className="mut">{kundeName(k)}, {datum(o.datum)}{o.status === 'versendet' && `, gültig bis ${datum(o.gueltigBis)}`}</p></div>
      <div className="liste">{o.positionen.map(p => <div key={p.id}><span className="fz">{p.text}<span className="kl mut">{chf(p.menge, Number.isInteger(p.menge) ? 0 : 2)} {p.einheit} à {chf(p.preis)}</span></span><span className="r">{chf(p.menge * p.preis)}</span></div>)}</div><Total x={o} />
      {o.status === 'versendet' && <div className="st"><h2>Was sagt der Kunde?</h2><div className="reihe"><button className="btn sig" onClick={() => mach({ status: 'angenommen', entschiedenAm: heute() })}><Check size={19} />Zugesagt</button><button className="btn" onClick={() => setSign(true)}><PenLine size={19} />Unterschreiben</button><button className="btn leise" onClick={() => mach({ status: 'abgelehnt', entschiedenAm: heute() })}>Abgesagt</button></div></div>}
      {o.status === 'angenommen' && !schluss && <div className="st"><h2>Nächster Schritt</h2>{!o.erledigtAm && <button className="btn sig" onClick={() => { mach({ erledigtAm: heute() }); toast('Super. Rita hat die Rechnung vorbereitet, sobald du willst.'); }}><Check size={19} />Arbeit ist fertig</button>}<div className="reihe"><button className={'btn ' + (o.erledigtAm ? 'sig' : 'leise')} onClick={() => rechnung()}>Rechnung erstellen</button><button className="btn leise" onClick={() => setAnz(true)}>Anzahlung verlangen</button></div></div>}
      {res.length > 0 && <div className="st eng"><h2>Rechnungen</h2><div className="liste">{res.map(r => <button key={r.id} onClick={() => gehe('rechnung-' + r.id)}><span className="fz">{r.nr}{r.art === 'anzahlung' && ' (Anzahlung)'}</span><Betrag x={summen(r).total} /></button>)}</div></div>}
      <Fotos o={o} /><Check_ o={o} />
      <div className="reihe"><button className="btn leise" onClick={() => setS(true)}><Send size={19} />PDF</button><button className="btn leise" onClick={() => starteOfferte({ kundeId: o.kundeId, titel: o.titel, positionen: o.positionen.map(p => ({ ...p, id: neueId() })), notiz: o.notiz, rabatt: o.rabatt })}><Copy size={19} />Kopieren</button>{!res.length && <button className="btn leise" onClick={() => mach({ status: 'entwurf', unterschrift: undefined, entschiedenAm: undefined, erledigtAm: undefined })}>Wieder bearbeiten</button>}{!res.length && <button className="btn rot" onClick={loeschen}>Löschen</button>}</div>
    </>}
  </div></main>
    {senden && <DokumentSenden x={o} text={offertText(d, id)} zu={() => setS(false)} fertig={() => { mach({ status: 'versendet', gesendetAm: heute(), nachgefasst: [] }); toast('Nora fragt nach, wenn 5 Tage keine Antwort kommt.'); }} />}
    {sign && <Unterschrift o={o} zu={() => setSign(false)} />}
    {anz && <Blatt titel="Anzahlung verlangen" zu={() => setAnz(false)}><Wahl werte={[['20', '20%'], ['30', '30%'], ['50', '50%']]} wert={String(pz) as '30'} setze={x => setPz(Number(x))} /><p>CHF {chf(summen(o).total * pz / 100)}. Die Schlussrechnung zieht den Betrag automatisch ab.</p><button className="btn sig" onClick={() => { setAnz(false); rechnung(pz); }}>Rechnung erstellen</button></Blatt>}</>;
}

export function OffertenListe() {
  const d = useDaten(); const [f, setF] = useState<'alle' | 'entwurf' | 'versendet' | 'angenommen' | 'abgelehnt'>('alle'); const [q, setQ] = useState('');
  const l = d.offerten.filter(o => (f === 'alle' || o.status === f) && (o.nr + o.titel + kundeName(findeKunde(d, o.kundeId))).toLowerCase().includes(q.toLowerCase()));
  return <><Leiste titel="Offerten" /><main><div className="in">{d.offerten.length > 0 && <><Wahl werte={[['alle', 'Alle'], ['entwurf', 'Entwurf'], ['versendet', 'Versendet'], ['angenommen', 'Angenommen'], ['abgelehnt', 'Abgelehnt']]} wert={f} setze={setF} /><input aria-label="Offerten durchsuchen" placeholder="Kunde, Titel oder Nummer" value={q} onChange={e => setQ(e.target.value)} /></>}
    {l.length ? <div className="liste">{l.map(o => <button key={o.id} onClick={() => gehe('offerte-' + o.id)}><span className="fz"><b>{o.titel || 'Ohne Titel'}</b><span className="kl mut">{kundeName(findeKunde(d, o.kundeId))}, {o.nr}</span></span><span className="st eng" style={{ alignItems: 'flex-end' }}><Betrag x={summen(o).total} /><OffTag s={o.status} fertig={!!o.erledigtAm} /></span></button>)}</div> : d.offerten.length ? <Leer t="Nichts gefunden." /> : <Leer t="Beschreib die Arbeit in einem Satz, die App macht daraus eine Offerte." k="Erste Offerte erstellen" tu={() => starteOfferte()} />}</div></main></>;
}
