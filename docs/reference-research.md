# 沉浸式翻译悬浮球：公开资料只读研究

研究日期：2026-11-24。对象：Immersive Translate，用户提供 Chrome 扩展 ID `bpoadfkcbjbfhfodiogcnhhhpibjhbnh`。目标是新建通用悬浮组件的行为参考，不继续汉化项目，不复制未授权实现。

## 来源与许可边界

- [官方仓库 README](https://github.com/immersive-translate/immersive-translate#关于这个仓库) 明确声明：沉浸式翻译并非开源软件；此仓库用于发布 Release 和收集 issue，不包含开发源代码；旧开源项目于 2023-01-17 归档。
- [README 原始文本](https://raw.githubusercontent.com/immersive-translate/immersive-translate/main/README.md) 已直接读取。GitHub `licenseInfo` 返回 null，目录树未列出根 LICENSE；**公开可下载不等于允许复制、修改、再分发**。
- 当前树包含浏览器编译发布产物和公开 userscript，不是完整开发源码工程。研究仅在内存中查看发布产物，不保存/复制实现至新项目。
- [公开 userscript](https://raw.githubusercontent.com/immersive-translate/immersive-translate/main/dist/userscript/immersive-translate.user.js) 的头部显示版本 `1.35.4`，下载与更新地址是 `https://download.immersivetranslate.com/immersive-translate.user.js`。所查头部未见 `@license`，不能据此推定授权。
- [旧项目](https://github.com/immersive-translate/old-immersive-translate) 的具体许可本轮未核实（gh 请求 EOF），且旧项目许可无论如何不能自动套到当前商用发布产物。
- main 是可变引用，未成功拿到 commit SHA（网络 EOF）；以下结论是当日读取结果，不等同安装在本机的版本。未核实公开 manifest 与用户提供扩展 ID 的映射。

## 已核实发布产物机制

证据统一来自 [content_main.js](https://raw.githubusercontent.com/immersive-translate/immersive-translate/main/dist/chrome/content_main.js) 内嵌 CSS 与编译函数，以及 [default_config.json](https://raw.githubusercontent.com/immersive-translate/immersive-translate/main/dist/chrome/default_config.json)。可通过下面列出的键/选择器定位，而不是把混淆符号当稳定 API。

### 外观、配色与动效

- `.imt-fb-container` 使用 fixed 定位，默认 top `335px`；left/right 类分别 `left:0` / `right:0`，纵向 flex；透明背景。
- `.imt-fb-btn` 高 `36px`，向页面内一侧圆角 `36px`，靠边侧 padding `3px`；阴影 `0 0 10px 0 rgba(0,0,0,0.08)`。不是简单独立圆球，而是贴边圆角快捷入口。
- 主图标 `20×20px`，左右 margin `10px`；大图标背景 `28×28px`，背景 `#ed6d8f`，圆角 `50%`，左右 margin `5px`。
- mini 模式左右分别平移 `-22px` / `22px`，active 回到 `0`；opacity 和 transform 使用 `250ms ease-out`。
- 主题 token：亮色主色 `#ea4c89`，hover `#ec5e95`，active `#e34a85`；暗色主色 `#e23c7c`，hover `#ea4c89`，active `#d5467d`。
- 按钮面色变量 `--float-ball-more-button-background-color: var(--c-ff)`；亮色 `--c-ff:#ffffff`，暗色 `--c-ff:#222222`；工具图标色 `#6c6f73`。上述品牌主色不意味着每个球的每个像素都使用它。
- 默认 `transparency:30`；计算是 transparency / 100，再用 `1 - ratio` 得到非活跃 opacity，因此默认可见不透明度 `0.7`；活跃时 `1`。
- [官方 changelog](https://immersivetranslate.com/en/docs/CHANGELOG) 搜索结果记载 `1.21.7 Release (2025-09-19)` 加入悬浮球夜间模式，与发布产物暗色 token 一致。

### 拖动、吸边与边界

- 编译函数 `w9e({startX:e,startY:t,endX:n,endY:r})` 用任一轴位移大于 `6px` 判断拖动。
- 拖动结束按容器中心与 `globalThis.innerWidth / 2` 比较，选择 left/right；最终样式明确写 `left="0px"` 或 `right="0px"`，另一侧 auto；持久化对象含 top 和 position，键为 `floatBallConfig`，同时更新规则 `fixedPosition`。
- 纵向约束函数的关键数学是 `Math.max(Math.min(e,t-n-10),10)`：尽量留上下 `10px`，t 是 innerHeight，n 是容器高度。容器比视口还高时不能保证双边同时满足，这并非完备的小视口策略。
- 同时监听 mousemove/mouseup 与 touchmove/touchend/touchcancel，结束清理对应事件；触摸起始 passive:false。移动/兼容布局长按 `500ms`。
- PC 活跃回收延迟常量 `160ms`；移动/兼容布局回收 `3000ms`。
- 默认配置有 `hoverSidePanelDelay:500`，小宿主视口阈值 maxWidth/maxHeight 都 `500`。配置另有版本条件覆盖 `pcFloatBall.add_v.[1.30.3]` 关闭 sidePanel/pinSidePanel，不能把基础字段当所有用户最终生效值。

### 避滚动条：不能夸大

已找到的吸边代码明确贴到 0，而不是按滚动条宽度设 inset。在所查悬浮球定位片段中，**没有核实到** `innerWidth - documentElement.clientWidth` 或 scrollbarWidth 的补偿逻辑。其他 clientWidth 出现于视口回退，其他 scrollbar CSS 主要是下拉列表/面板内部样式。

因此不能说沉浸式翻译已采用某种“避滚动条”算法，也不能据有限片段证明整个发布产物绝无相关机制。fixed 元素在特定浏览器布局视口下可能天然不占经典滚动条区域，这一解释本轮没有浏览器实测。overlay scrollbar、RTL 左滚动条、嵌套滚动容器、缩放、visual viewport 均未实测。

新通用组件若必须可靠避滚动条，应自行设计、验证安全边距和可用视口，不照抄 `right:0` 并宣称问题已解决。

### 设置入口

- 默认 `actionButtons` 有 favorite/settings/feedback 全 true；编译发布产物包含 `.imt-fb-setting-btn`，宽高 `28px`，margin-right `18px`，以及 settings 路由/关闭确认 UI。
- 用户通过悬浮入口打开面板、设置和更多选项的模式有公开资料支持；本轮未完整追踪设置齿轮到最终 options URL，不给出未经验证的内部路由。
- [官方 FAQ](https://immersivetranslate.com/zh-HK/docs/faq) 搜索片段说明移动端长按打开悬浮球面板、右下角更多选择全部区域。文档与具体版本可能有差异。
- 通用组件应把设置入口作为独立 callback/事件能力，不依赖沉浸式翻译私有路由或品牌素材。

## 只读阶段的研究限制与操作记录（历史）

已加载 github-cli skill，验证 gh 2.103.3 与 keyring 认证，使用公开仓库树、README、issue 和发布产物。gh 搜索中两次参数错误已纠正；旧仓库元数据与 SHA 请求遭 EOF，因此相应结论保留未证实状态。

未读取或修改本地浏览器 profile；未重试此前被 EPERM 拒绝的本机扩展 manifest；未访问 Ego；未改原汉化项目；未实现组件代码；未复制官方 SVG、logo 或完整 CSS/JS。

## 给新项目的结论

可以参考“窄贴边入口、悬停展开辅助操作、点击与拖动分离、左右吸边、位置持久化、主题与透明度配置、独立设置入口”这些通用交互思想。应原创代码和视觉资产；避免逐像素复刻品牌。避滚动条能力、键盘可访问性、触摸与 resize、小视口/RTL/overlay scrollbar 应成为新组件自己的明确验收项目，不能由本研究替代测试。

## 随后完成的 Ego 实测（父代理，2026-11-24）

- 用户授权安装后，通过正常扩展管理界面确认 ID `bpoadfkcbjbfhfodiogcnhhhpibjhbnh`、版本 `1.35.4`、启用状态；不以文件索引代替安装确认，没有读取或绕过被拒绝的 Chrome profile 路径。
- 匿名长页面中实看 Shadow DOM 与截图：独立 28px 粉色圆形载体，颜色 `#ED6D8F`；主入口静置 opacity 0.7。悬停需等待展开，不能用刚悬停时 opacity 0 的截图判断没有工具。
- 原生鼠标拖到右边后：`innerWidth=2036`、`documentElement.clientWidth=2021`、入口 right≈2020.8；本机 Windows Chromium 经典 15px 滚动条场景没有重叠。说明这一场景 fixed 定位自然在滚动条内侧，**不证明扩展有专用 scrollbar 补偿算法，也不证明 overlay/RTL/所有平台都保证**。
- 当前版本的正常设置界面提供主球动作选择、工具显示延迟 500ms、控制面板/反馈开关、side、透明度 30、缩小与网站隐藏规则。实际悬停工具后点控制面板，面板底部有“设置”；不是直接把公开产物中旧齿轮选择器视为当前入口。
- 没有点击翻译、登录、授权或更改参考扩展配置。研究只在本匿名预览页 CSS 隐藏参考 host，避免与原创组件双球；不涉及全局隐藏。

上述只是参考的行为证据。[原创组件自己的测试](<TESTING.md>) 独立记录。没有复制参考代码、完整样式、SVG 或 logo。

## 用户要求更忠实模仿后的实物校准

2026-11-24 19:15–19:25 再次对照实装版本，不把初版 36×36 / 26px / 单齿轮 / 黑表单当最终设计。

- 活跃主壳真实宽 **41px**、高 **36px**，内圆 **28×28px**，上/下各4px；右壳圆角 **36px 0 0 36px**，padding-right 3px，白底。左右尺寸不是一个独立36px正圆。
- 主壳动画为 opacity/transform **250ms ease-out**；扩展设置中的“缩小悬浮球”当前关闭。开启缩小时才用22px收起幅度，不能强行把参考默认当总是半遮。
- 球下方实际是两颗竖排的辅助入口，每颗约36px，顶部间距10px；不是主球左边一颗齿轮。观察到工具 opacity/filter 为 **280ms cubic-bezier(0.16,1,0.3,1)** 的展开效果。
- 翻译控制面板与**悬浮球设置**是不同UI。后者真实白卡宽 **350px**、高约 **345.3px**，圆角 **12px**，padding **16px 16px 20px**；顶栏标题和灰色关闭，浅/深两块预览居中，下方是开关行与分隔线。
- 悬浮球专用设置包括缩小、隐藏以及辅助入口显示开关。通用组件复现这个布局层次，不硬编码账号、广告或翻译服务。
- 新实现以这些实物尺寸/排列/动画为视觉目标；通过裁剪容器保持滚动条外侧可用边界，代码仍原创。品牌图标不作为通用组件资产。
