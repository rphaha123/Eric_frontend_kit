# Studio 界面设计与开源项目选型

M1a 以中文采购员核单和项目负责人调整风格为例。工作台负责调参和检查输出，业务页面负责阅读数据。切换业务主题时工作台保持原有配色，让用户看清参数影响的范围。

![1440 × 900 工作台](studio.png)

## 交互和视觉约定

- 顶部导航切换页面预览、生成的 CSS 和输入 JSON。两个代码视图分别回答“项目实际用了什么值”和“哪些值由我覆盖”。切换时保留搜索、排序和页码。
- 左侧按预设、色彩、字体和布局分组。常用参数直接可见。工具栏支持收起配置和专注模式。自适应、768px、390px 调整内容容器宽度，不模拟完整设备或触控行为。
- 工作台用细分隔线区分层次。订单页只保留一处汇总区。柱形图显示 12 天的每日采购金额。搜索、状态筛选同步更新汇总与明细，汇总跨越所有匹配页，排序和翻页不改变总额。
- 金额右对齐、两位小数、等宽数字。状态同时使用文字和颜色。内容宽度不超过 620px 时改用两行订单摘要，展开可查看采购员和日期。预览中的短暂操作反馈不能替代可定位的校验错误。
- 后续页面评审先用键盘查找订单，再把最小字号调至 14px，检查弹层和表格。最后切换深色和宽松密度。截图只记录视觉效果，功能以交互测试为准。

## Taste 工作台复查

