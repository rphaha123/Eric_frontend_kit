# Eric Frontend Kit 开发约定

- 先读 README.md 和 docs/architecture.md。docs/PRD.md 描述目标范围，核对当前阶段再实现。
- 修改预设、字号、配色和密度时先改 packages/core，同时补充覆盖值和异常输入测试。Studio 与 CLI 共用解析结果。
- 优先复用 packages/ui。调整上游组件时保留来源和许可。
- 文件写入放在 apps/cli。不得覆盖用户已有目录或业务文件。
- 提交前执行 pnpm check。生成逻辑变更时用 examples/erp.json 验证新目录输出和重复写入保护。界面改动单独说明浏览器验证情况。
