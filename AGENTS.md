# Eric Frontend Kit 开发约定

- 先读 README.md 和 docs/architecture.md。docs/PRD.md 描述目标范围，核对当前阶段再实现。
- 修改预设、字号、配色和密度时先改 packages/core，同时补充覆盖值和异常输入测试。Studio 与 CLI 共用解析结果。
- 优先复用 packages/ui。调整上游组件时保留来源和许可。
- 文件写入放在 apps/cli。不得覆盖用户已有目录或业务文件。
- 提交前执行 pnpm check。生成逻辑变更时用 examples/erp.json 验证新目录输出和重复写入保护。界面改动单独说明浏览器验证情况。

## 常驻设计技能

- 设计、修改或评审 Studio 和业务组件时，优先使用项目内的 [Taste](.agents/skills/design-taste-frontend/SKILL.md)。工作台参照 workspace 指南，数据核对参照 operations 指南。保留中文、现有技术栈和项目设计契约。
- Taste 初稿完成后，在向用户展示设计前，必须使用项目内的 [Impeccable](.agents/skills/impeccable/SKILL.md) 按 Operate 模式执行两轮独立的 polish。以本项目组件、设计契约和用户明确偏好为准。过程可汇报进度，不提前展示初稿。
- 第一轮在实际界面走完核心任务，检查信息密度、冻结与滚动、键盘焦点、触屏、异常恢复。修复后复测，再开始第二轮。
- 第二轮基于更新后的渲染复查层级、对齐、色彩、对比度、长文本和响应式布局。修正后核对桌面和手机截图，回归第一轮任务。每轮记录发现、处理和验证，不为凑次数改动已符合要求的设计。工具扫描不能代替两轮评审。详见[设计复核流程](docs/design-references.md)。
- 列表和筛选项的选中态使用浅色底、轻阴影或高光，禁止左侧色条和单侧描边。键盘焦点独立显示。
- 标题旁和表格底部不放装饰性时间戳、重复说明或操作教学。统计口径、阈值和缺失值含义放入 HelpTip。影响决策的业务数据、风险和错误直接显示。
- 界面修改后运行 `pnpm taste:check`，查看 .taste-skill/look/ 下的桌面与手机截图。再运行 `pnpm test:e2e`，验证关键操作、键盘焦点和错误恢复。记录尚未覆盖的情况。
