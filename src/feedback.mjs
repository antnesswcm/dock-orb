// SPDX-License-Identifier: MIT
export function validateFeedbackOptions(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options))
    throw new TypeError('Invalid feedback options');
  const value = { enabled: true, automatic: false, duration: 1600, ...options };
  if (
    typeof value.enabled !== 'boolean' ||
    typeof value.automatic !== 'boolean' ||
    !Number.isFinite(value.duration) ||
    value.duration < 0 ||
    value.duration > 60000
  )
    throw new TypeError('Invalid feedback configuration');
  return value;
}

/** Pure lifecycle controller. Inject a clock for deterministic race tests. */
export function createFeedbackController({
  options = {},
  onChange = () => {},
  setTimeout: later = globalThis.setTimeout,
  clearTimeout: cancel = globalThis.clearTimeout,
} = {}) {
  let config = validateFeedbackOptions(options),
    current = { status: 'idle', label: '', token: 0 },
    serial = 0,
    timer = null,
    disposed = false;
  const read = () => ({ ...current });
  function stopTimer() {
    if (timer !== null) cancel(timer);
    timer = null;
  }
  function publish(value) {
    current = value;
    onChange(read());
  }
  function clear(token) {
    if (disposed || (token !== undefined && token !== current.token)) return false;
    stopTimer();
    publish({ status: 'idle', label: '', token: ++serial });
    return true;
  }
  function set(value = {}) {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      !['pending', 'success', 'error', 'info'].includes(value.status)
    )
      throw new TypeError('Invalid feedback status');
    if (value.label !== undefined && typeof value.label !== 'string')
      throw new TypeError('Invalid feedback label');
    if (value.token !== undefined && (!Number.isSafeInteger(value.token) || value.token <= 0))
      throw new TypeError('Invalid feedback token');
    const duration = value.duration ?? config.duration;
    if (!Number.isFinite(duration) || duration < 0 || duration > 60000)
      throw new TypeError('Invalid feedback duration');
    if (disposed || !config.enabled || (value.token !== undefined && value.token !== current.token))
      return false;
    stopTimer();
    const token = value.token ?? ++serial;
    publish({
      status: value.status,
      label:
        value.label ??
        { pending: '处理中', success: '操作完成', error: '操作失败', info: '提示信息' }[
          value.status
        ],
      token,
    });
    if (value.status !== 'pending')
      timer = later(() => {
        if (disposed || token !== current.token) return;
        timer = null;
        clear(token);
      }, duration);
    return token;
  }
  function begin(value = {}) {
    if (disposed || !config.enabled) return ++serial;
    return set({ ...value, token: undefined, status: 'pending' });
  }
  function configure(options) {
    const next = validateFeedbackOptions(options);
    config = next;
    if (!config.enabled) clear();
  }
  function destroy() {
    if (disposed) return;
    stopTimer();
    disposed = true;
    current = { status: 'idle', label: '', token: ++serial };
  }
  return Object.freeze({ begin, set, clear, read, configure, destroy });
}
