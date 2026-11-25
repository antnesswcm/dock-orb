// Anonymous fixture: synthetic PointerEvent/capture only. Native input is verified separately.
export async function runOrbTests(mountOrb) {
  const checks = [],
    apis = [];
  const check = (name, value) => {
    if (!value) throw Error(name);
    checks.push(name);
  };
  const wait = async (predicate) => {
    const end = Date.now() + 3000;
    while (!predicate()) {
      if (Date.now() > end) throw Error('Timed out: fixture state');
      await new Promise((r) => setTimeout(r, 10));
    }
  };
  const locate = () => {
    const host = [...document.querySelectorAll('div')].findLast((e) =>
      e.shadowRoot?.querySelector('.orb'),
    );
    return { host, root: host.shadowRoot, b: host.shadowRoot.querySelector('.orb') };
  };
  const attach = (options) => {
    const api = mountOrb(options);
    apis.push(api);
    const refs = locate();
    refs.b.setPointerCapture = () => {};
    refs.b.hasPointerCapture = () => false;
    return { api, ...refs };
  };
  const pointer = (b, type, x, y, pointerType = 'mouse') =>
    b.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        composed: true,
        cancelable: true,
        pointerId: 9,
        isPrimary: true,
        pointerType,
        button: 0,
        clientX: x,
        clientY: y,
      }),
    );
  const click = (b) =>
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
  const tap = (b, type = 'touch') => {
    const r = b.getBoundingClientRect();
    pointer(b, 'pointerdown', r.x + 18, r.y + 18, type);
    pointer(b, 'pointerup', r.x + 18, r.y + 18, type);
    click(b);
  };
  try {
    let reads = 0,
      writes = 0,
      main = 0,
      resolveRead;
    const initial = new Promise((resolve) => (resolveRead = resolve)),
      errors = [];
    const { api, root, b, host } = attach({
      primaryAction: {
        label: '测试主动作',
        run() {
          main++;
        },
      },
      actions: [
        {
          id: 'info',
          label: '测试信息',
          run(ctx) {
            ctx.openPanel({
              id: 'info',
              label: '测试信息面板',
              width: 280,
              height: 200,
              render(container) {
                container.textContent = '宿主内容';
              },
            });
          },
        },
        { id: 'other', label: '另一工具', run() {} },
      ],
      storage: {
        read() {
          reads++;
          return initial;
        },
        write() {
          writes++;
        },
      },
      interaction: { hoverDelay: 25, leaveDelay: 20, longPressDelay: 30 },
      onError: (e) => errors.push(e),
    });
    check('read once and no startup write', reads === 1 && writes === 0);
    let r = b.getBoundingClientRect();
    check('shell remains 41 by 36', Math.abs(r.width - 41) < 0.5 && Math.abs(r.height - 36) < 0.5);
    check(
      'inner remains 28 and fixed pink',
      Math.abs(root.querySelector('.inner').getBoundingClientRect().width - 28) < 0.5 &&
        getComputedStyle(root.querySelector('.inner')).backgroundColor === 'rgb(237, 109, 143)',
    );
    check(
      'clipped shrinking container',
      getComputedStyle(root.querySelector('.orb-clip')).overflow === 'hidden',
    );
    b.focus();
    check('focus does not expand', !api.getState().expanded);
    check(
      'main keyboard focus ring stays inside clipping box',
      root.querySelector('style').textContent.includes('.orb:focus-visible{outline-offset:-2px}'),
    );
    click(b);
    check('mouse activation only main', main === 1 && !api.getState().expanded && writes === 0);
    const stableIcon = root.querySelector('.inner').firstChild;
    api.setOptions({ opacity: 0.8 });
    check(
      'render preserves icon node identity',
      root.querySelector('.inner').firstChild === stableIcon,
    );
    r = b.getBoundingClientRect();
    pointer(b, 'pointerdown', r.x + 18, r.y + 18);
    check('ordinary press retains dock corners', getComputedStyle(b).borderRadius !== '50%');
    resolveRead({ side: 'left', y: 0.2 });
    await Promise.resolve();
    await Promise.resolve();
    check('pending read held until release', api.getState().side === 'right');
    pointer(b, 'pointerup', r.x + 18, r.y + 18);
    check(
      'ordinary release applies initial read without save',
      api.getState().side === 'left' && api.getState().y === 0.2 && writes === 0,
    );
    host.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    check('hover does not expand immediately', !api.getState().expanded);
    await wait(() => api.getState().expansionReasons.includes('hover'));
    check(
      'hover intent reveals configurable actions and close',
      api.getState().expanded &&
        root.querySelector('.tools').querySelectorAll('button').length === 2,
    );
    const buttons = [...root.querySelector('.tools').querySelectorAll('button')],
      rects = buttons.map((e) => e.getBoundingClientRect());
    check(
      'auxiliary layout remains vertical with 10 gap',
      Math.abs(rects[0].left - rects[1].left) < 0.5 &&
        Math.abs(rects[1].top - rects[0].bottom - 10) < 0.5,
    );
    check(
      'small close appears with more',
      root.querySelector('[aria-label="隐藏悬浮入口"]') &&
        !root.querySelector('[aria-label="隐藏悬浮入口"]').hidden,
    );
    api.expand();
    host.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    await wait(() => !api.getState().expansionReasons.includes('hover'));
    check(
      'hover exit preserves explicit pinned reason',
      api.getState().expansionReasons.includes('pinned') && api.getState().expanded,
    );
    api.collapse();
    check('collapse clears explicit more', !api.getState().expanded);
    b.focus();
    b.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    check(
      'ArrowDown explicitly expands',
      api.getState().expanded && api.getState().expansionReasons.includes('pinned'),
    );
    b.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    check('Escape collapses without focus reopening', !api.getState().expanded);
    const beforeTouch = main;
    tap(b);
    check('default touch expands without main', api.getState().expanded && main === beforeTouch);
    check('touch does not write position', writes === 0);
    document.body.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerType: 'touch' }),
    );
    check('outside clears touch more', !api.getState().expanded);
    api.setOptions({ interaction: { touch: 'action' } });
    tap(b);
    check(
      'action touch policy only invokes main',
      main === beforeTouch + 1 && !api.getState().expanded,
    );
    r = b.getBoundingClientRect();
    pointer(b, 'pointerdown', r.x + 18, r.y + 18, 'touch');
    await wait(() => api.getState().expanded);
    pointer(b, 'pointerup', r.x + 18, r.y + 18, 'touch');
    click(b);
    check(
      'long press expands and suppresses main',
      main === beforeTouch + 1 && api.getState().expanded,
    );
    api.collapse();
    let disposed = 0;
    const panel = (id) => ({
      id,
      label: '宿主 ' + id,
      width: 300,
      height: 220,
      render(container) {
        container.textContent = 'custom ' + id;
        return () => disposed++;
      },
    });
    api.openPanel(panel('one'));
    check(
      'generic panel renders host content and reason',
      api.getState().panelId === 'one' &&
        api.getState().expansionReasons.includes('panel') &&
        root.querySelector('.panel').textContent.includes('custom one'),
    );
    api.openPanel(panel('two'));
    check('replacement cleans previous content once', disposed === 1);
    api.closePanel();
    api.closePanel();
    check('close is idempotent and cleans once', disposed === 2 && !api.getState().panelOpen);
    api.expand();
    root.querySelector('[aria-label="测试信息"]').click();
    check('arbitrary action opens arbitrary host panel', api.getState().panelId === 'info');
    document.body.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerType: 'mouse' }),
    );
    check(
      'outside closes panel and all reasons',
      !api.getState().panelOpen && !api.getState().expanded,
    );
    api.openPanel(panel('drag'));
    r = b.getBoundingClientRect();
    pointer(b, 'pointerdown', r.x + 18, r.y + 18);
    pointer(b, 'pointermove', r.x + 80, r.y + 80);
    check(
      'drag cancels more and releases panel',
      api.getState().dragging &&
        !api.getState().expanded &&
        !api.getState().panelOpen &&
        disposed === 3,
    );
    check(
      'real drag circle and crosshair',
      getComputedStyle(b).borderRadius === '50%' && getComputedStyle(b).cursor === 'crosshair',
    );
    pointer(b, 'pointerup', r.x + 80, r.y + 80);
    const actionBefore = main;
    click(b);
    check('drag saves once and suppresses generated click', writes === 1 && main === actionBefore);
    click(b);
    check('next main click is allowed', main === actionBefore + 1);
    r = b.getBoundingClientRect();
    pointer(b, 'pointerdown', r.x + 18, r.y + 18);
    pointer(b, 'pointermove', r.x + 80, r.y + 80);
    api.setOptions({ side: 'left', y: 0 });
    pointer(b, 'pointercancel', r.x + 80, r.y + 80);
    check(
      'cancel preserves explicit location and never saves',
      api.getState().side === 'left' && api.getState().y === 0 && writes === 1,
    );
    api.setOptions({ actions: [{ id: 'single', label: '单个宿主动作', run() {} }] });
    check(
      'action array not fixed to two',
      root.querySelector('.tools').querySelectorAll('button').length === 1,
    );
    let rejected = false;
    const oldOpacity = api.getState().opacity;
    try {
      api.setOptions({
        opacity: 0.3,
        actions: [
          { id: 'dup', label: 'a', run() {} },
          { id: 'dup', label: 'b', run() {} },
        ],
      });
    } catch {
      rejected = true;
    }
    check(
      'invalid options rejected atomically',
      rejected &&
        api.getState().opacity === oldOpacity &&
        root.querySelector('.tools').querySelectorAll('button').length === 1,
    );
    api.expand();
    root.querySelector('[aria-label="隐藏悬浮入口"]').click();
    check(
      'default small close hides instance and closes more',
      api.getState().hidden && !api.getState().expanded,
    );
    api.setOptions({ hidden: false });
    check('host can restore hidden instance', !api.getState().hidden);
    api.openPanel(panel('destroy'));
    api.destroy();
    api.destroy();
    check(
      'destroy cleans panel once and host',
      disposed === 4 && !host.isConnected && api.getState().destroyed,
    );
    let closeRequests = 0;
    const custom = attach({
      actions: [],
      closeControl: {
        label: '请求关闭',
        onRequest(ctx) {
          closeRequests++;
          ctx.openPanel({
            id: 'confirm',
            label: '宿主确认',
            render(container) {
              container.textContent = 'confirm';
            },
          });
        },
      },
    });
    custom.api.expand();
    custom.root.querySelector('[aria-label="请求关闭"]').click();
    check(
      'close request may be intercepted without hiding',
      closeRequests === 1 &&
        !custom.api.getState().hidden &&
        custom.api.getState().panelId === 'confirm',
    );
    custom.api.destroy();
    let edgeMain = 0,
      edgeWrites = 0;
    const edgeErrors = [],
      edge = attach({
        primaryAction: {
          label: 'edge',
          run() {
            edgeMain++;
          },
        },
        actions: [{ id: 'edge-tool', label: 'edge tool', run() {} }],
        storage: {
          read() {
            return null;
          },
          write() {
            edgeWrites++;
          },
        },
        interaction: { touch: 'action', longPressDelay: 30 },
        onError: (e) => edgeErrors.push(e),
      });
    let er = edge.b.getBoundingClientRect();
    pointer(edge.b, 'pointerdown', er.x + 18, er.y + 18, 'touch');
    await wait(() => edge.api.getState().expanded);
    pointer(edge.b, 'pointercancel', er.x + 18, er.y + 18, 'touch');
    click(edge.b);
    check(
      'cancel after long press clears all intent',
      !edge.api.getState().expanded && edgeMain === 0,
    );
    er = edge.b.getBoundingClientRect();
    pointer(edge.b, 'pointerdown', er.x + 18, er.y + 18);
    pointer(edge.b, 'pointermove', er.x + 80, er.y + 80);
    edge.api.hide();
    edge.api.setOptions({ hidden: false });
    pointer(edge.b, 'pointerup', er.x + 80, er.y + 80);
    click(edge.b);
    check(
      'hide cancels drag without activation or save',
      edgeWrites === 0 && edgeMain === 0 && !edge.api.getState().dragging,
    );
    er = edge.b.getBoundingClientRect();
    pointer(edge.b, 'pointerdown', er.x + 18, er.y + 18, 'touch');
    edge.api.setOptions({ interaction: { touch: 'expand' } });
    pointer(edge.b, 'pointerup', er.x + 18, er.y + 18, 'touch');
    click(edge.b);
    check('policy change cancels pending gesture', edgeMain === 0 && !edge.api.getState().expanded);
    let reentrant = 0;
    edge.api.openPanel({
      id: 'reentrant',
      label: 'reentrant',
      render() {
        return () => {
          reentrant++;
          edge.api.openPanel({ id: 'forbidden', label: 'forbidden', render() {} });
        };
      },
    });
    edge.api.closePanel();
    check(
      'cleanup reentry is reported and cannot mount',
      reentrant === 1 &&
        edgeErrors.some((e) => e.message.includes('during cleanup')) &&
        !edge.api.getState().panelOpen,
    );
    let newRenders = 0;
    edge.api.openPanel({
      id: 'hiding',
      label: 'hiding',
      render() {
        return () => edge.api.hide();
      },
    });
    edge.api.openPanel({
      id: 'skip',
      label: 'skip',
      render() {
        newRenders++;
      },
    });
    check(
      'cleanup hiding prevents replacement mount',
      edge.api.getState().hidden && newRenders === 0 && !edge.api.getState().panelOpen,
    );
    edge.api.setOptions({ hidden: false });
    edge.api.setOptions({
      primaryAction: {
        label: 'throwing',
        run() {
          throw Error('host action failed');
        },
      },
    });
    click(edge.b);
    check(
      'host callback failure leaves controller usable',
      edgeErrors.some((e) => e.message === 'host action failed') && !edge.api.getState().destroyed,
    );
    edge.api.openPanel({
      id: 'destroying',
      label: 'destroying',
      render() {
        return () => edge.api.destroy();
      },
    });
    edge.api.openPanel({
      id: 'skip-destroyed',
      label: 'skip',
      render() {
        newRenders++;
      },
    });
    check(
      'cleanup destroy prevents replacement mount',
      edge.api.getState().destroyed && !edge.host.isConnected && newRenders === 0,
    );
    const empty = attach({
      primaryAction: {
        label: 'empty',
        run() {
          main++;
        },
      },
      actions: [],
      closeControl: { enabled: false },
      interaction: { touch: 'expand' },
    });
    const n = main;
    tap(empty.b);
    check(
      'no-more touch fallback does not swallow main',
      main === n + 1 && !empty.api.getState().expanded,
    );
    empty.api.destroy();
    const fallback = attach({
      storage: {
        read() {
          throw Error('blocked');
        },
        write() {
          throw Error('blocked');
        },
      },
      onError: (e) => errors.push(e),
    });
    check('blocked storage still mounts', !fallback.api.getState().destroyed);
    fallback.api.destroy();
    let malformed = false;
    const guard = attach({});
    const guardedOpacity = guard.api.getState().opacity;
    try {
      guard.api.setOptions({ opacity: 0.3, interaction: null });
    } catch {
      malformed = true;
    }
    check(
      'malformed nested config rejected before merging',
      malformed && guard.api.getState().opacity === guardedOpacity,
    );
    guard.api.destroy();
    let badRoot = false;
    try {
      mountOrb([]);
    } catch {
      badRoot = true;
    }
    check('root options array rejected before mounting', badRoot);
    return { passed: checks.length, total: checks.length, checks };
  } finally {
    apis.forEach((api) => api.destroy());
  }
}
