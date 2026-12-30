// Prüfstand: Jede App läuft wirklich in einem abgeschotteten Rahmen ohne Netz und wird durchgeklickt.
// Crashtest: dieselbe App unter sieben fiesen Bedingungen.
import type { Bericht, Crash, Szene } from './typen';

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data: blob:;media-src data: blob:;font-src data:;form-action 'none'">`;
const sicher = (x: unknown) => JSON.stringify(x).replace(/</g, '\\u003c');
// Der Rahmen hat keinen eigenen Speicher, darum reicht die App ihn nach.
const speicher = (start: Record<string, string>, voll = false) => `<script>(()=>{let s=new Map(Object.entries(${sicher(start)}));const m=()=>parent.postMessage({nemesis:'speicher',d:Object.fromEntries(s)},'*');const o={getItem:k=>s.has(String(k))?s.get(String(k)):null,setItem:(k,v)=>{${voll ? "throw new DOMException('Speicher voll','QuotaExceededError')" : 's.set(String(k),String(v));m()'}},removeItem:k=>{s.delete(String(k));m()},clear:()=>{s.clear();m()},key:i=>[...s.keys()][i]??null,get length(){return s.size}};for(const n of['localStorage','sessionStorage'])try{Object.defineProperty(window,n,{value:o,configurable:true})}catch{}})()</script>`;

