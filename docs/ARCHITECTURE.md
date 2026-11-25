# 交互架构：入口、更多、动作与面板

本次设计解决“只有形没有神”：保留贴边外观，不把参考扩展的业务按钮和输入副作用当成框架规则。

## 1. 三个边界

| 模块 | 职责 | 明确不负责 |
|---|---|---|
| [纯交互状态](<../src/interaction.mjs>) | 纯状态转换、展开原因、隐藏和拖动优先级 | DOM、计时器、业务动作、存储 |
| [组件控制器](<../src/orb.mjs>) | 输入控制、意图计时器、指针捕获、可达性、球/更多/面板容器布局、生命周期 | “设置”或“控制面板”的业务含义 |
| [宿主示例](<../demo/app.mjs>) / 宿主 | 主动作、辅助动作数组、图标、面板内容、关闭请求策略、位置存储适配器 | 绕过组件直接修改内部状态 |

`computePosition` 保持独立几何函数。纯 reducer 不直接执行回调；控制器把输入翻译成状态事件，再在明确的动作出口调用宿主。

## 2. 展开不是焦点的副作用

记录展开原因，而不是用 `focused || touched || panelOpen` 混合推断用户意图：

- **hover**：悬停意图达到延迟后的临时原因。离开整个交互区域并经过宽限，只撤销这个原因。
- **pinned**：明确展开（触屏点击更多、键盘 ↓、宿主调用 `expand()`）。外部点击或 `collapse()` 撤销。
- **panel**：打开面板期间保持相关入口可达，面板结束释放这个原因。

多个原因可以同时存在。清除一个原因不应误关其它原因。焦点只影响焦点指示与激活外观，不等于更多展开。隐藏和拖动优先于上述原因；拖动开始取消待执行意图并收起面板/更多。

## 3. 默认输入契约

| 输入 | 结果 |
|---|---|
| 鼠标持续悬停 | 500ms 后添加 hover 原因 |
| 鼠标离开整个 host | 160ms 宽限后撤销 hover 原因 |
| 鼠标点击主球 | 仅主动作；点击导致的 focus 不添加展开原因 |
| Tab 聚焦 | 可见焦点，不展开 |
| Enter / Space | 原生按钮激活主动作 |
| ArrowDown | 添加 pinned 原因，进入更多操作 |
| Escape | 优先关闭面板，其次收起更多 |
| `touch: 'expand'` | 短点只展开更多，不执行主动作 |
| `touch: 'action'` | 短点执行主动作；长按 500ms 只展开更多 |
| 真拖动（超过 6px） | 清除意图计时器、展开原因和面板，抑制对应 click，正常释放保存位置 |
| 外部 pointerdown | 关闭面板并清除展开原因 |

鼠标点击时如果此前已经达到悬停意图，更多可以继续显示——这是独立 hover 原因，而不是点击的副作用。触屏不会暗中“执行主动作并展开”两件事。没有辅助工具且关闭入口也禁用时，展开策略没有可达目标，应退回主动作。

## 4. 组件公共合同

```js
mountOrb({
  primaryAction: { label: '执行动作', run(context) {}, renderIcon(element) {} },
  actions: [{ id: 'info', label: '信息', run(context) {}, renderIcon(element) {} }],
  interaction: {
    touch: 'expand', // 或 action
    hoverDelay: 500,
    leaveDelay: 160,
    longPressDelay: 500,
  },
  closeControl: {
    enabled: true,
    label: '隐藏悬浮入口',
    onRequest(context) {}, // 可选，存在时由宿主接管，不先隐藏
  },
  storage: { read() { return null; }, write(position) {} },
  onError(error) {},
});
```

没有传辅助动作时，不凭空创建“设置/控制面板”。保留旧 `onAction` 作为主回调兼容入口；新使用者优先用 `primaryAction`。

实例及回调 context 提供：`getState()`、`setOptions(patch)`、`expand()`、`collapse()`、`openPanel(spec)`、`closePanel()`、`hide()`、`destroy()`，以及 `beginFeedback(options)`、`setFeedback(result)`、`clearFeedback(token)`。动作使用 context，不需要闭包访问组件内部变量。

```js
context.openPanel({
  id: 'info',
  label: '信息面板',
  width: 320,
  height: 300,
  render(container, context) {
    // 同步挂载宿主内容，可返回清理函数
    return () => { /* 取消宿主订阅/监听 */ };
  },
});
```

