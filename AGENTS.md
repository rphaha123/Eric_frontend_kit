# Eric Frontend Kit 开发约定

- 先读 README.md 和 docs/architecture.md。docs/PRD.md 描述目标范围，核对当前阶段再实现。
- 修改预设、字号、配色和密度时先改 packages/core，同时补充覆盖值和异常输入测试。Studio 与 CLI 共用解析结果。
- 优先复用 packages/ui。调整上游组件时保留来源和许可。
- 文件写入放在 apps/cli。不得覆盖用户已有目录或业务文件。
- 提交前执行 pnpm check。生成逻辑变更时用 examples/erp.json 验证新目录输出和重复写入保护。界面改动单独说明浏览器验证情况。

## 常驻设计技能

- 设计、修改或评审 Studio 和业务组件时，优先使用项目内的 [Taste](.agents/skills/design-taste-frontend/SKILL.md)。工作台参照 workspace 指南，数据核对参照 operations 指南。保留中文、现有技术栈和项目设计契约。
- 列表和筛选项的选中态使用浅色底、轻阴影或高光，禁止左侧色条和单侧描边。键盘焦点独立显示。
- 标题旁和表格底部不放装饰性时间戳、重复说明或操作教学。统计口径、阈值和缺失值含义放入 HelpTip。影响决策的业务数据、风险和错误直接显示。
- 界面修改后运行 `pnpm taste:check`，查看 .taste-skill/look/ 下的桌面与手机截图。再运行 `pnpm test:e2e`，验证关键操作、键盘焦点和错误恢复。记录尚未覆盖的情况。
