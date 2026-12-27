import { useState } from "react";
import { Filter } from "lucide-react";
import { DataTable, useDataTable } from "./data-table";
import { QueryBar, type Query } from "./query-bar";
import { DetailDrawer } from "./detail-drawer";
import { RecordFacts, StatusText } from "./records";
import { Button } from "./button";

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
const orders = rows.map(([name, state, amount, owner], i) => ({
  id: "PO-" + (24018 - i),
  name,
  state,
  amount,
  owner,
  date: "2026-12-" + (24 - i),
}));
const money = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2 });
const peak = Math.max(...orders.map((r) => r.amount));
function Summary({ matches }: { matches: typeof orders }) {
  const pending = matches.filter((r) => r.state === "待审核").length;
  const total = matches.reduce((sum, r) => sum + r.amount, 0);
  const daily = orders
    .slice()
    .reverse()
    .map((r) => ({ date: r.date, amount: matches.includes(r) ? r.amount : 0 }));
  return (
    <div className="metrics">
      <div>
        采购金额（元）<strong>{money(total)}</strong>
      </div>
      <figure aria-label="每日采购金额" className="trend">
        {daily.map(({ date, amount }) => (
          <div key={date} title={date + " · " + money(amount) + " 元"}>
            <span style={{ height: (amount / peak) * 100 + "%" }} />
            <span className="sr-only">
              {date} {money(amount)} 元
            </span>
          </div>
        ))}
      </figure>
      <div>
        已完成
        <strong>
          {matches.length - pending}
          <small> 笔</small>
        </strong>
      </div>
      <div>
        待审核
        <strong>
          {pending}
          <small> 笔</small>
        </strong>
      </div>
    </div>
  );
}
export function Orders({ limit = 6 }: { limit?: number }) {
  const [query, change] = useState<Query>({});
  const [selected, select] = useState<number | null>(null);
  const pending = query.state === "待审核";
  const matches = orders.filter(
    (r) =>
      (!query.state || r.state === query.state) &&
      (!query.owner || r.owner === query.owner) &&
      (!query.start || r.date >= query.start) &&
      (!query.end || r.date <= query.end) &&
      (!query.amount ||
        (query.amount === "一万元及以上"
          ? r.amount >= 10000
          : r.amount < 10000)) &&
      [r.id, r.name, r.owner].some((v) =>
        v.toLowerCase().includes(query.search?.trim().toLowerCase() ?? ""),
      ),
  );
  function open(id: string) {
    select(model.results.findIndex((r) => r.id === id));
  }
  const model = useDataTable({
    rows: matches,
    keyOf: (r) => r.id,
    pageSize: limit,
    columns: [
      {
        id: "id",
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
        label: "供应商",
        help: "该笔订单的供货企业，可在搜索框输入部分名称查找。",
        value: (r) => r.name,
      },
      {
        id: "owner",
        label: "采购员",
        help: "负责该笔订单的人员。可在筛选中按采购员查询。",
        value: (r) => r.owner,
      },
      {
        id: "date",
        label: "下单日期",
        help: "订单创建日期。筛选日期范围时包含起始日和截止日。",
        value: (r) => r.date,
      },
      {
        id: "state",
        label: "订单状态",
        help: "待审核表示仍需核对。点击“只看待审核”可集中查看这些订单。",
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
        label: "金额（元）",
        help: "单笔订单的人民币金额。点击列名可按金额排序。",
        value: (r) => r.amount,
        align: "right",
        cell: (r) => <b className="amount">{money(r.amount)}</b>,
      },
    ],
  });
  const current = selected === null ? null : model.results[selected];
  return (
    <article className="orders">
      <header>
        <h2>采购订单</h2>
        <span>
          {Object.values(query).some(Boolean) ? "筛选结果 · " : ""}2026.12.13 –
          12.24
        </span>
      </header>
      <Summary matches={matches} />
      <QueryBar
        title="订单明细"
        help="搜索订单号、供应商或采购员。上方金额和笔数随筛选条件更新，包含所有匹配页。"
        model={model}
        searchLabel="搜索订单"
        placeholder="订单号、供应商或采购员"
        viewKey="orders"
        query={query}
        onChange={change}
        fields={[
          {
            id: "owner",
            label: "采购员",
            options: [...new Set(orders.map((r) => r.owner))],
          },
          { id: "state", label: "订单状态", options: ["待审核", "已完成"] },
          {
            id: "amount",
            label: "订单金额",
            options: ["一万元以下", "一万元及以上"],
          },
          {
            id: "start",
            label: "起始日期",
            type: "date",
            maxField: "end",
          },
          {
            id: "end",
            label: "截止日期",
            type: "date",
            minField: "start",
          },
        ]}
        actions={
          <Button
            aria-pressed={pending}
            onClick={() => {
              change({ ...query, state: pending ? "" : "待审核" });
              model.first();
            }}
          >
            <Filter />
            {pending ? "取消待审核" : "只看待审核"}
          </Button>
        }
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
        >
          <div className="order-value">
            订单金额（元）<strong>{money(current.amount)}</strong>
          </div>
          <RecordFacts
            items={[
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
            ]}
          />
        </DetailDrawer>
      )}
    </article>
  );
}
