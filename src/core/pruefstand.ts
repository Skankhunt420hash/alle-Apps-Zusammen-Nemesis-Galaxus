// Prüfstand: Jede App läuft wirklich in einem abgeschotteten Rahmen ohne Netz und wird durchgeklickt.
import type { Bericht } from './typen';

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data: blob:;media-src data: blob:;font-src data:;form-action 'none'">`;
// Der Rahmen hat keinen eigenen Speicher, darum reicht die App ihn nach.
const speicher = (start: Record<string, string>) => `<script>(()=>{let s=new Map(Object.entries(${JSON.stringify(start).replace(/</g, '\\u003c')}));const m=()=>parent.postMessage({nemesis:'speicher',d:Object.fromEntries(s)},'*');const o={getItem:k=>s.has(String(k))?s.get(String(k)):null,setItem:(k,v)=>{s.set(String(k),String(v));m()},removeItem:k=>{s.delete(String(k));m()},clear:()=>{s.clear();m()},key:i=>[...s.keys()][i]??null,get length(){return s.size}};for(const n of['localStorage','sessionStorage'])try{Object.defineProperty(window,n,{value:o,configurable:true})}catch{}})()</script>`;
const PROBE = `<script>(()=>{const f=[],p=t=>{t=String(t).slice(0,220);if(!f.includes(t)&&f.length<8)f.push(t)};addEventListener('error',e=>p(e.message+(e.lineno?' (Zeile '+e.lineno+')':'')));addEventListener('unhandledrejection',e=>p('Promise: '+(e.reason&&e.reason.message||e.reason)));const ce=console.error;console.error=(...a)=>{p('console.error: '+a.map(x=>x&&x.message||x).join(' '));ce.apply(console,a)};alert=()=>{};confirm=()=>true;prompt=()=>'Test';const w=ms=>new Promise(r=>setTimeout(r,ms));const da=e=>e.getClientRects().length>0;addEventListener('load',async()=>{await w(400);const t=(document.body.innerText||'').trim().length,q=document.documentElement.scrollWidth-innerWidth;let n=0;const z={};for(let i=0;i<60;i++){for(const e of document.querySelectorAll('input,textarea,select')){if(!da(e)||e.dataset.np)continue;e.dataset.np=1;try{if(e.type==='checkbox'||e.type==='radio'||e.type==='file')continue;if(e.tagName==='SELECT'){if(e.options.length>1)e.selectedIndex=1}else e.value=e.type==='number'||e.type==='range'?(e.max&&+e.max<7?e.max:7):e.type==='date'?'2030-01-15':e.type==='time'?'10:30':e.type==='email'?'test@example.com':e.type==='color'?'#336699':'Test';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}catch(x){p(x.message)}}const g=e=>(e.innerText||e.value||e.getAttribute('aria-label')||e.className||'').toString().trim().slice(0,60);const l=[...document.querySelectorAll('button,[role=button],[onclick],input[type=submit]')].filter(e=>da(e)&&!e.disabled);if(!l.length)break;const b=l.reduce((x,y)=>(z[g(y)]||0)<(z[g(x)]||0)?y:x);if((z[g(b)]||0)>4)break;z[g(b)]=(z[g(b)]||0)+1;try{b.click();n++}catch(x){p(x.message)}await w(30)}const s=(()=>{try{return localStorage.length>0}catch{return false}})();parent.postMessage({nemesis:'bericht',fehler:f,text:t,quer:q,klick:n,speichert:s,knoepfe:document.querySelectorAll('button,[role=button],[onclick],a[href]').length},'*')})})()</script>`;
export const verpacke = (html: string, start: Record<string, string> = {}, probe = false) => { const kopf = CSP + speicher(start) + (probe ? PROBE : ''); return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + kopf) : /<html[^>]*>/i.test(html) ? html.replace(/<html[^>]*>/i, m => m + '<head>' + kopf + '</head>') : kopf + html; };

