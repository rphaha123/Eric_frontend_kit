import { useRef, useState } from "react";

import { columnFilters } from "./column-filters";
import { CreatePage, useCreatePage } from "./create-page";
import {
  type DataColumn,
  DataTable,
  RecordActions,
  useDataTable,
} from "./data-table";
import { QueryBar, type Query } from "./query-bar";
import { DetailDrawer } from "./detail-drawer";
import { StatusText } from "./records";
import { HelpTip, TooltipButton } from "./help-tip";

const rows = [
  ["江南精密制造", "待审核", 12480, "陈明远"],
  ["宁波恒源包装", "已完成", 6320, "林悦"],
  ["苏州新程电子", "已完成", 28100, "沈亦航"],
  ["安达物流", "待审核", 3600, "陈明远"],
  ["上海海成机电", "已完成", 17800, "林悦"],
  ["昆山中瑞金属", "待审核", 8240, "沈亦航"],
  ["嘉兴华信科技", "已完成", 15720, "陈明远"],
  ["无锡东林五金", "已完成", 24900, "林悦"],
  ["湖州成峰纸业", "已完成", 9780, "沈亦航"],
  ["宁波恒源包装", "已完成", 6600, "陈明远"],
  ["杭州启程电子", "已完成", 18900, "林悦"],
  ["江南精密制造", "已完成", 12880, "沈亦航"],
] as const;
type Order = {
  id: string;
  name: string;
  state: "待审核" | "已完成";
  amount: number;
  owner: string;
  date: string;
};
const initialOrders: Order[] = rows.map(([name, state, amount, owner], i) => ({
  id: "PO-" + (24018 - i),
  name,
  state,
  amount,
  owner,
  date: "2026-12-" + (24 - i),
}));
const money = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2 });
function inRange(date: string, start?: string, end?: string) {
  return (!start || date >= start) && (!end || date <= end);
}
function Summary({
  dates,
  matches,
  series,
  query,
  selectDates,
}: {
  dates: string[];
  matches: Order[];
  series: Order[];
  query: Query;
  selectDates: (start: string, end: string) => void;
}) {
  const [drag, setDrag] = useState<{ anchor: number; target: number } | null>(
    null,
  );
  const skipClick = useRef(false);
  const start = drag ? dates[Math.min(drag.anchor, drag.target)] : query.start;
  const end = drag ? dates[Math.max(drag.anchor, drag.target)] : query.end;
  function choose(first: string, last: string) {
    const same = query.start === first && query.end === last;
    selectDates(same ? "" : first, same ? "" : last);
  }
  const pending = matches.filter((r) => r.state === "待审核").length;
  const total = matches.reduce((sum, r) => sum + r.amount, 0);
  const bars = dates.map((date) => {
    let done = 0,
      waiting = 0;
    for (const order of series) {
      if (order.date !== date) continue;
      if (order.state === "已完成") done += order.amount;
      else waiting += order.amount;
    }
    const label = date.slice(5).replace("-", "/");
    return { date, label, done, waiting, amount: done + waiting };
  });
  const peak = Math.max(1, ...bars.map((bar) => bar.amount));
  return (
    <div className="metrics">
      <div className="order-total">
        <h2>
          采购订单
          <HelpTip
            label="采购订单"
            text="点击柱形筛选当天，拖选连续日期，再点同一天可取消单日筛选。柱高保留各日金额，汇总和明细按选区更新。"
          />
        </h2>
        采购金额（元）<strong>{money(total)}</strong>
      </div>
      <figure
        aria-label="每日采购金额（元）"
        className="trend"
        onKeyDown={(event) => {
          if (event.key === "Escape" && drag) {
            skipClick.current = true;
            setDrag(null);
          }
        }}
      >
        {bars.map(({ date, label, done, waiting, amount }, index) => (
          <TooltipButton
            key={date}
            aria-pressed={Boolean(start || end) && inRange(date, start, end)}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              skipClick.current = false;
              const button = event.currentTarget;
              button.setPointerCapture(event.pointerId);
              setDrag({ anchor: index, target: index });
            }}
            onPointerMove={(event) => {
              if (
                !drag ||
                !event.currentTarget.hasPointerCapture(event.pointerId)
              )
                return;
              const box = event.currentTarget.getBoundingClientRect();
              const target = Math.max(
                0,
                Math.min(
                  dates.length - 1,
                  index + Math.floor((event.clientX - box.left) / box.width),
                ),
              );
              if (target !== drag.target) setDrag({ ...drag, target });
            }}
            onPointerUp={(event) => {
              if (!drag || !event.isPrimary) return;
              if (drag.target !== drag.anchor) {
                skipClick.current = true;
                choose(start, end);
              }
              setDrag(null);
            }}
            onLostPointerCapture={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
            onClick={(event) => {
              if (skipClick.current && event.detail !== 0) return;
              if (event.shiftKey && query.start) {
                const [from, to] = [query.start, date].sort();
                choose(from, to);
              } else choose(date, date);
            }}
            className="trend-period"
            label={label + " 合计 " + money(amount) + " 元"}
            text={`已完成 ${money(done)} 元，待审核 ${money(waiting)} 元`}
          >
            <span className="trend-plot">
              <span className="trend-sum">
                {amount.toLocaleString("en-US")}
              </span>
              <span
                className="trend-stack"
                style={{ height: (amount / peak) * 100 + "%" }}
              >
                {waiting > 0 && (
                  <span className="trend-wait" style={{ flex: waiting }} />
                )}
                {done > 0 && (
                  <span className="trend-done" style={{ flex: done }} />
                )}
              </span>
            </span>
            <span className="trend-date">{label}</span>
          </TooltipButton>
        ))}
      </figure>
      <div className="order-counts">
        <div>
          <i className="trend-done" />
          已完成<strong>{matches.length - pending}</strong>笔
        </div>
        <div>
          <i className="trend-wait" />
          待审核<strong>{pending}</strong>笔
        </div>
      </div>
    </div>
  );
}
export function Orders({ limit = 6 }: { limit?: number }) {
  const [query, change] = useState<Query>({});
  const [selected, select] = useState<number | null>(null);
  const { creating, startCreate, closeCreate } = useCreatePage();
  const [orders, setOrders] = useState(initialOrders);
  const columns: DataColumn<Order>[] = [
    {
      id: "id",
      create: false,
      label: "订单编号",
      help: "每笔订单的唯一编号。点击编号查看订单详情。",
      locked: true,
      value: (r) => r.id,
      cell: (r) => (
        <button
          type="button"
          className="order-link"
          aria-haspopup="dialog"
          onClick={() => open(r.id)}
        >
          {r.id}
        </button>
      ),
    },
    {
      id: "name",
      create: { required: true, placeholder: "供应商全称", maxLength: 64 },
      label: "供应商",
      help: "该笔订单的供货企业，可在搜索框输入部分名称查找。",
      value: (r) => r.name,
    },
    {
      id: "owner",
      create: {
        required: true,
        type: "text",
        maxLength: 32,
      },
      filter: "select",
      label: "采购员",
      help: "负责该笔订单的人员。可在筛选中按采购员查询。",
      value: (r) => r.owner,
    },
    {
      id: "date",
      create: {
        required: true,
        max: "9999-12-31",
        defaultValue: new Date().toLocaleDateString("sv-SE"),
      },
      filter: { type: "date", keys: ["start", "end"] },
      label: "下单日期",
      help: "订单创建日期。筛选日期范围时包含起始日和截止日。",
      value: (r) => r.date,
    },
    {
      id: "state",
      create: false,
      filter: "select",
      label: "订单状态",
      help: "待审核表示仍需核对。可在筛选中选择待审核。",
      value: (r) => r.state,
      sortable: false,
      cell: (r) => (
        <StatusText
          label={r.state}
          tone={r.state === "待审核" ? "warning" : "ok"}
        />
      ),
    },
    {
      id: "amount",
      create: {
        required: true,
        placeholder: "0.00",
        step: 0.01,
        min: 0.01,
        max: 999999999.99,
      },
      label: "金额（元）",
      help: "单笔订单的人民币金额。点击列名可按金额排序。",
      value: (r) => r.amount,
      align: "right",
      cell: (r) => <b className="amount">{money(r.amount)}</b>,
    },
  ];
  const filters = columnFilters(columns, orders);
  // Keep the review queue within reach even on small screens.
  filters.fields.sort(
    (a, b) => Number(b.id === "state") - Number(a.id === "state"),
  );
  const withoutDates = { ...query, start: "", end: "" };
  const series = orders.filter(
    (r) =>
      filters.matches(r, withoutDates) &&
      [r.id, r.name, r.owner].some((v) =>
        v.toLowerCase().includes(query.search?.trim().toLowerCase() ?? ""),
      ),
  );
  const matches = series.filter((r) => inRange(r.date, query.start, query.end));
  function open(id: string) {
    select(model.results.findIndex((r) => r.id === id));
  }
  const model = useDataTable({
    rows: matches,
    keyOf: (r) => r.id,
    rowActions: (r) => <RecordActions id={r.id} onOpen={() => open(r.id)} />,
    pageSize: limit,
    columns,
  });
  const current = selected === null ? null : model.results[selected];
  return (
    <article className="orders">
      {creating && (
        <CreatePage
          title="新增采购订单"
          help="保存后自动生成订单编号，初始状态为待审核。金额以人民币元为单位，最多保留两位小数。"
          columns={columns}
          source={orders}
          onCancel={closeCreate}
          onSave={(data) => {
            setOrders([
              {
                id: "PO-" + (24007 + orders.length),
                name: data.name,
                owner: data.owner,
                amount: Number(data.amount),
                date: data.date,
                state: "待审核",
              },
              ...orders,
            ]);
            change({});
            model.table.setSorting([]);
            model.first();
            closeCreate();
          }}
        />
      )}
      <div className="list-content">
        <Summary
          dates={[...new Set(orders.map((r) => r.date))].sort()}
          matches={matches}
          series={series}
          query={query}
          selectDates={(start, end) => {
            model.first();
            change({ ...query, start, end });
          }}
        />
        <QueryBar
          title="订单明细"
          model={model}
          searchLabel="搜索订单"
          placeholder="订单号、供应商或采购员"
          viewKey="orders"
          query={query}
          onChange={change}
          fields={filters.fields}
          onCreate={startCreate}
        />
        <DataTable
          label="订单明细"
          model={model}
          empty={
            <>
              没有匹配的订单
              <button
                onClick={() => {
                  change({});
                  model.first();
                }}
              >
                清空筛选
              </button>
            </>
          }
          compact={({ id, name, amount, state, owner, date }) => (
            <div className="order-list">
              <details>
                <summary>
                  <b>{name}</b>
                  <b>{money(amount)}</b>
                  <span>{id}</span>
                  <span data-pending={state === "待审核"}>{state}</span>
                </summary>
                <p>
                  采购员 {owner} · 下单日期 {date}{" "}
                  <button className="order-link" onClick={() => open(id)}>
                    查看详情
                  </button>
                </p>
              </details>
            </div>
          )}
        />
        {current && selected !== null && (
          <DetailDrawer
            title="订单详情"
            index={selected}
            count={matches.length}
            onMove={select}
            onDismiss={() => select(null)}
            facts={[
              { label: "订单编号", value: current.id },
              { label: "供应商", value: current.name },
              {
                label: "订单状态",
                value: (
                  <StatusText
                    tone={current.state === "待审核" ? "warning" : "ok"}
                    label={current.state}
                  />
                ),
              },
              { label: "采购员", value: current.owner },
              { label: "下单日期", value: current.date },
              {
                label: "订单金额（元）",
                value: <strong>{money(current.amount)}</strong>,
              },
            ]}
          />
        )}
      </div>
    </article>
  );
}
