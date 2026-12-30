// Missionsmotor: vom Satz zur fertigen Firma. Jeder Schritt wird gespeichert, darum geht es nach einem Abbruch genau dort weiter.
import { temperatur, wesen } from './dna';
import { alsText, bausteine, erinnere } from './gehirn';
import { htmlAus, json, KiFehler, lang, type Antwort, type Art, type Quelle } from './ki';
import * as P from './prompts';
import { ersteHilfe } from './hilfe';
import { besser, crashtest, pruefe, teste, ueberlebt } from './pruefstand';
import { schneide } from './skalpell';
import { farbe, liste, neueId, text, texte, type Agent, type Bericht, type Crash, type Daten, type Firma, type Idee, type Linie, type Plan, type Rat, type Rolle, type SchrittId, type Skill, type Studio, type Version, type Zukunft } from './typen';

export type Umfeld = { daten: () => Daten; firma: (id: string, f: (x: Firma) => Firma) => void; quelle: Quelle; live: (id: string, s: SchrittId, t: string) => void; pruefe?: (h: string) => Promise<Bericht>; teste?: (c: string, t: string) => Promise<string>; gelernt: (id: string, lektionen: string[], skill?: Skill) => void; erfahrung: (agenten: string[], ep: number) => void; sieg?: (modell: string) => void; crashtest?: (h: string) => Promise<Crash> };

const n100 = (x: unknown) => Math.max(0, Math.min(100, Math.round(Number(x) || 0)));
const muss = <T>(x: T, ok: unknown, was: string): T => { if (!ok) throw new Error(was + ' unvollständig'); return x; };
export const lese = {
  idee: (r: any): Idee[] => { const l = liste(r?.ideen, (i): Idee => ({ name: text(i?.name, 60), satz: text(i?.satz), zielgruppe: text(i?.zielgruppe), problem: text(i?.problem), warumZahlen: text(i?.warumZahlen), preis: text(i?.preis, 80), funktionen: texte(i?.funktionen) }), 3).filter(i => i.name && i.satz); return muss(l, l.length, 'Ideen'); },
  zukunft: (r: any): Zukunft => { const l = (x: any): Linie => ({ titel: text(x?.titel, 90), verlauf: text(x?.verlauf, 900), geld: n100(x?.geld), risiko: n100(x?.risiko), chance: n100(x?.chance) }); return muss({ a: l(r?.a), b: l(r?.b), ueberraschung: text(r?.ueberraschung) }, r?.a?.verlauf && r?.b?.verlauf, 'Zeitlinien'); },
  rat: (r: any): Rat => { const s = liste(r?.stimmen, x => ({ rolle: text(x?.rolle, 40), meinung: text(x?.meinung, 420), ja: x?.ja === true }), 7).filter(x => x.meinung); return muss({ stimmen: s, streit: text(r?.streit), urteil: (['go', 'bedingt', 'nogo'] as const).find(u => u === r?.urteil) ?? 'bedingt', bedingungen: texte(r?.bedingungen, 3) }, s.length > 2, 'Rat'); },
  plan: (r: any, ideen: number): Plan => muss({ idee: Math.min(ideen - 1, Math.max(0, Math.round(Number(r?.idee) || 0))), begruendung: text(r?.begruendung), name: text(r?.name, 40), slogan: text(r?.slogan, 90), kern: text(typeof r?.kern === 'object' ? JSON.stringify(r.kern) : r?.kern, 1400), bildschirme: texte(r?.bildschirme), funktionen: texte(r?.funktionen, 10), regeln: texte(r?.regeln, 10), design: text(r?.design, 700), farben: { grund: farbe(r?.farben?.grund, '#10222b'), text: farbe(r?.farben?.text, '#f7f3e8'), akzent: farbe(r?.farben?.akzent, '#ff5c38') } }, r?.name && Array.isArray(r?.funktionen) && r.funktionen.length, 'Bauplan'),
  studio: (r: any): Studio => { const v = liste(r?.vorteile, x => ({ t: text(x?.t, 80), s: text(x?.s, 260) }), 4), p = liste(r?.posts, x => ({ kanal: text(x?.kanal, 30), text: text(x?.text, 1800) }), 6).filter(x => x.text); return muss({ titel: text(r?.titel, 90), unter: text(r?.unter, 300), vorteile: v, ablauf: texte(r?.ablauf, 4), fragen: liste(r?.fragen, x => ({ f: text(x?.f, 140), a: text(x?.a, 500) }), 5), preis: text(r?.preis, 90), posts: p, video: liste(r?.video, x => ({ bild: text(x?.bild), ton: text(x?.ton) }), 8), gesicht: { name: text(r?.gesicht?.name, 60), aussehen: text(r?.gesicht?.aussehen, 600), stimme: text(r?.gesicht?.stimme) }, verkauf: text(r?.verkauf, 1500) }, r?.titel && v.length && p.length, 'Studio'); },
};
export function waehleAgent(d: Daten, rolle: Rolle, n = 0): Agent {
  const l = d.agenten.filter(a => a.rolle === rolle && a.an).sort((a, b) => b.ep - a.ep); const a = l[n] ?? l[0];
  if (!a) throw new KiFehler(`In deinem Team fehlt ein aktiver Agent für «${rolle}». Hol dir im Labor einen.`, true); return a;
}
const ROLLE: Record<SchrittId, Rolle> = { idee: 'erfinder', zukunft: 'seher', rat: 'rat', plan: 'ceo', bau: 'bauer', pruefung: 'pruefer', studio: 'studio', lernen: 'gehirn' };
const ART: Record<SchrittId, Art> = { idee: 'idee', zukunft: 'denken', rat: 'denken', plan: 'denken', bau: 'code', pruefung: 'reparatur', studio: 'text', lernen: 'denken' };
const istHtml = (t: string) => /<\/html>/i.test(t);

