import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createIcon, ICON_NAMES } from '../src/icons.mjs';
const doc = {
  createElementNS(ns, tag) {
    return {
      ns,
      tag,
      attrs: {},
      children: [],
      setAttribute(k, v) {
        this.attrs[k] = v;
      },
      append(n) {
        this.children.push(n);
      },
    };
  },
};
test('selected icons use one SVG geometry and accessibility contract', () => {
  assert.equal(ICON_NAMES.length, 11);
  for (const name of ICON_NAMES) {
    const svg = createIcon(name, { document: doc, size: 18 });
    assert.equal(svg.ns, 'http://www.w3.org/2000/svg');
    assert.equal(svg.attrs.viewBox, '0 0 24 24');
    assert.equal(svg.attrs.width, '18');
    assert.equal(svg.attrs['aria-hidden'], 'true');
    assert.ok(svg.children.length);
    assert.equal(svg.attrs['data-orb-icon'], name);
  }
});
test('fresh independent DOM nodes for each icon request', () => {
  assert.notEqual(createIcon('check', { document: doc }), createIcon('check', { document: doc }));
  assert.ok(Object.isFrozen(ICON_NAMES));
});
test('reject unsupported icon and invalid geometry options', () => {
  assert.throws(() => createIcon('missing', { document: doc }), TypeError);
  assert.throws(() => createIcon('x', { document: doc, size: NaN }), TypeError);
  assert.throws(() => createIcon('x', { document: doc, strokeWidth: 0 }), TypeError);
  assert.throws(() => createIcon('x', { document: null }), TypeError);
});
test('pinned vendor files match SHA256 manifest', async () => {
  const root = new URL('../vendor/lucide/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
  assert.equal(manifest.version, '1.80.0');
  for (const file of manifest.files) {
    const bytes = await readFile(new URL(file.name + '.svg', root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256);
  }
  const license = await readFile(new URL('LICENSE', root), 'utf8');
  assert.match(license, /ISC License/);
  assert.match(license, /Cole Bemis/);
});