type Wie = { eingaben: 'normal' | 'muell' | 'leer'; klicks: number; takt: number; doppelt?: boolean };
const NORMAL: Wie = { eingaben: 'normal', klicks: 60, takt: 30 };
// Läuft im Rahmen der App. Drückt immer den Knopf, der bisher am seltensten dran war, und bedient auch Spielflächen und Tasten.
const PROBE = `(async O=>{
  const f=[],p=t=>{t=String(t).slice(0,220);if(!f.includes(t)&&f.length<8)f.push(t)};
  addEventListener('error',e=>{if(e.message&&!/ResizeObserver loop/.test(e.message))p(e.message+(e.lineno?' (Zeile '+e.lineno+')':''))});
  addEventListener('unhandledrejection',e=>p('Promise: '+(e.reason&&e.reason.message||e.reason)));
  const ce=console.error;console.error=(...a)=>{p('console.error: '+a.map(x=>x&&x.message||x).join(' '));ce.apply(console,a)};
  window.alert=()=>{};window.confirm=()=>true;window.prompt=()=>'Test';// Künstliche Tipps haben keinen echten Zeiger, und der Rahmen darf weder Vollbild noch Zwischenablage. Beides wäre kein Fehler der App.
  Element.prototype.setPointerCapture=Element.prototype.releasePointerCapture=()=>{};Element.prototype.requestFullscreen=()=>Promise.resolve();try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{},readText:async()=>''}})}catch{}
  window.__fremd=()=>p('Eingaben werden als Code ausgeführt (Sicherheitslücke).');
  const w=ms=>new Promise(r=>setTimeout(r,ms)),da=e=>e.getClientRects().length>0;let bilder=0;(function z(){bilder++;requestAnimationFrame(z)})();
  if(document.readyState!=='complete')await new Promise(r=>addEventListener('load',r));
  parent.postMessage({nemesis:'lebt'},'*');await w(400);
  const breit=()=>document.documentElement.scrollWidth-innerWidth,t=(document.body.innerText||'').trim().length,mal=!!document.querySelector('canvas,svg');let q=breit();
  const MUELL=['','<img src=x onerror=__fremd()>','-1','999999999999','Donaudampfschifffahrtsgesellschaftskapitänsmütze'.repeat(6),'\\u{1F9E8}\\u0000"\\'\`\\\\'];let mi=0;
  const fuelle=e=>{const y=e.type;if(y==='checkbox'||y==='radio'||y==='file')return;
    if(e.tagName==='SELECT'){if(e.options.length>1)e.selectedIndex=O.eingaben==='normal'?1:e.options.length-1}
    else if(O.eingaben==='leer')e.value='';
    else if(O.eingaben==='muell')e.value=y==='number'||y==='range'?['-1','999999999','0.0001'][mi++%3]:y==='date'?'0001-01-01':y==='time'?'00:00':y==='color'?'#000000':MUELL[mi++%MUELL.length];
    else e.value=y==='number'||y==='range'?(e.max&&+e.max<7?e.max:7):y==='date'?'2030-01-15':y==='time'?'10:30':y==='email'?'test@example.com':y==='color'?'#336699':'Test';
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
  const spiele=()=>{for(const c of document.querySelectorAll('canvas')){if(!da(c))continue;const r=c.getBoundingClientRect();for(const[x,y]of[[.5,.5],[.2,.3],[.8,.7]]){const o={bubbles:true,cancelable:true,clientX:r.left+r.width*x,clientY:r.top+r.height*y,pointerId:1,isPrimary:true,button:0};for(const n of['pointerdown','pointermove','pointerup'])c.dispatchEvent(new PointerEvent(n,o));for(const n of['mousedown','mouseup','click'])c.dispatchEvent(new MouseEvent(n,o))}}
    for(const k of['ArrowLeft','ArrowUp','ArrowRight',' '])for(const n of['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(n,{key:k,code:k===' '?'Space':k,bubbles:true}))};
  let n=0;const z={};
  for(let i=0;i<O.klicks;i++){
    for(const e of document.querySelectorAll('input,textarea,select')){if(!da(e)||e.disabled||e.dataset.np&&O.eingaben==='normal')continue;e.dataset.np=1;try{fuelle(e)}catch(x){p(x.message)}}
    if(i%15===5)try{spiele()}catch(x){p(x.message)}
    const g=e=>(e.innerText||e.value||e.getAttribute('aria-label')||e.id||e.className||'').toString().trim().slice(0,60);
    const l=[...document.querySelectorAll('button,[role=button],[onclick],input[type=submit],input[type=button]')].filter(e=>da(e)&&!e.disabled);if(!l.length)break;
    const b=l.reduce((x,y)=>(z[g(y)]||0)<(z[g(x)]||0)?y:x);if((z[g(b)]||0)>4)break;z[g(b)]=(z[g(b)]||0)+1;
    try{b.click();if(O.doppelt){b.click();b.click()}n++}catch(x){p(x.message)}
    await w(O.takt);if(O.eingaben==='muell')q=Math.max(q,breit())}
  await w(150);const s=(()=>{try{return localStorage.length>0}catch{return false}})();
  parent.postMessage({nemesis:'bericht',fehler:f,text:t,textEnde:(document.body.innerText||'').trim().length,mal,quer:q,klick:n,bilder,speichert:s,knoepfe:document.querySelectorAll('button,[role=button],[onclick],a[href],canvas,input').length},'*')
})`;
// Zauberstab: Antippen wählt ein Element aus, statt es zu bedienen.
const ZAUBER = `<script>(()=>{let an=false,alt=null;const rahmen=e=>{if(alt){alt.style.outline=alt.__o||'';alt=null}if(e){alt=e;e.__o=e.style.outline;e.style.outline='3px solid #ff5c38'}};addEventListener('message',e=>{if(e.source!==parent||!e.data||e.data.nemesis!=='zauber')return;an=!!e.data.an;if(!an)rahmen(null);document.documentElement.style.cursor=an?'crosshair':''});
const stopp=e=>{if(an){e.preventDefault();e.stopImmediatePropagation()}};for(const n of['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend'])addEventListener(n,stopp,{capture:true,passive:false});
addEventListener('click',e=>{if(!an)return;stopp(e);const t=e.target.closest('button,a,input,select,textarea,h1,h2,h3,h4,p,li,label,img,svg,canvas')||e.target;const h=t.outerHTML.replace(/ style="[^"]*outline[^"]*"/,'');rahmen(t);const w=[];for(let x=t;x&&x!==document.body&&w.length<4;x=x.parentElement)w.unshift(x.tagName.toLowerCase()+(x.id?'#'+x.id:'')+(typeof x.className==='string'&&x.className.trim()?'.'+x.className.trim().split(/\\s+/).join('.'):''));parent.postMessage({nemesis:'element',html:h.slice(0,700),text:(t.innerText||t.value||t.getAttribute('aria-label')||t.tagName).toString().trim().slice(0,60),pfad:w.join(' > ')},'*')},true)})()</script>`;

type Extra = { probe?: Wie; voll?: boolean; zauber?: boolean };
export const verpacke = (html: string, start: Record<string, string> = {}, x: Extra = {}) => {
  const kopf = CSP + speicher(start, x.voll) + (x.zauber ? ZAUBER : '') + (x.probe ? `<script>${PROBE}(${JSON.stringify(x.probe)})</script>` : '');
  // Nicht «<header>» treffen, wenn «<head>» fehlt.
  for (const [r, f] of [[/<head(?:\s[^>]*)?>/i, (m: string) => m + kopf], [/<html(?:\s[^>]*)?>/i, (m: string) => `${m}<head>${kopf}</head>`], [/^\s*<!doctype[^>]*>/i, (m: string) => m + kopf]] as const) if (r.test(html)) return html.replace(r, f);
  return kopf + html;
};

