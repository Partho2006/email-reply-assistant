import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

/**
 * Dual-target build:
 *   vite build                  -> dist/            (web app, index.html)
 *   vite build --mode extension -> dist-extension/  (popup + drawer page, popup.html)
 * The content script is built separately by vite.content.config.ts.
 */
export default defineConfig(({ mode }) => {
  const extension = mode === 'extension';

  return {
    plugins: [react()],
    base: extension ? './' : '/',
    server: { port: 5173 },
    build: extension
      ? {
          outDir: 'dist-extension',
          emptyOutDir: true,
          target: 'es2022',
          rollupOptions: {
            input: { popup: fileURLToPath(new URL('./popup.html', import.meta.url)) },
          },
        }
      : {
          outDir: 'dist',
          target: 'es2022',
        },
  };
});
