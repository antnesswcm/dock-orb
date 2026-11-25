# DockOrb · 贴边悬浮球

轻量、框架无关的通用贴边入口。预定仓库名 `dock-orb`，远端 `https://github.com/antnesswcm/dock-orb` 仅为准备地址，尚未创建或推送；不与 npm 名称可用性或商标清查等同。

独立的原生组件，**零运行时/框架依赖**。组件负责常驻入口、渐进披露辅助操作、通用面板容器和可选动作反馈，不内置设置、翻译或账号业务。功能图标统一使用随包选取的 Lucide SVG；保留宿主自定义 logo。源码 ESM、离线 ESM 和单文件 IIFE 都可接入。

当前本地版本 **0.3.0**；未发布 npm 包、未改旧站点汉化项目。跨平台接入方式见 [INTEGRATION](<docs/INTEGRATION.md>)。

## 直接试用

预览：**http://127.0.0.1:18732/**，仅本机回环。默认宿主配置两颗竖排工具和设置卡；页面可以切换为一个工具或零工具，验证不是硬编码的业务 UI。

- 鼠标悬停 500ms：展开更多（工具 + 小关闭入口）。离开整个区域有 160ms 宽限。
- 鼠标点击：只执行主动作。focus 不隐式展开；已经存在的 hover 原因可以继续存在。
- 键盘：Tab 聚焦、Enter/Space 主动作、↓ 明确展开、Escape 关闭面板或收起更多。
- 触屏默认 `expand`：短点只展开更多。可改 `action`：短点主动作、长按更多，二者不暗中同时执行。
- 移动超过 6px：开始拖动，取消更多与待执行动作；正常释放保存位置。
- 小关闭按钮发出关闭请求。示例接管为确认卡；默认组件策略是隐藏当前实例，不自动永久禁用网站。

预览有展开原因/state 显示、输入策略选择、工具集选择、外部恢复入口。只计数，不执行账户或翻译，不更改旧站点汉化项目或扩展配置。

## 最小接入

```js
import { mountOrb } from './src/orb.mjs';

const orb = mountOrb({
  primaryAction: {
    label: '执行主动作',
    run(context) { console.log(context.getState()); },
  },
  actions: [{
    id: 'info', label: '信息',
    renderIcon(element) { element.textContent = 'i'; },
    run(context) {
      context.openPanel({
        id: 'info', label: '信息面板', width: 320, height: 260,
        render(container, context) {
          container.textContent = '这是宿主内容，不是框架业务。';
          return () => { /* 取消宿主监听/订阅 */ };
        },
      });
    },
  }],
  interaction: { touch: 'expand', hoverDelay: 500, leaveDelay: 160, longPressDelay: 500 },
  closeControl: { enabled: true, label: '隐藏悬浮入口' },
});

orb.expand();
orb.collapse();
orb.setOptions({ hidden: false, actions: [] });
orb.destroy(); // 幂等
```

默认 `actions: []`，不会凭空创建“设置”和“控制面板”。旧 `onAction(position)` 仍作为主动作兼容入口，新接入使用 `primaryAction.run(context)`。`renderIcon` 和 `render` 是可信宿主代码，不是用于解析远程 HTML 的模板接口。

实例与回调 context 提供 `getState`、`setOptions`、`expand`、`collapse`、`openPanel`、`closePanel`、`hide`、`destroy`，以及 `beginFeedback`、`setFeedback`、`clearFeedback`。状态包含位置、外观、`expanded`、`expansionReasons`、`panelOpen`、`panelId`、`focused`、`dragging`、`hidden`、`toolsVisible` 和独立的 `feedback` 快照。

## 统一图标

`primaryAction.icon` / `actions[].icon` 接受选用图标名，如 `window`、`settings`、`info`、`panels-top-left`。优先保留显式 `renderIcon` 和主球 `text`；反馈结束后恢复原来的自定义图标，而不是改写业务状态。

也可以 `import { createIcon, ICON_NAMES } from './src/icons.mjs'` 单独使用 SVG。它通过 `createElementNS` 创建静态几何，不解析远程 SVG/HTML、不调用 CDN。图标固定为 **lucide-static 1.80.0 的 11 个图标**，来源、SHA-256 和原始 SVG 见 [vendor](<vendor/lucide/manifest.json>)；完整 ISC 与 Feather MIT 声明见 [第三方许可](<THIRD-PARTY-NOTICES.md>)。

## 可选动作反馈

反馈和展开/面板/拖动/位置互不驱动。默认是宿主显式报告，并不推断业务成功：

```js
const token = orb.beginFeedback({ label: '正在保存' });
try {
  await saveData();
  orb.setFeedback({ token, status: 'success', label: '保存完成' });
} catch (error) {
  orb.setFeedback({ token, status: 'error', label: '保存失败' });
}
```

