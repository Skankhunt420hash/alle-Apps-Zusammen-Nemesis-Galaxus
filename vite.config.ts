import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Liste aller Dateien, damit die Web-App nach dem ersten Öffnen komplett offline läuft.
const dateiliste: Plugin = { name: 'dateiliste', generateBundle(_, b) { this.emitFile({ type: 'asset', fileName: 'dateien.json', source: JSON.stringify(Object.keys(b).filter(f => !f.endsWith('.html')).map(f => './' + f)) }); } };
export default defineConfig(({ mode }) => mode === 'vorschau'
  ? { base: './', plugins: [react(), viteSingleFile()], build: { outDir: 'dist-vorschau' }, publicDir: false }
  : { base: './', plugins: [react(), dateiliste], build: { chunkSizeWarningLimit: 900 } });