应用 [Worktop 指南](https://github.com/Leonxlnx/taste-skill/tree/main/skills/taste-skill/subskills/workspace)。保留原有品牌，Studio 使用 Public Sans 搭配 Noto Sans SC，许可见 [OFL](../apps/studio/public/type/OFL.txt)。生成项目沿用自己的字体设置。Noto 字体的授权见 [黑体](../apps/studio/public/type/OFL-noto-sans-sc.txt) 和 [宋体](../apps/studio/public/type/OFL-noto-serif-sc.txt)。

桌面将主题和密度改为直接选择，配置历史保留当前会话最近 50 个状态。紧凑模式下，1366 × 768 每页 6 笔，1440 × 900 每页 10 笔。手机先显示订单，配置放在底部弹层。复测时用 390px 宽度打开设置并按 Escape，焦点应回到配置按钮。

核对汇总时搜索“江南”，应显示 2 笔合计 25,360.00 元。再打开“筛选”，将订单状态设为“待审核”，应剩 1 笔 12,480.00 元。无匹配时金额应为 0.00。

## Impeccable 两轮复核

仓库随附 [Impeccable 4.13.21](https://github.com/pbakaus/impeccable/tree/6e7765487e0753ba4ac7fd9cd8af6b6086e7d78a/.agents/skills/impeccable)，保留上游 LICENSE 和 NOTICE.md。项目内的技能仅供开发使用，首次运行启动器会按平台下载并校验对应引擎。Studio 和共享组件分别以 apps/studio 与 packages/ui 为工作目录，使用仓库根目录下的启动器。读取 [技能说明](../.agents/skills/impeccable/SKILL.md) 和 [polish](../.agents/skills/impeccable/reference/polish.md)，遵循现有产品设计。

1. **核对操作路径**。根据本次变更选取真实任务，记录阻塞点。宽表需用键盘逐列操作，在横向滚动后打开详情并返回，核对焦点、所选记录和操作列。修复后复现原路径，必要时补浏览器测试。
2. **复查视觉细节**。重新打开修复后的页面，用 shot 和 measure align 检查目标区块。核对字段与数值对齐、层级、留白、明暗主题和窄屏。图形编码的业务差异不应为了对齐而消除。修复后再检查前一轮交互。
3. **交付**。按技能说明执行检测，运行 pnpm check、pnpm taste:check、pnpm test:e2e。记录每轮结论和仍需核对的限制，再向用户展示最终结果。未实际完成的检查明确标注。

## 自动检测

项目的 Codex 钩子在 Edit、Write 和 apply_patch 后运行 Impeccable 检测，Stop 阶段复查已编辑文件。用 `.agents/skills/impeccable/scripts/impeccable hooks status` 查看接线状态。首次加载按客户端要求在 /hooks 中确认项目钩子。检测结果提供提示，仍需完成两轮人工复核。通过脚本批量编辑或尚未加载钩子时，手动运行 `.agents/skills/impeccable/scripts/impeccable detect --json --changed`。

## 15 个项目的采用范围

仓库固定使用 Taste 2.6.0 官方精简包 design-taste-frontend-2.6.0.zip，保留上游许可。下载归档的 SHA-256 为 `9b7262eb51a2d6c08e924ccf037743f3dc72870dd9405ddf4d73c56a29e67c02`。升级时核对官方发布摘要，替换完整目录后运行 pnpm taste:check 和 pnpm test:e2e。未来复制源码、规则或图形前需单独核对其许可。

| 项目 | 本轮决策 | 在 Kit 中的用途或引入条件 |
|---|---|---|
| [Playwright](https://github.com/microsoft/playwright) | 扩展已有测试 | 实测导航不重叠、表格局部滚动、切换视图不丢状态。后续固定字体和浏览器版本再建立截图基线 |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | 项目常驻 | 从核单任务和真实长度的中文供应商名称开始排版，检查紧凑密度能否容纳金额和状态 |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | 保留已有源码 | Button 复用项目变量。下一个适合接入的是表单控件，先检查浮层和辅助文本的最小字号 |
| [Motion](https://github.com/motiondivision/motion) | 暂缓 | 抽屉存在可中断的进退场或拖动需求时再评估。表格翻页和输入筛选直接更新 |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 借鉴 | 把行业和使用频率作为预设选择依据，候选方案经人工确认后写入 core，避免不同页面单独生成风格 |
| [Sonner](https://github.com/emilkowalski/sonner) | 新增，仅 Studio | 导入和复制反馈。导入校验错误留在工作区，独立项目无需安装此依赖 |
| [Penpot](https://github.com/penpot/penpot) | 暂缓 | 设计师开始维护共享变量后，再定义令牌映射与单向导出，避免两份配置相互覆盖 |
| [Impeccable](https://github.com/pbakaus/impeccable) | 项目常驻 | 评审先检查能否完成任务、对比度和溢出，再检查字重、对齐与间距 |
| [Lucide](https://github.com/lucide-icons/lucide) | 新增，Studio 和独立项目 | 按名称导入图标。纯图标按钮提供名称和选中状态，危险操作保留文字 |
| [Storybook](https://github.com/storybookjs/storybook) | M1b 优先评估 | 将表单、状态标签、弹层拆成可隔离组件后建立故事，复用同一组主题和密度输入 |
| [Emil Kowalski Skills](https://github.com/emilkowalski/skills) | 借鉴 | 按操作频率评审动效。检查连续点击和系统减少动态效果偏好，避免反复播放入场动画 |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | 保留已有 v4 | 业务组件用 CSS 变量接入主题。容器查询根据预览内部宽度调整汇总区 |
| [Magic UI](https://github.com/magicuidesign/magicui) | 暂缓 | 可在未来产品介绍页单独评估。高频业务表格不引入循环装饰和数字滚动 |
| [Radix Primitives](https://github.com/radix-ui/primitives) | 保留已有 Slot | 在做抽屉和确认框时优先评估 Dialog 和 AlertDialog，测试焦点恢复、Escape 和键盘顺序 |
| [Floating UI](https://github.com/floating-ui/floating-ui) | 暂缓 | 只有已有弹层无法处理固定列、滚动容器和碰撞时才直接接入，避免重复定位 |

## 下一次验收

为查询表单和抽屉准备长中文标签、失败提示、加载和空结果样例。抽屉打开后切换模式，检查挂载到 body 的菜单是否仍能继承项目主题。用同一组用例分别验证 Studio 和独立项目。

## 布局选型复核 · Operate

1. 在 Chrome 试用全部 15 种布局，核对收藏、并排切换和返回焦点。热力图和库位图原先逐格占用 Tab 焦点，改为单个 Tab 入口和方向键导航。增大热力图触屏单元格，窄屏在图内滚动。键盘与 320px 触屏流程复测通过。
2. 复查明暗主题、手机和桌面缩略图。统一周历的整点线和预约块高度，按份额修正矩形树图面积，热力图在窄屏定位到当前时段并固定星期标签。回归全部布局和独立项目生成。实测使用 Chrome 和触屏模拟，未覆盖真机浏览器。
