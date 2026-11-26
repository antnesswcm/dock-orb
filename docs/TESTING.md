# 验证记录

## 固定定位预留槽裁剪修复（2026-11-26）

- 同一 Tailscale Machines 页面：`scrollbar-gutter: stable`，根元素 `clientWidth=2036`，实际内容右边界2021；旧球外壳到2036、内圆到2028，超过内容裁剪边界。阴影容器释放 overflow 后仍被裁，故未采用扩大球体或固定减15px的补丁。
- 新版由不可见、不可交互的 `position:fixed;inset:0` 探针测量固定定位包含块；与 visual viewport 取交集后转换成包含块局部坐标。探针尺寸变化由 ResizeObserver 重排，destroy 时随宿主及观察器清理。双侧预留槽的偏移不重复累计。
- 最终 IIFE 在同一真实页面临时挂载：41×36外壳 right=2020.8，28px内圆 right=2012.8；参考扩展外壳同样 right=2020.8。人工查看截图确认粉色内圆完整。没有改变已安装油猴脚本、汉化仓库 vendor、账户或参考扩展配置。
- 新增 [viewport fixture](<../tests/viewport-fixture.mjs>)，用独立原生 fixed 元素作为边界对照。无滚动条、稳定预留槽但无滚动条、经典滚动条、稳定槽带滚动条、双侧槽、RTL分别检查左右初始贴边、内圆完整、不写存储、销毁；额外检查槽变化无需 window resize 自动重排。桌面50/50，390×844及320×260各50/50；小视口是 Chromium 布局测试，不称真实手机认证。
- 最终离线 IIFE：核心DOM51/51、反馈23/23、viewport50/50；源码viewport50/50。Node `npm run check` 66/66，ESM48033 bytes / IIFE48210 bytes，确定性与公共接口检查通过。
- 原生鼠标在 Tailscale 拖左：主动作0、位置写入1次；随后普通点击主动作1次、写入仍1次、expanded=false。390×844双侧槽场景原生 CDP touch 记录 down/move/up 全部 pointerType=touch，吸左、写入1次、主动作0；左壳x=15.2与固定包含块左边界一致。
- 首轮测试曾暴露双侧槽把屏幕原点重复加到 fixed offset 的问题，修正为局部坐标后全部通过。测试汇总一度误按数组读取对象结果，读取已完成结果后继续，未盲目重放动作。
- 本轮保留原收缩裁剪与阴影样式，修复的是定位边界。未认证 transform 祖先、真实手机软键盘/捏合缩放、Safari/Firefox；不做全站保证。私有记录在 `.local/edge-20261126/`。

## DockOrb 仓库工程化（2026-11-25）

- 固定 Prettier 3.9.10 + 锁文件，Node 24.19.0 本机 `npm run check` 66/66（原有62 + 4工程化）：格式、图标来源/许可哈希、离线生成一致性、构建、语法及精确预览路由均通过。
- 格式化后重新在 Ego 执行核心 DOM 51/51、反馈23/23；原生鼠标主动作计数1、expanded=false。没有改动行为合同；合成事件与原生输入仍分开。
- 新版可读源码的离线 ESM 47513 bytes / IIFE 47690 bytes，含完整许可；旧0.3.0章节的字节数属于压行前历史，不是当前产物。
- 工程化 Host 校验测试初次使用 fetch 发送自定义 Host 返回200，检查后改用原生 node:http 显式发出 Host，403通过；这是测试传输问题，不通过放宽服务白名单来修复。
- CI 已配置 Node22/24，远端尚未创建、未运行 CI，不把本机Node24测试称为矩阵认证。
- 私有记录在 `.local/engineering/`；正式预览为 `tools/preview.mjs`，无需提交私有服务或截图。
- 从本地首提交进行 `git clone --no-hardlinks`，在没有 node_modules 的克隆中执行 `npm ci --ignore-scripts`、`npm run check` 再次66/66；产物/图标/锁文件无差异、工作树干净。克隆中 `PORT=18733 npm run preview` 的页面、4核心模块、2宿主模块、2离线产物均HTTP200，验证完关闭测试服务。主预览18732保留。
- 名称核查：npm registry 对 `dock-orb` 返回404；认证GitHub API对预定 `antnesswcm/dock-orb` 返回404。说明当时未找到该包/目标仓库，不构成全网唯一或商标保证；远端未创建。


