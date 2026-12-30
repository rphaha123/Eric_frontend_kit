# Eric Frontend Kit

为中文中后台生成项目专用的 UI 设计变量和 AI 开发约定。先用 React 采购订单页试配风格，再把相同配置交给命令行。

[产品需求与验收标准](docs/PRD.md) · [初步架构与目录职责](docs/architecture.md) · [ERP 配置示例](examples/erp.json)

[界面设计与 15 个开源项目选型](docs/design-references.md)

在「项目配置 → 字体与字号」选择 Noto 黑体、Noto 宋体或系统字体，字重可选轻盈、常规和加重。默认使用轻盈的 Noto 宋体。切换字体时配置器保留自己的界面字体，右侧业务页面立即预览。系统字体的实际字重取决于设备。CLI 初始化时仅引入所选的 Noto 字库及 OFL 许可，选择系统字体不引入字库。

![Studio 桌面预览](docs/studio.png)

## MSS 安全运营

在「业务示例」选择「MSS 安全运营」，或打开 `?example=mss&view=app` 查看完整工作台。默认进入安全运营总台。以下链接参数可追加到完整工作台地址，用于独立查看核心页面。

| 页面 | 参数 | 主要任务 |
| --- | --- | --- |
| 安全运营总台 | `&scene=desk` | 按风险和时限认领、指派、交接 |
| 租户服务档案 | `&scene=profile&scope=TN-00004` | 核对授权、探针与近 30 分钟采集缺口 |
| 事件研判 | `&scene=cases&scope=TN-00004&ticket=INC-2408` | 核对证据、联系替补、分开验证采集和业务恢复 |
| 客户确认门户 | `&scene=portal&scope=TN-00004&ticket=INC-2408` | 报案、反馈恢复、验收或驳回 |

演练时在同一标签内用页面按钮切换角色。认领海州市第一医院的案件后发送处置建议，主联系人未接通时联系替补。切到客户视角反馈结果，再回服务端复验采集、提交验收。该院仅购买监测通报服务。可另用江南制造演练逐次授权。

租户运营保留在 `&scene=cloud`，聚合 10,000 户模拟租户的资源和服务风险，可由问题清单进入十个独立业务菜单。跨页选择最多十户。所有变更保存在 React 内存中，刷新重置。门户仅模拟客户可见范围，生产环境需要服务端身份校验、按户授权、数据裁剪及持久化。所有通报、采集复验和操作回执都是模拟结果。

[MSS 平台 PRD V2](docs/mss.md) · [V1 原型与验收记录](docs/mss-prototype.md) · [租户运营首页](docs/mss-cloud.png) · [十个业务界面](docs/mss.png)

## 运行 Studio

使用 Node.js 22.12 以上和 pnpm 10.32.1。在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端打印的本地地址。选择 ERP、MES 或 SaaS，调整品牌色、中性色、明暗模式、最小字号、正文字号、两级标题、圆角和密度。支持切换页面预览、设计变量和配置源码。桌面可直接切换主题和密度，撤销或重做配置更改。手机通过“配置”打开底部面板。可收起左栏或进入专注模式，使用 Esc 退出。订单明细支持搜索、筛选、金额排序和分页，汇总随筛选更新。点击“导出配置”保存 frontend-kit.json。可重新导入配置。无效输入会显示错误并保留最后有效的预览。切换预设或重置时，有自定义参数会弹出确认框。

在品牌色输入框粘贴六位 HEX，按 Enter 应用，按 Esc 取消。旁边显示主按钮纯色背景与文字的对比度。点击“对照预设”可临时预览原始设置，导出仍使用草稿。点击桌面订单号或展开手机订单后选择“查看详情”，可按当前排序和筛选连续核单。

![订单详情](docs/order-detail.png)

## 项目常驻 Taste

