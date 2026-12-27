import { useState, useId } from "react";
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
const history = orders.slice().reverse();
function Metric({
  label,
  value,
  series,
  color,
}: {
  label: string;
  value: string;
  series: number[];
  color: string;
}) {
  const id = useId();
  const points = series
    .map((n, i) =>
      [i * 9 + 1, 34 - (30 * n) / Math.max(1, ...series)].join(","),
    )
    .join(" ");
  return (
    <div className="metric">
      <div>
        {label}
        <strong>{value}</strong>
      </div>
      <svg
        role="img"
        aria-label={label + "，按日从早到晚 " + series.join("、")}
        viewBox="0 0 101 38"
        style={{ color }}
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".22" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
          </linearGradient>
        </defs>
        <polygon
          points={"1,38 " + points + " 100,38"}
          fill={"url(#" + id + ")"}
        />
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    </div>
  );
}
const pendingCount = orders.filter((r) => r.state === "待审核").length;
const limit = 6;
export function Orders() {
  const [pending, filter] = useState(false);
  const [query, search] = useState("");
  const [page, go] = useState(0);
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
  const SortIcon = sort === 1 ? ArrowUp : sort === -1 ? ArrowDown : ArrowUpDown;
  return (
    <article className="orders">
      <header>
        <h2>采购订单</h2>
        <span>2026.12.13 – 12.24</span>
      </header>
      <div className="metrics">
        <Metric
          label="采购金额（元）"
          value={money(orders.reduce((sum, r) => sum + r.amount, 0))}
          color="var(--primary)"
          series={history.map((r) => r.amount)}
        />
        <Metric
          label="已完成订单"
          value={String(orders.length - pendingCount)}
          color="var(--ok)"
          series={history.map(
            (_, i) =>
              history.slice(0, i + 1).filter((r) => r.state === "已完成")
                .length,
          )}
        />
        <Metric
          label="待审核订单"
          value={String(pendingCount)}
          color="var(--wait)"
          series={history.map(
            (_, i) =>
              history.slice(0, i + 1).filter((r) => r.state === "待审核")
                .length,
          )}
        />
      </div>
      <div className="order-tools">
        <h3>订单明细</h3>
        <label>
          <Search size={16} />
          <input
            aria-label="搜索订单"
            type="search"
            placeholder="订单号、供应商或采购员"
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
                <button
                  onClick={() => {
                    order(sort === 1 ? -1 : sort === -1 ? 0 : 1);
                    go(0);
                  }}
                >
                  金额（元）
                  <SortIcon size={14} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map(({ id, name, owner, date, state, amount }) => (
              <tr key={id}>
                <td>{id}</td>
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
        <span aria-live="polite">示例数据 · 共 {matches.length} 条</span>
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
    </article>
  );
}
