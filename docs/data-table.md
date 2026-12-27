# DataTable 与 QueryBar

采购订单和设备台账使用同一套列表组件。查询条件由页面持有，表格只接收匹配记录。这样可以用完整结果计算金额和状态分布，再排序、分页，避免把本页数据当成全量。

![按采购员查询](query-bar.png)

## 接入新页面

在 CLI 生成的项目中，将以下组件放到 src 目录。保留入口中的 Tailwind 和 tokens.css。工作区内可直接从 @afk/ui 导入相关组件与类型。

```tsx
import { useState } from "react"
import { columnFilters } from "./column-filters"
import { DataTable, useDataTable, type DataColumn } from "./data-table"
import { QueryBar, type Query } from "./query-bar"
import "./table.css"

type Supplier = { id: string; name: string; city: string; balance: number }

export function Suppliers({ records }: { records: Supplier[] }) {
  const [query, change] = useState<Query>({})
  const columns: DataColumn<Supplier>[] = [
    { id: "name", label: "供应商", value: r => r.name },
    { id: "city", label: "城市", filter: "select", value: r => r.city },
    { id: "balance", label: "余额（元）", align: "right",
      value: r => r.balance, cell: r => r.balance.toFixed(2) },
  ]
  const filters = columnFilters(columns, records)
  const rows = records.filter(r =>
    r.name.includes(query.search?.trim() ?? "") && filters.matches(r, query)
  )
  const model = useDataTable({ rows, columns, keyOf: r => r.id })
  return <>
    <QueryBar model={model} title="供应商" searchLabel="搜索供应商"
      fields={filters.fields}
      query={query} onChange={change} viewKey="suppliers" />
    <DataTable model={model} label="供应商" />
  </>
}
```

## 新增和组合筛选

传入 `onCreate` 后，工具栏显示使用项目主色的“新增”按钮。只读列表可省略。两个示例用 `CreatePage` 从右侧展开与详情共用的抽屉，保留背后的列表和筛选条件，保存后清除查询和排序，回到第一页。新增订单默认待审核，新增设备在收到采样前显示离线。示例记录只保留在页面内存中，接入业务时由调用方提交并刷新数据。

![设备新增抽屉](create-page.png)

### 新增表单

把同一份 `columns` 和原始数据 `source` 传给 `CreatePage`。通过 `useCreatePage` 提供的 `startCreate` 接入查询栏，表单取消或保存成功后调用 `closeCreate`，保留挂载的列表以恢复焦点。提交值按列 ID 组织成字符串字典，业务层负责数字转换、生成编号和写入。

- 默认根据列值和枚举配置生成文本、数值、日期或下拉控件。输入框直接铺满值单元格，不重复绘制边框。标签和值左右对齐，行高跟随项目表格密度。宽屏每行最多三项，窄屏自动换行。
- 用 `create: false` 排除编号、状态、采样指标等系统字段。空数据源可通过 `create.type` 或 `create.options` 指定控件。
- 在 `create` 中设置 `stage` 划分步骤，`section` 划分同一步的区域。未指定步骤且超过八项时，默认每八项分一步。底部显示当前阶段和进度。校验未通过时聚焦首个错误字段，在出错输入格正下方浮动显示原因，提示随字段滚动，不改变行高和后续分组的位置。回退保留输入。字段区独立纵向滚动。
- `required`、`maxLength`、`min`、`max` 和 `step` 控制输入校验。日期可通过 `minField` 引用另一字段作为下限。

### 组合筛选

用全部原始记录调用 `columnFilters`，避免选项随筛选结果缩减。数字自动生成上下限，YYYY-MM-DD 日期生成起止日期，其他值按文本包含匹配。区间包含两端，可只填一端。缺测值不匹配区间。多条件取交集，每行最多四组，超过六组时点“更多条件”展开。

- 对枚举列设置 `filter: "select"` 从原始值去重，或用 `filter: { options: [...] }` 提供固定选项。
- 空数据源可显式指定 `"number"`、`"text"` 或 `"date"`。不参与筛选的列设为 `false`。
- 范围默认使用列 ID 加 `.min` 和 `.max`。可用 `filter: { type: "date", keys: ["start", "end"] }` 与外部日期选择共享状态。

## 行为约定

| 入口 | 约定 |
|---|---|
| useDataTable | keyOf 必须为每行提供稳定唯一的键。pageSize 是自动模式的每页笔数，默认 10。表格外部改变查询时调用 model.first() |
| DataColumn | id 唯一。value 提供原始排序和导出值，cell 仅负责显示。数值直接比较，文字按中文和自然数字排序，未上报传 undefined。首列默认冻结且不能隐藏，其他必需列设置 locked |
| QueryBar | search 是保留的关键词字段。选项值为字符串，空值表示不限。日期使用 YYYY-MM-DD，可用 minField 和 maxField 关联上下界。actions 中的次要操作放入“更多”菜单 |
| DataTable | 点击表头循环升序、降序、原始顺序。滚动区域内可分别冻结表头、首列和末列。loading、error、empty 分别接收加载标志、错误内容和空结果内容。重试操作由调用方提供 |
| 移动端 | 内容宽度不超过 620px 时使用 compact 渲染器与排序选择器。没有提供 compact 时保留横向滚动。列设置控制桌面列和 CSV，手机摘要由页面独立定义 |
| 详情 | 使用 model.results 中的排序索引切换详情，不能用当前页的局部序号。使用 onOpen 时在首列提供键盘可操作的详情按钮 |
| 常用视图 | 每个 viewKey 在当前浏览器保存一个视图，再次保存将覆盖原视图。应用时清空自由搜索词并回到第一页。未传 viewKey 时隐藏保存入口 |
| CSV | 使用 UTF-8 和可见列的原始值，区分本页与全部匹配。文字中的双引号会转义，可能被识别为公式的前缀会加单引号。导出前由调用方保证字段和行的读取权限 |

