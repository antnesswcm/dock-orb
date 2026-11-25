import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const defaultRoot = new URL('../', import.meta.url);
const scripts = [
  'src/orb.mjs',
  'src/interaction.mjs',
  'src/icons.mjs',
  'src/feedback.mjs',
  'demo/app.mjs',
  'demo/panels.mjs',
  'dist/generic-orb.mjs',
  'dist/generic-orb.js',
];
const routes = new Map([
  ['/', ['demo/index.html', 'text/html; charset=utf-8']],
  ['/demo/index.html', ['demo/index.html', 'text/html; charset=utf-8']],
  ...scripts.map((path) => ['/' + path, [path, 'text/javascript; charset=utf-8']]),
  ['/THIRD-PARTY-NOTICES.md', ['THIRD-PARTY-NOTICES.md', 'text/plain; charset=utf-8']],
]);
export function createPreviewServer({ directory = defaultRoot } = {}) {
  const root = directory instanceof URL ? directory : pathToFileURL(resolve(directory) + '/');
  return http.createServer(async (req, res) => {
    const port = res.socket.localPort;
    if (!['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)) {
      res.writeHead(403).end();
      return;
    }
    const route = routes.get(req.url?.split('?')[0]);
    if (req.method !== 'GET' || !route) {
      res.writeHead(404).end();
      return;
    }
    try {
      const data = await readFile(new URL(route[0], root));
      res
        .writeHead(200, {
          'Content-Type': route[1],
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        .end(data);
    } catch {
      res.writeHead(503).end('File not ready; run npm run build for offline bundles.');
    }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 18732);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new TypeError('Invalid PORT');
  const server = createPreviewServer();
  server.on('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () =>
    console.log('DockOrb preview http://127.0.0.1:' + port + '/'),
  );
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
}