export function lies(html: string): { fehler: string[]; warnungen: string[] } {
  const f: string[] = [], w: string[] = [];
  if (!/^\s*<!doctype html/i.test(html)) f.push('Beginnt nicht mit <!DOCTYPE html>.');
  if (!/<\/html>\s*$/i.test(html)) f.push('Der Code ist abgeschnitten, </html> fehlt.');
  if (html.length < 2500) f.push('Die App ist zu klein, um vollständig zu sein.');
  if (!/<script/i.test(html)) f.push('Es gibt keine Programmlogik.');
  if (/<(?:script|img|link|iframe|audio|video|source)\b[^>]*(?:src|href)\s*=\s*["'](?:https?:)?\/\/|@import\s+(?:url\()?\s*["']?(?:https?:)?\/\/|\bfetch\s*\(|XMLHttpRequest|new WebSocket|import\s*\(?\s*["']https?:/i.test(html)) f.push('Lädt etwas aus dem Internet. Die App muss offline komplett sein.');
  if (/\bTODO\b|\bFIXME\b|lorem ipsum|platzhalter-?text|hier (?:kommt|folgt) (?:der|dein|die) (?:text|inhalt|code)|coming soon/i.test(html)) f.push('Enthält Platzhalter statt echter Inhalte.');
  if (!/name=["']?viewport/i.test(html)) w.push('Viewport für Handys fehlt.');
  if (/<form[\s>]/i.test(html) && /submit/i.test(html)) w.push('Benutzt ein Formular mit submit. Das wird in abgeschotteten Rahmen blockiert, besser ein Knopf mit click.');
  if (!/<title>[^<]{2,}<\/title>/i.test(html)) w.push('Titel fehlt.');
  if (!/localStorage/.test(html)) w.push('Speichert keine Daten.');
  return { fehler: f, warnungen: w };
}
export const punkte = (f: number, w: number) => Math.max(0, 100 - f * 22 - w * 6);
/** Reihenfolge von zwei Fassungen: erst Punkte, dann Anzahl Fehler. Bei vielen Fehlern stehen die Punkte beide auf 0. */
export const besser = (a: Bericht, b: Bericht) => a.punkte - b.punkte || b.fehler.length - a.fehler.length || b.warnungen.length - a.warnungen.length;

// Im Hintergrund bremst der Browser alle Uhren. Ein Test dort ergäbe erfundene Fehler, darum wartet er, bis man wieder hinschaut.
const sichtbar = () => new Promise<void>(ok => { if (!document.hidden) return ok(); const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); ok(); } }; document.addEventListener('visibilitychange', f); });
type Roh = { m: any; lebte: boolean; stand: Record<string, string> };
async function fahre(html: string, start: Record<string, string>, x: Extra, b = 390, h = 780, ms = 8000): Promise<Roh> {
  for (let versuch = 0; ; versuch++) {
    await sichtbar(); let weg = false; const merk = () => { weg ||= document.hidden; }; document.addEventListener('visibilitychange', merk);
    const r = document.createElement('iframe'); r.setAttribute('sandbox', 'allow-scripts allow-forms'); r.title = 'Prüfstand'; r.tabIndex = -1; r.setAttribute('aria-hidden', 'true');
    // Muss im sichtbaren Bereich liegen, sonst hält der Browser Animationen an und Spiele werden nie geprüft.
    r.style.cssText = `position:fixed;left:0;top:0;width:${b}px;height:${h}px;border:0;opacity:.001;pointer-events:none;z-index:-1`;
    const roh = await new Promise<Roh>(ok => {
      let lebte = false, stand: Record<string, string> = {}, uhr = setTimeout(() => ende(null), ms);
      const ohr = (e: MessageEvent) => { if (e.source !== r.contentWindow) return; const d = e.data; if (d?.nemesis === 'lebt') { lebte = true; clearTimeout(uhr); uhr = setTimeout(() => ende(null), ms); } else if (d?.nemesis === 'speicher' && d.d && typeof d.d === 'object') stand = d.d; else if (d?.nemesis === 'bericht') ende(d); };
      const ende = (m: any) => { clearTimeout(uhr); removeEventListener('message', ohr); r.remove(); ok({ m, lebte, stand }); };
      addEventListener('message', ohr); r.srcdoc = verpacke(html, start, x); document.body.append(r);
    });
    document.removeEventListener('visibilitychange', merk); if (!weg || versuch > 3) return roh;
  }
}
function befunde({ m, lebte }: Roh): string[] {
  if (!m) return [lebte ? 'Die App hängt beim Benutzen.' : 'Die App startet nicht oder hängt.'];
  const f = (m.fehler as string[]).map(x => 'Beim Benutzen: ' + String(x).slice(0, 240));
  if (m.text < 30 && !m.mal) f.push('Der Startbildschirm ist leer.'); else if (m.textEnde < 5 && !m.mal) f.push('Nach dem Durchklicken ist der Bildschirm leer.');
  if (!m.knoepfe) f.push('Es gibt nichts zum Bedienen.'); return f;
}
export async function pruefe(html: string, ms = 8000): Promise<Bericht> {
  const { fehler, warnungen } = lies(html);
  if (typeof document === 'undefined') return { punkte: punkte(fehler.length, warnungen.length), fehler, warnungen, geklickt: 0, speichert: /localStorage/.test(html), echt: false };
  const r = await fahre(html, {}, { probe: NORMAL }, 390, 780, ms), m = r.m; fehler.push(...befunde(r));
  if (m?.quer > 2) warnungen.push(`Auf dem Handy ${Math.round(m.quer)} px zu breit.`);
  if (m && !m.speichert && /localStorage/.test(html)) warnungen.push('Beim Durchklicken wurde nichts gespeichert.');
  return { punkte: punkte(fehler.length, warnungen.length), fehler, warnungen, geklickt: Number(m?.klick) || 0, speichert: !!m?.speichert, echt: true };
}