export function lies(html: string): { fehler: string[]; warnungen: string[] } {
  const f: string[] = [], w: string[] = [];
  if (!/^<!doctype html/i.test(html)) f.push('Beginnt nicht mit <!DOCTYPE html>.');
  if (!/<\/html>\s*$/i.test(html)) f.push('Der Code ist abgeschnitten, </html> fehlt.');
  if (html.length < 2500) f.push('Die App ist zu klein, um vollständig zu sein.');
  if (!/<script/i.test(html)) f.push('Es gibt keine Programmlogik.');
  if (/(?:src|href)\s*=\s*["'](?:https?:)?\/\/|@import\s+(?:url)?|\bfetch\s*\(|XMLHttpRequest|new WebSocket|import\s*\(?\s*["']https?:/i.test(html)) f.push('Lädt etwas aus dem Internet. Die App muss offline komplett sein.');
  if (/\bTODO\b|\bFIXME\b|lorem ipsum|platzhalter-?text|hier (?:kommt|folgt) (?:der|dein|die)|coming soon/i.test(html)) f.push('Enthält Platzhalter statt echter Inhalte.');
  if (!/name=["']viewport["']/i.test(html)) w.push('Viewport für Handys fehlt.');
  if (/<form[\s>]/i.test(html) && /submit/i.test(html)) w.push('Benutzt ein Formular mit submit. Das wird in abgeschotteten Rahmen blockiert, besser ein Knopf mit click.');
  if (!/<title>[^<]{2,}<\/title>/i.test(html)) w.push('Titel fehlt.');
  if (!/localStorage/.test(html)) w.push('Speichert keine Daten.');
  return { fehler: f, warnungen: w };
}
export const punkte = (f: number, w: number) => Math.max(0, 100 - f * 22 - w * 6);

export async function pruefe(html: string, ms = 7000): Promise<Bericht> {
  const { fehler, warnungen } = lies(html);
  if (typeof document === 'undefined') return { punkte: punkte(fehler.length, warnungen.length), fehler, warnungen, geklickt: 0, speichert: /localStorage/.test(html), echt: false };
  const r = document.createElement('iframe'); r.setAttribute('sandbox', 'allow-scripts allow-forms'); r.title = 'Prüfstand'; r.tabIndex = -1; r.setAttribute('aria-hidden', 'true');
  r.style.cssText = 'position:fixed;left:-9999px;top:0;width:390px;height:780px;border:0;opacity:0;pointer-events:none';
  const m = await new Promise<any>(ok => {
    const uhr = setTimeout(() => ende(null), ms); const h = (e: MessageEvent) => { if (e.source === r.contentWindow && e.data?.nemesis === 'bericht') ende(e.data); };
    const ende = (x: any) => { clearTimeout(uhr); removeEventListener('message', h); r.remove(); ok(x); };
    addEventListener('message', h); r.srcdoc = verpacke(html, {}, true); document.body.append(r);
  });
  if (!m) fehler.push('Die App startet nicht oder hängt.');
  else {
    fehler.push(...(m.fehler as string[]).map(x => 'Beim Benutzen: ' + String(x).slice(0, 240)));
    if (m.text < 30) fehler.push('Der Startbildschirm ist leer.');
    if (!m.knoepfe) fehler.push('Es gibt nichts zum Bedienen.');
    if (m.quer > 2) warnungen.push(`Auf dem Handy ${Math.round(m.quer)} px zu breit.`);
    if (!m.speichert && /localStorage/.test(html)) warnungen.push('Beim Durchklicken wurde nichts gespeichert.');
  }
  return { punkte: punkte(fehler.length, warnungen.length), fehler, warnungen, geklickt: Number(m?.klick) || 0, speichert: !!m?.speichert, echt: true };
}
/** Testet einen Baustein der Skill-Schmiede: Der Test muss true ergeben. Ohne Netz, ohne Zugriff auf die App. */
export function teste(code: string, test: string, ms = 2500): Promise<string> {
  return new Promise(ok => {
    const r = document.createElement('iframe'); r.setAttribute('sandbox', 'allow-scripts allow-forms'); r.style.display = 'none'; r.title = 'Skill-Test';
    const ende = (x: string) => { clearTimeout(uhr); removeEventListener('message', h); r.remove(); ok(x); }; const uhr = setTimeout(() => ende('Der Test hängt.'), ms);
    const h = (e: MessageEvent) => { if (e.source === r.contentWindow && e.data?.nemesis === 'skill') ende(String(e.data.x).slice(0, 200)); }; addEventListener('message', h);
    const s = (x: string) => JSON.stringify(x).replace(/</g, '\\u003c');
    r.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' 'unsafe-eval'"><script>let x='';try{const r=(0,eval)('(()=>{'+${s(code)}+'\\n;return ('+${s(test)}+')})()');if(r!==true)x='Test nicht bestanden'}catch(e){x=e.message||'Fehler'}parent.postMessage({nemesis:'skill',x},'*')</script>`;
    document.body.append(r);
  });
}
