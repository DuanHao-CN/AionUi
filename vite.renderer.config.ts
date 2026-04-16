/**
 * Standalone renderer build config — no Electron dependency.
 * Used by `bun run build:renderer:web` for server/container deployments.
 * Outputs to out/renderer/ (same location as electron-vite build).
 */
import { defineConfig } from 'vite';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import UnoCSS from 'unocss/vite';
import unoConfig from './uno.config.ts';

const branding = JSON.parse(readFileSync(resolve('branding.config.json'), 'utf8')) as {
  appName: string;
};

const WEB_MANIFEST_FILE_NAME = 'manifest.webmanifest';
const WEB_MANIFEST_THEME_COLOR = '#4E5969';

function createWebManifest(appName: string): string {
  return JSON.stringify(
    {
      name: appName,
      short_name: appName,
      description: `${appName} WebUI for mobile and desktop browsers.`,
      start_url: './',
      scope: './',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#ffffff',
      theme_color: WEB_MANIFEST_THEME_COLOR,
      icons: [
        {
          src: './pwa/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: './pwa/icon-512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
    },
    null,
    2
  );
}

function brandingAssetsPlugin(appName: string) {
  const manifestSource = createWebManifest(appName);

  return {
    name: 'vite-plugin-branding-assets',
    transformIndexHtml(html: string) {
      return html.replaceAll('__APP_BRAND_NAME__', appName);
    },
    configureServer(server: {
      middlewares: {
        use: (
          path: string,
          handler: (
            _req: unknown,
            res: { setHeader: (name: string, value: string) => void; end: (body: string) => void }
          ) => void
        ) => void;
      };
    }) {
      server.middlewares.use(`/${WEB_MANIFEST_FILE_NAME}`, (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json');
        res.end(manifestSource);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: WEB_MANIFEST_FILE_NAME,
        source: manifestSource,
      });
    },
  };
}

// Icon Park transform plugin (mirrors electron.vite.config.ts)
function iconParkPlugin() {
  return {
    name: 'vite-plugin-icon-park',
    enforce: 'pre' as const,
    transform(source: string, id: string) {
      if (!id.endsWith('.tsx') || id.includes('node_modules')) return null;
      if (!source.includes('@icon-park/react')) return null;
      const transformedSource = source.replace(
        /import\s+\{\s+([a-zA-Z, ]*)\s+\}\s+from\s+['"]@icon-park\/react['"](;?)/g,
        function (str, match) {
          if (!match) return str;
          const components = match.split(',');
          const importComponent = str.replace(
            match,
            components.map((key: string) => `${key} as _${key.trim()}`).join(', ')
          );
          const hoc = `import IconParkHOC from '@renderer/components/IconParkHOC';
          ${components.map((key: string) => `const ${key.trim()} = IconParkHOC(_${key.trim()})`).join(';\n')}`;
          return importComponent + ';' + hoc;
        }
      );
      if (transformedSource !== source)
        return { code: transformedSource, map: null } as {
          code: string;
          map: null;
        };
      return null;
    },
  };
}

export default defineConfig({
  base: './',
  root: resolve('src/renderer'),
  publicDir: resolve('public'),
  resolve: {
    alias: {
      '@': resolve('src'),
      '@common': resolve('src/common'),
      '@renderer': resolve('src/renderer'),
      '@process': resolve('src/process'),
      '@worker': resolve('src/process/worker'),
      streamdown: resolve('node_modules/streamdown/dist/index.js'),
    },
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.css'],
    dedupe: ['react', 'react-dom', 'react-router-dom'],
  },
  plugins: [UnoCSS(unoConfig), iconParkPlugin(), brandingAssetsPlugin(branding.appName)],
  build: {
    outDir: resolve('out/renderer'),
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    minify: true,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1500,
    cssCodeSplit: true,
    rollupOptions: {
      input: { index: resolve('src/renderer/index.html') },
      external: ['node:crypto', 'crypto'],
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/react-dom/') || id.includes('/react/')) return 'vendor-react';
          if (id.includes('/@arco-design/')) return 'vendor-arco';
          if (
            id.includes('/react-markdown/') ||
            id.includes('/remark-') ||
            id.includes('/rehype-') ||
            id.includes('/unified/') ||
            id.includes('/mdast-') ||
            id.includes('/hast-') ||
            id.includes('/micromark')
          )
            return 'vendor-markdown';
          if (id.includes('/react-syntax-highlighter/') || id.includes('/refractor/') || id.includes('/highlight.js/'))
            return 'vendor-highlight';
          if (
            id.includes('/monaco-editor/') ||
            id.includes('/@monaco-editor/') ||
            id.includes('/codemirror/') ||
            id.includes('/@codemirror/')
          )
            return 'vendor-editor';
          if (id.includes('/katex/')) return 'vendor-katex';
          if (id.includes('/@icon-park/')) return 'vendor-icons';
          if (id.includes('/diff2html/')) return 'vendor-diff';
          return undefined;
        },
      },
    },
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production'),
    'process.env.env': JSON.stringify(process.env.env),
    'process.env.SENTRY_DSN': JSON.stringify(process.env.SENTRY_DSN ?? ''),
    global: 'globalThis',
  },
  optimizeDeps: {
    exclude: ['electron'],
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'react-i18next',
      'i18next',
      '@arco-design/web-react',
      '@icon-park/react',
      'react-markdown',
      'react-syntax-highlighter',
      'react-virtuoso',
      'classnames',
      'swr',
      'eventemitter3',
      'katex',
      'diff2html',
      'remark-gfm',
      'remark-math',
      'remark-breaks',
      'rehype-raw',
      'rehype-katex',
    ],
  },
});
