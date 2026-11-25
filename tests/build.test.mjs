import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { build } from '../tools/build.mjs';
const root = new URL('../', import.meta.url);
await build();
const esm = await readFile(new URL('dist/generic-orb.mjs', root), 'utf8'),
  iife = await readFile(new URL('dist/generic-orb.js', root), 'utf8');
const module = await import('../dist/generic-orb.mjs');
function load() {
  const context = vm.createContext({ setTimeout, clearTimeout });
  vm.runInContext(iife, context);
  return context;
}
test('standalone ESM imports without browser globals', () => {
  assert.equal(typeof module.mountOrb, 'function');
  assert.equal(module.default, module.mountOrb);
  assert.equal(typeof module.createIcon, 'function');
});
test('IIFE global exposes same API without browser globals', () => {
  const c = load();
  assert.deepEqual(
    Object.keys(c.GenericOrb).sort(),
    Object.keys(module)
      .filter((k) => k !== 'default')
      .sort(),
  );
  assert.equal(typeof c.GenericOrb.mountOrb, 'function');
});
test('ESM and IIFE geometry identical', () => {
  const c = load();
  const arg = { viewport: { width: 320, height: 844 }, side: 'left' };
  assert.deepEqual(
    JSON.parse(JSON.stringify(c.GenericOrb.computePosition(arg))),
    module.computePosition(arg),
  );
});
test('both outputs have no runtime imports eval or network', () => {
  for (const source of [esm, iife]) {
    assert.doesNotMatch(source, /^\s*import\s/m);
    assert.doesNotMatch(source, /\b(?:eval|fetch)\s*\(|new\s+Function\b|\bimport\s*\(/);
  }
});
test('full ISC and Feather MIT license retained', () => {
  for (const source of [esm, iife]) {
    assert.match(source, /ISC License/);
    assert.match(source, /Cole Bemis/);
    assert.match(source, /Permission is hereby granted/);
  }
});
test('build is deterministic', async () => {
  await build();
  assert.equal(await readFile(new URL('dist/generic-orb.mjs', root), 'utf8'), esm);
  assert.equal(await readFile(new URL('dist/generic-orb.js', root), 'utf8'), iife);
});
test('existing IIFE namespace not silently overwritten', () => {
  const c = load();
  assert.throws(() => vm.runInContext(iife, c), /already exists/);
  assert.ok(Object.isFrozen(c.GenericOrb));
});
test('selected SVG inventory retained across outputs', () => {
  assert.equal(module.ICON_NAMES.length, 11);
  assert.equal(load().GenericOrb.ICON_NAMES.length, 11);
});
test('external imports rejected in isolated fixture', async () => {
  const fixture = new URL('.local/build-rejection/', root);
  await mkdir(new URL('src/', fixture), { recursive: true });
  await writeFile(
    new URL('src/orb.mjs', fixture),
    "import {x} from 'external';\nexport const value=1;\n",
  );
  await assert.rejects(build({ directory: fileURLToPath(fixture) }), /External dependency/);
});
