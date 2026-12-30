import { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUpRight,
  X,
} from "lucide-react";
import { Button } from "./button";
import { HelpTip } from "./help-tip";
import { SideDrawer } from "./detail-drawer";
import { RecordFacts, ActivityTimeline, StatusText } from "./records";
import { SearchBox } from "./mss-objects";
import { CsvButton, Action, Heading, Tabs, type Context } from "./mss-parts";
import { summary, describe } from "./mss-model";
import {
  batchLimit,
  byOrg,
  directory,
  favorites,
  regions,
  tiers,
  lookup,
  type Tenant,
} from "./mss-directory";

const number = (n: number) => n.toLocaleString("zh-CN");
const rate = (a: number, b: number) => Math.round((100 * a) / Math.max(1, b));
const metrics = [
  ["全部租户", (_: Tenant) => true],
  ["席位紧张", (t: Tenant) => t.used >= t.quota * 0.9],
  ["接入超量", (t: Tenant) => t.traffic > t.gb],
  ["探针异常", (t: Tenant) => t.abnormal > 0],
  ["临近到期", (t: Tenant) => t.days > 0 && t.days <= 30],
  ["服务到期", (t: Tenant) => !t.days],
] as const;

export function Scope({
  ctx,
  single = false,
}: {
  ctx: Context;
  single?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, show] = useState(false),
    [query, search] = useState("");
  const { orgs } = ctx;
  const name =
    orgs.join() === favorites.join()
      ? "值班组 · 3 户"
      : orgs.length === 1
        ? orgs[0]
        : "自选 · " + orgs.length + " 户";
  function close() {
    show(false);
    search("");
  }
  function pick(names: string[]) {
    close();
    ctx.navigate(names);
    ref.current?.querySelector("button")?.focus();
  }
  useEffect(() => {
    function away(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) close();
    }
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, []);
  const hits = query
    ? directory.filter((t) => lookup(t, query.trim())).slice(0, 8)
    : [...new Set([...favorites, ...orgs])].map((o) => byOrg.get(o)!);
  return (
    <div
      ref={ref}
      className="mc-scope"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") show(true);
      }}
      onPointerLeave={() => {
        if (!ref.current?.contains(document.activeElement)) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
          ref.current?.querySelector("button")?.focus();
        }
        if (
          e.key === "Enter" &&
          e.target instanceof HTMLInputElement &&
          hits.length === 1
        )
          pick([hits[0].org]);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <button
        className="mc-trigger"
        aria-expanded={open}
        aria-label={"切换租户范围 · " + name}
        onClick={() => {
          show(true);
          requestAnimationFrame(() =>
            ref.current?.querySelector("input")?.focus(),
          );
        }}
      >
        <Building2 size={16} />
        {name}
        <ChevronDown size={14} />
      </button>
      {open && (
        <section className="mc-pop">
          <SearchBox label="租户名称或 TN 编号" value={query} set={search} />
          {!query && !single && (
            <button onClick={() => pick(favorites)}>值班组 · 3 户</button>
          )}
          {hits.map((t) => (
            <button
              key={t.id}
              aria-pressed={orgs.includes(t.org)}
              onClick={() => pick([t.org])}
            >
              <span>{t.org}</span>
              <span>{t.id}</span>
            </button>
          ))}
          {!hits.length && <p>未匹配租户</p>}
          <button
            className="ms-link"
            onClick={() => {
              close();
              ctx.navigate(orgs, "cloud");
            }}
          >
            租户运营 · 查看全部
            <ArrowUpRight size={14} />
          </button>
        </section>
      )}
    </div>
  );
}

