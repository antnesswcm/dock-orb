import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeedbackController, validateFeedbackOptions } from '../src/feedback.mjs';
function setup(options) {
  let sequence = 0;
  const jobs = new Map(),
    changes = [];
  const api = createFeedbackController({
    options,
    onChange: (s) => changes.push(s),
    setTimeout: (fn) => {
      jobs.set(++sequence, fn);
      return sequence;
    },
    clearTimeout: (id) => jobs.delete(id),
  });
  return { api, jobs, changes };
}
test('defaults are explicit, enabled, 1600ms', () =>
  assert.deepEqual(validateFeedbackOptions(), { enabled: true, automatic: false, duration: 1600 }));
test('invalid feedback configuration rejected', () => {
  for (const v of [
    null,
    [],
    { enabled: 1 },
    { automatic: 'yes' },
    { duration: NaN },
    { duration: 60001 },
  ])
    assert.throws(() => validateFeedbackOptions(v), TypeError);
});
test('starts idle and returns independent copies', () => {
  const { api } = setup();
  const state = api.read();
  state.status = 'error';
  assert.equal(api.read().status, 'idle');
});
test('pending has token and no expiry', () => {
  const { api, jobs } = setup();
  const token = api.begin({ label: '工作中' });
  assert.equal(api.read().token, token);
  assert.equal(api.read().label, '工作中');
  assert.equal(jobs.size, 0);
});
test('success expires and restores idle', () => {
  const { api, jobs } = setup();
  const token = api.begin();
  api.set({ token, status: 'success' });
  jobs.values().next().value();
  assert.equal(api.read().status, 'idle');
});
test('old async outcome cannot override newer task', () => {
  const { api } = setup();
  const old = api.begin(),
    current = api.begin();
  assert.equal(api.set({ token: old, status: 'error' }), false);
  api.set({ token: current, status: 'success' });
  assert.equal(api.read().status, 'success');
});
test('old cancelled expiry cannot clear newer feedback', () => {
  const { api, jobs } = setup();
  api.set({ status: 'success' });
  const stale = jobs.values().next().value;
  const token = api.set({ status: 'info' });
  stale();
  assert.equal(api.read().status, 'info');
  assert.equal(api.read().token, token);
  assert.equal(jobs.size, 1);
});
test('old token cannot manually clear new task', () => {
  const { api } = setup();
  const old = api.begin();
  api.begin();
  assert.equal(api.clear(old), false);
  assert.equal(api.read().status, 'pending');
});
test('new explicit feedback invalidates old pending token', () => {
  const { api } = setup();
  const token = api.begin();
  api.set({ status: 'info' });
  assert.equal(api.set({ token, status: 'success' }), false);
});
test('disable clears timers and permits harmless future reports', () => {
  const { api, jobs } = setup();
  api.set({ status: 'success' });
  api.configure({ enabled: false });
  assert.equal(jobs.size, 0);
  const token = api.begin();
  assert.equal(api.set({ token, status: 'error' }), false);
  assert.equal(api.read().status, 'idle');
});
test('reenable does not restore stale feedback', () => {
  const { api } = setup();
  const old = api.begin();
  api.configure({ enabled: false });
  api.configure({ enabled: true });
  assert.equal(api.set({ token: old, status: 'success' }), false);
  assert.equal(api.read().status, 'idle');
});
test('bad configure is atomic', () => {
  const { api } = setup();
  api.begin();
  assert.throws(() => api.configure({ duration: -1 }), TypeError);
  assert.equal(api.read().status, 'pending');
});
test('feedback values reject malformed status token label duration', () => {
  const { api } = setup();
  for (const value of [
    null,
    [],
    { status: 'done' },
    { status: 'info', token: -1 },
    { status: 'info', label: 5 },
    { status: 'info', duration: -1 },
  ])
    assert.throws(() => api.set(value), TypeError);
});
test('destroy cancels timers and future callbacks', () => {
  const { api, jobs } = setup();
  api.set({ status: 'success' });
  const stale = jobs.values().next().value;
  api.destroy();
  api.destroy();
  stale();
  assert.equal(jobs.size, 0);
  assert.equal(api.set({ status: 'info' }), false);
  assert.equal(api.read().status, 'idle');
});
test('manual clear cancels expiry and invalidates pending result', () => {
  const { api, jobs } = setup();
  const token = api.begin();
  api.set({ token, status: 'error' });
  api.clear();
  assert.equal(jobs.size, 0);
  assert.equal(api.set({ token, status: 'success' }), false);
});
