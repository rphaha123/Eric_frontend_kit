import { PolicyTemplates } from "./policy-templates";
import { lazy, useState } from "react";
import {
  TenantCapacity,
  QuotaEditor,
  Inventory,
  ReceiptGrid,
  IncidentQueue,
  EventStream,
  AuditModules,
} from "./workspaces";
import { BusinessList, field, type Entry } from "./business-list";
import { ActivityTimeline, UsageMeter, StatusText } from "./records";
import { CreatePage } from "./create-page";
import { DailyTrend } from "./daily-trend";
import { Button } from "./button";
import { SideDrawer } from "./detail-drawer";
import {
  type Example,
  type Alert,
  type Policy,
  type Tenant,
  type Asset,
  type EventRow,
  tenants,
  assets,
  policies,
  alerts,
  events,
  day,
  time,
  zones,
  plans,
  maxSeats,
  kinds,
  rules,
  ruleSettings,
} from "./example-data";

const Mss = lazy(() => import("./mss"));
const LayoutGallery = lazy(() => import("./layout-gallery"));
type Log = (name: string, row: Entry, note: string) => void;
type History = { log: Log; history: (r: Entry) => React.ReactNode };
const text = { type: "text", required: true, maxLength: 48 } as const;
const select = (options: readonly string[]) => ({ required: true, options });
const number = {
  type: "number",
  min: 1,
  step: 1,
  max: 999999,
  required: true,
} as const;
const fee = (n: number) =>
  n.toLocaleString("zh-CN", { minimumFractionDigits: 2 });
