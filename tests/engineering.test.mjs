import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { createPreviewServer } from '../tools/preview.mjs';
import { verifyIcons, parseShapes } from '../tools/vendor-icons.mjs';
const root = new URL('../', import.meta.url);
test('offline generated icon source and full license are reproducible', async () => {
  assert.equal((await verifyIcons()).icons, 11);
});
test('vendor parser rejects unsafe and unsupported attributes', () => {
  for (const source of [
    '<svg viewBox="0 0 24 24"><script/></svg>',
    '<svg viewBox="0 0 24 24"><path onclick="x" /></svg>',
  ])
    assert.throws(() => parseShapes(source));
});
test('package retains private publishing guard and compatible entrypoint', async () => {
  const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  assert.equal(pkg.name, 'dock-orb');
  assert.equal(pkg.private, true);
  assert.equal(pkg.exports['.'], './dist/generic-orb.mjs');
  assert.equal(pkg.scripts.preview, 'node tools/preview.mjs');
  assert.equal(pkg.devDependencies.prettier, '3.9.10');
  assert.equal(pkg.dependencies, undefined);
});
test('preview exact allowlist serves maintained entry and modules', async () => {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    for (const path of [
      '/',
      '/demo/index.html',
      '/src/orb.mjs',
      '/src/interaction.mjs',
      '/src/icons.mjs',
      '/src/feedback.mjs',
      '/demo/app.mjs',
      '/demo/panels.mjs',
      '/dist/generic-orb.mjs',
      '/dist/generic-orb.js',
      '/THIRD-PARTY-NOTICES.md',
    ]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    }
    for (const path of ['/.local/server.mjs', '/package.json', '/src/../../package.json'])
      assert.equal((await fetch(base + path)).status, 404);
    assert.equal((await fetch(base + '/', { method: 'POST' })).status, 404);
    const status = await new Promise((resolve, reject) => {
      const request = http.get(
        base + '/',
        { headers: { host: 'attacker.invalid' } },
        (response) => {
          response.resume();
          resolve(response.statusCode);
        },
      );
      request.on('error', reject);
    });
    assert.equal(status, 403);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
