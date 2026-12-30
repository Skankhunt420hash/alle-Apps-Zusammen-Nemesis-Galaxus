import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Liste aller Dateien, damit die Web-App nach dem ersten Öffnen komplett offline läuft.
const dateiliste: Plugin = { name: 'dateiliste', generateBundle(_, b) { this.emitFile({ type: 'asset', fileName: 'dateien.json', source: JSON.stringify(Object.keys(b).filter(f => !f.endsWith('.html')).map(f => './' + f)) }); } };
// jsPDF lädt diese drei nur für HTML-Import, den die App nicht nutzt.
const resolve = { alias: Object.fromEntries(['html2canvas', 'dompurify', 'canvg'].map(n => [n, new URL('./src/leer.ts', import.meta.url).pathname])) };
export default defineConfig(({ mode }) => mode === 'vorschau'
  ? { base: './', resolve, plugins: [react(), viteSingleFile()], build: { outDir: 'dist-vorschau' }, publicDir: false }
  : { base: './', resolve, plugins: [react(), dateiliste], build: { chunkSizeWarningLimit: 900 } });
