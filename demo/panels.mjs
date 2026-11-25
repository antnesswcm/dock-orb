// Application-owned example views. The orb framework has no knowledge of these settings.
import { createIcon } from '/src/icons.mjs';
const css = `
.demo-body{font:14px/1.5 system-ui;color:inherit}
.demo-body button,.demo-body select,.demo-body input{font:inherit}
.demo-body button{cursor:pointer}
.demo-themes{display:flex;gap:12px;margin:4px 0 22px}
.demo-theme{flex:1;min-height:58px;border:1px solid #ddd;border-radius:9px;background:#fff}
.demo-theme.dark{background:#222;color:white}
.demo-theme[aria-pressed=true]{border-color:#ED6D8F;box-shadow:0 0 0 1px #ED6D8F}
.demo-dot{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ED6D8F;color:white;margin:0 8px}
.demo-row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:10px 0}
.demo-row input[type=checkbox]{appearance:none;width:32px;height:18px;border-radius:18px;background:#bbb;position:relative;cursor:pointer;flex:none}
.demo-row input[type=checkbox]:before{content:'';position:absolute;width:14px;height:14px;left:2px;top:2px;background:white;border-radius:50%;transition:transform .15s}
.demo-row input:checked{background:#ED6D8F}
.demo-row input:checked:before{transform:translateX(14px)}
.demo-body details{margin-top:10px}
.demo-body summary{cursor:pointer}
.demo-body p{margin:0 0 16px}
.demo-primary{background:#ED6D8F;border:0;border-radius:8px;color:white;padding:10px 16px;width:100%;margin-top:12px}
.demo-link{border:0;background:none;text-decoration:underline;padding:8px}
.demo-status{padding:12px;background:#eee;border-radius:10px;color:#333}

`;
function element(doc, tag, text, cls) {
  const e = doc.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function setup(container) {
  const doc = container.ownerDocument;
  const style = element(doc, 'style', css);
  const body = element(doc, 'div', null, 'demo-body');
  container.append(style, body);
  return { doc, body };
}
export function settingsPanel() {
  return {
    id: 'appearance',
    label: '悬浮球设置',
    width: 350,
    height: 345,
    render(container, context) {
      const { doc, body } = setup(container),
        state = context.getState();
      const themes = element(doc, 'div', null, 'demo-themes');
      const themeButtons = [];
      for (const [value, label] of [
        ['light', '浅色'],
        ['dark', '深色'],
      ]) {
        const b = element(doc, 'button', null, 'demo-theme ' + value);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(state.theme === value));
        const dot = element(doc, 'span', null, 'demo-dot');
        dot.append(createIcon('window', { document: doc, size: 18 }));
        b.append(dot, element(doc, 'span', label));
        b.onclick = () => {
          context.setOptions({ theme: value });
          themeButtons.forEach(([other, key]) =>
            other.setAttribute('aria-pressed', String(key === value)),
          );
        };
        themeButtons.push([b, value]);
        themes.append(b);
      }
      body.append(themes);
      for (const [key, label] of [
        ['retract', '缩小悬浮球'],
        ['hidden', '隐藏悬浮球'],
        ['showTools', '显示辅助操作'],
      ]) {
        const row = element(doc, 'label', null, 'demo-row'),
          input = element(doc, 'input');
        input.type = 'checkbox';
        input.checked = Boolean(state[key]);
        input.setAttribute('aria-label', label);
        input.oninput = () => context.setOptions({ [key]: input.checked });
        row.append(element(doc, 'span', label), input);
        body.append(row);
      }
      const details = element(doc, 'details'),
        summary = element(doc, 'summary', '高级外观');
      details.append(summary);
      for (const [key, label, min, max, step] of [
        ['size', '大小', 28, 48, 1],
        ['opacity', '闲置透明度', 0.3, 1, 0.1],
      ]) {
        const row = element(doc, 'label', null, 'demo-row'),
          input = element(doc, 'input');
        input.type = 'range';
        Object.assign(input, {
          min: String(min),
          max: String(max),
          step: String(step),
          value: String(state[key]),
        });
        input.setAttribute('aria-label', label);
        input.oninput = () => context.setOptions({ [key]: Number(input.value) });
        row.append(element(doc, 'span', label), input);
        details.append(row);
      }
      body.append(details);
      return () => {
        themeButtons.forEach(([b]) => (b.onclick = null));
      };
    },
  };
}
export function controlPanel(onAction) {
  return {
    id: 'control',
    label: '示例控制面板',
    width: 320,
    height: 300,
    render(container, context) {
      const { doc, body } = setup(container);
      body.append(
        element(doc, 'p', '这是宿主应用的示例内容，不是悬浮球框架内置业务。'),
        element(doc, 'div', '主动作、工具和面板可全部替换。', 'demo-status'),
      );
      const action = element(doc, 'button', '执行示例主动作', 'demo-primary');
      action.type = 'button';
      action.onclick = () => {
        try {
          Promise.resolve(onAction(context)).catch((error) => {
            body.querySelector('.demo-status').textContent = error.message;
          });
        } catch (error) {
          body.querySelector('.demo-status').textContent = error.message;
        }
      };
      const settings = element(doc, 'button', '悬浮球设置', 'demo-link');
      settings.type = 'button';
      settings.onclick = () => context.openPanel(settingsPanel());
      body.append(action, settings);
      return () => {
        action.onclick = null;
        settings.onclick = null;
      };
    },
  };
}
export function closeRequestPanel() {
  return {
    id: 'close-request',
    label: '关闭悬浮入口',
    width: 320,
    height: 260,
    render(container, context) {
      const { doc, body } = setup(container);
      body.append(
        element(
          doc,
          'p',
          '小关闭按钮发出关闭请求。这里由示例应用决定：隐藏当前实例，不修改持久设置。',
        ),
      );
      const hide = element(doc, 'button', '隐藏当前悬浮入口', 'demo-primary');
      hide.type = 'button';
      hide.onclick = () => {
        context.closePanel();
        context.hide();
      };
      const cancel = element(doc, 'button', '取消', 'demo-link');
      cancel.type = 'button';
      cancel.onclick = () => context.closePanel();
      body.append(hide, cancel);
      return () => {
        hide.onclick = null;
        cancel.onclick = null;
      };
    },
  };
}