仓库包含 [Taste 2.6.0 官方精简版](https://github.com/Leonxlnx/taste-skill/releases/tag/v2.6.0)，入口为 [design-taste-frontend](.agents/skills/design-taste-frontend/SKILL.md)。支持项目技能的 Agent 可直接发现它，其他工具可依照 [AGENTS.md](AGENTS.md) 读取。无需全局安装。此依赖仅供 Kit 仓库开发使用。

安装依赖后执行 `pnpm taste:check`，使用本机 Chrome 检查 Studio 生产构建。查看 .taste-skill/look/ 下的截图与报告。此命令用于辅助审阅，不会自动批准视觉变更。交互行为另用 Playwright 验证。

## 生成独立 React 项目

在仓库根目录执行以下命令。目标目录必须尚不存在，建议放在工作区外。

```sh
pnpm afk init examples/erp.json ../procurement-demo
cd ../procurement-demo
pnpm install
pnpm build
pnpm dev
```

生成的应用自带采购订单示例、Button、设计变量和项目约定，可独立开发。首次安装会解析依赖版本，请提交生成的 pnpm-lock.yaml。主题使用 CSS light-dark()，请使用 Chrome 123 以上或支持该特性的现代浏览器。

## 仅生成项目资产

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

当前处于 M1a。两个命令都只写新目录。已有项目的增量更新、差异预览、完整组件库、向生成项目分发业务 Skill 和视觉回归仍在规划中。

## 验证改动

```sh
pnpm check
pnpm test:e2e
```

第一条命令执行 TypeScript 检查、Vitest 测试和 Studio 生产构建。第二条使用本机 Google Chrome 执行 Playwright 测试，需确保端口 4217 空闲。

## 企业组件设计

[DataTable 与 QueryBar 使用指南](docs/data-table.md) 包含供应商列表的最小接入示例。采购订单与设备台账都支持新增和按列组合查询，每行最多四项。打开“筛选”，将订单状态设为“待审核”即可核单。示例新增记录刷新后清除。两页均提供列设置、本地常用视图和 CSV 导出。

[四个界面的功能拆解、组件边界与验收路径](docs/component-design.md)。在页面预览工具栏的「业务示例」中切换业务页面及布局选型。独立应用默认打开采购订单，通过 `?example=equipment` 打开设备台账。

[五个管理示例与操作截图](docs/business-examples.md) 涵盖租户管理、策略下发、资产管理、告警处置和审计日志。将 `example` 参数分别设为 `tenants`、`policies`、`assets`、`alerts` 或 `audit` 即可直接打开。

### WAF 告警防护策略模板

在 Studio 的「业务示例」选择「策略模板」，或在独立应用打开 `?example=templates`。新建模板时可以选择观察模式、标准防护或严格防护。也可以复制已有模板，在副本中修改。

- **检测与处置**　按 Web 攻击、文件与协议、自动化威胁分组。逐项设置风险级别、灵敏度和动作。告警只记录事件，拦截还会阻止请求。
- **通知条件**　按来源 IP、站点或路径聚合达到指定风险级别的事件，设置统计周期、触发次数和静默时间。点击通知渠道可以调整接收方式并核对参与统计的检测项数量。
- **误报例外**　在对应检测项下填写精确路径、请求参数和原因，再应用到草稿。例外不影响其他检测项。

这是配置界面示例。保存只更新本次会话的模板版本与审计记录，刷新会重置。页面不检查实际流量，不下发配置，也不发送通知。

![WAF 告警通知与分组防护配置](docs/templates.png)

### 15 种布局选型

在业务示例选择「布局选型」，或直接打开 `?example=layouts`。点击缩略图试用，`?example=layouts&layout=10` 可直接进入仓储平面图。星标保存在当前浏览器。对比默认采用最先收藏的两项，左右可分别更换，在窄屏上下排列。「复制选择」输出编号和名称。

- 数据分析包括趋势监控、矩形树图、时段热力图、桑基流向、转化漏斗。
- 任务协作包括泳道看板、单据复核、多级目录。
- 资源调度包括甘特排期、仓储平面图、周日历、配额分配。
- 运维排查包括服务拓扑、发布流水线、双栏差异。

各布局使用独立示例数据。切换组件会重置临时操作，不会写入业务记录。

![布局总览](docs/layouts.png)

两轮复核记录见 [设计复核流程](docs/design-references.md)。
