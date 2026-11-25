import test from 'node:test';
import assert from 'node:assert/strict';
import { computePosition, mountOrb } from '../src/orb.mjs';

const viewport = { left: 0, top: 0, width: 1000, height: 800 };
const position = (overrides) => computePosition({ viewport, ...overrides });

test('default right position and 36px shell', () => {
  assert.deepEqual(position(), { left: 960, top: 382, size: 36, side: 'right', y: 0.5, inset: 4 });
});
test('classic 15px right scrollbar: caller supplies clientWidth 985', () => {
  assert.equal(position({ viewport: { ...viewport, width: 985 } }).left, 945);
});
test('RTL classic left scrollbar: clientLeft 15, clientWidth 985', () => {
  const v = { ...viewport, left: 15, width: 985 };
  assert.equal(position({ viewport: v, side: 'left' }).left, 19);
  assert.equal(position({ viewport: v, side: 'right' }).left, 960);
});
test('overlay scrollbar retains layout width with configured safe inset', () => {
  const result = position({ inset: 12 });
  assert.equal(result.left + result.size, 988);
});
test('top anchor y=0', () => assert.equal(position({ y: 0 }).top, 4));
test('bottom anchor y=1', () => assert.equal(position({ y: 1 }).top, 760));
test('negative y clamps to top', () => assert.equal(position({ y: -10 }).top, 4));
test('too large y clamps to bottom', () => assert.equal(position({ y: 10 }).top, 760));
test('invalid y uses midpoint rather than coercion', () => {
  for (const y of [NaN, Infinity, -Infinity, '1', null, undefined])
    assert.equal(position({ y }).top, 382);
});
test('narrow viewport degrades size without overflow', () => {
  const p = position({ viewport: { left: 0, top: 0, width: 20, height: 800 } });
  assert.equal(p.size, 12);
  assert.equal(p.left, 4);
});
test('short viewport degrades size and clamps vertical travel', () => {
  const p = position({ viewport: { left: 20, top: 30, width: 800, height: 20 }, y: 1 });
  assert.equal(p.size, 12);
  assert.equal(p.top, 34);
});
test('tiny viewport yields a zero-sized rect, never overflow', () => {
  const p = position({ viewport: { left: 5, top: 10, width: 3, height: 2 } });
  assert.equal(p.size, 0);
  assert.equal(p.top, 11);
  assert.equal(p.left, 7);
});
test('zero viewport produces finite zero geometry', () => {
  const p = computePosition();
  assert.equal(p.size, 0);
  assert.equal(p.left, 0);
  assert.equal(p.top, 0);
});
test('visual viewport intersection offsets are preserved', () => {
  const p = position({ viewport: { left: 120, top: 200, width: 400, height: 300 }, y: 1 });
  assert.equal(p.left, 480);
  assert.equal(p.top, 460);
});
test('invalid geometry values are sanitized', () => {
  const p = computePosition({
    viewport: { left: NaN, top: Infinity, width: -1, height: NaN },
    size: Infinity,
    inset: NaN,
    side: 'other',
  });
  assert.equal(p.size, 0);
  assert.equal(p.side, 'right');
  assert.ok(
    Object.values(p)
      .filter((v) => typeof v === 'number')
      .every(Number.isFinite),
  );
});
test('negative inset clamps to zero; positive inset remains configurable', () => {
  assert.equal(position({ inset: -5 }).left, 964);
  assert.equal(position({ inset: 20, side: 'left' }).left, 20);
});
test('input is not mutated', () => {
  const args = Object.freeze({
    viewport: Object.freeze({ ...viewport }),
    size: 48,
    side: 'left',
    y: 0.2,
    inset: 8,
  });
  assert.equal(computePosition(args).size, 48);
});
test('all valid and tiny rectangles remain within the supplied viewport', () => {
  for (const width of [0, 1, 4, 8, 12, 35, 1000])
    for (const height of [0, 1, 7, 40, 800])
      for (const side of ['left', 'right'])
        for (const y of [-1, 0, 0.5, 1, 2]) {
          const v = { left: 15, top: 20, width, height },
            p = computePosition({ viewport: v, side, y });
          assert.ok(p.left >= v.left && p.top >= v.top);
          assert.ok(p.left + p.size <= v.left + width && p.top + p.size <= v.top + height);
        }
});
test('module import is safe outside a browser', () =>
  assert.throws(() => mountOrb(), /requires a browser document/));
