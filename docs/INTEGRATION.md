# 通用接入：源码 ESM、离线单文件与宿主适配

0.3.0 的内核不依赖 React、Vue、油猴或 WebView SDK。宿主提供动作、面板和存储；组件提供输入、渲染、反馈与生命周期。以下示例不是已在每个平台执行过的认证。

## 1. 普通网页 / 原生前端

```html
<script type="module">
import { mountOrb, createIcon } from './dist/generic-orb.mjs';
const orb = mountOrb({
  primaryAction: { label: '保存', icon: 'window', async run(ctx) {
    const token = ctx.beginFeedback({label:'正在保存'});
    try { await saveData(); ctx.setFeedback({token,status:'success',label:'保存完成'}); }
    catch (error) { ctx.setFeedback({token,status:'error',label:'保存失败'}); }
  }},
  actions: [{id:'settings',label:'设置',icon:'settings',run(ctx){ctx.openPanel(mySettingsPanel);}}],
});
// 路由卸载、页面拆除时 orb.destroy()；变更用 orb.setOptions(patch)。
</script>
```

`saveData` / `mySettingsPanel` 是你的应用接口，不是组件暗含的全局函数。默认 `automatic:false`。如果动作的 Promise 已完整表示结果，可以显式启用 `feedback:{automatic:true}`；普通 fulfilled 不自动等同服务器业务成功，应用校验失败应 reject。

旧式页面无需 ESM：

```html
<script src="./dist/generic-orb.js"></script>
<script>
const orb = GenericOrb.mountOrb({primaryAction:{label:'打开工具',run(ctx){ctx.expand();}}});
</script>
```

IIFE 名称固定为 `globalThis.GenericOrb`。已经存在同名全局时拒绝覆盖；每个页面只加载库一次，可以创建多个实例，实例各自销毁。两种产物都自包含，没有运行时 import、CDN、fetch、eval 或 new Function；包含完整 MIT / Lucide ISC / Feather MIT 声明。

## 2. React / Vue 等前端

无需组件改写为某个框架；接入层只负责三个时机：

1. 浏览器 mounted：`handle = mountOrb(options)`；SSR 阶段不要创建 DOM。
2. 宿主配置更新：`handle.setOptions(patch)`，不要每次渲染重新 mount。
3. unmount：`handle.destroy()`，清理实例引用；React StrictMode 的重复挂载/清理也要使用这条规则。

React 的 effect 或 Vue 的 mounted/watch/beforeUnmount 只是对应上述生命周期。框架自身仍用其项目的当前官方 API；本库无 React/Vue 依赖，本次未运行这两种框架的真实项目测试。

面板可以同步挂载宿主框架 root，再返回其 unmount 清理函数：

```js
const panel = {id:'app-panel',label:'应用面板',render(container,ctx){
  const view = mountYourFrameworkView(container, ctx);
  return () => view.unmount();
}};
```

`render` 必须同步返回 cleanup，不返回 Promise。若应用要异步加载数据，先创建可清理的视图，在内部处理数据与取消；不要让旧请求在清理后往失效容器渲染。

## 3. 油猴 / 其它 userscript 管理器

使用同一 IIFE，**不要运行时 @require CDN**。形成应用 userscript 时按顺序合并：用户脚本 metadata → `dist/generic-orb.js` → 宿主代码。metadata 的 @match 必须按目标网站写，库本身不替你决定匹配所有网页。

需要跨站位置时，由宿主声明 `@grant GM_getValue` / `@grant GM_setValue`，并提供适配器：

```js
const key = 'my-tool:orb-position';
const orb = GenericOrb.mountOrb({
  storage: {
    read() { return GM_getValue(key, null); },
    write(position) { return GM_setValue(key, position); },
  },
  primaryAction: {label:'运行我的工具',run(ctx){ /* 宿主逻辑 */ }},
});
```

使用异步 `GM.getValue`/`GM.setValue` 时，适配器可以返回 Promise。没有位置值时返回 null。库只读一次、真拖动正常释放才写，不监听其它窗口实时联动。关闭/隐藏、外观、业务配置的持久化范围仍由宿主决定。

IIFE 和调用代码须在同一脚本 realm；不要假设 userscript 全局一定等于网站 window。这里未安装新的油猴脚本、未验证所有管理器隔离/CSP 模式；需要在实际目标网站另测。

## 4. WebView / 桌面壳

将 `dist/generic-orb.js` 与完整许可证放进本地应用资源，通过应用自己的可信 script 加载路径载入，不下载远程 JS。待页面 document 可用之后 mount。

桥接只注入应用能力，不把 Android / WKWebView / WebView2 细节耦合进内核：

```js
function installOrb({loadPosition,savePosition,performAction}) {
  return GenericOrb.mountOrb({
    storage: {read:loadPosition,write:savePosition},
    primaryAction:{label:'应用动作',run:performAction},
  });
}
```

这些函数可连接你的消息桥，并返回 Promise。原生侧应校验消息来源、方法、数据结构和请求 ID；不要把任意网页提供的代码字符串当桥接命令执行。页面/窗口关闭时 destroy；由原生应用负责销毁或拒绝尚未完成的请求。

## 5. 支持边界

- 需要可用的 DOM、Shadow DOM、Pointer Events；无 document 可导入，但 mount 会明确拒绝。旧 WebView 若缺 API，应在宿主侧降级而非静默保证可用。
- 主功能不使用 innerHTML/远程 SVG 解析；选用图标由 createElementNS 创建。宿主 renderIcon/render 仍是可信应用代码，不能直接接受远程 HTML。
- 样式通过 Shadow DOM style 与 inline style 定位；严格 CSP style-src 或特殊 Trusted Types/script 加载策略需要宿主批准的适配。本次没有声称任意 CSP 都可运行。
- 最高普通 z-index 不进入浏览器 top-layer；dialog/popover/fullscreen 可能遮挡。transform/filter 祖先、iframe、软键盘、overlay 滚动条、缩放与浏览器手势需要目标环境测试。
- 反馈有 aria-live 与 aria-busy；pending 尊重 prefers-reduced-motion。输入可达性和应用自身的读屏体验仍需宿主验证。

## 6. 构建与维护

`npm run build` 只打包本项目受限的静态 named import / function、const、class export 模块图，不是通用 JS bundler。外部依赖、动态 import、重导出或未知声明会拒绝。`npm run check` 重建并验证两种产物、确定性、导出、许可与反馈竞态。

图标固定 lucide-static 1.80.0 的 11 项，原始 SVG / SHA-256 / 完整许可在 vendor/lucide；升级由维护者显式进行，不能运行时跟随 latest。
