import { useEffect, useState } from "react";
import {
  SlidersHorizontal,
  ArrowUpRight,
  ArrowRight,
  UserRoundCheck,
  ClipboardList,
  Radio,
  CircleAlert,
  AlarmClock,
  MessagesSquare,
  Repeat2,
  CheckCircle2,
} from "lucide-react";
import { Button } from "./button";
import { HelpTip } from "./help-tip";
import { RecordFacts, ActivityTimeline, StatusText } from "./records";
import { SideDrawer } from "./detail-drawer";
import { CsvButton, Heading, Tabs, type Context } from "./mss-parts";
import { HostDetail, SearchBox } from "./mss-objects";
import { people, summary } from "./mss-model";
import {
  agreement,
  blind,
  clockName,
  nextStep,
  systems,
  time,
  type Incident,
} from "./mss-service";

export function Level({ item }: { item: Incident }) {
  return (
    <span className="sv-priority" data-level={item.level}>
      {item.level}
    </span>
  );
}
export function Deadline({ item, tick }: { item: Incident; tick: number }) {
  const left = item.due - tick;
  if (item.stage === "已关闭") return <span className="ms-good">已关闭</span>;
  return (
    <span className={left <= 0 ? "ms-danger" : left <= 15 ? "mc-warn" : ""}>
      {left === 0
        ? "现在到期"
        : (left < 0 ? "逾期 " : "剩 ") + Math.abs(left) + " 分"}
    </span>
  );
}
export function Assignment({ ctx, item }: { ctx: Context; item: Incident }) {
  const { act } = ctx.service;
  const [target, set] = useState("");
  if (item.stage === "已关闭") return null;
  const options = people.slice(0, 4).filter((p) => p !== item.owner);
  return (
    <div className="sv-action">
      {!item.owner && (
        <Button onClick={() => act(item, { op: "认领" })}>
          <UserRoundCheck />
          认领案件
        </Button>
      )}
      {item.handoff ? (
        <Button variant="outline" onClick={() => act(item, { op: "接班" })}>
          {item.handoff} 签收交接
        </Button>
      ) : (
        <>
          <select
            aria-label={item.owner ? "接班人" : "指定分析员"}
            value={target}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">{item.owner ? "选择接班人" : "指派分析员"}</option>
            {options.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          {target && (
            <Button
              variant="outline"
              onClick={() => {
                act(item, { op: item.owner ? "交班" : "指派", text: target });
                set("");
              }}
            >
              {item.owner ? "发起交接" : "确认指派"}
            </Button>
          )}
        </>
      )}
      {item.escalated ? (
        <span className="mc-warn">已升级至值班经理</span>
      ) : (
        <button className="ms-link" onClick={() => act(item, { op: "升级" })}>
          升级协调
        </button>
      )}
    </div>
  );
}
export function Events({ items }: { items: Incident["events"] }) {
  return (
    <ActivityTimeline
      items={items
        .slice()
        .reverse()
        .map((e, i) => ({
          id: String(i),
          title: e.name,
          time: time(e.at),
          description: e.text,
        }))}
    />
  );
}
const filters: [string, typeof Radio, (c: Incident, n: number) => boolean][] = [
  ["所有待办", ClipboardList, () => true],
  ["重大未领", CircleAlert, (c) => !c.owner && c.level === "P1"],
  ["临期与逾期", AlarmClock, (c, n) => c.due <= n + 15],
  ["监测缺口", Radio, blind],
  [
    "待客户决定",
    MessagesSquare,
    (c) => ["待验收", "待授权", "客户处理中"].includes(c.stage),
  ],
  ["跨班未结", Repeat2, (c) => !!c.previousShift || !!c.handoff],
];
export function Desk(ctx: Context) {
  const { items, tick, filter, choose, query, search, focus, pick } =
    ctx.service;
  const pending = items.filter((c) => c.stage !== "已关闭");
  const { level, selectLevel: select } = ctx.service;
  const { criteria, refine } = ctx.service;
  const [expanded, toggle] = useState(false);
  const extra = Object.values(criteria).filter(
    (v) => v && v !== "优先级优先",
  ).length;
  const match = filters.find(([name]) => name === filter) ?? filters[0];
  const rows = pending
    .filter(
      (c) =>
        match[2](c, tick) &&
        (!criteria.owner || (c.owner || "未分配") === criteria.owner) &&
        (!criteria.stage || c.stage === criteria.stage) &&
        (!criteria.source || c.source === criteria.source) &&
        (level === "所有等级" || level === c.level) &&
        [c.id, c.org, c.title, c.system, c.owner]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      criteria.order === "时限最早"
        ? a.due - b.due
        : criteria.order === "最新受理"
          ? b.opened - a.opened
          : a.level.localeCompare(b.level) || a.due - b.due,
    );
  const item = rows.find((c) => c.id === focus) ?? rows[0];
  useEffect(() => {
    if (item && focus !== item.id) pick(item.id);
  }, [item, focus, pick]);
  const reset = () => {
    refine({ owner: "", source: "", stage: "", order: "优先级优先" });
    choose("所有待办");
    search("");
    select("所有等级");
  };
  return (
    <>
      <Heading
        name="安全运营总台"
        help="当前班组可见的跨租户事项，按优先级、截止时间排序。15 分钟内到期计入临期，队列之间可能重叠。演练时钟从 09:16 开始。"
      >
        <span>早班　08:00 – 16:00</span>
        <b className="sv-now">
          <Radio size={16} /> {time(tick)}
        </b>
      </Heading>
      <div className="sv-pivots" role="group" aria-label="值班队列">
        {filters.map(([name, Icon, test]) => (
          <button
            key={name}
            aria-pressed={name === filter}
            onClick={() => choose(name)}
          >
            <Icon size={16} />
            {name}
            <strong>{pending.filter((c) => test(c, tick)).length}</strong>
          </button>
        ))}
      </div>
      <div className="sv-board">
        <section>
          <div className="ms-filter">
            <CsvButton
              label="导出队列"
              file={"值班队列-" + filter}
              columns={[
                "案件",
                "租户",
                "业务",
                "事项",
                "等级",
                "来源",
                "阶段",
                "责任人",
                "时限",
                "截止",
                "下一步",
              ]}
              rows={rows.map((c) => [
                c.id,
                c.org,
                c.system,
                c.title,
                c.level,
                c.source,
                c.stage,
                c.owner || "未分配",
                clockName(c),
                time(c.due),
                nextStep(c),
              ])}
            />
            <b>{rows.length} 件</b>
            <SearchBox
              label="租户、事项、编号或责任人"
              value={query}
              set={search}
            />
            <select
              aria-label="优先级"
              value={level}
              onChange={(e) => select(e.target.value)}
            >
              {["所有等级", "P1", "P2", "P3"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <Button
              variant="outline"
              aria-expanded={expanded}
              onClick={() => toggle(!expanded)}
            >
              <SlidersHorizontal />
              {expanded ? "收起" : "筛选"}
              {extra ? " · " + extra : ""}
            </Button>
            {(extra > 0 ||
              query ||
              filter !== "所有待办" ||
              level !== "所有等级") && (
              <button className="ms-link" onClick={reset}>
                重置
              </button>
            )}
          </div>
          {expanded && (
            <div className="sv-refine">
              {(
                [
                  ["owner", "责任人", ["未分配", ...people.slice(0, 4)]],
                  ["source", "受理来源", ["客户报案", "主动发现", "外部通报"]],
                  [
                    "stage",
                    "处理阶段",
                    [
                      "待认领",
                      "研判中",
                      "待授权",
                      "客户处理中",
                      "待执行",
                      "待验证",
                      "待验收",
                    ],
                  ],
                  ["order", "排序", ["优先级优先", "时限最早", "最新受理"]],
                ] as const
              ).map(([field, label, options]) => (
                <label key={field}>
                  {label}
                  <select
                    value={criteria[field]}
                    onChange={(e) =>
                      refine({ ...criteria, [field]: e.target.value })
                    }
                  >
                    {field !== "order" && <option value="">全部</option>}
                    {options.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          <div className="sv-list">
            <div className="sv-line sv-label">
              <span>级别</span>
              <span>客户 / 业务事项</span>
              <span>当前进展</span>
              <span>责任人</span>
              <span>最近时限</span>
            </div>
            {rows.map((c) => (
              <button
                key={c.id}
                onClick={() => pick(c.id)}
                aria-pressed={item === c}
                className="sv-line"
              >
                <Level item={c} />
                <span>
                  <b>{c.org}</b>
                  <span>{c.title}</span>
                </span>
                <span>
                  <StatusText
                    label={c.stage}
                    tone={!c.owner ? "warning" : "normal"}
                  />
                  <span>
                    {c.failed
                      ? "通报失败"
                      : c.handoff
                        ? "交接待签收"
                        : blind(c)
                          ? "采集异常"
                          : c.source}
                  </span>
                </span>
                <span>{c.owner || "未分配"}</span>
                <span>
                  <Deadline item={c} tick={tick} />
                  <span>
                    {clockName(c)} {time(c.due)}
                  </span>
                </span>
              </button>
            ))}
            {!rows.length && (
              <div className="ms-empty">
                没有匹配的待办
                <button className="ms-link" onClick={reset}>
                  恢复全部待办
                </button>
              </div>
            )}
          </div>
        </section>
        {item && (
          <section className="sv-inspector">
            <div className="ms-row">
              <Level item={item} />
              <b>{item.id}</b>
              <button
                className="ms-link sv-end"
                onClick={() => ctx.open(item.org, "profile", item.id)}
              >
                服务档案 <ArrowUpRight size={14} />
              </button>
            </div>
            <h2>{item.title}</h2>
            <p>
              {item.org}　·　{item.system}
            </p>
            <div className="sv-clock">
              <span>
                {clockName(item)}　{time(item.due)}
              </span>
              <Deadline item={item} tick={tick} />
            </div>
            <RecordFacts
              items={[
                { label: "服务授权", value: agreement(item.org) },
                { label: "当前主责", value: item.owner || "待认领" },
                { label: "下一步", value: nextStep(item) },
                {
                  label: "可见性",
                  value: blind(item)
                    ? "审计缺失 " + (tick - item.gap!) + " 分钟"
                    : "无已知缺口",
                },
              ]}
            />
            <Assignment ctx={ctx} item={item} key={item.id} />
            <Button
              variant={item.owner ? "default" : "outline"}
              onClick={() => {
                pick(item.id);
                ctx.open(item.org, "cases", item.id);
              }}
            >
              进入研判 <ArrowRight />
            </Button>
            <h3 className="ms-sub">最近进展</h3>
            <Events items={item.events.slice(-3)} />
          </section>
        )}
      </div>
    </>
  );
}

export function Profile(ctx: Context) {
  const org = ctx.orgs[0],
    t = summary(ctx.store, org),
    { items, tick } = ctx.service;
  const [tab, set] = useState("业务覆盖");
  const [coverage, selectCoverage] = useState("全部业务");
  const [hostIndex, move] = useState(-1);
  const [detail, inspect] = useState("");
  const tickets = items.filter((c) => c.org === org),
    open = tickets.filter((c) => c.stage !== "已关闭");
  const names = systems(org);
  const gaps = tickets.filter(blind);
  const affected = new Set(gaps.map((c) => c.system));
  const closed = tickets
    .filter((c) => c.stage === "已关闭")
    .sort((a, b) => b.events.at(-1)!.at - a.events.at(-1)!.at);
  const current = open.find((c) => c.id === ctx.ticket) ?? open[0];
  const jobs = ctx.store.jobs.filter((j) =>
    j.results.some((r) => r.org === org),
  );
  const sources = names.map((system, i) => {
    const hosts = ctx.hosts.filter((h) => h.service === i && h.version);
    const online = hosts.filter((h) => h.state === "在线").length;
    const gap = gaps.find((c) => c.system === system);
    return {
      system,
      hosts,
      online,
      gap,
      healthy: !gap && online > 0 && online === hosts.length,
    };
  });
  const visible = sources.filter(
    (s) =>
      coverage === "全部业务" ||
      (coverage === "采集中断" ? !!s.gap : !s.healthy),
  );
  const selected = sources.find((s) => s.system === detail);
  const count = sources.filter((s) => s.healthy).length;
  return (
    <>
      <Heading
        name="租户服务档案"
        help="每项业务需要有效审计和在线探针。任一必要数据源异常时，该业务不计入有效覆盖。席位和数据质量分别统计。"
      >
        <button
          className="ms-link"
          onClick={() => ctx.navigate([org], "cloud")}
        >
          租户运营
        </button>
        <Button onClick={() => ctx.open(org, "cases", current?.id)}>
          事件研判（{open.length}）
        </Button>
      </Heading>
      <div className="sv-company">
        <h2>{org}</h2>
        <span>{t.id}</span>
        <StatusText
          label={
            !t.days ? "服务到期" : count < names.length ? "保障降级" : "服务中"
          }
          tone={!t.days ? "critical" : count < names.length ? "warning" : "ok"}
        />
        <span className="sv-end">
          {t.region} · {t.group}
        </span>
      </div>
      <RecordFacts
        items={[
          { label: "主责服务", value: "安全托管 · " + t.tier },
          { label: "处置授权", value: agreement(org) },
          { label: "剩余服务", value: t.days + " 天" },
          { label: "有效覆盖", value: count + " / 3 项业务" },
          {
            label: "未结重大",
            value: open.filter((c) => c.level === "P1").length + " 件",
          },
          {
            label: "最近交付",
            value: closed.length
              ? "案件验收 · " + time(closed[0].events.at(-1)!.at)
              : "暂无交付记录",
          },
          { label: "探针席位", value: t.used + " / " + t.quota },
          { label: "昨日接入", value: t.traffic + " / " + t.gb + " GB" },
          { label: "责任主值", value: ctx.store.owners[org] },
        ]}
      />
      <div className="sv-tabs">
        <Tabs
          values={["业务覆盖", "合同与授权", "风险与案件", "交付记录"]}
          selected={tab}
          onPick={set}
        />
      </div>
      {tab === "业务覆盖" && (
        <>
          <div className="sv-sources">
            <section>
              <div className="ms-filter">
                <CsvButton
                  label="导出覆盖"
                  file={t.id + "-业务覆盖"}
                  columns={[
                    "租户",
                    "业务",
                    "在线",
                    "已部署",
                    "采集状态",
                    "中断起点",
                    "关联案件",
                  ]}
                  rows={visible.map((s) => [
                    org,
                    s.system,
                    s.online,
                    s.hosts.length,
                    s.gap ? "中断" : "无已知中断",
                    s.gap ? time(s.gap.gap!) : "",
                    s.gap?.id ?? "",
                  ])}
                />
                <h3>近 30 分钟</h3>
                <HelpTip
                  label="采集状态"
                  text="每格 1 分钟，表示审计流是否有已知中断。探针状态按当前快照独立计算。"
                />
                <div className="sv-end ms-row">
                  <select
                    aria-label="业务覆盖筛选"
                    value={coverage}
                    onChange={(e) => selectCoverage(e.target.value)}
                  >
                    {["全部业务", "保障降级", "采集中断"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
              {!visible.length && (
                <div className="ms-empty">
                  暂无匹配业务
                  <button
                    className="ms-link"
                    onClick={() => selectCoverage("全部业务")}
                  >
                    显示全部业务
                  </button>
                </div>
              )}
              {visible.map(({ system, online, hosts, gap }) => (
                <div key={system} className="sv-system">
                  <div className="ms-row">
                    <button className="ms-link" onClick={() => inspect(system)}>
                      <b>{system}</b>
                      <ArrowUpRight size={14} />
                    </button>
                    <span>
                      在线 {online} / {hosts.length}
                    </span>
                    <span className="sv-end">
                      {gap ? (
                        <button
                          className="ms-link"
                          onClick={() => ctx.open(org, "cases", gap.id)}
                        >
                          调查缺口 ↗
                        </button>
                      ) : (
                        <button
                          className="ms-link"
                          onClick={() => ctx.navigate([org], "health")}
                        >
                          查看探针 ↗
                        </button>
                      )}
                    </span>
                  </div>
                  <button
                    className="sv-strip"
                    aria-label={system + "采集详情"}
                    onClick={() => inspect(system)}
                  >
                    {Array.from({ length: 30 }, (_, i) => {
                      const at = tick - 29 + i;
                      const missing = tickets.some(
                        (c) =>
                          c.system === system &&
                          c.gap !== undefined &&
                          c.gap <= at &&
                          (c.restored ?? Infinity) > at,
                      );
                      return (
                        <i
                          key={i}
                          title={
                            time(at) +
                            " · " +
                            (missing ? "审计中断" : "无已知中断")
                          }
                          data-gap={missing}
                        />
                      );
                    })}
                  </button>
                  <div className="sv-clock">
                    <span>{time(tick - 29)}</span>
                    {gap ? (
                      <span className="ms-danger">
                        审计中断 {tick - gap.gap!} 分钟
                      </span>
                    ) : (
                      <span className="ms-good">审计接入正常</span>
                    )}
                    <span>{time(tick)}</span>
                  </div>
                </div>
              ))}
            </section>
            <section className="sv-inspector">
              <h3>保障缺口</h3>
              {gaps.map((c) => (
                <div className="sv-block" key={c.id}>
                  <b>{c.system} · 日志采集</b>
                  <p>
                    最近中断 {time(c.gap!)}　{c.owner || "待认领"}
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => ctx.open(org, "cases", c.id)}
                  >
                    进入关联案件
                  </Button>
                </div>
              ))}
              {!!t.abnormal && (
                <p className="ms-danger">{t.abnormal} 台探针异常或离线</p>
              )}
              {!affected.size && !t.abnormal && (
                <p className="ms-good">
                  <CheckCircle2 size={16} /> 当前没有已知中断
                </p>
              )}
              <h3 className="ms-sub">资源余量</h3>
              <div className="ms-between">
                可用席位<b>{t.quota - t.used} 席</b>
              </div>
              <div className="ms-between">
                日接入额度
                <b>
                  {t.gb - t.traffic < 0
                    ? "超出 " + (t.traffic - t.gb)
                    : t.gb - t.traffic}{" "}
                  GB
                </b>
              </div>
              <button
                className="ms-link sv-space"
                onClick={() => ctx.navigate([org], "install")}
              >
                部署清单 ↗
              </button>
            </section>
          </div>
        </>
      )}
      {selected && (
        <SideDrawer
          title={selected.system + " · 采集详情"}
          closeLabel="关闭采集详情"
          onDismiss={() => inspect("")}
        >
          <section className="detail-body">
            <RecordFacts
              items={[
                { label: "服务客户", value: org },
                { label: "业务", value: detail },
                {
                  label: "当前覆盖",
                  value: selected.healthy ? "有效" : "降级",
                },
                {
                  label: "在线探针",
                  value: selected.online + " / " + selected.hosts.length,
                },
                {
                  label: "日志采集",
                  value: selected.gap
                    ? "中断 " + (tick - selected.gap.gap!) + " 分钟"
                    : "无已知中断",
                },
                { label: "主值", value: ctx.store.owners[org] },
              ]}
            />
            <h3 className="ms-sub">采集中断记录</h3>
            {tickets
              .filter((c) => c.system === detail && c.gap !== undefined)
              .map((c) => (
                <button
                  key={c.id}
                  className="sv-related"
                  onClick={() => ctx.open(org, "cases", c.id)}
                >
                  {time(c.gap!)} – {c.restored ? time(c.restored) : "至今"}
                  <b>{c.title}</b>
                  {c.id}
                  <ArrowUpRight size={14} />
                </button>
              ))}
            {!tickets.some(
              (c) => c.system === detail && c.gap !== undefined,
            ) && <p>未发现采集中断记录</p>}
            <h3 className="ms-sub">已部署探针 · {selected.hosts.length}</h3>
            {selected.hosts.length ? (
              <div className="sv-hosts">
                <table>
                  <thead>
                    <tr>
                      {["标识", "系统", "软件版本", "特征库", "运行状态"].map(
                        (h) => (
                          <th key={h}>{h}</th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {selected.hosts.map((h, i) => (
                      <tr key={h.id}>
                        <td>
                          <button className="ms-link" onClick={() => move(i)}>
                            {h.id}
                          </button>
                        </td>
                        <td>{h.os}</td>
                        <td>{h.version}</td>
                        <td>{h.lib}</td>
                        <td>
                          <StatusText
                            label={h.state}
                            tone={h.state === "在线" ? "ok" : "critical"}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>本业务尚未部署探针</p>
            )}
          </section>
          <footer>
            <CsvButton
              label="导出探针"
              file={t.id + "-" + detail}
              columns={["探针", "系统", "软件版本", "特征库", "状态"]}
              rows={selected.hosts.map((h) => [
                h.id,
                h.os,
                h.version,
                h.lib,
                h.state,
              ])}
            />
            <Button
              onClick={() =>
                ctx.navigate(
                  [org],
                  selected.hosts.length ? "health" : "install",
                )
              }
            >
              {selected.hosts.length ? "全租户巡检" : "部署探针"}
            </Button>
          </footer>
        </SideDrawer>
      )}
      {selected && hostIndex >= 0 && (
        <HostDetail
          ctx={ctx}
          rows={selected.hosts}
          index={hostIndex}
          pick={move}
        />
      )}
      {tab === "合同与授权" && (
        <>
          <RecordFacts
            items={[
              { label: "服务实例", value: "MSS-" + t.id },
              { label: "服务日历", value: "全天候 · UTC+8" },
              {
                label: "授权状态",
                value: t.days ? agreement(org) : "到期只读",
              },
              { label: "监测范围", value: names.join("、") },
              { label: "联系链", value: "业务值班室 → 信息中心" },
              { label: "责任备值", value: ctx.store.backups[org] },
            ]}
          />
          <p className="sv-space">
            {agreement(org) === "监测通报"
              ? "仅可调查、通报和提供建议，环境变更由客户自行完成。"
              : "每次服务变更单独审批，批复仅适用于当次案件及指定业务。"}
          </p>
        </>
      )}
      {tab === "交付记录" ? (
        <>
          <h3 className="ms-sub">客户验收</h3>
          <Events
            items={closed
              .flatMap((c) =>
                c.events
                  .slice(-1)
                  .map((e) => ({ ...e, name: c.id + " · " + c.title })),
              )
              .sort((a, b) => a.at - b.at)}
          />
          <h3 className="ms-sub">服务变更</h3>
          <ActivityTimeline
            items={jobs.map((j) => ({
              id: j.id,
              title: j.id + " · " + j.cmd.type,
              time: j.time,
              description:
                j.changes?.[org] ??
                "当前租户 " +
                  j.results.filter((r) => r.org === org).length +
                  " 个对象",
            }))}
          />
        </>
      ) : (
        <>
          <h3 className="ms-sub">
            {tab === "风险与案件" ? "全部案件" : "待处理案件"}
          </h3>
          {(tab === "风险与案件" ? tickets : open).map((c) => (
            <button
              className="sv-related"
              key={c.id}
              onClick={() => ctx.open(org, "cases", c.id)}
            >
              <Level item={c} />
              {c.id}
              <b>{c.title}</b>
              <span>{c.stage}</span>
              <ArrowUpRight size={16} />
            </button>
          ))}
          {!(tab === "风险与案件" ? tickets : open).length && (
            <p>当前范围无匹配案件</p>
          )}
        </>
      )}
    </>
  );
}
