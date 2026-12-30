// Freischaltcodes ohne Server: Der Betreiber unterschreibt den Code auf seinem Gerät
// (ECDSA P-256), die App prüft ihn offline mit dem öffentlichen Schlüssel.
import { OEFFENTLICH } from '../config';
import { heute } from './typen';

export type Lizenz = { n: string; b: string; k?: string };
export const GRATIS = 2;
const PRE = 'NE1';
const zu = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const von = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };

export async function pruefe(code: string, pub: JsonWebKey = OEFFENTLICH): Promise<Lizenz | null> {
  try {
    const [p, inhalt, sig, mehr] = code.replace(/\s/g, '').split('.');
    if (p !== PRE || !sig || mehr) return null;
    const key = await crypto.subtle.importKey('jwk', pub, ALG, false, ['verify']);
    if (!await crypto.subtle.verify(SIG, key, von(sig), new TextEncoder().encode(p + '.' + inhalt))) return null;
    const l = JSON.parse(new TextDecoder().decode(von(inhalt)));
    return typeof l.n === 'string' && /^\d{4}-\d\d-\d\d$/.test(l.b) ? l : null;
  } catch { return null; }
}
export async function erstelle(l: Lizenz, privat: JsonWebKey, pub: JsonWebKey = OEFFENTLICH): Promise<string> {
  const key = await crypto.subtle.importKey('jwk', privat, ALG, false, ['sign']);
  const kopf = PRE + '.' + zu(new TextEncoder().encode(JSON.stringify(l)));
  const code = kopf + '.' + zu(new Uint8Array(await crypto.subtle.sign(SIG, key, new TextEncoder().encode(kopf))));
  if (!await pruefe(code, pub)) throw new Error('Dieser Schlüssel gehört nicht zu dieser App.');
  return code;
}
export const aktiv = (l: Lizenz | null, tag = heute()) => !!l && l.b >= tag;
