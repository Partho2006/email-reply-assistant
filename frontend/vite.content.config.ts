import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

/** Bundles the Gmail/Outlook content script into one classic (non-module) script. */
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist-extension',
    emptyOutDir: false,
    target: 'es2022',
    lib: {
      entry: fileURLToPath(new URL('./src/extension/content.ts', import.meta.url)),
      name: 'MailcraftContent',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
});