// 资源曲线是同一份演示日结快照的分时分布，逐小时求和等于当天接入总量。
const weights = [
  2, 2, 1, 1, 1, 2, 3, 4, 5, 7, 8, 7, 5, 6, 7, 8, 7, 6, 5, 4, 4, 3, 2, 2,
];
const weightSum = weights.reduce((a, b) => a + b);
function Telemetry({
  rows,
  region,
  pick,
}: {
  rows: Tenant[];
  region: string;
  pick: (s: string) => void;
}) {
  const [hour, choose] = useState(15);
  const [hover, preview] = useState<number>();
  const reading = hover ?? hour;
  const volume = (gb: number) =>
    gb > 0 && gb < 100 ? gb.toFixed(2) + " GB" : (gb / 1000).toFixed(2) + " TB";
  const parts = regions.map((name, i) => {
    const items = rows.filter((t) => t.region === name);
    const logs = items.reduce((n, t) => n + t.traffic, 0);
    const seats = items.reduce((n, t) => n + t.used, 0),
      cap = items.reduce((n, t) => n + t.quota, 0);
    return {
      name,
      count: items.length,
      seats,
      cap,
      values: weights.map((_, h) => (logs * weights[(h + i) % 24]) / weightSum),
    };
  });
  const totals = weights.map((_, i) =>
    parts.reduce((s, p) => s + p.values[i], 0),
  );
  const peak = Math.max(1, ...totals);
  return (
    <div className="mc-monitor">
      <section>
        <div className="ms-filter">
          <h3>昨日日志接入量</h3>
          <HelpTip
            label="日志接入量"
            text="昨日各地域每小时接收的日志量，小流量以 GB 展示。悬停预览，点击锁定小时。按套餐和检索条件统计，选择地域同步筛选上方指标和下方租户清单。"
          />
          <strong>
            {reading} 时　{volume(totals[reading])}
          </strong>
          <span>日累计　{volume(totals.reduce((a, b) => a + b, 0))}</span>
        </div>
        <div className="mc-chart">
          {totals.map((v, i) => (
            <button
              key={i}
              aria-pressed={i === hour}
              aria-label={i + "时 " + volume(v)}
              onMouseEnter={() => preview(i)}
              onMouseLeave={() => preview(undefined)}
              onFocus={() => preview(i)}
              onBlur={() => preview(undefined)}
              onClick={() => choose(i)}
            >
              {hover === i && (
                <em style={{ bottom: (80 * v) / peak + "%" }}>{volume(v)}</em>
              )}
              <span style={{ height: (80 * v) / peak + "%" }}>
                {parts.map((p, j) => (
                  <i key={j} data-region={j} style={{ flex: p.values[i] }} />
                ))}
              </span>
              <b>{i % 3 === 0 ? i + "时" : ""}</b>
            </button>
          ))}
        </div>
      </section>
      <section>
        <div className="mc-region">
          <b>地域</b>
          <span>租户数</span>
          <span>席位使用率</span>
          <span>{reading} 时接入</span>
        </div>
        {parts.map((p, i) => (
          <button
            key={p.name}
            className="mc-region"
            aria-pressed={region === p.name}
            onClick={() => pick(region === p.name ? "" : p.name)}
          >
            <span>
              <i data-region={i} />
              {p.name}
            </span>
            <span>{number(p.count)}</span>
            <span>
              <meter min={0} max={Math.max(1, p.cap)} value={p.seats} />
              {rate(p.seats, p.cap)}%
            </span>
            <span>{volume(p.values[reading])}</span>
          </button>
        ))}
      </section>
    </div>
  );
}
function TenantInfo({
  ctx,
  t,
  close,
}: {
  ctx: Context;
  t: Tenant;
  close: () => void;
}) {
  const [action, set] = useState(
      !t.days ? "服务续期" : t.traffic > t.gb ? "日志增配" : "席位扩容",
    ),
    [amount, change] = useState(
      !t.days ? "30" : t.traffic > t.gb ? "100" : "10",
    );
  const logs = action === "日志增配";
  const renew = action === "服务续期",
    n = Number(amount);
  const current = renew ? t.days : logs ? t.gb : t.quota;
  const valid = Number.isInteger(n) && n >= 1 && n <= 1000;
  return (
    <SideDrawer
      title={t.org + " · " + t.id}
      closeLabel="关闭租户详情"
      onDismiss={close}
    >
      <section className="detail-body">
        <RecordFacts
          items={[
            ["运营组", t.group],
            ["地域", t.region],
            ["服务套餐", t.tier],
            ["剩余服务", t.days + " 天"],
            ["探针席位", t.used + " / " + t.quota],
            ["昨日接入", t.traffic + " / " + t.gb + " GB"],
            ["异常探针", t.abnormal + " 台"],
            ["主值", ctx.store.owners[t.org]],
            ["备值", ctx.store.backups[t.org]],
          ].map(([label, value]) => ({ label, value }))}
        />
        <div className="ms-filter">
          <Tabs
            values={["席位扩容", "日志增配", "服务续期"]}
            selected={action}
            onPick={(v) => {
              set(v);
              change(v === "服务续期" ? "30" : v === "日志增配" ? "100" : "10");
            }}
          />
        </div>
        <div className="ms-filter">
          <label>
            {renew ? "增加天数" : logs ? "新增 GB / 日" : "新增席位"}　
            <input
              className="mc-number"
              type="number"
              min={1}
              max={1000}
              value={amount}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          {valid ? (
            <span>
              {current} → {current + n} {renew ? "天" : logs ? "GB" : "席"}
            </span>
          ) : (
            <span role="alert" className="ms-danger">
              请输入 1 至 1000 的整数
            </span>
          )}
          <Button
            disabled={!valid || (!renew && !t.days)}
            onClick={() => {
              close();
              ctx.review({
                cmd: {
                  type: renew ? "续期" : logs ? "日志增配" : "扩容",
                  amount: n,
                },
                targets: [{ org: t.org, id: t.org }],
              });
            }}
          >
            核对变更
          </Button>
        </div>
        {!t.days && <p className="ms-danger">服务已到期，请先续期。</p>}
        <h3 className="ms-sub">租户变更记录</h3>
        <ActivityTimeline
          items={ctx.store.jobs
            .filter((j) => j.results.some((r) => r.org === t.org))
            .map((j) => ({
              id: j.id,
              title: j.id + " · " + j.cmd.type,
              time: j.time,
              description: describe(j.cmd) + "　" + (j.changes?.[t.org] ?? ""),
            }))}
        />
      </section>
      <footer>
        {[
          ["巡检", "health"],
          ["部署", "install"],
          ["值班", "team"],
          ["回执", "jobs"],
        ].map(([label, scene]) => (
          <button
            key={scene}
            className="ms-link"
            onClick={() => ctx.navigate([t.org], scene)}
          >
            {label} ↗
          </button>
        ))}
      </footer>
    </SideDrawer>
  );
}
export function useQueue() {
  const [q, search] = useState(""),
    [tier, setTier] = useState("全部套餐"),
    [region, setRegion] = useState(""),
    [metric, filter] = useState(0),
    [page, move] = useState(0),
    [chosen, select] = useState<string[]>([]),
    [sort, order] = useState("编号");
  return {
    q,
    search,
    tier,
    setTier,
    region,
    setRegion,
    metric,
    filter,
    page,
    move,
    chosen,
    select,
    sort,
    order,
  };
}
export function Cloud(ctx: Context) {
  const {
    q,
    search,
    tier,
    setTier,
    region,
    setRegion,
    metric,
    filter,
    page,
    move,
    chosen,
    select,
    sort,
    order,
  } = ctx.queue;
  const [detail, inspect] = useState("");
  const [monitor, toggle] = useState(true);
  const [adjust, setAdjust] = useState<"扩容" | "续期" | "日志增配">("扩容");
  const [amount, change] = useState("10");
  const [editing, edit] = useState(false);
  const rows = useMemo(
    () => directory.map((t) => summary(ctx.store, t.org)),
    [ctx.store],
  );
  const source = useMemo(
    () =>
      rows.filter(
        (t) =>
          (lookup(t, q.trim()) ||
            t.group.includes(q.trim()) ||
            ctx.store.owners[t.org].includes(q.trim())) &&
          (tier === "全部套餐" || t.tier === tier),
      ),
    [rows, q, tier, ctx.store.owners],
  );
  const base = region ? source.filter((t) => t.region === region) : source;
  const list = base.filter(metrics[metric][1]);
  if (sort !== "编号")
    list.sort((a, b) =>
      sort === "到期优先"
        ? a.days - b.days
        : sort === "席位占用"
          ? b.used / b.quota - a.used / a.quota
          : sort === "异常最多"
            ? b.abnormal - a.abnormal
            : b.traffic / b.gb - a.traffic / a.gb,
    );
  const pages = Math.max(1, Math.ceil(list.length / batchLimit)),
    index = Math.min(page, pages - 1);
  const visible = list.slice(index * batchLimit, (index + 1) * batchLimit);
  function reset() {
    search("");
    setTier("全部套餐");
    setRegion("");
    filter(0);
    move(0);
    order("编号");
  }
  const active = detail && rows.find((t) => t.org === detail);
  const go = (orgs: string[], scene = "health") => ctx.navigate(orgs, scene);
  return (
    <>
      <Heading
        name="租户运营"
        help="支持搜索名称、编号、运营组和主值。每批可跨页选择十户。席位达到配额的 90% 计为紧张，接入量按昨日用量与日额度比较，临近到期为未来 30 天。选择指标可筛选清单。"
      >
        <SearchBox
          label="搜索租户名称或编号"
          value={q}
          set={(v) => {
            search(v);
            move(0);
          }}
        />
        <select
          aria-label="服务套餐"
          value={tier}
          onChange={(e) => {
            setTier(e.target.value);
            move(0);
          }}
        >
          {["全部套餐", ...tiers].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button
          className="ms-link"
          aria-expanded={monitor}
          onClick={() => toggle(!monitor)}
        >
          {monitor ? "收起监控" : "展开监控"}
        </button>
        <button className="ms-link" onClick={reset}>
          重置
        </button>
      </Heading>
      <div className="mc-metrics">
        {metrics.map(([label, fn], i) => (
          <button
            key={label}
            aria-pressed={i === metric}
            onClick={() => {
              move(0);
              filter(i === metric ? 0 : i);
            }}
          >
            {label}
            <strong>{number(base.filter(fn).length)}</strong>
          </button>
        ))}
      </div>
      {monitor && (
        <Telemetry
          rows={source}
          region={region}
          pick={(v) => {
            move(0);
            setRegion(v);
          }}
        />
      )}
      <div className="ms-filter mc-tools">
        <Button disabled={!chosen.length} onClick={() => go(chosen)}>
          进入巡检（{chosen.length}）
        </Button>
        <CsvButton
          label="导出匹配租户"
          file="租户运营-全部匹配"
          columns={[
            "编号",
            "租户",
            "地域",
            "套餐",
            "已用席位",
            "席位上限",
            "昨日接入 GB",
            "日志额度 GB",
            "异常探针",
            "剩余天数",
            "主值",
          ]}
          rows={{
            length: list.length,
            read: () =>
              list.map((t) => [
                t.id,
                t.org,
                t.region,
                t.tier,
                t.used,
                t.quota,
                t.traffic,
                t.gb,
                t.abnormal,
                t.days,
                ctx.store.owners[t.org],
              ]),
          }}
        />
        {chosen.length > 0 && (
          <select
            aria-label="进入批量操作"
            value=""
            onChange={(e) => go(chosen, e.target.value)}
          >
            <option value="" disabled>
              其他操作
            </option>
            {[
              ["install", "探针安装"],
              ["upgrade", "版本升级"],
              ["library", "特征库同步"],
              ["retire", "退役审批"],
              ["intel", "情报提炼"],
              ["url", "URL 防护"],
              ["patch", "虚拟补丁"],
              ["jobs", "任务回执"],
            ].map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        )}
        {chosen.length > 0 && (
          <>
            <button className="ms-link" onClick={() => go(chosen, "team")}>
              批量交接
            </button>
            <button
              className="ms-link"
              aria-expanded={editing}
              onClick={() => edit(!editing)}
            >
              批量调配
            </button>
            <button
              className="ms-link"
              onClick={() => {
                select([]);
                edit(false);
              }}
            >
              清空选择
            </button>
          </>
        )}
        <span>
          {region || "全部地域"} · {number(list.length)} 户
        </span>
        {region && (
          <button
            aria-label="清除地域"
            onClick={() => {
              setRegion("");
              move(0);
            }}
          >
            <X size={14} />
          </button>
        )}
        <label>
          <ArrowUpDown size={14} />
          <select
            aria-label="租户排序"
            value={sort}
            onChange={(e) => {
              order(e.target.value);
              move(0);
            }}
          >
            {["编号", "到期优先", "席位占用", "异常最多", "接入占比"].map(
              (s) => (
                <option key={s}>{s}</option>
              ),
            )}
          </select>
        </label>
        <button
          aria-label="上一页租户"
          disabled={!index}
          onClick={() => move(index - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <span>
          <input
            key={index}
            aria-label="租户页码"
            className="mc-jump"
            type="number"
            min={1}
            max={pages}
            defaultValue={index + 1}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={(e) => {
              const n = e.currentTarget.valueAsNumber;
              if (Number.isInteger(n) && n >= 1 && n <= pages) move(n - 1);
              else e.currentTarget.value = String(index + 1);
            }}
          />{" "}
          / {pages}
        </span>
        <button
          aria-label="下一页租户"
          disabled={index >= pages - 1}
          onClick={() => move(index + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
      {chosen.length > 0 && (
        <div className="mc-selection">
          本批 {chosen.length} / {batchLimit} 户
          {chosen.map((o) => (
            <button
              key={o}
              onClick={() => select(chosen.filter((x) => x !== o))}
            >
              {o}
              <X size={12} />
            </button>
          ))}
        </div>
      )}
      {chosen.length > 0 && editing && (
        <div className="ms-filter mc-adjust">
          <Tabs
            values={["扩容", "日志增配", "续期"]}
            selected={adjust}
            onPick={(v) => {
              if (v === "扩容" || v === "日志增配" || v === "续期") {
                setAdjust(v);
                change(v === "扩容" ? "10" : v === "续期" ? "30" : "100");
              }
            }}
          />
          <label>
            每户增加　
            <input
              aria-label="每户增量"
              className="mc-number"
              type="number"
              min={1}
              max={1000}
              value={amount}
              onChange={(e) => change(e.target.value)}
            />
            　{adjust === "扩容" ? "席" : adjust === "续期" ? "天" : "GB / 日"}
          </label>
          <Action
            ctx={ctx}
            cmd={{ type: adjust, amount: Number(amount) }}
            targets={chosen.map((org) => ({ id: org, org }))}
            label="核对变更"
          />
          {!Number.isInteger(Number(amount)) ||
          Number(amount) < 1 ||
          Number(amount) > 1000 ? (
            <span role="alert" className="ms-danger">
              请输入 1 至 1000 的整数
            </span>
          ) : (
            adjust !== "续期" &&
            chosen.some((org) => !summary(ctx.store, org).days) && (
              <span className="ms-danger">已排除到期租户</span>
            )
          )}
        </div>
      )}
      <div
        className="mc-table"
        key={
          index +
          ":" +
          region +
          ":" +
          metric +
          ":" +
          tier +
          ":" +
          q +
          ":" +
          sort
        }
      >
        <table>
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="选择本页租户"
                  checked={
                    !!visible.length &&
                    visible.every((t) => chosen.includes(t.org))
                  }
                  disabled={
                    !visible.length ||
                    new Set([...chosen, ...visible.map((t) => t.org)]).size >
                      batchLimit
                  }
                  onChange={(e) =>
                    select(
                      e.target.checked
                        ? [
                            ...new Set([
                              ...chosen,
                              ...visible.map((t) => t.org),
                            ]),
                          ]
                        : chosen.filter(
                            (o) => !visible.some((t) => t.org === o),
                          ),
                    )
                  }
                />
              </th>
              {[
                "租户名称",
                "租户编号",
                "地域",
                "套餐",
                "已用 / 席位",
                "昨日接入 / GB",
                "探针异常",
                "服务剩余",
                "主值",
                "操作",
              ].map((l) => (
                <th key={l}>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((t) => (
              <tr key={t.id} data-selected={chosen.includes(t.org)}>
                <td>
                  <input
                    aria-label={"选择" + t.id}
                    type="checkbox"
                    checked={chosen.includes(t.org)}
                    disabled={
                      !chosen.includes(t.org) && chosen.length >= batchLimit
                    }
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...chosen, t.org]
                          : chosen.filter((o) => o !== t.org),
                      )
                    }
                  />
                </td>
                <td>
                  <button className="ms-link" onClick={() => inspect(t.org)}>
                    {t.org}
                  </button>
                </td>
                <td>{t.id}</td>
                <td>{t.region}</td>
                <td>{t.tier}</td>
                <td className={metrics[1][1](t) ? "mc-warn" : ""}>
                  {t.used} / {t.quota}
                </td>
                <td className={metrics[2][1](t) ? "ms-danger" : ""}>
                  {t.traffic} / {t.gb}
                </td>
                <td>
                  <StatusText
                    label={t.abnormal ? t.abnormal + " 台" : "正常"}
                    tone={t.abnormal ? "critical" : "ok"}
                  />
                </td>
                <td className={t.days <= 30 ? "mc-warn" : ""}>
                  {t.days ? t.days + " 天" : "已到期"}
                </td>
                <td>{ctx.store.owners[t.org]}</td>
                <td>
                  <button className="ms-link" onClick={() => inspect(t.org)}>
                    资源
                  </button>
                  <button
                    className="ms-link"
                    onClick={() => ctx.open(t.org, "profile")}
                  >
                    档案
                  </button>
                  <button className="ms-link" onClick={() => go([t.org])}>
                    巡检
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <div className="ms-blank">
          未匹配租户　
          <button
            className="ms-link"
            aria-expanded={monitor}
            onClick={() => toggle(!monitor)}
          >
            {monitor ? "收起监控" : "展开监控"}
          </button>
          <button className="ms-link" onClick={reset}>
            恢复全部租户
          </button>
        </div>
      )}
      {active && <TenantInfo ctx={ctx} t={active} close={() => inspect("")} />}
    </>
  );
}
