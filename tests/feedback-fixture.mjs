// DOM and Promise contract checks; not a claim of native pointer/platform coverage.
export async function runFeedbackTests(mountOrb) {
  const checks = [],
    apis = [];
  const check = (name, value) => {
    if (!value) throw Error(name);
    checks.push(name);
  };
  const settle = async () => {
    await Promise.resolve();
    await Promise.resolve();
  };
  const wait = async (fn) => {
    const deadline = Date.now() + 3000;
    while (!fn()) {
      if (Date.now() > deadline) throw Error('Feedback fixture timeout');
      await new Promise((r) => setTimeout(r, 10));
    }
  };
  function attach(options) {
    const api = mountOrb(options);
    apis.push(api);
    const host = [...document.querySelectorAll('div')].findLast((e) =>
      e.shadowRoot?.querySelector('.orb'),
    );
    return { api, host, root: host.shadowRoot, b: host.shadowRoot.querySelector('.orb') };
  }
  try {
    let writes = 0;
    const errors = [],
      logo = document.createElement('strong');
    logo.textContent = '汉';
    const { api, root, b, host } = attach({
      primaryAction: { label: '反馈动作', renderIcon: (el) => el.append(logo) },
      actions: [{ id: 'settings', label: '设置', icon: 'settings' }],
      feedback: { duration: 35 },
      storage: { read: () => null, write: () => writes++ },
      onError: (error) => errors.push(error),
    });
    check(
      'custom logo retained as default',
      root.querySelector('.main-content').firstChild === logo,
    );
    check(
      'tools use selected Lucide SVG',
      root.querySelector('.tools [data-orb-icon=settings]') !== null,
    );
    check(
      'small close and panel close share icon family',
      root.querySelector('.close-control [data-orb-icon=x]') !== null &&
        root.querySelector('.panel-close [data-orb-icon=x]') !== null,
    );
    const token = api.beginFeedback({ label: '保存中' });
    check(
      'pending shown with spinner icon',
      root.querySelector('.feedback-content [data-orb-icon=loader-circle]') !== null,
    );
    check(
      'pending aria busy and live text',
      b.getAttribute('aria-busy') === 'true' &&
        root.querySelector('[role=status]').textContent === '保存中',
    );
    check(
      'feedback does not open or move or store',
      !api.getState().expanded && !api.getState().panelOpen && writes === 0,
    );
    api.setFeedback({ token, status: 'success', label: '完成' });
    check(
      'success is green check',
      root.querySelector('.feedback-content [data-orb-icon=check]') !== null &&
        getComputedStyle(root.querySelector('.feedback-content')).backgroundColor ===
          'rgb(22, 163, 74)',
    );
    await wait(() => api.getState().feedback.status === 'idle');
    check(
      'expiry restores exact original logo node',
      root.querySelector('.main-content').firstChild === logo &&
        !root.querySelector('.main-content').hidden,
    );
    const old = api.beginFeedback(),
      current = api.beginFeedback();
    api.setFeedback({ token: current, status: 'info', duration: 1000 });
    check(
      'old result ignored',
      api.setFeedback({ token: old, status: 'error' }) === false &&
        api.getState().feedback.status === 'info',
    );
    check(
      'old clear ignored',
      api.clearFeedback(old) === false && api.getState().feedback.status === 'info',
    );
    const copy = api.getState().feedback;
    copy.status = 'error';
    check('state copy not writable', api.getState().feedback.status === 'info');
    api.setOptions({ feedback: { enabled: false } });
    check(
      'disabled clears display',
      api.getState().feedback.status === 'idle' && !root.querySelector('.main-content').hidden,
    );
    const disabled = api.beginFeedback();
    check(
      'disabled reporting harmless',
      api.setFeedback({ token: disabled, status: 'success' }) === false,
    );
    api.setOptions({ feedback: { enabled: true } });
    check('enable does not restore obsolete result', api.getState().feedback.status === 'idle');
    check(
      'reduced motion animation alternative present',
      root.querySelector('style').textContent.includes('prefers-reduced-motion:reduce'),
    );
    let pending = [];
    api.setOptions({
      feedback: { automatic: true, duration: 1000 },
      primaryAction: {
        label: '异步动作',
        icon: 'window',
        run: () => new Promise((resolve, reject) => pending.push({ resolve, reject })),
      },
    });
    b.click();
    check('auto promise begins pending', api.getState().feedback.status === 'pending');
    b.click();
    const newest = api.getState().feedback.token;
    pending[0].resolve();
    await settle();
    check(
      'old promise cannot replace new pending',
      api.getState().feedback.token === newest && api.getState().feedback.status === 'pending',
    );
    pending[1].resolve();
    await settle();
    check(
      'current fulfilled promise reports success',
      api.getState().feedback.status === 'success',
    );
    b.click();
    pending[2].reject(new Error('fixture rejection'));
    await settle();
    check(
      'rejected promise reports error and onError',
      api.getState().feedback.status === 'error' && errors.length === 1,
    );
    api.setOptions({ primaryAction: { label: '同步动作', run: () => 1 } });
    b.click();
    check(
      'sync result not automatically assumed successful',
      api.getState().feedback.status === 'idle',
    );
    check(
      'bad icon rejected atomically',
      (() => {
        try {
          api.setOptions({ actions: [{ id: 'bad', label: 'bad', icon: 'nonexistent' }] });
          return false;
        } catch {
          return root.querySelector('.tools [data-orb-icon=settings]') !== null;
        }
      })(),
    );
    api.setOptions({ feedback: { automatic: false } });
    api.beginFeedback();
    api.destroy();
    api.destroy();
    check(
      'destroy clears host and feedback lifecycle',
      !host.isConnected && api.getState().feedback.status === 'idle',
    );
    check('late report after destroy harmless', api.setFeedback({ status: 'success' }) === false);
    return { passed: checks.length, checks };
  } finally {
    apis.forEach((api) => api.destroy());
  }
}