function Tenants({
  rows,
  set,
  log,
  history,
}: { rows: Tenant[]; set: (rows: Tenant[]) => void } & History) {
  const col = field<Tenant>;
  const [quota, adjust] = useState<Tenant>();
  return (
    <BusinessList
      title="租户管理"
      view="tenants"
      overview={(scope) => <TenantCapacity {...scope} />}
      entity="租户"
      rows={rows}
      help="席位使用率按已分配人数与授权上限计算，达到 85% 时标橙。调整配额不能低于已分配人数。"
      tones={{ 已启用: "ok", 试用中: "warning", 已暂停: "critical" }}
      columns={[
        col("name", "租户名称", { create: text }),
        col("id", "租户编号"),
        col("owner", "管理员", { create: text, filter: "select" }),
        col("plan", "套餐", {
          create: select(plans),
          filter: { options: plans },
        }),
        col("state", "状态"),
        {
          id: "rate",
          label: "使用率 (%)",
          value: (r) => Math.round((r.used / r.limit) * 100),
          help: "已分配席位 ÷ 授权上限，按百分比取整。",
          minWidth: 144,
          cell: (r) => (
            <UsageMeter
              label="席位使用率"
              warningAt={85}
              value={Math.round((r.used / r.limit) * 100)}
            />
          ),
          create: false,
        },
        col("used", "已分配", { align: "right" }),
        col("limit", "席位上限", {
          create: { ...number, max: maxSeats },
          align: "right",
        }),
        col("region", "地域", { filter: "select", create: select(zones) }),
        col("expiry", "到期日期", {
          create: {
            type: "date",
            min: day(),
            required: true,
            defaultValue: day(365),
          },
        }),
      ]}
      create={(data) => {
        const r = {
          name: data.name,
          id: "TN-" + (1017 + rows.length),
          owner: data.owner,
          plan: data.plan,
          region: data.region,
          limit: Number(data.limit),
          used: 0,
          expiry: data.expiry,
          state: "已启用",
        };
        set([r, ...rows]);
        log("新增租户", r, r.plan + " · " + r.limit + " 个席位");
      }}
      action={(r) => ({ label: "调配额", run: () => adjust(r) })}
      compact={(r) => (
        <>
          {r.plan} · {r.used} / {r.limit} 席
        </>
      )}
      detail={history}
    >
      {quota && (
        <QuotaEditor
          row={quota}
          close={() => adjust(undefined)}
          save={(limit) => {
            set(rows.map((t) => (t === quota ? { ...t, limit } : t)));
            log("调整配额", quota, quota.limit + " → " + limit + " 个席位");
            adjust(undefined);
          }}
        />
      )}
    </BusinessList>
  );
}
function Assets({ log, history }: History) {
  const [rows, set] = useState(assets);
  const col = field<Asset>;
  return (
    <BusinessList
      title="资产管理"
      view="assets"
      rail={(scope) => <Inventory {...scope} />}
      entity="资产"
      rows={rows}
      help="登记资产后进入库存。领用时指定保管人，归还后释放保管关系。原值按购入金额统计。"
      tones={{ 在库: "normal", 使用中: "ok" }}
      facet={{
        id: "kind",
        title: "资产分类",
        options: kinds,
        value: (r) => r.kind,
      }}
      columns={[
        col("name", "资产名称", { create: { ...text, section: "资产信息" } }),
        col("id", "资产编号"),
        col("serial", "序列号", { create: { ...text, section: "资产信息" } }),
        col("state", "状态"),
        col("owner", "保管人", {
          filter: "select",
          value: (r) => r.owner || undefined,
        }),
        col("site", "所属地", {
          filter: "select",
          create: { ...select(zones), section: "入库信息" },
        }),
        col("kind", "分类", {
          filter: { options: kinds },
          create: { ...select(kinds), section: "资产信息" },
        }),
        col("model", "型号", { create: { ...text, section: "资产信息" } }),
        col("bought", "购入日期", {
          create: {
            type: "date",
            required: true,
            section: "入库信息",
            max: day(),
            defaultValue: day(),
          },
        }),
        col("cost", "原值（元）", {
          align: "right",
          help: "登记时的含税购入金额，不扣除折旧。",
          create: {
            ...number,
            section: "入库信息",
            step: 0.01,
            min: 0,
            max: 99999999,
          },
          cell: (r) => fee(r.cost),
        }),
      ]}
      create={(data) => {
        const r = {
          id: "AS-" + (3005 + rows.length),
          name: data.name,
          serial: data.serial,
          owner: "",
          kind: data.kind,
          site: data.site,
          model: data.model,
          bought: data.bought,
          cost: Number(data.cost),
          state: "在库",
        };
        set([r, ...rows]);
        log("登记资产", r, r.site + " · " + r.serial);
      }}
      action={(r, edit) => {
        const label = r.owner ? "归还" : "领用";
        return {
          label,
          run: () =>
            edit({
              title: label + "资产 · " + r.name,
              submit: "确认" + label,
              fields: r.owner
                ? {
                    site: {
                      label: "归还地点",
                      ...select(zones),
                      defaultValue: r.site,
                    },
                  }
                : {
                    owner: { label: "保管人", ...text },
                    site: {
                      label: "使用地点",
                      ...select(zones),
                      defaultValue: r.site,
                    },
                  },
              save: (data) => {
                const owner = data.owner || "";
                set(
                  rows.map((a) =>
                    a === r
                      ? {
                          ...a,
                          owner,
                          site: data.site,
                          state: owner ? "使用中" : "在库",
                        }
                      : a,
                  ),
                );
                log(label + "资产", r, (owner || r.owner) + " · " + data.site);
              },
            }),
        };
      }}
      compact={(r) => (
        <>
          {r.id} · {r.owner || r.site}
        </>
      )}
      detail={history}
    />
  );
}
function Alerts({ log, history }: History) {
  const [rows, set] = useState(alerts);
  const col = field<Alert>;
  const levels = { 严重: "critical", 重要: "warning", 一般: "normal" } as const;
  return (
    <BusinessList
      title="告警处置"
      view="alerts"
      workspace={{
        label: "处置队列",
        render: (view) => <IncidentQueue {...view} history={history} />,
      }}
      entity="告警"
      rows={rows}
      help="从监测系统接收告警，认领后进入处理中。结案需填写处理结果，已解决的记录可复查或重新打开。"
      tones={{ 待认领: "critical", 处理中: "warning", 已解决: "ok" }}
      quickFilters={(q, change) => (
        <div className="biz-levels" role="group" aria-label="告警级别">
          {Object.entries(levels).map(([level, tone]) => (
            <button
              key={level}
              aria-pressed={q.severity === level}
              onClick={() =>
                change({ ...q, severity: q.severity === level ? "" : level })
              }
            >
              <StatusText tone={tone} label={level} />
            </button>
          ))}
        </div>
      )}
      columns={[
        col("name", "告警名称"),
        col("asset", "关联资产"),
        col("site", "地域", { filter: "select" }),
        col("severity", "级别", {
          filter: "select",
          cell: (r) => (
            <StatusText
              tone={levels[r.severity as keyof typeof levels]}
              label={r.severity}
            />
          ),
        }),
        col("state", "处置状态"),
        col("owner", "处理人", {
          filter: "select",
          value: (r) => r.owner || undefined,
        }),
        col("date", "发生日期"),
        col("clock", "时间"),
        col("reason", "触发条件", { help: "监测端返回的异常指标和触发阈值。" }),
        col("id", "告警编号"),
      ]}
      action={(r, edit) => {
        const claim = r.state === "待认领",
          done = r.state === "已解决";
        const label = claim ? "认领" : done ? "重开" : "解决";
        return {
          label,
          run: () =>
            edit({
              title: label + "告警 · " + r.asset,
              submit: "确认" + label,
              fields: claim
                ? {
                    owner: {
                      label: "处理人",
                      ...text,
                      defaultValue: "当前用户",
                    },
                  }
                : {
                    note: {
                      label: done ? "重开原因" : "处理结果",
                      ...text,
                      maxLength: 180,
                    },
                  },
              save: (data) => {
                const state = claim ? "处理中" : done ? "待认领" : "已解决";
                set(
                  rows.map((a) =>
                    a === r
                      ? {
                          ...r,
                          state,
                          owner: claim ? data.owner : done ? "" : r.owner,
                          resolution: state === "已解决" ? data.note : "",
                        }
                      : a,
                  ),
                );
                log(
                  label + "告警",
                  r,
                  r.asset + " · " + (data.note || data.owner),
                );
              },
            }),
        };
      }}
      compact={(r) => (
        <>
          {r.asset} · {r.severity}
        </>
      )}
      detail={(r) => (
        <>
          {r.resolution && (
            <>
              <h3>处理结果</h3>
              <p>{r.resolution}</p>
            </>
          )}
          {history(r)}
        </>
      )}
    />
  );
}
function PolicyForm({
  customers,
  close,
  save,
}: {
  customers: Tenant[];
  close: () => void;
  save: (r: Pick<Policy, "name" | "rule" | "setting" | "targets">) => void;
}) {
  const [targets, pick] = useState<string[]>([]);
  const enabled = customers.filter((t) => t.state !== "已暂停");
  return (
    <CreatePage
      title="新增策略"
      help="选择策略类型后填写对应的执行参数。暂停的租户无法接收策略。保存草稿后需单独确认下发。"
      source={[]}
      columns={[
        { id: "name", label: "策略名称", value: () => undefined, create: text },
        {
          id: "rule",
          label: "策略类型",
          value: () => undefined,
          create: { ...select(rules), defaultValue: rules[0] },
        },
        {
          id: "setting",
          label: "执行参数",
          value: () => undefined,
          create: {
            required: true,
            options: (values) => ruleSettings[values.rule ?? rules[0]] ?? [],
          },
        },
      ]}
      onCancel={close}
      submitLabel="保存草稿"
      submitDisabled={!targets.length}
      onSave={({ name, rule, setting }) =>
        save({ name, rule, setting, targets })
      }
    >
      <div className="biz-subhead">
        <h3>目标租户（{targets.length}）</h3>
        <button
          type="button"
          className="biz-link"
          onClick={() =>
            pick(
              targets.length === enabled.length ? [] : enabled.map((t) => t.id),
            )
          }
        >
          {targets.length === enabled.length ? "取消全选" : "全选可用租户"}
        </button>
      </div>
      <div className="biz-targets">
        {customers.map((t) => (
          <label key={t.id}>
            <input
              disabled={t.state === "已暂停"}
              type="checkbox"
              checked={targets.includes(t.id)}
              onChange={(e) =>
                pick(
                  e.target.checked
                    ? [...targets, t.id]
                    : targets.filter((id) => id !== t.id),
                )
              }
            />
            {t.name}
            <span>{t.state === "已暂停" ? t.state : t.id}</span>
          </label>
        ))}
      </div>
    </CreatePage>
  );
}
function Policies({
  customers,
  log,
  history,
}: { customers: Tenant[] } & History) {
  const [rows, set] = useState(policies);
  const [dispatch, select] = useState<Policy>();
  const col = field<Policy>;
  const customer = (id: string) => customers.find((t) => t.id === id)!.name;
  const receipts = (r: Policy, ids: string[]) => (
    <div className="biz-targets">
      {ids.map((id) => (
        <div key={id}>
          {customer(id)}
          <StatusText
            label={
              r.state === "草稿"
                ? "待下发"
                : r.pending.includes(id)
                  ? "超时"
                  : "已接收"
            }
            tone={
              r.state === "草稿"
                ? "normal"
                : r.pending.includes(id)
                  ? "warning"
                  : "ok"
            }
          />
        </div>
      ))}
    </div>
  );
  return (
    <BusinessList
      title="策略下发"
      view="policies"
      workspace={{
        label: "回执矩阵",
        render: (view) => <ReceiptGrid {...view} customers={customers} />,
      }}
      entity="策略"
      rows={rows}
      help="保存草稿后核对目标租户，再模拟下发。重试仅处理未回执租户。示例不会向实际终端发送策略。"
      tones={{ 草稿: "normal", 待重试: "warning", 已完成: "ok" }}
      columns={[
        col("name", "策略名称"),
        col("rule", "策略类型", { filter: "select" }),
        col("setting", "执行参数", { filter: "select" }),
        col("state", "下发状态"),
        {
          id: "received",
          label: "已回执",
          minWidth: 140,
          value: (r) => r.targets.length - r.pending.length,
          help: "已确认接收的租户数与目标总数。重试不会重复下发给已回执租户。",
          cell: (r) => (
            <span className="biz-receipt">
              <progress
                value={r.targets.length - r.pending.length}
                max={r.targets.length}
              />
              {r.targets.length - r.pending.length} / {r.targets.length}
            </span>
          ),
        },
        {
          id: "total",
          label: "目标数",
          value: (r) => r.targets.length,
          align: "right",
        },
        col("owner", "创建人", { filter: "select" }),
        col("date", "更新日期"),
        col("id", "策略编号"),
      ]}
      customCreate={(finish) => (
        <PolicyForm
          customers={customers}
          close={() => finish(false)}
          save={(data) => {
            const r = {
              ...data,
              id: "PL-" + (2037 + rows.length),
              state: "草稿",
              pending: data.targets,
              owner: "当前用户",
              date: day(),
            };
            set([r, ...rows]);
            log(
              "新增策略",
              r,
              r.setting + " · " + r.targets.length + " 家租户",
            );
            finish(true);
          }}
        />
      )}
      action={(r) => ({
        label: r.state === "草稿" ? "下发" : r.pending.length ? "重试" : "回执",
        run: () => select(r),
      })}
      compact={(r) => (
        <>
          {r.setting} · 已回执 {r.targets.length - r.pending.length}/
          {r.targets.length}
        </>
      )}
      detail={(r) => (
        <>
          <h3>租户回执</h3>
          {receipts(r, r.targets)}
          {history(r)}
        </>
      )}
    >
      {dispatch && (
        <SideDrawer
          title={dispatch.pending.length ? "确认下发" : "下发回执"}
          closeLabel="关闭回执"
          onDismiss={() => select(undefined)}
        >
          <div className="detail-body">
            <h3>
              {dispatch.name} · {dispatch.setting}
            </h3>
            {receipts(
              dispatch,
              dispatch.pending.length ? dispatch.pending : dispatch.targets,
            )}
          </div>
          <footer>
            <span>
              {dispatch.pending.length
                ? "模拟下发，仅在本页生效"
                : "全部租户已接收"}
            </span>
            <Button variant="outline" onClick={() => select(undefined)}>
              关闭
            </Button>
            {!!dispatch.pending.length && (
              <Button
                onClick={() => {
                  const count = dispatch.pending.length;
                  set(
                    rows.map((r) =>
                      r === dispatch
                        ? { ...r, pending: [], state: "已完成", date: day() }
                        : r,
                    ),
                  );
                  log(
                    dispatch.state === "草稿" ? "下发策略" : "重试下发",
                    dispatch,
                    dispatch.pending.map(customer).join("、") +
                      " · " +
                      count +
                      " 家已接收",
                  );
                  select(undefined);
                }}
              >
                确认下发（{dispatch.pending.length}）
              </Button>
            )}
          </footer>
        </SideDrawer>
      )}
    </BusinessList>
  );
}
function Audit({ rows }: { rows: EventRow[] }) {
  const col = field<EventRow>;
  return (
    <BusinessList
      title="审计日志"
      view="audit"
      entity="日志"
      rows={rows}
      help="按本地日期统计近七天的操作。点击日期筛选，拖动或按住 Shift 点击另一日可选取区间，再点同一天取消。可按对象编号追溯本次演示中的操作。"
      tones={{ 成功: "ok", 失败: "critical" }}
      workspace={{
        label: "事件流",
        render: (view) => <EventStream {...view} />,
      }}
      overview={(context) => {
        const { query: q, change } = context;
        const scope = context.without("date.min", "date.max");
        const days = Array.from({ length: 7 }, (_, i) => {
          const date = day(i - 6);
          const rows = scope.filter((r) => r.date === date);
          const failed = rows.filter((r) => r.state === "失败").length;
          return {
            date,
            lower: rows.length - failed,
            upper: failed,
            title: date + " 共 " + rows.length + " 条",
            description:
              "成功 " + (rows.length - failed) + " 条，失败 " + failed + " 条",
          };
        });
        return (
          <div className="audit-overview">
            <AuditModules {...context} />
            <DailyTrend
              className="biz-days"
              caption="近七日操作量"
              bars={days}
              query={{ start: q["date.min"], end: q["date.max"] }}
              selectDates={(start, end) =>
                change({ ...q, "date.min": start, "date.max": end })
              }
            />
          </div>
        );
      }}
      columns={[
        col("name", "操作"),
        col("actor", "操作人", { filter: "select" }),
        col("target", "对象"),
        col("state", "结果"),
        col("date", "操作日期"),
        col("clock", "时间"),
        col("module", "模块", { filter: "select" }),
        col("subject", "对象编号"),
        col("id", "事件编号"),
        col("note", "记录"),
      ]}
      action={(r, _edit, filter) => ({
        label: "追溯",
        run: () => filter({ subject: r.subject }),
      })}
      compact={(r) => (
        <>
          {r.actor} · {r.target} · {r.clock}
        </>
      )}
      detail={(r) => (
        <>
          <h3>同一对象的操作</h3>
          <ActivityTimeline
            items={rows
              .filter((e) => e.subject === r.subject)
              .map((e) => ({
                id: e.id,
                title: e.name + " · " + e.actor,
                time: e.clock,
                description: e.date + " · " + e.note,
              }))}
          />
        </>
      )}
    />
  );
}