## 适用范围

当前使用 TanStack Table v8 做客户端处理，适用于已完整加载的列表。只拿到服务端一页时，不能直接使用此处的“全部匹配”导出。远端分页、服务端聚合、跨页批量操作、虚拟滚动和团队共享视图仍需专门实现。涉及租户或用户隔离时，使用独立且不包含敏感信息的 viewKey，或关闭本地保存。

## 列表布局约定

- 桌面端将短标题和可点击的状态计数排在同一行。空间不足时优先让状态组整体换行，保留项目配置的字号。
- 地域等分组筛选按行对齐名称、比例条、数量和占比。紧凑模式下单行点击高度至少 32px，窄屏允许拆成两行。
- QueryBar 不重复显示表格标题或统计摘要。`title` 用于无障碍分组和 CSV 文件名。新增与 `primaryActions` 中的常用操作靠左，搜索、筛选和更多操作靠右。显示列、导出 CSV 和常用视图共用一个“更多操作”入口。未传入 viewKey 时隐藏常用视图。低频操作通过 `actions` 注入。
- 键盘打开“更多操作”后用 Tab 选择功能，Enter 进入对应面板，Esc 收起并返回触发按钮。

- 列表和筛选项的选中态使用浅色底、轻阴影或高光，禁止左侧色条和单侧描边。键盘焦点独立显示。
- 标题旁和表格底部不放装饰性时间戳、重复说明或操作教学。统计口径、阈值和缺失值含义放入 HelpTip。影响决策的业务数据、风险和错误直接显示。

## 圈问号说明

![设备台账 CPU 使用率说明](help-tip.png)

在 DataColumn 上填写 `help`，即可在列名旁显示说明。统计口径放到页面主标题旁，查询规则可通过 QueryBar 的 `help` 放到筛选按钮旁。省略时不占位。列名仍用于排序、列设置和 CSV 导出。其他区块可使用独立组件，样式来自 table.css。

```tsx
<h3 className="kit-with-help">
  地域分布
  <HelpTip label="地域分布" text="各城市占比按筛选后的全部地域计算。" />
</h3>
```

说明优先写清统计范围、判断阈值、缺失值含义或下一步操作。使用一到两句话，避免重复标题。必要的错误和风险提示保留在页面上。鼠标悬停、键盘聚焦或触屏点按均可查看，按 Esc 或点按外部收起。排序按钮与问号有独立的焦点和点击区域。

## 宽表与操作列

在 `useDataTable` 中传入 `rowActions` 渲染业务按钮。操作列默认冻结在右侧，预留两个短按钮的宽度，独立于数据列，不参与排序、隐藏和 CSV 导出。示例用 `RecordActions` 提供详情与复制编号。实际项目可按权限替换为其他按钮。手机摘要使用 `compact` 独立编排。

```tsx
const model = useDataTable({
  rows, columns, keyOf: row => row.id,
  initialFreeze: { header: true, left: true, right: true },
  rowActions: row => <RecordActions id={row.id} onOpen={() => open(row)} />,
})
```

列定义可通过 `minWidth` 设置最小像素宽度。宽度不足时在表格内横向滚动。默认冻结表头和第一列，未提供操作时末列默认随内容滚动。通过“更多操作 → 显示列”切换各冻结项，常用视图会保存选择。“恢复默认列”同时重置冻结设置。

## 侧栏筛选与表格宽度

设备台账标题左侧的按钮可收起或展开地域筛选。桌面侧栏内容宽度默认 170px，随大字号适当调整。收起后不预留空轨道，表格使用全部可用宽度。手机上筛选面板位于列表上方，收起后列表上移。展开状态与查询条件相互独立，收起后仍能从查询栏删除已选条件。

![收起地域筛选后的宽表](equipment-expanded.png)

## 采购趋势联动

每根柱统计一个自然日的匹配金额，按状态堆积。点柱形或日期筛选当天，再点同一天取消。拖过多个柱形选择包含首尾的日期范围，也可以先选一天，再按住 Shift 选择另一端。窄屏可沿日期行横滑浏览，或者在查询栏直接输入起止日期。

图表保留时间轴上下文，搜索、采购员、订单状态和金额条件会更新柱高。日期选区与查询栏双向同步，汇总、笔数、表格和导出使用全部条件。删除日期标签只清除时间限制。

![采购订单日期选区](order-range.png)