export async function baue(u: Umfeld, id: string, a: Agent, art: Art, p: { system: string; text: string }, s: SchrittId, signal?: AbortSignal, meide?: string[]): Promise<{ html: string; r: Antwort }> {
  const r = await lang(u.quelle, { art, system: wesen(a) + '\n\n' + p.system, verlauf: [{ role: 'user', content: p.text }], temperatur: art === 'reparatur' ? .2 : Math.min(.9, temperatur(a)), max: 16000, meide, signal, onText: t => u.live(id, s, t) }, istHtml);
  const html = htmlAus(r.text); if (!html) throw new Error('Es kam kein App-Code zurück'); return { html, r };
}
/** Ändert eine App mit dem Skalpell. Passt ein Schnitt nicht genau, wird die ganze Datei neu geschrieben. */
export async function aendereApp(u: Umfeld, id: string, a: Agent, art: 'reparatur' | 'umbau', html: string, was: string, zusatz: string, s: SchrittId, signal?: AbortSignal, meide?: string[]): Promise<{ html: string; modell: string; kosten: number }> {
  const p = P.schneide(html, art, was, zusatz); let k = 0;
  const r = await u.quelle({ art: art === 'reparatur' ? 'reparatur' : 'code', system: wesen(a) + '\n\n' + p.system, verlauf: [{ role: 'user', content: p.text }], temperatur: art === 'reparatur' ? .2 : .5, max: 9000, meide, signal, onText: t => u.live(id, s, t) }); k = r.kosten;
  if (istHtml(r.text) && htmlAus(r.text)) return { html: htmlAus(r.text), modell: r.modell, kosten: k };
  const x = schneide(html, r.text); if (!r.abgeschnitten && x.treffer && !x.daneben.length && x.html !== html) return { html: x.html, modell: r.modell, kosten: k };
  const g = await baue(u, id, a, art === 'reparatur' ? 'reparatur' : 'code', art === 'reparatur' ? P.repariere(html, was.replace(/^- /, '').split('\n- ')) : P.umbau(html, was, zusatz), s, signal, meide); return { html: g.html, modell: g.r.modell, kosten: k + g.r.kosten };
}
/** Self Doctor: prüfen, reparieren, wieder prüfen. Es gewinnt immer die beste Fassung, nie die letzte. Was ohne KI geht, kostet nichts. */
export async function heile(u: Umfeld, id: string, html: string, modell: string, signal?: AbortSignal, runden = 3): Promise<{ html: string; bericht: Bericht; kosten: number; repariert: number; hilfe: string[]; modell: string }> {
  const pr = u.pruefe ?? pruefe; let best = { html, bericht: await pr(html) }, k = 0, n = 0, letztes = modell, hilfe: string[] = [];
  const e = ersteHilfe(html, u.daten().firmen.find(f => f.id === id)?.name); if (e.taten.length) { const b = await pr(e.html); if (besser(b, best.bericht) > 0) { best = { html: e.html, bericht: b }; hilfe = e.taten; } }
  while (n < runden && (best.bericht.fehler.length || best.bericht.warnungen.some(w => /breit|Viewport/.test(w)))) {
    if (signal?.aborted) throw new KiFehler('Gestoppt.', true); const a = waehleAgent(u.daten(), 'pruefer'); n++; const was = [...best.bericht.fehler, ...best.bericht.warnungen]; u.live(id, 'pruefung', `Runde ${n}: ${was.join('\n')}`);
    let neu; try { neu = await aendereApp(u, id, a, 'reparatur', best.html, '- ' + was.join('\n- '), '', 'pruefung', signal, [letztes]); } catch (x: any) { if (x.ende) throw x; break; }
    k += neu.kosten; letztes = neu.modell; const b = await pr(neu.html); if (besser(b, best.bericht) > 0) best = { html: neu.html, bericht: b };
  }
  return { ...best, kosten: k, repariert: n, hilfe, modell: letztes };
}

