# 贡献指南

DockOrb 是轻量原生组件：纯交互与反馈状态、DOM 控制器、宿主演示分开。不要把翻译、账号、网站词库或固定设置面板塞进内核。

## 开发

需要 Node.js 22 或更新版本及 npm。

```sh
npm ci
npm run check
npm run preview
```

预览默认仅监听 `127.0.0.1:18732`，端口可由 `PORT` 指定。已有服务不要重复启动。`npm run format` 整理正式源码；`npm run build` 重建提交到仓库的离线产物。CI 检查 Node 22/24 和产物是否与源码一致。

浏览器 fixture 是可运行测试模块，不会被 Node 测试或 CI 自动执行。涉及 DOM、触屏、拖动和面板生命周期的变动应在目标浏览器运行 `runOrbTests(mountOrb)` / `runFeedbackTests(mountOrb)`，并记录原生输入与合成事件证据的区别。

## 图标

`npm run icons:check` 离线校验固定 SVG/许可哈希及生成源码；`npm run icons:write` 从已入库的图标重建。升级需明确选择图标、版本、来源、许可和 SHA-256，一并审查 `vendor/lucide`、生成源码及完整第三方声明。不要加入运行时 CDN。

## 提交与评审

- 小范围提交，解释需求、行为变化、测试和限制。
- 保持实例 API、`GenericOrb` IIFE 全局名和现有离线文件路径兼容；破坏性变动须先设计迁移。
- Issue 只写具体需求或 bug、复现与验收；通用项目规则留在文档。
- `.local/` 是私有脚本/截图/记录，`.del/` 存废弃资产，`.worktrees/` 存工作树；三者不提交。不得把密钥、浏览器配置或用户数据加入仓库。
- 发布 npm、创建远端、合并和打 release 是独立操作，不因测试通过自动执行。
