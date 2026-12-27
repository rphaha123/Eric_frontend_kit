# Eric Frontend Kit

为中文中后台生成项目专用的 UI 设计变量和 AI 开发约定。先用 React 采购订单页试配风格，再把相同配置交给命令行。

[产品需求与验收标准](docs/PRD.md) · [初步架构与目录职责](docs/architecture.md) · [ERP 配置示例](examples/erp.json)

## 运行原型

使用 Node.js 22.12 以上和 pnpm 10.32.1。在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端打印的本地地址。选择 ERP、MES 或 SaaS，调整品牌色、最小字号、标题和密度。点击“只看待审核”验证列表筛选。点击“导出配置”保存 frontend-kit.json。切换预设会重置自定义参数。

## 生成项目资产

以下命令使用示例配置。也可以将 examples/erp.json 替换为刚下载的 JSON 路径。

```sh
pnpm afk generate examples/erp.json out
```

目标必须是新目录，父目录必须存在。再次执行时换一个新目录，再用 Git 比较两个版本。

| 文件 | 用途 |
|---|---|
| out/tokens.css | 在应用全局样式中引入，用 CSS 变量设置字号、主色、控件与表格尺寸 |
| out/design-contract.json | 读取完整预设结果和派生变量 |
| out/AGENTS.md | 将规则合并到目标项目，保留已有说明，并将契约和样式文件路径调整到实际位置 |

M0 仅输出上述三份文件。使用方需要将变量接入现有组件。当前预览只有一张示例订单表和一个改编的 shadcn Button。完整脚手架、组件分发、深色模式、项目 Skill、静态规则、浏览器验收和安全升级均在后续计划中。

## 验证改动

```sh
pnpm check
```

该命令依次执行 TypeScript 检查、Vitest 测试和 Studio 生产构建。当前没有浏览器端到端测试。
