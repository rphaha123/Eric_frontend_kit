import {
  Objects,
  Coverage,
  HostDetail,
  business,
  serviceOf,
  SearchBox,
} from "./mss-objects";
import { useState } from "react";
import {
  Monitor,
  Server,
  ArrowRight,
  ShieldCheck,
  Check,
  LockKeyhole,
} from "lucide-react";
import { RecordFacts, StatusText } from "./records";
import {
  Action,
  Count,
  Groups,
  Heading,
  Tabs,
  tone,
  type Context,
} from "./mss-parts";
import {
  planTargets,
  exclusion,
  installed,
  latest,
  signature,
  versions,
  libraries,
} from "./mss-model";
export function Health(ctx: Context) {
  const [id, pick] = useState("");
  const [mode, setMode] = useState(
    ctx.hosts.length > 90 &&
      ctx.hosts.some((h) => installed(h) && h.state !== "在线")
      ? "只看异常"
      : "全部节点",
  );
  const hosts = ctx.hosts.filter(installed);
  const [detail, open] = useState(-1);
  const current =
    hosts.find((h) => h.id === id) ??
    hosts.find((h) => h.state !== "在线") ??
    hosts[0];
  return (
    <>
      <Heading
        name="运行巡检"
        help="按客户分区。在线、异常和离线按最近一次心跳快照统计。复检模拟异常节点恢复，未部署资产不计入。"
      >
        <Action
          ctx={ctx}
          cmd={{ type: "复检" }}
          targets={hosts.filter((h) => h.state !== "在线")}
          label="复检异常"
        />
      </Heading>
      <div className="ms-watch">
        <div>
          <div className="ms-row">
            {["在线", "异常", "离线"].map((s) => (
              <StatusText
                key={s}
                tone={tone(s)}
                label={s + " " + hosts.filter((h) => h.state === s).length}
              />
            ))}
          </div>
          <Tabs
            values={["全部节点", "只看异常"]}
            selected={mode}
            onPick={setMode}
          />
          {mode === "只看异常" && !hosts.some((h) => h.state !== "在线") && (
            <p>当前范围无异常节点</p>
          )}
          <div className="ms-map">
            <Groups
              ctx={{
                ...ctx,
                orgs: ctx.orgs.filter(
                  (org) =>
                    mode === "全部节点" ||
                    hosts.some((h) => h.org === org && h.state !== "在线"),
                ),
              }}
            >
              {(items) => (
                <>
                  <div className="ms-row ms-gap">
                    <span>
                      部署 {items.filter(installed).length} / {items.length}
                    </span>
                    <span>
                      软件待升级{" "}
                      {
                        items.filter(
                          (h) => installed(h) && h.version !== latest,
                        ).length
                      }
                    </span>
                    <span>
                      旧库{" "}
                      {
                        items.filter((h) => installed(h) && h.lib !== signature)
                          .length
                      }
                    </span>
                    <span>主值 {ctx.store.owners[items[0].org]}</span>
                  </div>
                  <div className="ms-nodes">
                    {items
                      .filter(
                        (h) =>
                          installed(h) &&
                          (mode === "全部节点" || h.state !== "在线"),
                      )
                      .map((h) => (
                        <button
                          key={h.id}
                          data-health={h.state}
                          aria-label={h.id + " " + h.state}
                          aria-pressed={h === current}
                          onClick={() => pick(h.id)}
                        >
                          {h.id.slice(-2)}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </Groups>
          </div>
        </div>
        {current && (
          <aside>
            <div className="ms-row">
              <Monitor size={19} />
              <h3>{current.id}</h3>
              <StatusText label={current.state} tone={tone(current.state)} />
            </div>
            <RecordFacts
              items={[
                { label: "服务客户", value: current.org },
                { label: "业务位置", value: business(current) },
                { label: "主值", value: ctx.store.owners[current.org] },
                { label: "系统", value: current.os },
                { label: "软件版本", value: current.version },
                { label: "特征库", value: current.lib },
                {
                  label: "最近心跳",
                  value: current.state === "离线" ? "32 分钟前" : "1 分钟前",
                },
                {
                  label: "采集进程",
                  value:
                    current.state === "在线"
                      ? "正常"
                      : current.state === "异常"
                        ? "进程异常"
                        : "无法确认",
                },
              ]}
            />
            <div className="ms-filter">
              <button
                className="ms-link"
                onClick={() => open(hosts.indexOf(current))}
              >
                查看资产档案
              </button>
              <Action
                ctx={ctx}
                targets={[current]}
                cmd={{ type: "复检" }}
                label="单机复检"
                secondary
              />
            </div>
          </aside>
        )}
      </div>
      <HostDetail ctx={ctx} rows={hosts} index={detail} pick={open} />
      <Objects
        ctx={ctx}
        title="心跳与进程"
        rows={hosts}
        cmd={{ type: "复检" }}
        filter={(h) => (h.state === "在线" ? "正常运行" : "待排查")}
        initial="待排查"
        attribute="最近心跳"
        value={(h) => (h.state === "离线" ? "32 分钟前" : "1 分钟前")}
        onInspect={(h) => {
          pick(h.id);
          document
            .querySelector(".ms-watch aside")
            ?.scrollIntoView({ block: "nearest" });
        }}
      />
    </>
  );
}
export function Install(ctx: Context) {
  const [os, set] = useState("全部平台");
  const items = ctx.hosts.filter(
    (h) => h.state === "未安装" && (os === "全部平台" || h.os === os),
  );
  const [query, search] = useState(""),
    [index, pick] = useState(-1);
  const filtered = items.filter((h) =>
    [h.id, h.org, business(h)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const plan = planTargets(ctx.store, filtered, { type: "安装" });
  const available = filtered.filter((h, i) => !plan[i].why);
  const receipts = ctx.store.jobs
    .filter((j) => j.cmd.type === "安装")
    .flatMap((j) =>
      j.results
        .filter((r) => ctx.orgs.includes(r.org))
        .map((r) => ({ ...r, job: j.id })),
    );
  return (
    <>
      <Heading
        name="批量安装"
        help="已纳管资产按系统自动匹配安装包。排除未授权主机，提交前可按客户或主机调整。演示中 JN-1017 首次安装超时，可在任务回执中重试。"
      >
        <Tabs
          values={["全部平台", "Windows", "Linux"]}
          selected={os}
          onPick={set}
        />
      </Heading>
      <div className="ms-install">
        <section>
          <div className="ms-filter">
            <h3>待部署资产　{filtered.length}</h3>
            <SearchBox label="资产、客户或业务" value={query} set={search} />
          </div>
          {filtered.map((h, i) => (
            <div className="ms-host" key={h.id}>
              {h.os === "Linux" ? <Server /> : <Monitor />}
              <button className="ms-link" onClick={() => pick(i)}>
                {h.id}
              </button>
              <span>{business(h)}</span>
              {h.org}
              <span>{h.os}</span>
              {!plan[i].why ? (
                <Check className="ms-good" />
              ) : (
                <span className="ms-danger">{plan[i].why}</span>
              )}
            </div>
          ))}
          {!filtered.length && <p>没有匹配的待安装资产</p>}
          <HostDetail ctx={ctx} rows={filtered} index={index} pick={pick} />
        </section>
        <div className="ms-arrow">
          <ArrowRight />
        </div>
        <aside>
          <h3>安装包 · {latest}</h3>
          {["Windows", "Linux"].map((platform) => (
            <div className="ms-between" key={platform}>
              {platform} x64{" "}
              <b>{available.filter((h) => h.os === platform).length} 台</b>
            </div>
          ))}
          <Count title="符合部署条件" n={available.length + " 台"} />
          <p>特征库　{signature}</p>
          <p>预检排除　{filtered.length - available.length} 台</p>
          {ctx.orgs.map((org) => (
            <div key={org} className="ms-between">
              {org}
              <span>
                {available.filter((h) => h.org === org).length} 台 · 负责人{" "}
                {ctx.store.owners[org]}
              </span>
            </div>
          ))}
          <Action
            ctx={ctx}
            cmd={{ type: "安装" }}
            targets={filtered}
            label="批量安装"
          />
        </aside>
      </div>
      <h3 className="ms-sub">客户部署进度</h3>
      <Coverage
        ctx={ctx}
        rows={ctx.hosts}
        checks={[
          ["已部署", installed],
          ["待安装", (h) => h.state === "未安装" && h.eligible],
          ["未授权", (h) => !h.eligible],
          ["已退役", (h) => h.state === "已卸载"],
        ]}
      />
      {receipts.length > 0 && (
        <section>
          <h3 className="ms-sub">安装回执</h3>
          {receipts.map((r) => (
            <div className="ms-between" key={r.job + r.id}>
              {r.job}　{r.org}　{r.id}
              <span>{r.error || "部署成功"}</span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
export function Upgrade(ctx: Context) {
  const [mode, set] = useState("每户试点");
  const hosts = ctx.hosts.filter(installed);
  const pending = hosts.filter((h) => h.version !== latest);
  const eligible = (h: (typeof hosts)[number]) =>
    !exclusion(ctx.store, h, { type: "升级" });
  const targets =
    mode === "每户试点"
      ? ctx.orgs.flatMap((org) =>
          pending.filter((h) => h.org === org && eligible(h)).slice(0, 1),
        )
      : pending;
  return (
    <>
      <Heading
        name="软件升级"
        help="试点从每个客户选取一台在线旧版探针。全部升级时排除异常、离线节点。回退只适用于本次会话已升级且在线的节点。"
      >
        <Tabs values={["每户试点", "全部旧版"]} selected={mode} onPick={set} />
      </Heading>
      <div className="ms-release">
        {versions
          .slice()
          .reverse()
          .map((v) => {
            const list = hosts.filter((h) => h.version === v);
            return (
              <section key={v} data-current={v === latest}>
                <b>v{v}</b>
                <i />
                <Count
                  title={v === latest ? "推荐版本" : "待升级"}
                  n={list.length + " 台"}
                />
              </section>
            );
          })}
      </div>
      <Coverage
        ctx={ctx}
        rows={hosts}
        checks={[
          ["已更新", (h) => h.version === latest],
          ["可升级", eligible],
          ["暂缓", (h) => h.version !== latest && !eligible(h)],
        ]}
      />
      <h3 className="ms-sub">
        {mode} · 本批 {targets.filter(eligible).length} 台
      </h3>
      <div className="ms-row">
        <Action
          ctx={ctx}
          targets={targets}
          cmd={{ type: "升级" }}
          label="发布升级"
        />
        <Action
          ctx={ctx}
          targets={hosts.filter((h) => h.previous)}
          cmd={{ type: "回退" }}
          secondary
          label="回退版本"
        />
      </div>
      <Objects
        key={mode}
        ctx={ctx}
        title="发布计划"
        planned={targets}
        initial="本批"
        rows={hosts}
        cmd={{ type: "升级" }}
        attribute="原版本 / 现版本"
        value={(h) => (h.previous ? h.previous + " → " : "") + h.version}
        filter={(h) =>
          h.previous
            ? "可回退"
            : h.version === latest
              ? "已最新"
              : !eligible(h)
                ? "暂缓"
                : targets.includes(h)
                  ? "本批"
                  : "后续批次"
        }
      />
    </>
  );
}
export function Library(ctx: Context) {
  const hosts = ctx.hosts.filter(installed),
    outdated = hosts.filter((h) => h.lib !== signature);
  const [v, set] = useState("");
  const sync = (h: (typeof hosts)[number]) =>
    !exclusion(ctx.store, h, { type: "同步特征库" });
  const peak = Math.max(
    1,
    ...libraries.map((lib) => hosts.filter((h) => h.lib === lib).length),
  );
  return (
    <>
      <Heading
        name="特征库同步"
        help="按快照版本统计已安装探针。横条按台数对比，选中版本查看明细，再点复原。最新库仅供核对。软件版本不随特征库更新。"
      >
        <Action
          ctx={ctx}
          cmd={{ type: "同步特征库" }}
          targets={outdated.filter((h) => !v || h.lib === v)}
          label={v ? "同步所选" : "同步旧库"}
        />
      </Heading>
      <div className="ms-library">
        <div className="ms-bars">
          {libraries
            .slice()
            .reverse()
            .map((lib) => {
              const list = hosts.filter((h) => h.lib === lib);
              return (
                <button
                  key={lib}
                  disabled={!list.length}
                  aria-pressed={lib === v}
                  onClick={() => set(lib === v ? "" : lib)}
                >
                  <span>{lib}</span>
                  <span className="ms-track">
                    <i
                      style={{
                        width: (list.length / peak) * 100 + "%",
                        background:
                          lib === signature ? "var(--good)" : "var(--accent)",
                      }}
                    />
                  </span>
                  <b>{list.length} 台</b>
                </button>
              );
            })}
        </div>
        <aside>
          <ShieldCheck size={24} />
          <Count title="最新库" n={signature} />
          <Count
            title="已同步"
            n={hosts.length - outdated.length + " / " + hosts.length}
          />
          <p>暂不可同步　{outdated.filter((h) => !sync(h)).length} 台</p>
        </aside>
      </div>
      {v && (
        <button className="ms-link" onClick={() => set("")}>
          清除版本筛选 · {v}
        </button>
      )}
      <Coverage
        ctx={ctx}
        rows={hosts}
        checks={[
          ["最新", (h) => h.lib === signature],
          ["待同步", sync],
          ["不可用", (h) => h.lib !== signature && !sync(h)],
        ]}
      />
      <Objects
        ctx={ctx}
        key={v}
        title={v ? "版本明细" : outdated.length ? "旧库明细" : "全部已同步"}
        rows={
          v
            ? hosts.filter((h) => h.lib === v)
            : outdated.length
              ? outdated
              : hosts
        }
        attribute="当前库版本"
        value={(h) => h.lib}
        cmd={{ type: "同步特征库" }}
      />
    </>
  );
}
export function Retire(ctx: Context) {
  const [tab, set] = useState("待处理"),
    [id, pick] = useState(""),
    [detail, open] = useState(-1);
  const queue = ctx.hosts.filter(
    (h) =>
      h.approval &&
      (tab === "已退役"
        ? h.state === "已卸载"
        : installed(h) && (tab === "待处理" || h.approval === tab)),
  );
  const selected = queue.find((h) => h.id === id) ?? queue[0];
  const ready = queue.filter((h) => !exclusion(ctx.store, h, { type: "卸载" }));
  return (
    <>
      <Heading
        name="审批卸载"
        help="仅允许退役工单已批准且在线的探针。未审批的工单自动排除。此原型不调用卸载程序。"
      >
        <Action
          ctx={ctx}
          cmd={{ type: "卸载" }}
          targets={queue}
          label="核对卸载"
        />
      </Heading>
      <div className="ms-filter">
        <Tabs
          values={["待处理", "已批准", "待审批", "已退役"]}
          selected={tab}
          onPick={set}
        />
        <span>共 {queue.length} 份工单</span>
      </div>
      <div className="ms-retire">
        <section>
          <h3>设备退役工单</h3>
          {queue.map((h) => (
            <button
              className="ms-ticket"
              key={h.id}
              aria-pressed={h === selected}
              onClick={() => pick(h.id)}
            >
              <LockKeyhole size={17} />
              <div>
                <b>RET · {h.id}</b>
                <p>
                  {h.org}　{h.os}　{business(h)}
                </p>
              </div>
              <StatusText
                label={h.state === "已卸载" ? "已退役" : h.approval}
                tone={h.approval === "已批准" ? "ok" : "warning"}
              />
            </button>
          ))}
          {!queue.length && <p>当前没有{tab}工单</p>}
        </section>
        <aside>
          {selected && (
            <>
              <h3>RET · {selected.id}</h3>
              <RecordFacts
                items={[
                  { label: "服务", value: serviceOf(selected) },
                  { label: "申请人", value: ctx.store.owners[selected.org] },
                  {
                    label: "事由",
                    value:
                      selected.os === "Linux" ? "业务节点迁移" : "设备到期退役",
                  },
                  { label: "授权", value: selected.approval },
                  { label: "URL 规则", value: selected.rules.length },
                  {
                    label: "虚拟补丁",
                    value: Object.values(selected.patches).filter(Boolean)
                      .length,
                  },
                ]}
              />
              <div className="ms-filter">
                <button
                  className="ms-link"
                  onClick={() => open(queue.indexOf(selected))}
                >
                  查看关联资产
                </button>
                {installed(selected) && (
                  <Action
                    ctx={ctx}
                    cmd={{ type: "卸载" }}
                    targets={[selected]}
                    label="单台卸载"
                    secondary
                  />
                )}
              </div>
            </>
          )}
          <h3>卸载后覆盖变化</h3>
          {ctx.orgs.map((org) => {
            const total = ctx.hosts.filter(
              (h) => h.org === org && installed(h),
            ).length;
            return (
              <div className="ms-between" key={org}>
                {org}
                <b>
                  {total} → {total - ready.filter((h) => h.org === org).length}{" "}
                  台
                </b>
              </div>
            );
          })}
          <p className="ms-danger">将停止 {ready.length} 台终端的采集与防护</p>
        </aside>
      </div>
      <HostDetail ctx={ctx} rows={queue} index={detail} pick={open} />
      <h3 className="ms-sub">退役审批分布 · 在管探针</h3>
      <Coverage
        ctx={ctx}
        rows={ctx.hosts.filter(installed)}
        checks={[
          ["保留", (h) => !h.approval],
          ["待审批", (h) => h.approval === "待审批"],
          ["已批准", (h) => h.approval === "已批准"],
        ]}
      />
    </>
  );
}