export function Operations({
  active,
  notify,
}: {
  active: Example | null;
  notify: (msg: string) => void;
}) {
  const [customers, setCustomers] = useState(tenants);
  const [journal, write] = useState(events);
  const [visited, remember] = useState<Example[]>([]);
  if (active && !visited.includes(active)) remember([...visited, active]);
  function track(module: string): History {
    return {
      log: (name, row, note) => {
        notify(name + "成功 · " + row.name);
        write((previous) => [
          {
            id: "EV-" + (8065 + previous.length),
            module,
            actor: "当前用户",
            subject: row.id,
            target: row.name,
            date: day(),
            clock: time(),
            name,
            note,
            state: "成功",
          },
          ...previous,
        ]);
      },
      history: (r) => {
        const entries = journal.filter((e) => e.subject === r.id);
        return entries.length ? (
          <>
            <h3>操作记录</h3>
            <ActivityTimeline
              items={entries.map((e) => ({
                id: e.id,
                title: e.name + " · " + e.actor,
                time: e.clock,
                description: e.date + " · " + e.note,
              }))}
            />
          </>
        ) : null;
      },
    };
  }
  const pages = {
    mss: <Mss />,
    layouts: <LayoutGallery />,
    tenants: (
      <Tenants rows={customers} set={setCustomers} {...track("租户管理")} />
    ),
    templates: <PolicyTemplates log={track("策略模板").log} />,
    policies: <Policies customers={customers} {...track("策略下发")} />,
    assets: <Assets {...track("资产管理")} />,
    alerts: <Alerts {...track("告警处置")} />,
    audit: <Audit rows={journal} />,
  };
  return (
    <>
      {visited.map((key) => (
        <div key={key} hidden={active !== key}>
          {pages[key]}
        </div>
      ))}
    </>
  );
}
