import { useEffect, useRef, useState } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { findeKunde, heute, kundeName } from '../core/basis';
import { postText } from '../core/team';
import { useDaten } from '../speicher';
import { kopiere, teilen } from '../plattform';
import { offerteAendern } from './offerte';
import { Foto, gehe, Haken, Leer, Leiste, toast, useFoto } from './teile';

const B = 1080, H = 1350;
async function male(c: HTMLCanvasElement, a: string, b: string, firma: string, gueltig: () => boolean) {
  const lade = async (u: string) => { const i = new Image(); i.src = u; await i.decode(); return i; };
  const [x, y] = await Promise.all([lade(a), lade(b), document.fonts.load('800 50px "Archivo Variable"')]); if (!gueltig()) return;
  const g = c.getContext('2d')!; const h = (H - 130) / 2; const F = '"Archivo Variable",sans-serif';
  const cover = (i: HTMLImageElement, oy: number) => { const f = Math.max(B / i.width, h / i.height), w = B / f, k = h / f; g.drawImage(i, (i.width - w) / 2, (i.height - k) / 2, w, k, 0, oy, B, h); };
  cover(x, 0); cover(y, h); g.fillStyle = '#fff'; g.fillRect(0, h - 5, B, 10);
  g.textBaseline = 'middle'; const marke = (t: string, oy: number, f: string, s: string) => { g.font = '750 46px ' + F; const w = g.measureText(t).width + 56; g.fillStyle = f; g.fillRect(36, oy, w, 82); g.fillStyle = s; g.fillText(t, 64, oy + 43); };
  marke('Vorher', 36, '#fff', '#12161f'); marke('Nachher', h + 40, '#ff5b1f', '#1c0a02');
  g.fillStyle = '#1a3fb0'; g.fillRect(0, H - 130, B, 130); g.fillStyle = '#fff'; let s = 54; do g.font = `800 ${s--}px ` + F; while (g.measureText(firma).width > B - 90 && s > 20); g.fillText(firma, 45, H - 63);
}
export function Werbung({ id }: { id: string }) {
  const d = useDaten(), o = d.offerten.find(x => x.id === id), mit = d.offerten.filter(x => x.fotos.length >= 2); const c = useRef<HTMLCanvasElement>(null); const [a, setA] = useState(o?.fotos[0] ?? ''); const [b, setB] = useState(o?.fotos.at(-1) ?? ''); const [t, setT] = useState(o ? postText(d, id) : ''); const [ok, setOk] = useState(false);
  const ua = useFoto(a), ub = useFoto(b);
  useEffect(() => { let da = true; if (c.current && ua && ub) male(c.current, ua, ub, d.betrieb.firma, () => da).catch(() => toast('Bild konnte nicht erstellt werden')); return () => { da = false; }; }, [ua, ub, d.betrieb.firma]);
  if (!o || o.fotos.length < 2) return <><Leiste titel="Vorher und nachher" zurueck="mehr" /><main><div className="in">{mit.length ? <div className="liste">{mit.map(x => <button key={x.id} onClick={() => gehe('werbung-' + x.id)}><span className="fz"><b>{x.titel}</b><span className="kl mut">{kundeName(findeKunde(d, x.kundeId))}, {x.fotos.length} Fotos</span></span></button>)}</div> : <Leer t="Mach bei einer Offerte ein Foto vorher und eines nachher. Lia baut daraus ein Bild mit deinem Namen für Instagram, Facebook oder den WhatsApp-Status." k="Zu den Offerten" tu={() => gehe('offerten')} />}</div></main></>;
  const reihe = (l: string, w: string, s: (x: string) => void) => <div className="lb">{l}<div className="fotos">{o.fotos.map((f, i) => <button key={f} aria-label={`${l} Foto ${i + 1}`} aria-pressed={w === f} style={w === f ? { outline: '4px solid var(--sig)', outlineOffset: -4 } : {}} onClick={() => s(f)}><Foto id={f} alt="" /></button>)}</div></div>;
  return <><Leiste titel="Vorher und nachher" zurueck="heute" /><main><div className="in"><canvas className="werb" ref={c} width={B} height={H} aria-label="Vorher-Nachher-Bild" />{reihe('Vorher', a, setA)}{reihe('Nachher', b, setB)}<label>Text zum Bild<textarea rows={9} value={t} onChange={e => setT(e.target.value)} /></label><Haken l="Der Kunde ist einverstanden, dass ich die Bilder zeige" an={ok} setze={setOk} />
    <div className="reihe"><button className="btn sig" disabled={!ok} onClick={() => c.current!.toBlob(async x => { try { if (x && await teilen(x, 'vorher-nachher.jpg', t)) offerteAendern(id, { gepostetAm: heute() }); } catch { toast('Teilen nicht möglich'); } }, 'image/jpeg', 0.9)}><Share2 size={19} />Bild teilen</button><button className="btn leise" onClick={async () => toast(await kopiere(t) ? 'Text kopiert' : 'Kopieren nicht möglich')}><Copy size={19} />Text kopieren</button></div></div></main></>;
}
