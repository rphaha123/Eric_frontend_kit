import { cellKeys } from "./layout-parts";
import { useId, useState, useRef, useLayoutEffect } from "react";
import { Bar, Switch, Measure, Facts, colors, seq, num } from "./layout-parts";
export function Pulse() {
  const [metric, set] = useState(0),
    [point, inspect] = useState(18),
    uid = useId();
  const series = [
    [
      84, 64, 70, 42, 37, 44, 106, 144, 225, 182, 242, 219, 141, 123, 193, 254,
      233, 272, 312, 253, 228, 168, 122, 99,
    ],
    [
      13, 16, 12, 10, 9, 13, 16, 20, 37, 43, 32, 28, 21, 24, 29, 44, 52, 48, 53,
      40, 36, 23, 17, 14,
    ],
  ][metric];
  const max = Math.max(...series),
    xy = (v: number, i: number) => [i * 30, 194 - (v / max) * 180];
  const line = series.map(xy).join(" ");
  return (
    <>
      <Bar title="今日交易脉搏">
        <Switch
          items={["订单量", "新客数"]}
          value={metric}
          set={(i) => {
            set(i);
            inspect(18);
          }}
        />
      </Bar>
      <div className="lx-stats">
        <Measure label="今日累计" value={num(series.reduce((a, b) => a + b))} />
        <Measure label="小时峰值" value={max} />
        <Measure label={point + " 时"} value={series[point]} />
      </div>
      <div className="lx-pulse">
        <svg
          viewBox="0 0 690 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={uid} x2="0" y2="1">
              <stop stopColor="var(--blue)" stopOpacity=".35" />
              <stop offset="1" stopColor="var(--blue)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon
            points={"0,200 " + line + " 690,200"}
            fill={"url(#" + uid + ")"}
          />
          <polyline
            points={line}
            fill="none"
            stroke="var(--blue)"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={"M" + point * 30 + ",0v200"}
            stroke="var(--blue)"
            strokeDasharray="4 4"
          />
          <circle
            cx={point * 30}
            cy={xy(series[point], point)[1]}
            r="6"
            fill="var(--blue)"
            stroke="var(--background)"
            strokeWidth="2"
          />
        </svg>
        <input
          aria-label="查看小时"
          type="range"
          min={0}
          max={23}
          value={point}
          onChange={(e) => inspect(+e.target.value)}
        />
      </div>
      <div className="lx-between">
        {[0, 4, 8, 12, 16, 20, 23].map((h) => (
          <span key={h}>{h} 时</span>
        ))}
      </div>
    </>
  );
}
export function CostMap() {
  const [active, pick] = useState(0);
  const parts = [
    "计算集群",
    "对象存储",
    "数据库",
    "公网带宽",
    "日志服务",
    "缓存服务",
  ];
  const values = [36, 24, 20, 10, 6, 4];
  return (
    <>
      <Bar title="云资源费用构成">
        <b>本月 ¥ 128,000</b>
      </Bar>
      <div className="lx-cost">
        <div className="lx-map">
          {parts.map((n, i) => (
            <button
              key={n}
              aria-pressed={active === i}
              style={{ gridArea: "abcdef"[i], background: colors[i % 5] }}
              onClick={() => pick(i)}
            >
              {n}
              <b>{values[i]}%</b>
            </button>
          ))}
        </div>
        <aside>
          <Measure
            label={parts[active]}
            value={"¥ " + num(values[active] * 1280)}
          />
          <Facts
            items={[
              ["生产环境", "¥ " + num(values[active] * 960)],
              ["测试环境", "¥ " + num(values[active] * 240)],
              ["研发环境", "¥ " + num(values[active] * 80)],
            ]}
          />
        </aside>
      </div>
    </>
  );
}
export function Heat() {
  const [p, select] = useState(4 * 24 + 18);
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = scroll.current;
    const cell = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!box || !cell) return;
    const x =
      cell.getBoundingClientRect().left - box.getBoundingClientRect().left;
    if (x < 55 || x + cell.offsetWidth > box.clientWidth)
      box.scrollLeft += x - box.clientWidth / 2;
  }, [p]);
  const days = "一二三四五六日";
  const value = (i: number) =>
    Math.round(
      (Math.sin(((i % 24) - 7) * 0.25) + 1.4) * (48 + ((i * 87) % 94)),
    );
  return (
    <>
      <Bar title="客服进线热力">
        <b>
          周{days[Math.floor(p / 24)]} · {p % 24} 时　{value(p)} 通
        </b>
      </Bar>
      <div className="lx-scroll" ref={scroll}>
        <div className="lx-heat" data-grid="">
          {seq(7).map((d) => (
            <div key={d}>
              <span>周{days[d]}</span>
              {seq(24).map((h) => {
                const i = d * 24 + h;
                return (
                  <button
                    key={i}
                    style={{
                      background:
                        "color-mix(in srgb,var(--blue) " +
                        (8 + value(i) / 3.7) +
                        "%,var(--muted))",
                    }}
                    aria-label={"周" + days[d] + h + "时 " + value(i) + "通"}
                    {...cellKeys(i, p, select)}
                    aria-pressed={p === i}
                    onClick={() => select(i)}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="lx-between">
          {[0, 6, 12, 18, 23].map((h) => (
            <span key={h}>{h} 时</span>
          ))}
        </div>
      </div>
      <div className="lx-legend">
        少 <i /> 多
      </div>
    </>
  );
}
export function Funnel() {
  const [scope, set] = useState(0);
  const vals = scope
    ? [10800, 6070, 2940, 1810, 920]
    : [28320, 19260, 9170, 4620, 3475];
  return (
    <>
      <Bar title="新客转化路径">
        <Switch items={["全部渠道", "自然搜索"]} value={scope} set={set} />
      </Bar>
      <div className="lx-funnel">
        {["访问", "商品浏览", "加入购物车", "提交订单", "完成支付"].map(
          (stage, i) => (
            <div key={stage}>
              <span>{stage}</span>
              <div>
                <b
                  style={{
                    width: 32 + (68 * vals[i]) / vals[0] + "%",
                    background: colors[i % 5],
                  }}
                >
                  {num(vals[i])}
                </b>
              </div>
              <span>
                {i
                  ? ((vals[i] / vals[i - 1]) * 100).toFixed(1) + "%"
                  : "上步转化"}
              </span>
            </div>
          ),
        )}
      </div>
      <div className="lx-between">
        <b>访问至支付</b>
        <strong>{((vals[4] / vals[0]) * 100).toFixed(2)}%</strong>
      </div>
    </>
  );
}
export function Flow() {
  const [source, pick] = useState(0);
  const sources = ["自然搜索", "内容推荐", "付费投放", "直接访问"],
    dest = ["商品页", "活动页", "品牌页"];
  const paths = [
    [82, 14, 24],
    [24, 56, 10],
    [14, 45, 11],
    [24, 5, 21],
  ];
  const used = [0, 0, 0],
    sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const start = (a: number[], i: number) =>
    a.slice(0, i).reduce((x, y) => x + y, 0);
  const ends = dest.map((_, j) => sum(paths.map((a) => a[j])));
  const left = paths.map(sum);
  return (
    <>
      <Bar title="访客去向">
        <b>入口流量　{num(sum(left) * 100)} 人</b>
      </Bar>
      <div className="lx-flow">
        <svg
          viewBox="0 0 800 396"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {paths.map((row, i) =>
            row.map((v, j) => {
              const y = start(left, i) + i * 20 + start(row, j) + v / 2 + 3,
                z = start(ends, j) + j * 30 + used[j] + v / 2 + 3;
              used[j] += v;
              return (
                <path
                  key={i + "-" + j}
                  d={`M5 ${y} C380 ${y} 420 ${z} 795 ${z}`}
                  fill="none"
                  stroke={colors[i]}
                  opacity={i === source ? 0.82 : 0.16}
                  strokeWidth={v}
                />
              );
            }),
          )}
        </svg>
        {sources.map((s, i) => (
          <button
            key={s}
            style={{
              top: (start(left, i) + 20 * i + left[i] / 2 + 3) / 3.96 + "%",
              color: colors[i],
            }}
            aria-pressed={source === i}
            onClick={() => pick(i)}
          >
            {s}
            <b>{num(left[i] * 100)}</b>
          </button>
        ))}
        {dest.map((s, j) => (
          <span
            key={s}
            style={{
              top: (start(ends, j) + 30 * j + ends[j] / 2 + 3) / 3.96 + "%",
            }}
          >
            {s}
            <b>{num(paths[source][j] * 100)}</b>
          </span>
        ))}
      </div>
      <div className="lx-between">
        {sources[source]}流向<b>共 {num(left[source] * 100)} 人</b>
      </div>
    </>
  );
}