export async function fliege(u: Umfeld, id: string, signal?: AbortSignal) {
  const f = () => u.daten().firmen.find(x => x.id === id)!; const dabei = new Set<string>();
  const setz = (s: SchrittId, x: Partial<Firma['schritte'][SchrittId]>, mehr: Partial<Firma> = {}) => u.firma(id, y => ({ ...y, ...mehr, schritte: { ...y.schritte, [s]: { ...y.schritte[s], ...x } } }));
  const lektionen = () => alsText(erinnere(u.daten().erinnerungen, f().auftrag + ' ' + (f().plan?.kern ?? '')));
  const schritt = async (s: SchrittId, tu: (a: Agent) => Promise<{ mehr: Partial<Firma>; modell: string; kosten: number; notiz?: string }>) => {
    if (f().schritte[s].stand === 'fertig') return; if (signal?.aborted) throw new KiFehler('Gestoppt.', true);
    const a = waehleAgent(u.daten(), ROLLE[s]); dabei.add(a.id); setz(s, { stand: 'laeuft', agent: a.id, von: Date.now(), notiz: '' });
    try { const r = await tu(a); setz(s, { stand: 'fertig', modell: r.modell, kosten: r.kosten, bis: Date.now(), notiz: r.notiz }, r.mehr); }
    catch (e: any) { setz(s, { stand: signal?.aborted ? 'wartet' : 'fehler', notiz: e.message }); throw e; } finally { u.live(id, s, ''); }
  };
  const denk = async <T>(s: SchrittId, a: Agent, p: { system: string; text: string }, les: (r: any) => T): Promise<{ x: T; modell: string; kosten: number }> => {
    let fehler = '', k = 0, meide: string[] = [], lang_ = false;
    for (let i = 0; i < 3; i++) {
      const r = await u.quelle({ art: ART[s], system: wesen(a) + '\n\n' + p.system + lektionen(), verlauf: [{ role: 'user', content: p.text + (fehler ? `\n\nDeine letzte Antwort war unbrauchbar (${fehler}). Halte dich genau an die JSON-Form.` : '') }], temperatur: temperatur(a), max: i && lang_ ? 9000 : 5000, meide, signal, onText: t => u.live(id, s, t) });
      k += r.kosten; try { return { x: les(json(r.text)), modell: r.modell, kosten: k }; } catch (e: any) { fehler = r.abgeschnitten ? 'sie war zu lang und wurde abgeschnitten, fass dich kürzer' : e.message; lang_ = r.abgeschnitten; meide = [r.modell]; }
    }
    throw new Error('Die KI hat dreimal unbrauchbar geantwortet: ' + fehler);
  };
  const beide = async (...l: Promise<unknown>[]) => { const r = await Promise.allSettled(l); const x = r.find(y => y.status === 'rejected'); if (x) throw (x as PromiseRejectedResult).reason; };

  const eltern = () => (f().eltern ?? []).map(e => u.daten().firmen.find(x => x.id === e)).filter((x): x is Firma => !!x?.versionen.length);
  await schritt('idee', async a => { const e = eltern(); const r = await denk('idee', a, e.length > 1 ? P.fusion(e, f().auftrag) : P.idee(f().auftrag, u.daten().firmen.filter(x => x.id !== id && x.plan).map(x => x.name)), lese.idee); return { mehr: { ideen: r.x, name: r.x[0].name }, ...r, notiz: r.x.map(i => i.name).join(', ') }; });
  await beide(
    schritt('zukunft', async a => { const r = await denk('zukunft', a, P.zukunft(f().ideen!), lese.zukunft); return { mehr: { zukunft: r.x }, ...r, notiz: r.x.ueberraschung }; }),
    schritt('rat', async a => { const r = await denk('rat', a, P.rat(f().ideen!), lese.rat); return { mehr: { rat: r.x }, ...r, notiz: `${r.x.stimmen.filter(s => s.ja).length} von ${r.x.stimmen.length} dafür` }; }));
  await schritt('plan', async a => { const r = await denk('plan', a, P.plan(f()), x => lese.plan(x, f().ideen!.length)); return { mehr: { plan: r.x, name: r.x.name, farbe: r.x.farben.akzent }, ...r, notiz: r.x.begruendung }; });
  const bauen = async () => {
    await schritt('bau', async a => {
      const p = P.bau(f().plan!, lektionen() + bausteine(u.daten().skills)); if (eltern().length > 1) p.text += P.erbgut(eltern()); const b = u.daten().agenten.filter(x => x.rolle === 'bauer' && x.an && x.id !== a.id)[0];
      if (!f().arena || !b) { const x = await baue(u, id, a, 'code', p, 'bau', signal); return { mehr: { versionen: [ver(1, x.html, a.name, x.r.modell)], aktiv: 1 }, modell: x.r.modell, kosten: x.r.kosten, notiz: `${x.html.split('\n').length} Zeilen` }; }
      dabei.add(b.id); const x = await baue(u, id, a, 'code', p, 'bau', signal); const y = await baue(u, id, b, 'code', p, 'bau', signal, [x.r.modell]).catch(e => { if (e.ende) throw e; return null; });
      if (!y) return { mehr: { versionen: [ver(1, x.html, a.name, x.r.modell)], aktiv: 1 }, modell: x.r.modell, kosten: x.r.kosten, notiz: `${b.name} hat nichts abgeliefert` };
      const pr = u.pruefe ?? pruefe; const [m, n] = [await pr(x.html), await pr(y.html)]; const links = besser(m, n) >= 0; const vx = { ...ver(1, x.html, a.name, x.r.modell), bericht: m }, vy = { ...ver(1, y.html, b.name, y.r.modell), bericht: n };
      if (besser(m, n)) u.sieg?.(links ? x.r.modell : y.r.modell);
      return { mehr: { versionen: [links ? vx : vy], rivale: links ? vy : vx, aktiv: 1 }, modell: (links ? x : y).r.modell, kosten: x.r.kosten + y.r.kosten, notiz: `Arena: ${a.name} ${m.punkte} gegen ${b.name} ${n.punkte}` };
    });
    await schritt('pruefung', async () => {
      const v = f().versionen.find(x => x.nr === f().aktiv) ?? f().versionen[0]; const h = await heile(u, id, v.html, v.modell, signal); const gut = h.html !== v.html;
      const neu: Version = { ...v, nr: v.nr + 1, html: h.html, bericht: h.bericht, notiz: h.repariert ? `Repariert in ${h.repariert} ${h.repariert === 1 ? 'Runde' : 'Runden'}` : `Erste Hilfe: ${h.hilfe.join(', ')}`, am: Date.now(), modell: h.modell };
      const erst = gut ? { ...v, bericht: v.bericht.echt ? v.bericht : await (u.pruefe ?? pruefe)(v.html) } : { ...v, bericht: h.bericht };
      return { mehr: { versionen: gut ? [erst, neu] : [erst], aktiv: gut ? neu.nr : erst.nr }, modell: h.repariert ? h.modell : 'Prüfstand', kosten: h.kosten, notiz: `${h.bericht.punkte} von 100 Punkten, ${h.bericht.geklickt} Knöpfe gedrückt${h.repariert ? `, ${h.repariert}× repariert` : ''}` };
    });
  };
  await beide(bauen(), schritt('studio', async a => { const r = await denk('studio', a, P.studio(f()), lese.studio); return { mehr: { studio: r.x }, ...r, notiz: r.x.titel }; }));
  // Lernen ist Zugabe: Eine fertige App bleibt nicht liegen, nur weil die Auswertung nichts taugt.
  await schritt('lernen', async a => {
    let r; try { r = await denk('lernen', a, P.lernen(f()), x => { const l = texte(x?.lektionen, 4, 260); if (!l.length) throw new Error('Lektionen fehlen'); return { l, b: x?.baustein }; }); } catch (e: any) { if (e.ende) throw e; return { mehr: {}, modell: '', kosten: 0, notiz: 'Diesmal nichts gelernt.' }; }
    let skill: Skill | undefined; const b = r.x.b;
    if (text(b?.code, 6000) && text(b?.test, 500) && /^[a-zA-Z_$][\w$]*$/.test(b?.name ?? '')) { const fehler = await (u.teste ?? teste)(text(b.code, 6000), text(b.test, 500)); if (!fehler) skill = { id: neueId(), name: b.name, zweck: text(b.zweck, 200), code: text(b.code, 6000), test: text(b.test, 500), ok: true, an: false, aus: f().name }; }
    u.gelernt(id, r.x.l, skill); return { mehr: { gelernt: r.x.l }, modell: r.modell, kosten: r.kosten, notiz: `${r.x.l.length} Lektionen${skill ? `, neuer Baustein ${skill.name}` : ''}` };
  });
  const v = f().versionen.find(x => x.nr === f().aktiv); u.erfahrung([...dabei], 20 + Math.round((v?.bericht.punkte ?? 0) / 4)); if (f().anlauf) u.firma(id, y => ({ ...y, anlauf: undefined }));
}
const LEER: Bericht = { punkte: 0, fehler: [], warnungen: [], geklickt: 0, speichert: false, echt: false };
const ver = (nr: number, html: string, von: string, modell: string): Version => ({ nr, html, bericht: LEER, notiz: 'Erster Bau', am: Date.now(), von, modell });

