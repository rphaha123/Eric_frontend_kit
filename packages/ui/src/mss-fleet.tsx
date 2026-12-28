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
import { installed, latest, signature, versions, libraries } from "./mss-model";
export function Health(ctx: Context) {
  const [id, pick] = useState("");
  const hosts = ctx.hosts.filter(installed);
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
          <Groups ctx={ctx}>
            {(items) => (
              <div className="ms-nodes">
                {items.filter(installed).map((h) => (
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
            )}
          </Groups>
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
          </aside>
        )}
      </div>
    </>
  );
}
export function Install(ctx: Context) {
  const [os, set] = useState("全部平台");
  const items = ctx.hosts.filter(
    (h) => h.state === "未安装" && (os === "全部平台" || h.os === os),
  );
  const available = items.filter((h) => h.eligible);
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
          <h3>待部署资产　{items.length}</h3>
          {items.map((h) => (
            <div className="ms-host" key={h.id}>
              {h.os === "Linux" ? <Server /> : <Monitor />}
              <b>{h.id}</b>
              {h.org}
              <span>{h.os}</span>
              {h.eligible ? (
                <Check className="ms-good" />
              ) : (
                <span className="ms-danger">未授权</span>
              )}
            </div>
          ))}
          {!items.length && <p>当前范围没有待安装资产</p>}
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
          <Action
            ctx={ctx}
            cmd={{ type: "安装" }}
            targets={items}
            label="批量安装"
          />
        </aside>
      </div>
    </>
  );
}
export function Upgrade(ctx: Context) {
  const [mode, set] = useState("每户试点");
  const hosts = ctx.hosts.filter(installed);
  const pending = hosts.filter((h) => h.version !== latest);
  const targets =
    mode === "每户试点"
      ? ctx.orgs.flatMap((org) =>
          pending
            .filter((h) => h.org === org && h.state === "在线")
            .slice(0, 1),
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
      <div className="ms-batch">
        <h3>发布范围</h3>
        {ctx.orgs.map((org) => (
          <div key={org} className="ms-between">
            {org}
            <span>
              {targets
                .filter((h) => h.org === org && h.state === "在线")
                .map((h) => h.id)
                .join("、") || "没有待升级的在线节点"}
            </span>
          </div>
        ))}
      </div>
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
    </>
  );
}
export function Library(ctx: Context) {
  const hosts = ctx.hosts.filter(installed),
    outdated = hosts.filter((h) => h.lib !== signature);
  const [v, set] = useState("");
  const peak = Math.max(
    1,
    ...libraries.map((lib) => hosts.filter((h) => h.lib === lib).length),
  );
  return (
    <>
      <Heading
        name="特征库同步"
        help="按快照版本统计已安装探针。点击柱形选择一版同步，再点复原。软件版本不随特征库更新。"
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
                  disabled={signature === lib || !list.length}
                  aria-pressed={lib === v}
                  onClick={() => set(lib === v ? "" : lib)}
                >
                  <b>{list.length}</b>
                  <i
                    style={{
                      height: Math.max(1, (list.length / peak) * 190) + "px",
                      background:
                        lib === signature ? "var(--good)" : "var(--accent)",
                    }}
                  />
                  {lib}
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
          <p>
            暂不可同步　{outdated.filter((h) => h.state !== "在线").length} 台
          </p>
        </aside>
      </div>
      <div className="ms-row">
        {v && (
          <button className="ms-link" onClick={() => set("")}>
            全部版本
          </button>
        )}
        {outdated
          .filter((h) => !v || h.lib === v)
          .map((h) => (
            <span key={h.id} className={h.state !== "在线" ? "ms-danger" : ""}>
              {h.id}
            </span>
          ))}
        {!outdated.length && "已全部同步"}
      </div>
    </>
  );
}
export function Retire(ctx: Context) {
  const queue = ctx.hosts.filter((h) => h.approval && installed(h));
  const ready = queue.filter(
    (h) => h.approval === "已批准" && h.state === "在线",
  );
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
      <div className="ms-retire">
        <section>
          <h3>设备退役工单</h3>
          {queue.map((h) => (
            <div className="ms-ticket" key={h.id}>
              <LockKeyhole size={17} />
              <div>
                <b>RET · {h.id}</b>
                <p>
                  {h.org}　{h.os}
                </p>
              </div>
              <StatusText
                label={h.approval}
                tone={h.approval === "已批准" ? "ok" : "warning"}
              />
            </div>
          ))}
        </section>
        <aside>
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
    </>
  );
}
