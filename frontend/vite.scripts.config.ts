import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

/** Bundles the content script and the background worker as classic (non-module) scripts. */
export default defineConfig(({ mode }) => {
  const background = mode === 'background';
  return {
    publicDir: false,
    build: {
      outDir: 'dist-extension',
      emptyOutDir: false,
      target: 'es2022',
      lib: {
        entry: fileURLToPath(new URL(background ? './src/extension/background.ts' : './src/extension/content.ts', import.meta.url)),
        name: background ? 'MailcraftBackground' : 'MailcraftContent',
        formats: ['iife' as const],
        fileName: () => (background ? 'background.js' : 'content.js'),
      },
    },
  };
});