## 0.3.0 图标、反馈与离线构建（2026-11-25）

- `npm run check`：62/62（19 几何 + 15 交互 + 4 图标 + 15 反馈 + 9 构建），模块与 fixture 语法检查通过。
- 原有交互 [DOM fixture](<../tests/browser-fixture.mjs>) 在最终 0.3.0 源码重跑 51/51；新增 [反馈 fixture](<../tests/feedback-fixture.mjs>) 23/23。都是合成事件，不冒充原生触屏认证。
- 反馈覆盖 pending / 绿色 check / 自动恢复同一个自定义 logo 节点、aria-live/aria-busy、旧 token / 旧 Promise / 旧计时器、禁用/重新启用、同步动作不擅自报告成功、自动拒绝结果/onError、销毁与迟到调用、图标配置原子校验、减少动画样式。
- 选用 11 个 Lucide 1.80.0 图标，原始 SVG SHA-256 校验通过；没有运行时下载图标、SVG 字符串解析或参考扩展品牌复制。
- 独立 ESM 39969 bytes / IIFE 40146 bytes：确定性、DOM 不可用时安全导入、相同公共接口/几何、完整许可、无运行时 import/eval/网络调用均通过构建测试。
- Ego 中分别实际挂载两个离线产物，均显示绿色勾（比较实际 SVG path 与 createIcon('check')）、销毁移除节点。不是只看文件是否存在。
- 原生鼠标点击预览主动作：计数 1，异步示例显示 success / 绿色勾，expanded=false、位置未移动、aria-busy=false。为了观察，临时把反馈时长延长至 60000ms、hoverDelay 延长以隔离原因；随后恢复 1600ms / 500ms 并清除反馈。默认超时恢复由 DOM 和纯时钟测试覆盖。
- 截图调用 Page.captureScreenshot 超时并被浏览器停止一次未提交导航，未计截图验证、未盲目重放动作；后续状态检查可用，已有成功结果保留。离线产物的首次观察读取了不存在的 data-lucide 属性，返回 null；最终验证改为真实 SVG 几何比较，两种产物均通过。
- 私有脚本和结果在 `.local/feedback/`。React/Vue、油猴和 WebView 文档是接入合同与宿主示例，本次未安装新脚本、未运行真实框架工程或原生壳。严格 CSP / Trusted Types / iframe / top-layer 与不同浏览器仍需目标环境验证。


## 0.2.0 架构重构（2026-11-25）

- `npm run check`：34/34（19 几何 + 15 纯交互状态），公开模块与 fixture 语法检查通过。
- 当前 [浏览器 fixture](<../tests/browser-fixture.mjs>)：51/51，在 Ego 中加载最终模块执行。它是合成 PointerEvent，capture 被 mock；不能冒充原生输入。旧 43 项固定业务验证仅保留作历史。
- 新合同覆盖：focus 不展开；鼠标主动作与 hover 原因独立；触屏 expand/action/长按互斥；hover/pinned/panel 分别退出；零/一/多工具；任意宿主 panel 与 cleanup；小关闭默认 hide/宿主接管；异步位置读取与真正拖动保存；取消/隐藏/策略更新撤销手势；cleanup 重入、隐藏、销毁及宿主回调错误。
- 原生鼠标/键盘检查：主动作单独执行、焦点不展开、Enter 主动作、ArrowDown 展开、Escape 收起且不被焦点重开、hover 延迟、近球小关闭位置和宿主设置入口，共 8 个检查通过。主动作检查临时延长 hoverDelay 以隔离两种输入原因。
- 原生 CDP touch：默认 expand 只展开；action 短点只执行主动作；长按只展开；拖动不执行主动作且吸左。均记录到真实 pointerType=touch 和事件时戳。最终短点时长约 153ms，长按约 3067ms。该组 action/长按验证临时采用可配置 2000ms 阈值，随后恢复默认 500ms；默认 500ms 分支另由 DOM fixture 覆盖。
- 调试中 CDP 的 start/end 曾相隔约 1 秒，被默认 500ms 正确识别为长按，不是短点失败。`Input.synthesizeTapGesture` 在本环境超时，未计成功、未重放；无活跃 touch 时发送 cancel 被拒，未计测试。这些尝试均与最终成功证据分开。
- [宿主示例面板](<../demo/panels.mjs>) 独立检查 10/10：主题/缩小/隐藏/工具/尺寸通过 setOptions，控制面板通过宿主回调，替换面板和关闭确认分别使用 openPanel/closePanel/hide，没有读取组件私有状态。
- 最终重新加载预览，以原生鼠标再次验证主动作只计数一次且不展开；宿主设置入口可正常打开。随后以原生 Enter/ArrowDown/Escape 验证主动作、明确展开、退出且不重开；:focus-visible 为 true，solid 焦点环的 outlineOffset=-1.6px（本环境），确实位于裁切框内部。曾按源码 -2px 做精确相等断言而误报，改为验证负 offset 的实际语义，未修改实现来迎合环境像素值。当前结果与脚本保留在 `.local/architecture/`；预览只使用匿名示例数据，不接翻译或账户服务。

