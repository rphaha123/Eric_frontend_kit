import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  PackageOpen,
} from "lucide-react";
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
  const [pending, filter] = useState(false);
  const [query, search] = useState("");
  const [offset, setOffset] = useState(0);
  const page = Math.floor(offset / limit);
  const go = (n: number) => setOffset(n * limit);
  const [selected, select] = useState<number | null>(null);
  const [sort, order] = useState(0);
  const matches = orders.filter(
    (r) =>
      (!pending || r.state === "待审核") &&
      [r.id, r.name, r.owner].some((s) =>
        s.toLowerCase().includes(query.toLowerCase().trim()),
      ),
  );
  if (sort) matches.sort((a, b) => sort * (a.amount - b.amount));
  const visible = matches.slice(page * limit, (page + 1) * limit);
  const current = selected === null ? null : matches[selected];
  function open(id: string) {
    select(matches.findIndex((r) => r.id === id));
  }
  const SortIcon = sort === 1 ? ArrowUp : sort === -1 ? ArrowDown : ArrowUpDown;
  const sortButton = (
    <button
      onClick={() => {
        order(sort === 1 ? -1 : sort === -1 ? 0 : 1);
        go(0);
      }}
    >
      金额（元）
      <SortIcon size={14} />
      <span className="sr-only">
        {sort === 1 ? "升序" : sort === -1 ? "降序" : ""}
      </span>
    </button>
  );
  return (
    <article className="orders">
      <header>
        <h2>采购订单</h2>
        <span>
          {pending || query.trim() ? "筛选结果 · " : ""}2026.12.13 – 12.24
        </span>
      </header>
      <Summary matches={matches} />
      <div className="order-tools">
        <h3>订单明细</h3>
        <label>
          <Search size={16} />
          <input
            aria-label="搜索订单"
            type="search"
            placeholder="搜索订单"
            title="按订单号、供应商或采购员搜索"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              go(0);
            }}
          />
        </label>
        <Button
          aria-pressed={pending}
          onClick={() => {
            filter(!pending);
            go(0);
          }}
        >
          <Filter />
          {pending ? "显示全部" : "只看待审核"}
        </Button>
      </div>
      <div className="order-list">
        <div>供应商与订单号{sortButton}</div>
        {visible.map(({ id, name, owner, date, state, amount }) => (
          <details key={id}>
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
        ))}
      </div>
      <div className="order-scroll">
        <table aria-label="订单明细">
          <thead>
            <tr>
              {["订单编号", "供应商", "采购员", "下单日期", "订单状态"].map(
                (h) => (
                  <th key={h}>{h}</th>
                ),
              )}
              <th
                aria-sort={
                  sort === 1 ? "ascending" : sort === -1 ? "descending" : "none"
                }
              >
                {sortButton}
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map(({ id, name, owner, date, state, amount }) => (
              <tr key={id}>
                <td>
                  <button
                    className="order-link"
                    aria-haspopup="dialog"
                    onClick={() => open(id)}
                  >
                    {id}
                  </button>
                </td>
                <td>{name}</td>
                <td>{owner}</td>
                <td>{date}</td>
                <td>
                  <span data-pending={state === "待审核"}>{state}</span>
                </td>
                <td>{money(amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <div className="empty">
          <PackageOpen />
          没有匹配的订单
          <button
            onClick={() => {
              search("");
              filter(false);
              go(0);
            }}
          >
            清空筛选
          </button>
        </div>
      )}
      <footer>
        <span aria-live="polite">
          示例数据 ·{" "}
          {matches.length
            ? page * limit + 1 + "–" + (page * limit + visible.length) + " / "
            : ""}
          {matches.length} 条
        </span>
        <button
          aria-label="上一页"
          disabled={!page}
          onClick={() => go(page - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        {Array.from({ length: Math.ceil(matches.length / limit) }, (_, i) => (
          <button
            key={i}
            aria-current={page === i ? "page" : undefined}
            onClick={() => go(i)}
          >
            {i + 1}
          </button>
        ))}
        <button
          aria-label="下一页"
          disabled={(page + 1) * limit >= matches.length}
          onClick={() => go(page + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </footer>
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
