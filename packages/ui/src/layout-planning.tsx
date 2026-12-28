import { cellKeys } from "./layout-parts";
import { useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Check,
  Plus,
  Minus,
  Package,
  Layers,
} from "lucide-react";
import { Bar, Facts, Measure, seq, colors } from "./layout-parts";
import { Button } from "./button";
export function Board() {
  const [stages, move] = useState([0, 1, 1, 2, 0, 3, 2, 0]);
  const tasks = [
    "华东仓补货",
    "签收单复核",
    "采购合同续签",
    "运费对账",
    "更新渠道报价",
    "核销退款",
    "新供应商建档",
    "异常订单复核",
  ];
  return (
    <>
      <Bar title="运营工单">
        <span>
          已完成 {stages.filter((s) => s === 3).length} / {tasks.length}
        </span>
      </Bar>
      <div className="lx-board">
        {["待分派", "执行中", "待复核", "已完成"].map((stage, s) => (
          <section key={s}>
            <h4>
              <i style={{ background: colors[[3, 0, 2, 1][s]] }} />
              {stage}　{stages.filter((x) => x === s).length}
            </h4>
            {tasks.map((t, i) => {
              const shift = (d: number) =>
                move(stages.map((v, k) => (k === i ? v + d : v)));
              return (
                stages[i] === s && (
                  <div key={i}>
                    <b>{t}</b>
                    <footer>
                      {["周晓", "李萌", "陈明远", "林悦"][i % 4]}
                      <span />
                      {s > 0 && (
                        <button
                          aria-label={"退回" + t}
                          onClick={() => shift(-1)}
                        >
                          <ChevronLeft size={16} />
                        </button>
                      )}
                      {s < 3 ? (
                        <button
                          aria-label={"推进" + t}
                          onClick={() => shift(1)}
                        >
                          <ChevronRight size={16} />
                        </button>
                      ) : (
                        <Check size={16} />
                      )}
                    </footer>
                  </div>
                )
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
}
export function Schedule() {
  const [active, pick] = useState(2);
  const jobs = [
    "需求评审",
    "素材制作",
    "内容校对",
    "渠道联调",
    "灰度投放",
    "全面上线",
    "数据复盘",
  ];
  const date = [0, 1, 4, 3, 6, 9, 11],
    span = [2, 4, 3, 4, 4, 3, 3];
  return (
    <>
      <Bar title="春季活动排期">
        <b>3 月 1 日 — 14 日</b>
      </Bar>
      <div className="lx-gantt">
        <div>
          <span>工作包</span>
          {seq(14).map((i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        {jobs.map((j, i) => (
          <div key={j}>
            <span>{j}</span>
            <button
              aria-label={j + " " + span[i] + "天"}
              aria-pressed={i === active}
              style={{
                gridColumn: date[i] + 2 + " / span " + span[i],
                background: colors[i % 4],
              }}
              onClick={() => pick(i)}
            >
              {span[i]} 天
            </button>
          </div>
        ))}
      </div>
      <div className="lx-between">
        <b>{jobs[active]}</b>3 月 {date[active] + 1} 日 —{" "}
        {date[active] + span[active]} 日
        <span>负责人　{["林悦", "赵松", "沈亦航"][active % 3]}</span>
      </div>
    </>
  );
}
export function Calendar() {
  const [item, pick] = useState(0);
  const tasks = [
    "晨会",
    "报价评审",
    "经营周会",
    "回访",
    "渠道巡检",
    "财务复核",
    "权限复查",
    "合同谈判",
    "门店巡查",
    "交接班",
    "财务例会",
    "合作会谈",
  ];
  const hours = [9, 12, 10, 14, 9, 13, 16, 11, 15, 16, 9, 13],
    days = [0, 0, 1, 1, 2, 2, 2, 3, 3, 0, 4, 4];
  return (
    <>
      <Bar title="会议室周历">
        <span>12 月 28 日 — 1 月 1 日</span>
      </Bar>
      <div className="lx-week">
        <div />
        {["一\n28", "二\n29", "三\n30", "四\n31", "五\n01"].map((d) => (
          <b key={d}>周{d}</b>
        ))}
        {seq(9).map((i) => (
          <span key={i} style={{ gridRow: i + 2, gridColumn: 1 }}>
            {i + 9}:00
          </span>
        ))}
        {tasks.map((t, i) => (
          <button
            key={i}
            style={
              {
                gridRow: hours[i] - 7 + " / span " + (i % 3 === 0 ? 1 : 2),
                gridColumn: days[i] + 2,
                "--tone": colors[i % 4],
              } as React.CSSProperties
            }
            aria-pressed={item === i}
            onClick={() => pick(i)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="lx-between">
        <b>{tasks[item]}</b>周{"一二三四五"[days[item]]}　{hours[item]}:00 —{" "}
        {hours[item] + (item % 3 === 0 ? 1 : 2)}:00<span>海棠厅</span>
      </div>
    </>
  );
}
export function Budget() {
  const [values, set] = useState([36, 24, 18, 12, 6]);
  const names = ["搜索营销", "信息流投放", "客户运营", "线下活动", "内容制作"];
  const left = 100 - values.reduce((a, b) => a + b, 0);
  return (
    <>
      <Bar title="季度预算分配">
        <button className="lx-link" onClick={() => set([36, 24, 18, 12, 6])}>
          重置
        </button>
      </Bar>
      <div className="lx-budget">
        <aside>
          <div
            style={{
              background:
                "conic-gradient(" +
                values
                  .map((v, i) => {
                    const s = values.slice(0, i).reduce((a, b) => a + b, 0);
                    return colors[i] + " " + s + "% " + (s + v) + "%";
                  })
                  .join(",") +
                ",var(--border) 0)",
            }}
          >
            <Measure label="待分配" value={left + " 万"} />
          </div>
          预算总额　100 万元
        </aside>
        <section>
          {names.map((n, i) => {
            const change = (v: number) =>
              set(values.map((x, j) => (i === j ? v : x)));
            return (
              <div key={n}>
                <b style={{ color: colors[i] }}>{n}</b>
                <button
                  aria-label={"减少" + n}
                  disabled={!values[i]}
                  onClick={() => change(values[i] - 1)}
                >
                  <Minus size={15} />
                </button>
                <strong>{values[i]} 万</strong>
                <button
                  aria-label={"增加" + n}
                  disabled={!left}
                  onClick={() => change(values[i] + 1)}
                >
                  <Plus size={15} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={values[i]}
                  aria-label={n}
                  onChange={(e) =>
                    change(Math.min(values[i] + left, +e.target.value))
                  }
                  style={{ accentColor: colors[i] }}
                />
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
export function Warehouse() {
  const [selected, pick] = useState(10),
    [stored, store] = useState(
      seq(48).map((i) => (i % 7 === 1 ? 0 : ((i * 17) % 47) + 3)),
    );
  const label = (i: number) =>
    "ABCDEF"[Math.floor(i / 8)] + "-" + String((i % 8) + 1).padStart(2, "0");
  const count = stored[selected];
  return (
    <>
      <Bar title="一号仓 · 库位图">
        <span>{stored.filter((n) => !n).length} 个空位</span>
      </Bar>
      <div className="lx-warehouse">
        <div className="lx-bins" data-grid="">
          {stored.map((v, i) => (
            <button
              key={i}
              {...cellKeys(i, selected, pick)}
              aria-pressed={i === selected}
              aria-label={label(i) + " " + v + "件"}
              onClick={() => pick(i)}
              style={{
                background: v
                  ? "color-mix(in srgb," +
                    (v >= 40 ? "var(--gold)" : "var(--jade)") +
                    " " +
                    (10 + v * 0.63) +
                    "%,var(--background))"
                  : "var(--muted)",
              }}
            >
              <Package size={17} />
              {label(i)}
            </button>
          ))}
        </div>
        <aside>
          <Layers size={26} />
          <Measure label="当前库位" value={label(selected)} />
          <Facts
            items={[
              ["库存", count + " 件"],
              ["容量", "50 件"],
              ["剩余", 50 - count + " 件"],
            ]}
          />
          <Button
            onClick={() =>
              store(stored.map((v, j) => (j === selected ? (v ? 0 : 20) : v)))
            }
          >
            {count ? "清空库位" : "入库 20 件"}
          </Button>
        </aside>
      </div>
    </>
  );
}
