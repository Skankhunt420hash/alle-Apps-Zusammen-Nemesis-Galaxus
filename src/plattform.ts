// Teilen und Speichern: nativ über das Teilen-Menü, im Browser als Download, in der Claude-Vorschau über deren Speichern-Dialog.
import { Capacitor } from '@capacitor/core';
export const nativ = Capacitor.isNativePlatform();
const b64 = (b: Blob) => new Promise<string>((ok, nein) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => nein(r.error); r.readAsDataURL(b); });
/** false = abgebrochen */
export async function teilen(blob: Blob, name: string): Promise<boolean> {
  if (import.meta.env.MODE === 'vorschau') { const d = await (window as any).claude?.use?.('downloads'); if (d) { try { await d.save({ filename: name, data: blob }); return true; } catch { throw new Error('Speichern geht hier nicht. In der richtigen App klappt es.'); } } }
  if (nativ) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem'); const { Share } = await import('@capacitor/share'); const { uri } = await Filesystem.writeFile({ path: name, data: await b64(blob), directory: Directory.Cache });
    try { await Share.share({ title: name, files: [uri] }); return true; } catch (e: any) { if (/cancel/i.test(e?.message ?? '')) return false; throw e; }
  }
  const f = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f], title: name }); return true; } catch (e: any) { if (e?.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
export async function kopiere(t: string) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } }
/** Android: Zurück schliesst zuerst Fenster, geht dann eine Seite zurück und legt die App am Schluss in den Hintergrund. */
export async function zuruecktaste(schliesse: () => boolean) { if (!nativ) return; const { App } = await import('@capacitor/app'); await App.addListener('backButton', ({ canGoBack }) => { if (schliesse()) return; if (canGoBack) history.back(); else void App.minimizeApp(); }); }
