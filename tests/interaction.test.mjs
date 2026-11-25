import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInteractionState,
  reduceInteraction,
  expansionReasons,
} from '../src/interaction.mjs';
const step = (state, type, value) => reduceInteraction(state, { type, value });
test('focus is not intent', () =>
  assert.deepEqual(expansionReasons(step(createInteractionState(), 'focus', true)), []));
test('hover is a separate cause', () =>
  assert.deepEqual(expansionReasons(step(createInteractionState(), 'hover', true)), ['hover']));
test('pin survives hover leaving', () => {
  let s = step(createInteractionState(), 'hover', true);
  s = step(s, 'pin');
  s = step(s, 'hover', false);
  assert.deepEqual(expansionReasons(s), ['pinned']);
});
test('panel retains independent cause', () => {
  let s = step(createInteractionState(), 'panel', true);
  s = step(s, 'hover', false);
  assert.deepEqual(expansionReasons(s), ['panel']);
});
test('closing panel leaves pin', () => {
  let s = step(createInteractionState(), 'pin');
  s = step(s, 'panel', true);
  s = step(s, 'panel', false);
  assert.deepEqual(expansionReasons(s), ['pinned']);
});
test('three reasons can coexist', () => {
  let s = step(createInteractionState(), 'hover', true);
  s = step(s, 'pin');
  s = step(s, 'panel', true);
  assert.deepEqual(expansionReasons(s), ['hover', 'pinned', 'panel']);
});
test('drag cancels all intent', () => {
  let s = step(createInteractionState(), 'pin');
  s = step(s, 'panel', true);
  s = step(s, 'drag', true);
  assert.deepEqual(expansionReasons(s), []);
  assert.equal(s.panel, false);
});
test('ending drag does not resurrect intent', () =>
  assert.deepEqual(
    expansionReasons(
      step(step(step(createInteractionState(), 'pin'), 'drag', true), 'drag', false),
    ),
    [],
  ));
test('hover ignored during drag', () =>
  assert.deepEqual(
    expansionReasons(step(step(createInteractionState(), 'drag', true), 'hover', true)),
    [],
  ));
test('hide clears all causes', () =>
  assert.deepEqual(
    expansionReasons(step(step(createInteractionState(), 'pin'), 'hide', true)),
    [],
  ));
test('restore does not open more', () =>
  assert.deepEqual(
    expansionReasons(
      step(step(step(createInteractionState(), 'pin'), 'hide', true), 'hide', false),
    ),
    [],
  ));
test('hidden cannot pin', () =>
  assert.deepEqual(
    expansionReasons(step(step(createInteractionState(), 'hide', true), 'pin')),
    [],
  ));
test('clear keeps focus without reopening', () => {
  let s = step(createInteractionState(), 'focus', true);
  s = step(s, 'pin');
  s = step(s, 'clear');
  assert.equal(s.focused, true);
  assert.deepEqual(expansionReasons(s), []);
});
test('reducer does not mutate source', () => {
  const s = createInteractionState();
  step(s, 'pin');
  assert.equal(s.pinned, false);
});
test('unknown event rejected', () =>
  assert.throws(() => step(createInteractionState(), 'invalid')));
