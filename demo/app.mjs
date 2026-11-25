import { mountOrb } from '/src/orb.mjs';
import { controlPanel, settingsPanel, closeRequestPanel } from '/demo/panels.mjs';
const $ = (id) => document.getElementById(id);
let clicks = 0;
const key = 'generic-orb-preview-position';
const store = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  },
  write(value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
};
function log(text) {
  $('event-log').textContent = text + ' · ' + new Date().toLocaleTimeString();
}
async function mainAction(context = window.orb) {
  $('count').textContent = String(++clicks);
  log('执行示例主动作（不调用业务 API）');
  const mode = $('feedback-mode').value,
    result = $('feedback-result').value;
  const token = mode === 'explicit' ? context.beginFeedback({ label: '示例处理中' }) : null;
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (mode === 'explicit')
    context.setFeedback({
      status: result === 'success' ? 'success' : 'error',
      label: result === 'success' ? '示例完成' : '示例失败',
      token,
    });
  if (mode === 'automatic' && result === 'error')
    throw new Error('示例 Promise 被拒绝；不是实际业务失败');
}
const actions = [
  {
    id: 'control',
    label: '控制面板',
    icon: 'panels-top-left',
    run(context) {
      log('打开宿主控制面板');
      context.openPanel(controlPanel(mainAction));
    },
  },
  {
    id: 'settings',
    label: '设置',
    icon: 'settings',
    run(context) {
      log('打开宿主设置卡');
      context.openPanel(settingsPanel());
    },
  },
];
window.orb = mountOrb({
  storage: store,
  primaryAction: { label: '执行示例主动作', icon: 'window', run: mainAction },
  actions,
  feedback: { enabled: true, automatic: false, duration: 1600 },
  interaction: { touch: 'expand' },
  closeControl: {
    label: '关闭悬浮入口',
    onRequest(context) {
      log('发出关闭请求，由宿主接管');
      context.openPanel(closeRequestPanel());
    },
  },
  onError(error) {
    log(error.message);
  },
});
$('feedback-mode').onchange = () => {
  orb.setOptions({
    feedback: {
      enabled: $('feedback-mode').value !== 'off',
      automatic: $('feedback-mode').value === 'automatic',
    },
  });
};
$('feedback-success').onclick = () =>
  orb.setFeedback({ status: 'success', label: '宿主报告：完成' });
$('feedback-error').onclick = () => orb.setFeedback({ status: 'error', label: '宿主报告：失败' });
$('feedback-info').onclick = () => orb.setFeedback({ status: 'info', label: '提示信息' });
$('feedback-clear').onclick = () => orb.clearFeedback();
$('feedback-race').onclick = () => {
  const old = orb.beginFeedback({ label: '旧任务' }),
    current = orb.beginFeedback({ label: '新任务' });
  orb.setFeedback({ status: 'success', token: current, label: '新任务完成' });
  setTimeout(() => {
    orb.setFeedback({ status: 'error', token: old, label: '旧任务过期结果' });
    log('旧 error token 已忽略；不会覆盖新 success');
  }, 500);
};
$('page-theme').onclick = () => {
  document.documentElement.classList.toggle('dark');
  orb.setOptions({ theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light' });
};
$('rtl').onclick = () => {
  document.documentElement.dir = document.documentElement.dir === 'rtl' ? 'ltr' : 'rtl';
};
$('scrollbar').onclick = () => {
  document.documentElement.style.overflowY =
    document.documentElement.style.overflowY === 'hidden' ? 'scroll' : 'hidden';
};
$('restore').onclick = () => {
  orb.setOptions({ hidden: false });
  orb.collapse();
  log('恢复实例');
};
$('reset').onclick = () => {
  orb.closePanel();
  orb.collapse();
  orb.clearFeedback();
  orb.setOptions({
    size: 36,
    opacity: 0.7,
    retract: false,
    hidden: false,
    showTools: true,
    theme: 'light',
    side: 'right',
    y: 0.5,
  });
  $('touch-policy').value = 'expand';
  orb.setOptions({ interaction: { touch: 'expand' } });
};
$('touch-policy').onchange = (event) => {
  orb.setOptions({ interaction: { touch: event.target.value } });
  log('触屏策略 = ' + event.target.value);
};
$('action-set').onchange = (event) => {
  orb.setOptions({
    actions:
      event.target.value === 'one'
        ? [
            {
              id: 'info',
              label: '查看信息',
              icon: 'info',
              run(context) {
                context.openPanel({
                  id: 'info',
                  label: '另一种宿主工具',
                  width: 280,
                  height: 200,
                  render(container) {
                    const p = container.ownerDocument.createElement('p');
                    p.textContent = '同一组件现在只有一个辅助动作，没有框架内置的控制面板或设置。';
                    container.append(p);
                  },
                });
              },
            },
          ]
        : event.target.value === 'none'
          ? []
          : actions,
  });
};
let previous = '';
const statusTimer = setInterval(() => {
  const state = orb.getState(),
    text = JSON.stringify({
      expanded: state.expanded,
      reasons: state.expansionReasons,
      panel: state.panelId,
      focused: state.focused,
      dragging: state.dragging,
      hidden: state.hidden,
      feedback: state.feedback,
    });
  if (text !== previous) {
    $('state').textContent = text;
    previous = text;
  }
  $('metrics').textContent =
    `innerWidth=${innerWidth} / clientWidth=${document.documentElement.clientWidth} / dir=${document.documentElement.dir || 'ltr'}`;
}, 150);
window.addEventListener(
  'pagehide',
  () => {
    clearInterval(statusTimer);
    orb.destroy();
  },
  { once: true },
);
log('已加载：图标随包离线；默认宿主显式报告反馈');