尚未全面认证真实手机、Safari/Firefox、overlay 滚动条、软键盘、捏合缩放或 top-layer 遮挡；不把本机结果推广为全平台保证。

## 0.1.0 历史实物对照结果

2026-11-24，本机 Ego Chromium，0.1.0 的实物对照重做。旧版 36×36 / 26px / 单齿轮的 29 项结果仅属历史，不代替新版验证。

## Node

`npm run check`：模块和 fixture 语法检查，19/19 纯几何/非浏览器导入测试。[geometry.test.mjs](<../tests/geometry.test.mjs>) 的 size 是方形几何基元，最终贴边壳额外扩展到 41×36。

## DOM 契约

[浏览器 fixture](<../tests/browser-fixture.mjs>)：43/43。包括读只一次、异步读取在普通按住时缓存、点击不保存、真实拖动才写一次、取消不撤销显式定位，以及新尺寸、圆载体、工具竖排/Tab状态、独立设置卡、浅深预览、缩小/隐藏恢复/辅助工具开关、尺寸与主题、裁切区域边界、销毁和存储失败。

这是合成 PointerEvent，capture 被 mock，不与下述原生测试混淆。

## 实物与原生操作

- 重新测量参考当前 1.35.4：41×36 壳、28px 粉圆；缩小当前 off，静置约 .7 透明度。悬浮球设置是350px白卡，不等于翻译控制面板。[参考校准](<reference-research.md>) 有具体来源。
- 新版实测外壳 width=41、height=36，内圆28；经典滚动条 innerWidth=2036、clientWidth=2021，shell.right≈2020.8，在内容边界内。
- 原生鼠标悬停展开两个竖排工具，可分别打开控制面板和球设置；原生鼠标拖到左侧后普通点击计数为1。普通按下保持形状另有合成契约覆盖。
- RTL、隐藏/恢复滚动条执行过；本机没有左侧经典滚动条，不能把这一操作当左滚动条原生认证。左侧几何由Node合成测试覆盖。
- 新版原生CDP touch在390×844记录到pointerdown/move/up，pointerType=touch；移动时dragging=true，松开side=right。新触摸结果来自本轮最终组件，不沿用旧版结果。
- 390px设置卡 rect=(0,332,350,345.3)，right=350、bottom≈677.3；scrollHeight=clientHeight=344，折叠高级区时没有无故内滚动条。人工查看本地最终手机预览（私有截图不随仓库分发，不提供失效仓库链接）。
- 默认浅色匹配当前参考；深色可选。预览不执行账户、翻译、服务或发布动作。

## 调试与限制

- 两次触摸尝试没有组件pointer事件，不能计成功；检查实际状态后使用实时tabs的targetId激活本任务tab，再录到真实touch事件。`page.targetId`不能直接当该Target命令的字符串参数。
- 跨工具轮重新设置CDP模拟，并等待最终几何；单纯innerWidth改变不保证rAF定位已完成。
- 未全面验证Safari/Firefox、真实手机、overlay厚度、捏合缩放、软键盘、iframe、transform祖先和top-layer遮挡。
- 缩小效果的裁切DOM/配置已检查；没有宣称所有平台或所有动画阶段都经过原生覆盖。
- 默认存储仅实例内存；预览localStorage仅本域、仅位置。所有设置并未自动跨域持久化。

## 重跑

执行 `npm run check`。浏览器fixture使用匿名空白页，把模块与fixture加载后调用 `runOrbTests(mountOrb)`；原生操作另测。预览 http://127.0.0.1:18732/ 已运行时不要重复启动同端口。私有截图与脚本在 `.local/browser/`，不是发布依赖。