框架拥有面板外壳、通用关闭入口、定位与可达性；宿主拥有内容、业务和清理函数。替换、关闭、销毁时释放旧内容，清理一次。功能图标使用固定选用的 Lucide `icon` 名称；品牌或自定义图标仍可使用 `renderIcon`，不解释远程 HTML。

`getState()` 暴露位置和外观，以及 `expanded`、`expansionReasons`、`panelOpen`、`panelId`、`focused`、`dragging`、`hidden`、`toolsVisible`，方便调试和自动化观察；不是允许直接修改的可变引用。

## 5. 三种“关闭”不能混用

1. `collapse()`：收起全部更多原因，同时关闭面板、撤销当前手势；不隐藏或销毁主球。
2. `closePanel()`：只释放当前面板内容和 panel 原因，保留已有 hover/pinned 原因；不隐藏主球。
3. 小关闭入口：发出关闭请求。无接管回调时默认隐藏当前实例，不持久化；宿主可接管为确认或设置流程。

示例应用选择先显示确认卡；确认后关闭面板并隐藏实例。外部恢复按钮调用 `setOptions({ hidden: false })`。隐藏不等于删除、销毁或写入永久网站禁用列表。

## 6. 生命周期与位置安全

- 初始位置读取一次；异步读取在普通按住期间缓存，在释放后应用。
- 只有真实拖动的正常释放写一次位置；普通点击、长按、面板动作不写位置。
- 真拖动优先于尚未返回的初始位置。取消不撤销拖动期间新的显式 `setOptions`。
- `destroy()` 幂等，清除计时器、事件、观察器、rAF、指针捕获及宿主面板清理函数。
- 收起、隐藏或交互策略更新撤销进行中的手势；迟到的释放不执行动作、不保存位置。
- 面板 render 同步执行，返回清理函数或 undefined；替换、关闭、销毁只调用一次 cleanup。cleanup 中禁止重入 openPanel，由 onError 报告；cleanup 隐藏/销毁实例时，不继续挂载替换面板。
- 配置拒绝重复动作 id、错误回调和不合法策略；失败不能部分修改现有有效配置。
- 不引入跨窗口实时同步、不绑定 GM/localStorage。预览的 localStorage 属于宿主适配器。

## 7. 独立反馈层与发布面

[src/feedback.mjs](<../src/feedback.mjs>) 是独立可注入时钟的生命周期控制器：idle / pending / success / error / info，不修改交互 reducer、展开原因、面板或位置。DOM 控制器只订阅其快照并覆盖内圆内容；原主图标节点保留，结束时恢复同一个节点。

`beginFeedback` 发新 token；`setFeedback({token,status,label,duration})` 和 `clearFeedback(token)` 只接受当前 token。新任务、手动清除、禁用、销毁使旧结果失效；旧计时器回调在修改句柄前先检查 token。默认 pending 不到时自动结束，完成反馈默认 1600ms，duration 可为 0..60000ms。

默认 `enabled:true, automatic:false`：宿主显式报告业务结果。可选 automatic 只包裹组件分发的动作回调，按返回 Promise fulfilled/rejected 报告；不包裹图标 render、面板 cleanup、关闭请求或宿主面板中自行调用的函数。同步返回值不擅自当成功；拒绝仍交给 onError。组件不负责取消业务请求，宿主应自行 Abort/清理。

[src/icons.mjs](<../src/icons.mjs>) 只提供固定版本的选用静态几何。品牌由宿主提供，功能默认 Lucide，数据来源与完整许可随包。构建不依赖在线 CDN：源码 ESM → 受限静态模块打包 → 自包含 ESM / 单文件 IIFE。接入层不进入状态/DOM 内核，React/Vue 生命周期、userscript 存储和 WebView 消息桥都由宿主适配，详见 [INTEGRATION](<INTEGRATION.md>)。

## 8. 验证原则

纯状态测试检查转换和退出规则；DOM fixture 检查渲染、回调、面板清理及竞态；原生鼠标/键盘/触屏验证真实输入。合成 pointer 不能代替真实触摸，几何纯测试不能证明 overlay/RTL/transform 宿主全平台兼容。实际结果记录在[验证记录](<TESTING.md>)，未完成项不写成通过。
