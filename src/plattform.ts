// Teilen und Speichern: nativ über Android/iOS, im Browser über Teilen-Menü oder Download.
import { Capacitor } from '@capacitor/core';

export const nativ = Capacitor.isNativePlatform();
const b64 = (b: Blob) => new Promise<string>((ok, nein) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => nein(r.error); r.readAsDataURL(b); });

export function laden(blob: Blob, name: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** false = Benutzer hat abgebrochen */
export async function teilen(blob: Blob, name: string, text = ''): Promise<boolean> {
  if (nativ) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem'); const { Share } = await import('@capacitor/share');
    const { uri } = await Filesystem.writeFile({ path: name, data: await b64(blob), directory: Directory.Cache });
    try { await Share.share({ title: name, text: text || undefined, files: [uri] }); return true; } catch (e: any) { if (/cancel/i.test(e?.message ?? '')) return false; throw e; }
  }
  const f = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ files: [f], text: text || undefined, title: name }); return true; } catch (e: any) { if (e?.name === 'AbortError') return false; }
  }
  laden(blob, name); return true;
}
export async function kopiere(t: string) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok;
  }
}
export const oeffne = (u: string) => { if (/^(mailto|tel):/.test(u)) location.href = u; else window.open(u, '_blank', 'noopener'); };
