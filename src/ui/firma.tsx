import { useEffect, useRef, useState } from 'react';
import { Check, Download, Maximize2, MousePointerClick, Play, RotateCcw, Send, Trash2, Undo2, Wand2, X } from 'lucide-react';
import { aktive, fortschritt, kosten, type Stelle } from '../core/mission';
import { auf, dateien, dateiname, html, launchKit, symbol, verkaufsblatt, websiteVorschau, zip } from '../core/paket';
import { verpacke } from '../core/pruefstand';
import { ROLLEN, SCHRITTE, type Firma, type Linie, type SchrittId, type Version } from '../core/typen';
import { baueUm, kiBereit, loesche, operiereFirma, useLage } from '../laufzeit';
import { teilen } from '../plattform';
import { aendereFirma, merkeSpielstand, spielstand, useDaten, vergissSpielstand } from '../speicher';
import { abflug, probeflug, SAGT } from './galaxie';
import { brauchtKi, Mutagen, Werkstatt } from './werkstatt';
import { frage, gehe, Kopie, Robo, Seite, toast, usd, versuche, Wahl } from './teile';

/** Zeigt die gebaute App in einem abgeschotteten Rahmen. Ihr Spielstand bleibt auf dem Gerät, auch nach einem Neustart. */
export function Rahmen({ h, id, titel, zauber = false, gewaehlt }: { h: string; id: string; titel: string; zauber?: boolean; gewaehlt?: (s: Stelle) => void }) {
  const r = useRef<HTMLIFrameElement>(null), g = useRef(gewaehlt); g.current = gewaehlt; const [doc, setD] = useState('');
  useEffect(() => { let da = true; void spielstand(id).then(s => { if (da) setD(verpacke(h, s, { zauber: true })); }); return () => { da = false; }; }, [h, id]);
  useEffect(() => { const f = (e: MessageEvent) => { if (e.source !== r.current?.contentWindow || !e.data) return; if (e.data.nemesis === 'speicher' && e.data.d && typeof e.data.d === 'object' && JSON.stringify(e.data.d).length < 2e6) merkeSpielstand(id, e.data.d); if (e.data.nemesis === 'element') g.current?.({ html: String(e.data.html).slice(0, 700), text: String(e.data.text).slice(0, 60), pfad: String(e.data.pfad).slice(0, 300) }); }; addEventListener('message', f); return () => removeEventListener('message', f); }, [id]);
  const sag = () => r.current?.contentWindow?.postMessage({ nemesis: 'zauber', an: zauber }, '*'); useEffect(sag, [zauber, doc]);
  return doc ? <iframe ref={r} key={doc} sandbox="allow-scripts allow-forms" srcDoc={doc} title={titel} onLoad={sag} /> : null;
}
export function Firmen() {
  const d = useDaten(); return <Seite titel="Firmen">{!d.firmen.length && <div className="kasten"><p>Noch keine Firma. Der Probelauf zeigt dir in etwa einer Minute, wie aus einem Satz eine wird.</p><button className="btn sig" onClick={probeflug}>Probelauf ansehen</button></div>}
    <Mutagen /><div className="gitter">{[...d.firmen].reverse().map(f => { const v = aktive(f), p = fortschritt(f); return <button key={f.id} className="fkarte" style={{ background: f.farbe, color: auf(f.farbe) }} onClick={() => gehe('firma-' + f.id)}><strong>{f.name}</strong><span>{f.plan?.slogan ?? (f.auftrag || 'Ricks Überraschung')}</span><small>{p < 1 ? `${Math.round(p * 8)} von 8 Schritten` : `Version ${f.aktiv}, ${v?.bericht.punkte} Punkte`}{f.beispiel ? ', Beispiel' : ''}</small></button>; })}</div></Seite>;
}
export function FirmaSeite({ id }: { id: string }) {
  const d = useDaten(), l = useLage(), f = d.firmen.find(x => x.id === id); const [t, setT] = useState<'app' | 'werk' | 'weg' | 'web' | 'launch'>('app'), [gross, setG] = useState(false), [wunsch, setW] = useState(''), [zauber, setZ] = useState(false), [stelle, setS] = useState<Stelle | null>(null);
  useEffect(() => { if (!gross) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setG(false); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [gross]);
  if (!f) return <Seite titel="Diese Firma gibt es nicht mehr" zurueck="firmen"><p>Vielleicht hast du sie gelöscht.</p></Seite>;
  const v = aktive(f), fertig = fortschritt(f) === 1, umbaubar = fertig && (!f.beispiel || kiBereit()), laeuft = l.firma === id;
  const umbau = (w: string) => versuche(async () => { brauchtKi(); const n = await baueUm(id, w, stelle ?? undefined); setW(''); setS(null); toast(n.aktiv ? `Version ${n.version.nr}: ${n.version.bericht.punkte} Punkte` : `Version ${n.version.nr} hat neue Fehler. Die alte bleibt aktiv.`); });
  const heile = () => versuche(async () => { brauchtKi(); const r = await operiereFirma(id, []); toast(r.besser ? `Geheilt: ${r.bericht.punkte} Punkte` : 'Keine Verbesserung. Die alte Version bleibt.'); });
  const schick = () => versuche(async () => { if (await teilen(new Blob([html(f)], { type: 'text/html' }), dateiname(f.name) + '.html')) toast('App als Datei bereit.'); });
  const exp = () => versuche(async () => { if (await teilen(new Blob([zip(dateien(f))], { type: 'application/zip' }), dateiname(f.name) + '.zip')) toast('Paket ist bereit.'); });
  return <Seite titel={f.name} zurueck="firmen" rechts={<button className="ico" aria-label="Firma löschen" disabled={laeuft} onClick={async () => { if (await frage(`${f.name} löschen?`, 'Löschen')) { gehe('firmen'); loesche(id); vergissSpielstand(id); } }}><Trash2 /></button>}>
    {f.plan && <p className="vor">{f.plan.slogan}</p>}{f.eltern && <p className="klein">Verschmolzen aus {f.eltern.map(e => d.firmen.find(x => x.id === e)?.name ?? 'einer gelöschten Firma').join(' und ')}.</p>}{f.beispiel && <p className="marke">Beispiel ohne echte KI. Die App darin läuft wirklich.</p>}
    {!fertig && !laeuft && <div className="kasten"><p>{Object.values(f.schritte).find(s => s.stand === 'fehler')?.notiz ?? 'Die Mission wurde unterbrochen.'} Alles bis hier ist gespeichert.</p><button className="btn sig" onClick={() => void abflug(id)}><Play size={18} />Weitermachen</button></div>}
    <Wahl l="Ansicht" werte={[['app', 'App'], ...(v && fertig ? [['werk', 'Werkstatt'] as ['werk', string]] : []), ['weg', 'Der Weg'], ['web', 'Website'], ['launch', 'Launch']]} wert={t} setze={setT} />
    {t === 'app' && (v ? <div className="zwei"><div className="telefon">{!gross && <Rahmen h={v.html} id={f.id} titel={f.name} zauber={zauber} gewaehlt={s => { setS(s); setZ(false); }} />}</div><div className="st">
      <div className="zahlen"><div><b>{v.bericht.punkte}</b>von 100 Punkten</div><div><b>{v.bericht.geklickt}</b>Knöpfe geprüft</div><div><b>{v.html.split('\n').length}</b>Zeilen Code</div></div>
      {[...v.bericht.fehler, ...v.bericht.warnungen].length > 0 && <ul className="liste">{[...v.bericht.fehler, ...v.bericht.warnungen].map(x => <li key={x}>{x}</li>)}</ul>}
      <div className="reihe"><button className="btn sig" onClick={() => setG(true)}><Maximize2 size={18} />Gross spielen</button><button className="btn" disabled={!f.studio} onClick={exp}><Download size={18} />Alles als ZIP</button><button className="btn" onClick={schick}><Send size={18} />App verschicken</button></div>
      {umbaubar && <><button className="btn zauber" aria-pressed={zauber} disabled={!!l.firma} onClick={() => setZ(!zauber)}><MousePointerClick size={19} />{zauber ? 'Tipp in der App an, was dich stört' : 'Zauberstab: antippen statt beschreiben'}</button>{stelle && <p className="stelle"><span>Ausgewählt: <b>{stelle.text}</b></span><button className="ico" aria-label="Auswahl aufheben" onClick={() => setS(null)}><X size={18} /></button></p>}<label>{stelle ? 'Was soll damit passieren?' : 'Was soll anders werden?'}<textarea rows={3} value={wunsch} onChange={e => setW(e.target.value)} placeholder="z. B. Mach einen Zwei-Spieler-Modus dazu" /></label><div className="reihe"><button className="btn" disabled={!wunsch.trim() || !!l.firma} onClick={() => umbau(wunsch)}><Wand2 size={18} />{laeuft && l.art === 'umbau' ? 'Wird gebaut …' : 'Umbauen'}</button>{v.bericht.punkte < 100 && <button className="btn" disabled={!!l.firma} onClick={heile}><RotateCcw size={18} />Befunde beheben</button>}</div>{laeuft && l.text && <pre className="live">{l.text.slice(-420)}</pre>}</>}
      {f.versionen.length > 1 && <><h2>Zeitmaschine</h2><div className="liste">{[...f.versionen].reverse().map(x => <Fassung key={x.nr} x={x} an={x.nr === f.aktiv} setze={() => aendereFirma(id, y => ({ ...y, aktiv: x.nr }))} />)}</div></>}
      {f.rivale && <div className="kasten"><h2>Arena</h2><p>{f.versionen[0]?.von ?? 'Der Sieger'} gewann. {f.rivale.von} kam auf {f.rivale.bericht.punkte} Punkte.</p><button className="btn" disabled={!!l.firma} onClick={() => aendereFirma(id, y => { const nr = Math.max(...y.versionen.map(q => q.nr)) + 1; return { ...y, versionen: [...y.versionen, { ...y.rivale!, nr, notiz: 'Aus der Arena geholt' }], aktiv: nr, rivale: undefined }; })}><Undo2 size={18} />Lieber die von {f.rivale.von}</button></div>}
    </div></div> : <p>Die App entsteht gerade erst. Schau solange unter «Der Weg» zu.</p>)}
    {t === 'werk' && v && <Werkstatt f={f} />}{t === 'weg' && <Weg f={f} />}
    {t === 'web' && (f.studio && f.plan ? <><div className="web"><iframe sandbox="" srcDoc={websiteVorschau(f)} title={'Website ' + f.name} /></div><p className="klein">Im ZIP steckt die fertige Website mit der laufenden App darin. Impressum und Datenschutz ergänzt du vor dem Start.</p></> : <p>Nova hat noch nicht angefangen.</p>)}
    {t === 'launch' && (f.studio && f.plan ? <Launch f={f} /> : <p>Nova hat noch nicht angefangen.</p>)}
    {gross && <div className="vollbild"><button className="ico" aria-label="Schliessen" onClick={() => setG(false)}><X /></button><Rahmen h={html(f)} id={f.id} titel={f.name + ' gross'} /></div>}
  </Seite>;
}
const Fassung = ({ x, an, setze }: { x: Version; an: boolean; setze: () => void }) => <button className="posten" aria-pressed={an} onClick={setze}><span><b>Version {x.nr}</b> {x.notiz}</span><span>{x.bericht.punkte}{an && <Check size={18} />}</span></button>;
const Zeitlinie = ({ n, l }: { n: string; l: Linie }) => <div className="kasten"><h3>{n}: {l.titel}</h3><p>{l.verlauf}</p>{([['Geld', l.geld], ['Risiko', l.risiko], ['Chance', l.chance]] as const).map(([k, z]) => <div key={k} className="gen"><span>{k}</span><i><b style={{ width: z + '%' }} /></i><span>{z}</span></div>)}</div>;
function Weg({ f }: { f: Firma }) {
  const d = useDaten(); const inhalt: Partial<Record<SchrittId, React.ReactNode>> = {
    idee: f.ideen && <div className="gitter">{f.ideen.map((i, n) => <div className="kasten" key={n}><h3>{i.name}{f.plan?.idee === n && ' (gewählt)'}</h3><p>{i.satz}</p><p className="klein">Für {i.zielgruppe}. {i.warumZahlen} {i.preis}</p></div>)}</div>,
    zukunft: f.zukunft && <><div className="gitter"><Zeitlinie n="Zeitlinie A" l={f.zukunft.a} /><Zeitlinie n="Zeitlinie B" l={f.zukunft.b} /></div><p>Damit rechnet niemand: {f.zukunft.ueberraschung}</p><p className="klein">Gespielte Szenarien, keine Vorhersage. Die Werte sind Einschätzungen der KI.</p></>,
    rat: f.rat && <><ul className="stimmen">{f.rat.stimmen.map(s => <li key={s.rolle}><b>{s.rolle} {s.ja ? 'dafür' : 'dagegen'}</b>{s.meinung}</li>)}</ul><p>Streitpunkt: {f.rat.streit}</p><p>Urteil: {{ go: 'Bauen', bedingt: 'Bauen, mit Bedingungen', nogo: 'Nicht bauen' }[f.rat.urteil]}{f.rat.bedingungen.length ? '. ' + f.rat.bedingungen.join('. ') + '.' : ''}</p></>,
    plan: f.plan && <><p>{f.plan.kern}</p><ul className="liste">{f.plan.funktionen.map(x => <li key={x}>{x}</li>)}</ul></>, lernen: f.gelernt && <ul className="liste">{f.gelernt.map(x => <li key={x}>{x}</li>)}</ul>,
  };
  return <div className="st">{SCHRITTE.map(s => { const x = f.schritte[s], a = d.agenten.find(y => y.id === x.agent); return <details key={s} className={'etappe ' + x.stand} open={s === 'rat' || s === 'zukunft'}><summary>{a ? <Robo a={a} g={48} /> : <span className="leer" />}<span><b>{a ? a.name : ROLLEN[({ idee: 'erfinder', zukunft: 'seher', rat: 'rat', plan: 'ceo', bau: 'bauer', pruefung: 'pruefer', studio: 'studio', lernen: 'gehirn' } as const)[s]].name} {SAGT[s]}</b><small>{x.stand === 'wartet' ? 'Wartet' : x.stand === 'laeuft' ? 'Läuft …' : x.notiz}</small></span></summary>{inhalt[s]}{x.modell && <p className="klein">{x.modell}{x.kosten ? `, ${usd(x.kosten)}` : ''}{x.von && x.bis ? `, ${Math.max(1, Math.round((x.bis - x.von) / 1000))} Sekunden` : ''}</p>}</details>; })}<p>Kosten dieser Firma: {usd(kosten(f))}</p></div>;
}
function Launch({ f }: { f: Firma }) {
  const s = f.studio!; return <div className="st"><div className="zwei"><div className="st"><h2>Posts</h2>{s.posts.map((p, i) => <div className="kasten" key={i}><h3>{p.kanal}</h3><p className="roh">{p.text}</p><Kopie t={p.text} /></div>)}</div><div className="st"><h2>Video, 30 Sekunden</h2><ol className="szenen">{s.video.map((v, i) => <li key={i}><b>{v.bild}</b>{v.ton}</li>)}</ol><h2>Markengesicht</h2><div className="kasten"><h3>{s.gesicht.name}</h3><p>{s.gesicht.aussehen}</p><p>Stimme: {s.gesicht.stimme}</p><p className="klein">KI-Figur. Beim Posten als solche kennzeichnen.</p><Kopie t={s.gesicht.aussehen} /></div></div></div>
    <h2>App und Marke verkaufen</h2><div className="kasten"><p>{s.verkauf}</p><div className="reihe"><Kopie t={verkaufsblatt(f)} /><button className="btn klein" onClick={() => versuche(() => teilen(new Blob([launchKit(f)], { type: 'text/markdown' }), dateiname(f.name) + '-launch-kit.md'))}><Download size={16} />Launch-Kit</button><button className="btn klein" onClick={() => versuche(() => teilen(new Blob([symbol(f)], { type: 'image/svg+xml' }), dateiname(f.name) + '.svg'))}><Download size={16} />Symbol</button></div></div></div>;
}
