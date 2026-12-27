import { resolve, css } from "@afk/core";
export function generate(input: unknown) {
  const contract = resolve(input);
  return {
    "design-contract.json": JSON.stringify(contract, null, 2) + "\n",
    "tokens.css": css(contract.tokens),
    "AGENTS.md": `# 项目 UI 约定

使用 React、shadcn/ui 和 tokens.css。具体值见 design-contract.json。
开发前检索项目组件，优先复用已有的业务组件和基础控件。
字体使用 var(--afk-font)，正文、强调和标题字重分别使用 --afk-weight、--afk-medium 和 --afk-heading。
正文使用 var(--afk-body)，页面标题使用 var(--afk-title)，辅助文字使用 var(--afk-small)。
所有可见文字至少 ${contract.minSize}px。页面标题为 ${contract.pageTitle}px。
区块标题使用 --afk-section，圆角使用 --radius。主题模式为 ${contract.mode}，背景和文字使用 --background 和 --foreground。
主按钮配对使用 --primary 与 --primary-foreground。
控件和表格行使用 --afk-control 与 --afk-row 作为最小高度，允许换行撑高。
列表和筛选项的选中态使用浅色底、轻阴影或高光，禁止左侧色条和单侧描边。键盘焦点独立显示。
表格工具栏不重复显示标题或统计摘要。新增等常用操作靠左，搜索、筛选和更多操作靠右。
标题旁和表格底部不放装饰性时间戳、重复说明或操作教学。统计口径、阈值和缺失值含义放入 HelpTip。影响决策的业务数据、风险和错误直接显示。
提交前检查键盘操作、加载、空数据、错误状态和 1366×768 下的布局。
明确记录未能验证的项目。
`,
  };
}
