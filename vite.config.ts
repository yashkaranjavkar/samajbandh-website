import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

// Folder the site is served from. "/" locally; the GitHub Pages workflow sets
// BASE_PATH to "/samajbandh-website/".
const base = process.env.BASE_PATH || '/';

// Makes '/images/...' paths written in the source work when the site is in a sub-folder.
const prefixImagePaths = (): Plugin => ({
  name: 'prefix-image-paths',
  enforce: 'pre',
  transform(code, id) {
    if (base === '/' || id.includes('node_modules') || !/\.tsx?$/.test(id)) return null;
    return { code: code.replace(/(["'`])\/images\//g, `$1${base}images/`), map: null };
  },
});

// GitHub Pages has no server-side routing, so give every page in App.tsx its own HTML file
// (about.html serves /about) and use 404.html for unknown addresses.
const staticPages = (): Plugin => ({
  name: 'static-pages',
  apply: 'build',
  writeBundle({ dir }) {
    const app = fs.readFileSync(path.resolve(__dirname, 'src/App.tsx'), 'utf8');
    const routes = [...app.matchAll(/path="\/([a-z-]+)"/g)].map((match) => match[1]);
    for (const page of [...routes, '404']) {
      fs.copyFileSync(path.join(dir!, 'index.html'), path.join(dir!, `${page}.html`));
    }
  },
});

export default defineConfig(() => {
  return {
    base,
    plugins: [prefixImagePaths(), react(), tailwindcss(), staticPages()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
