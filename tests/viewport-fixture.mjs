// Run only on an isolated browser document; dimensions come from the real CSS layout engine.
export async function runViewportTests(mountOrb) {
  const doc = document;
  const root = doc.documentElement;
  const rootStyle = root.getAttribute('style');
  const bodyStyle = doc.body.getAttribute('style');
  const results = [];
  const assert = (name, condition) => results.push({ name, pass: Boolean(condition) });
  const settle = () =>
    new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const oracle = doc.createElement('div');
  oracle.style.cssText = 'position:fixed;inset:0;pointer-events:none;visibility:hidden;';
  doc.body.append(oracle);
  let orb;
  try {
    for (const [name, gutter, overflow, tall, direction] of [
      ['no scrollbar', 'auto', 'hidden', false, 'ltr'],
      ['stable without scrollbar', 'stable', 'hidden auto', false, 'ltr'],
      ['classic scrollbar', 'auto', 'hidden auto', true, 'ltr'],
      ['stable with scrollbar', 'stable', 'hidden auto', true, 'ltr'],
      ['both edges', 'stable both-edges', 'hidden auto', false, 'ltr'],
      ['RTL stable scrollbar', 'stable', 'hidden auto', true, 'rtl'],
    ]) {
      root.style.cssText = `scrollbar-gutter:${gutter};overflow:${overflow};direction:${direction};`;
      doc.body.style.cssText = `margin:0;min-height:${tall ? '200vh' : '0'};`;
      await settle();
      for (const side of ['left', 'right']) {
        let writes = 0;
        orb = mountOrb({
          side,
          y: 0.5,
          safeInset: 0,
          storage: { read: () => null, write: () => writes++ },
        });
        const host = [...doc.body.children].find((e) => e.shadowRoot);
        const shadow = host.shadowRoot;
        const expected = oracle.getBoundingClientRect();
        const clip = shadow.querySelector('.orb-clip').getBoundingClientRect();
        const inner = shadow.querySelector('.inner').getBoundingClientRect();
        assert(
          `${name}/${side}: correct edge on initial render`,
          Math.abs(side === 'right' ? clip.right - expected.right : clip.left - expected.left) < 1,
        );
        assert(
          `${name}/${side}: complete inner circle`,
          inner.left >= expected.left - 0.1 && inner.right <= expected.right + 0.1,
        );
        assert(`${name}/${side}: layout never persists position`, writes === 0);
        orb.destroy();
        orb = null;
        assert(`${name}/${side}: probe cleaned up`, !host.isConnected);
      }
    }
    root.style.cssText = 'scrollbar-gutter:auto;overflow:hidden auto;';
    doc.body.style.cssText = 'margin:0;min-height:0;';
    await settle();
    let writes = 0;
    orb = mountOrb({ safeInset: 0, storage: { read: () => null, write: () => writes++ } });
    const host = [...doc.body.children].find((e) => e.shadowRoot);
    root.style.scrollbarGutter = 'stable both-edges';
    await settle();
    await settle();
    assert(
      'reserved gutter change recalculates without window resize',
      Math.abs(
        host.shadowRoot.querySelector('.orb-clip').getBoundingClientRect().right -
          oracle.getBoundingClientRect().right,
      ) < 1,
    );
    assert('reserved gutter change does not save position', writes === 0);
  } finally {
    orb?.destroy();
    oracle.remove();
    if (rootStyle === null) root.removeAttribute('style');
    else root.setAttribute('style', rootStyle);
    if (bodyStyle === null) doc.body.removeAttribute('style');
    else doc.body.setAttribute('style', bodyStyle);
  }
  return results;
}
