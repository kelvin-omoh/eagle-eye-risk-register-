import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: __dirname,
  plugins: [
    react({
      babel: {
        configFile: false,
        babelrc: false,
        root: __dirname,
        rootMode: 'root'
      }
    })
  ],
  server: {
    port: 3000,
    host: '127.0.0.1',
    open: false,
    fs: {
      strict: true,
      allow: [__dirname]
    }
  }
});