export const aktive = (f: Firma): Version | undefined => f.versionen.find(v => v.nr === f.aktiv) ?? f.versionen.at(-1);
/** Hängt eine Version an und behält höchstens acht. Die aktive fällt nie heraus. */
export const haengeAn = (y: Firma, v: Version, setze: boolean): Firma => { const aktiv = setze ? v.nr : y.aktiv, l = [...y.versionen, v]; while (l.length > 8) l.splice(l.findIndex(x => x.nr !== aktiv && x.nr !== v.nr), 1); return { ...y, versionen: l, aktiv }; };
export type Stelle = { html: string; text: string; pfad: string };
/** Baut um und prüft. Bringt der Umbau neue Fehler, bleibt die alte Version aktiv und die neue liegt daneben. */
export async function entwickle(u: Umfeld, id: string, wunsch: string, signal?: AbortSignal, stelle?: Stelle): Promise<{ version: Version; aktiv: boolean }> {
  const f = u.daten().firmen.find(x => x.id === id); const v = f && aktive(f); if (!f || !v) throw new KiFehler('Diese Firma hat noch keine App.', true); const a = waehleAgent(u.daten(), 'bauer'), pr = u.pruefe ?? pruefe;
  const was = stelle ? `${wunsch}\n\nDer Chef hat dazu genau dieses Element angetippt:\nOrt: ${stelle.pfad}\nCode: ${stelle.html}\nÄndere dieses Element und was dafür nötig ist, sonst nichts.` : wunsch;
  const x = await aendereApp(u, id, a, 'umbau', v.html, was, alsText(erinnere(u.daten().erinnerungen, wunsch)) + bausteine(u.daten().skills), 'bau', signal); const h = await heile(u, id, x.html, x.modell, signal, 2);
  const alt = v.bericht.echt ? v.bericht : await pr(v.html); const setze = h.bericht.fehler.length <= alt.fehler.length;
  const neu: Version = { nr: Math.max(...f.versionen.map(y => y.nr)) + 1, html: h.html, bericht: h.bericht, notiz: wunsch.slice(0, 160), am: Date.now(), von: a.name, modell: h.repariert ? h.modell : x.modell, kosten: x.kosten + h.kosten };
  u.firma(id, y => haengeAn(y, neu, setze)); u.erfahrung([a.id], 10); u.live(id, 'bau', ''); u.live(id, 'pruefung', ''); return { version: neu, aktiv: setze };
}
/** Repariert die aktive Version mit KI. Es entsteht nur eine neue Version, wenn sie nachweislich besser ist. */
export async function operiere(u: Umfeld, id: string, extra: string[], signal?: AbortSignal): Promise<{ besser: boolean; bericht: Bericht; crash?: Crash }> {
  const f = u.daten().firmen.find(x => x.id === id); const v = f && aktive(f); if (!f || !v) throw new KiFehler('Diese Firma hat noch keine App.', true); const cr = u.crashtest ?? crashtest, pr = u.pruefe ?? pruefe;
  let html = v.html, k = 0, modell = v.modell; const vorher = extra.length ? await cr(v.html) : undefined, alt = await pr(v.html);
  if (extra.length) { const a = waehleAgent(u.daten(), 'pruefer'); const r = await aendereApp(u, id, a, 'reparatur', html, '- ' + [...alt.fehler, ...alt.warnungen, ...extra].join('\n- '), '', 'pruefung', signal, [modell]); html = r.html; k = r.kosten; modell = r.modell; }
  const h = await heile(u, id, html, modell, signal, extra.length ? 1 : 3), nachher = vorher && h.html !== v.html ? await cr(h.html) : vorher;
  const gewonnen = h.html !== v.html && (vorher && nachher ? ueberlebt(nachher) > ueberlebt(vorher) && besser(h.bericht, alt) >= 0 || ueberlebt(nachher) >= ueberlebt(vorher) && besser(h.bericht, alt) > 0 : besser(h.bericht, alt) > 0);
  if (gewonnen) { const nr = Math.max(...f.versionen.map(y => y.nr)) + 1; u.firma(id, y => haengeAn(y, { nr, html: h.html, bericht: h.bericht, crash: nachher, notiz: `Doctor: ${extra.length ? `${ueberlebt(nachher!)} von ${nachher!.szenen.length} Härtetests bestanden` : 'Befunde behoben'}`, am: Date.now(), von: 'Doctor', modell: h.modell, kosten: k + h.kosten }, true)); }
  u.live(id, 'pruefung', ''); return { besser: gewonnen, bericht: gewonnen ? h.bericht : alt, crash: gewonnen ? nachher : vorher };
}
export type Runde = { wunsch: string; grund: string; behalten: boolean; text: string };
/** Nachtschicht: Das Team verbessert eine App allein. Behalten wird nur, was Prüfstand und Härtetest mindestens so gut besteht wie vorher. */
export async function nachtschicht(u: Umfeld, id: string, runden: number, melde: (r: Runde[]) => void, signal?: AbortSignal): Promise<Runde[]> {
  const cr = u.crashtest ?? crashtest, pr = u.pruefe ?? pruefe, l: Runde[] = [];
  for (let i = 0; i < runden; i++) {
    if (signal?.aborted) throw new KiFehler('Gestoppt.', true); const f = u.daten().firmen.find(x => x.id === id); const v = f && aktive(f); if (!f || !v) break;
    const chef = waehleAgent(u.daten(), 'ceo'), bauer = waehleAgent(u.daten(), 'bauer'), p = P.nacht(f, v.html, [...l.map(x => x.wunsch), ...f.versionen.filter(x => x.notiz.startsWith('Nachtschicht: ')).map(x => x.notiz.slice(14))]);
    const r = await u.quelle({ art: 'denken', system: wesen(chef) + '\n\n' + p.system, verlauf: [{ role: 'user', content: p.text }], temperatur: .8, max: 3000, signal, onText: t => u.live(id, 'plan', t) }); let w: any; try { w = json(r.text); } catch { /* unten */ }
    const wunsch = text(w?.wunsch, 900), grund = text(w?.grund, 300); if (!wunsch) { l.push({ wunsch: 'Ohne Idee', grund: '', behalten: false, text: `${chef.name} fiel nichts Brauchbares ein.` }); melde([...l]); continue; }
    const alt = v.bericht.echt ? v.bericht : await pr(v.html), altCrash = v.crash ?? await cr(v.html); let runde: Runde;
    try {
      const x = await aendereApp(u, id, bauer, 'umbau', v.html, wunsch, bausteine(u.daten().skills), 'bau', signal), h = await heile(u, id, x.html, x.modell, signal, 1), c = await cr(h.html);
      const ok = besser(h.bericht, alt) >= 0 && ueberlebt(c) >= ueberlebt(altCrash); const stand = `${h.bericht.punkte} statt ${alt.punkte} Punkte, ${ueberlebt(c)} statt ${ueberlebt(altCrash)} Härtetests`; runde = { wunsch, grund, behalten: ok, text: ok ? `Eingebaut: ${stand}.` : `Verworfen: ${stand}.` };
      if (ok) u.firma(id, y => haengeAn(y, { nr: Math.max(...y.versionen.map(q => q.nr)) + 1, html: h.html, bericht: h.bericht, crash: c, notiz: 'Nachtschicht: ' + wunsch.slice(0, 160), am: Date.now(), von: bauer.name, modell: x.modell, kosten: r.kosten + x.kosten + h.kosten }, true));
    } catch (e: any) { if (e.ende) throw e; runde = { wunsch, grund, behalten: false, text: 'Abgebrochen: ' + e.message }; }
    l.push(runde); melde([...l]);
  }
  u.live(id, 'bau', ''); return l;
}
export const fortschritt = (f: Firma) => Object.values(f.schritte).filter(s => s.stand === 'fertig').length / 8;
export const kosten = (f: Firma) => Object.values(f.schritte).reduce((n, s) => n + (s.kosten ?? 0), 0) + f.versionen.reduce((n, v) => n + (v.kosten ?? 0), 0);
