# DockOrb 维护约束

- 正式源码可读，使用固定 Prettier 和依赖锁；零运行时依赖不排斥唯一开发格式化器。`tools/` 必须足以在干净克隆运行构建/检查/预览，不能引用 `.local/`。提交离线 `dist/` 并验证与源码一致。
- 项目名称 DockOrb / dock-orb；保持 `GenericOrb` IIFE 全局和 `dist/generic-orb.*` 兼容路径。Git 仓库准备不等于授权远端创建、push、npm 发布或 Release。

- 这是独立通用组件，不修改旧站点汉化项目。交互 reducer、DOM 控制器、宿主业务三层职责明确；primaryAction/actions/panel render/close request 由宿主提供，onAction 仅兼容。不要把控制面板、外观设置、词库、账号、翻译或私有扩展路由写进通用内核。
- 保持原生 ES module、零运行时/框架依赖与小改动。用户已授权统一 Lucide：只随包带固定版本的选用图标，不依赖在线 CDN；维护 vendor 的来源/SHA-256 与完整 ISC、Feather MIT 声明。不为预览堆框架。
- 反馈层与交互展开、面板、位置独立；默认宿主显式报告，不擅自判断业务成功。可选自动反馈只遵守 Promise fulfilled/rejected 合同。token、计时器、旧 Promise 结果不得覆盖新状态；禁用/destroy 要取消计时器并恢复或清理图标/无障碍状态。
- 默认功能图标统一 Lucide，品牌/logo/text/renderIcon 仍由宿主决定。图标通过 createElementNS 的静态几何构建，禁止从远程 HTML 或任意 SVG 字符串注入。
- ESM 与离线 IIFE 都是正式构建面。修改源码后重建并验证确定性、公共 API、无运行时网络依赖；跨平台接入示例不是实际 React/Vue/油猴/WebView 测试证明。
- 外壳贴边形状与独立圆形内容载体分开；普通点击/阈值以内不能形变、保存位置或变成拖动。
- 展开必须记录 hover/pinned/panel 原因；focus 不等于更多，鼠标主动作不得因点击获得焦点而隐式展开。触屏策略显式 expand 或 action；expand 短点不执行主动作，action 短点主动作/长按更多，严禁默认同时执行两者。验证真实 touch 与外部关闭，不用合成鼠标代替。小关闭请求、收起更多、关闭面板、隐藏实例各自明确。
- 位置读一次、真拖动释放写一次，不实时联动旧窗口。处理异步初始读与交互竞态；取消不能撤销新的显式 setOptions 位置。
- 可见范围用 layout/visual viewport；验证经典滚动条、RTL、无滚动条与小视口。对 overlay、transform 祖先、iframe 等未测情况不要做全站保证。
- 所有事件、观察器、rAF 必须 destroy 清理；回归普通点击、真实拖动、触屏、设置交接以及重复 destroy。
- 正式实现/测试/文档在项目内；浏览器脚本、截图与服务记录放 .local/，废弃物移 .del/，worktree 放 .worktrees/。不删除，不动其它任务资产。
- 沉浸式翻译当前非开源：只参考通用交互，不复制源码、CSS/JS 大段、SVG/logo 或品牌视觉素材。保持原创 MIT。
- 文档区分只读研究、实际观测与测试模拟；声明版本和限制。Issue 若建立，只写具体需求/bug、复现与验收，任务变化及时更新；项目规范、目录说明、通用用户验收政策写文档，不塞 Issue。
- 不擅自安装其它扩展、修改账号/扩展配置、发布包、创建远程仓库或改旧 PR；需要用户明确授权。
