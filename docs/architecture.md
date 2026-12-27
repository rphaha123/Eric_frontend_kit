# 初步架构

当前使用 pnpm workspace。所有包均为私有源码包，由 Vite 和 tsx 直接加载 TypeScript。暂不发布 npm 包。产品路线见 [PRD](PRD.md)。

Studio 的顶部导航和配置面板独立于业务页面。预览容器由工作台控制宽度，Orders 根据容器尺寸响应。切换到代码视图时保留挂载的预览组件。CSS 视图调用 core 的 css 函数，配置视图序列化导出草稿。Lucide 用于两端的图标，Sonner 只在 Studio 主布局之外挂载。详见[设计与选型](design-references.md)。

## 目录与依赖方向

| 路径 | 当前职责 | 依赖边界 |
|---|---|---|
| apps/studio | React 预览、参数编辑、导出 JSON | 引用 core 和 ui，不读写本地项目 |
| apps/cli | 解析参数、读取 JSON、创建新目录 | 引用 generator，独占文件系统写入 |
| packages/core | Zod 校验、预设解析、前景色选择、CSS 序列化 | 纯函数，可在浏览器与 Node.js 共用 |
| packages/ui | 项目化 shadcn Button、订单页与样式 | 使用 CSS 变量，不识别预设名称 |
| packages/generator | 从配置构造文件名到字符串的映射 | 引用 core，不访问磁盘 |
| examples | 可执行的输入样例 | 作为新预设的回归样本 |
| docs | 需求、决策、验收口径 | 区分目标能力和现有实现 |

## 一份输入如何影响页面

Studio 把用户覆盖值保存在草稿中。resolve 先以严格模式校验，填入通用字号和预设默认值，再根据密度派生布局尺寸。主色按 sRGB 相对亮度选取对比度更高的黑色或白色前景。该计算只覆盖纯色主按钮，无法证明所有组件状态满足可访问性要求。

Studio 直接把 tokens 绑定到预览容器。Tailwind v4 通过 @theme inline 将主色映射到 Button。导出文件只保留输入值。CLI 调用相同的 resolve，生成器把结果写成契约、CSS 和 AI 规则。示例中的 minSize 为 14，ERP 预设默认值为 12，借此验证显式覆盖。

组件改编自 [shadcn/ui New York Button](https://ui.shadcn.com/r/styles/new-york-v4/button.json)，保留 [MIT 许可](../packages/ui/LICENSE.shadcn.md)。当前只保留默认和描边变体，使用 Radix Slot，默认尺寸读取项目变量。

## 独立应用

init 通过 apps/cli/src/project.ts 组合基础资产、Vite 配置、应用入口、组件源码与许可。它从工作区读取依赖声明，生成项目不引用工作区包。generate 保持只输出三份基础资产。两个命令均从源码仓库运行。

明暗主题依赖 color-scheme 和 light-dark()。Studio 只在预览区设置主题，独立应用在根节点设置主题。订单列表与按钮使用同一份源码和变量。首次安装生成的依赖锁文件由目标项目维护。

## 对照与核单

配置器保留一份可撤销的草稿。对照模式只替换预览区的解析结果，切换视图或修改参数时回到草稿。core 输出主按钮文字的对比度，计算范围限于纯色背景。

DetailDrawer 通过原生 dialog 进入顶层，继承订单页面的主题变量。上一笔和下一笔使用筛选排序后的完整结果集。关闭时回到原触发位置。CLI 复制抽屉源码和样式，不会把 Taste 工具打包进独立应用。

## 写入边界

CLI 在创建目录前完成配置校验和全部内容生成。创建目录时不启用递归，因此已有目录会直接失败。每个文件以排他方式创建。当前仅支持本地新目录导出，进程被强制终止时可能留下部分文件。没有增量同步、版本迁移或锁文件管理能力。

## 后续拆分条件

1. M1a 后续新增 manifest、diff 和所有权测试。目标项目通过 React、Tailwind 和 shadcn 源码运行，不依赖 workspace 路径。
2. M1b 从订单示例提取通用列表模板。增加业务组件和目录元数据。Studio 与导出项目使用相同模板和变量映射，避免两套实现。生成 Skill 与示例时校验每个 import 可解析。
3. M1c 增加 validator。静态检查读取契约，Playwright 逐个打开浮层检查 computed style。截图基线按预设、视口、主题和页面状态存储。验证器独立于生成器，不能自行更新基线。
4. 出现多个消费者和独立发布需求后再拆出 registry、presets 和迁移工具。优先维持现有模块边界，避免空包和循环依赖。