支持 `pending` / `success` / `error` / `info`；成功显示绿色勾，短暂覆盖主图标，结束恢复。默认时长 1600ms，可配置 `feedback.duration` 或每次 `duration`。`clearFeedback()` 手动恢复；`feedback.enabled: false` 关闭。

每次新任务取得新 token：旧 Promise 结果和旧计时器不能覆盖/清除更新的反馈。`destroy()` 清理反馈计时器和节点。状态有可读 `aria-live` 文本，减少动画偏好下停用转圈。

显式选择 `feedback.automatic: true` 后，框架可对自己分发的异步动作显示 pending，再按 Promise fulfilled / rejected 显示结果。**这只是动作函数的 Promise 合同，不代表框架知道业务成功**；校验失败应由宿主 reject 或显式报告。同步动作、面板外自行调用的函数不会被擅自判定成功。

预览提供开关、示例完成/失败、手动反馈和旧结果竞态演示。

## 结构与维护

- [交互 reducer](<src/interaction.mjs>)：纯状态转换和展开原因，无 DOM/计时器/业务。
- [组件](<src/orb.mjs>)：输入控制、视觉、布局、可达性和生命周期。
- [宿主示例](<demo/app.mjs>) / [示例面板](<demo/panels.mjs>)：主动作、工具数组、设置卡、关闭策略。
- [架构合同](<docs/ARCHITECTURE.md>)：触发与退出规则、接口、责任边界。
- [验证记录](<docs/TESTING.md>)：纯状态、DOM fixture 和真实输入分别记录。

`openPanel` 的 render 为同步挂载函数，可返回清理函数。替换、关闭或 destroy 会释放旧内容；宿主不要让订阅和监听越过这个生命周期。

```sh
npm ci
npm run check
npm run preview
```

需要 Node.js 22+。唯一开发依赖为锁定的 Prettier 3.9.10；浏览器运行时不加载它。`npm run format` 保持源码可读；`npm run icons:check` 离线核对 SVG/许可哈希和生成源码，`npm run icons:write` 重建选用图标。构建从 `tools/build.mjs` 生成并提交 `dist/`；旧 `generic-orb.mjs` / `generic-orb.js` 和 `GenericOrb` 全局名保留兼容。CI 配置 Node 22/24，目前尚未在远端运行。

```text
src/             核心四模块
 demo/           index.html、宿主 app 和 panels
 tests/          Node 测试与浏览器 fixture
 tools/          build、preview、vendor-icons、check
 dist/           离线 ESM / IIFE
 vendor/lucide/  固定 SVG、哈希、许可
 docs/           架构、接入、验证、参考研究
 .github/        CI
 .local/         私有脚本、截图、验证记录（不提交）
```

仓库维护见 [CONTRIBUTING](<CONTRIBUTING.md>)、[SECURITY](<SECURITY.md>)、[CHANGELOG](<CHANGELOG.md>) 和 [AGENTS](<AGENTS.md>)。演示入口是 [demo/index.html](<demo/index.html>)，`npm run preview` 仅回环监听且采用精确路由，克隆后无需私有服务文件。

已有服务不要重复启动同端口。`.local/` 保存浏览器脚本、截图、预览服务与测试结果，废弃物移 `.del/`，不删除；不属于发布依赖。本项目没有创建远程仓库或发布包。

## 外观与位置边界

默认贴边壳 **41×36px**，内圆 **28px / #ED6D8F**；靠边侧直角，内圆始终圆形。真正拖动后才变圆和 crosshair，普通按下不形变。支持浅/深/系统壳颜色，默认浅色。默认不缩小；启用后通过裁切容器收起约 22px / 250ms。辅助动作采用竖排 36px 圆按钮、10px 间距；这只是默认布局，不代表某个固定业务。

`computePosition(...)` 继续导出独立几何基元。可见范围使用 layout/visual viewport 交集，默认 `safeInset: 0`；调用方可增加留白。overlay 厚度、transform/filter 祖先、top-layer 遮挡、跨 iframe、软键盘和特殊移动浏览器未全面验证，不能承诺所有网站不遮挡。

## 存储由宿主决定

```js
mountOrb({ storage: { read() { return loadPosition(); }, write(position) { return savePosition(position); } } });
```

只在挂载读取一次，只有实际拖动正常释放才写位置；普通点击、长按和更多操作不写位置。异步读取在普通按住期间缓存，不能覆盖后来的真拖动/显式定位。没有监听其它窗口实时移动。

默认实例内存；预览接本域 localStorage，**不是默认跨域共享**。关闭/隐藏与外观设置不自动持久化，要由宿主定义范围及恢复方式。

采用 [MIT](<LICENSE>)。[参考研究](<docs/reference-research.md>) 区分实装测量与公开产物研究。当前参考扩展非开源，本实现未复制其源码、SVG、logo 或品牌素材。