/** Sieben Szenen, ohne KI und ohne Kosten. Je zwei laufen gleichzeitig. */
export async function crashtest(html: string, fortschritt: (s: Szene[]) => void = () => {}): Promise<Crash> {
  const erst = await fahre(html, {}, { probe: NORMAL }); const stand = erst.stand; const fertig: Szene[] = [];
  const kaputt = Object.fromEntries(Object.keys(stand).map((k, i) => [k, ['{kaputt', 'null', '[]', '{"a":'][i % 4]]));
  const szenen: [string, string, () => Promise<Roh>, boolean?][] = [
    ['schmal', 'Winziges Handy, 320 px', () => fahre(html, {}, { probe: { ...NORMAL, klicks: 25 } }, 320, 568), true],
    ['breit', 'Grosser Bildschirm', () => fahre(html, {}, { probe: { ...NORMAL, klicks: 25 } }, 1280, 800), true],
    ['neustart', 'Neustart mit altem Spielstand', () => fahre(html, stand, { probe: { ...NORMAL, klicks: 25 } })],
    ['kaputt', 'Zerstörter Spielstand', () => fahre(html, kaputt, { probe: { ...NORMAL, klicks: 25 } })],
    ['voll', 'Speicher voll', () => fahre(html, {}, { voll: true, probe: { ...NORMAL, klicks: 25 } })],
    ['muell', 'Unsinn in jedem Feld', () => fahre(html, {}, { probe: { eingaben: 'muell', klicks: 50, takt: 25 } }), true],
    ['hektik', 'Affe auf Kaffee: alles dreifach, ohne Pause', () => fahre(html, {}, { probe: { eingaben: 'leer', klicks: 90, takt: 4, doppelt: true } })],
  ];
  const lauf = async (l: typeof szenen) => { for (const [id, name, tu, quer] of l) { const r = await tu(), b = befunde(r); if (quer && r.m?.quer > 2) b.push(`${Math.round(r.m.quer)} px zu breit.`); fertig.push({ id, name, ok: !b.length, befunde: b }); fortschritt([...fertig]); } };
  await Promise.all([lauf(szenen.filter((_, i) => i % 2 === 0)), lauf(szenen.filter((_, i) => i % 2))]);
  return { am: Date.now(), szenen: szenen.map(([id]) => fertig.find(s => s.id === id)!) };
}
export const ueberlebt = (c: Crash) => c.szenen.filter(s => s.ok).length;

/** Testet einen Baustein der Skill-Schmiede: Der Test muss true ergeben. Ohne Netz, ohne Zugriff auf die App. */
export async function teste(code: string, test: string, ms = 2500): Promise<string> {
  await sichtbar(); return new Promise(ok => {
    const r = document.createElement('iframe'); r.setAttribute('sandbox', 'allow-scripts allow-forms'); r.style.display = 'none'; r.title = 'Skill-Test';
    const ende = (x: string) => { clearTimeout(uhr); removeEventListener('message', h); r.remove(); ok(x); }; const uhr = setTimeout(() => ende('Der Test hängt.'), ms);
    const h = (e: MessageEvent) => { if (e.source === r.contentWindow && e.data?.nemesis === 'skill') ende(String(e.data.x).slice(0, 200)); }; addEventListener('message', h);
    r.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' 'unsafe-eval'"><script>let x='';try{const r=(0,eval)('(()=>{'+${sicher(code)}+'\\n;return ('+${sicher(test)}+')})()');if(r!==true)x='Test nicht bestanden'}catch(e){x=e.message||'Fehler'}parent.postMessage({nemesis:'skill',x},'*')</script>`;
    document.body.append(r);
  });
}
