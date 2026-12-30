import { useLayoutEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowUpRight,
  ArrowLeft,
  ShieldCheck,
  Plus,
  MessageSquare,
  Clock3,
  LockKeyhole,
  CircleCheck,
} from "lucide-react";
import { Button } from "./button";
import { SideDrawer } from "./detail-drawer";
import { RecordFacts, StatusText } from "./records";
import { CsvButton, Heading, Tabs, type Context } from "./mss-parts";
import { SearchBox } from "./mss-objects";
import { summary } from "./mss-model";
import { Assignment, Deadline, Events, Level } from "./mss-desk";
import {
  agreement,
  allowed,
  blind,
  clockName,
  nextStep,
  proposal,
  systems,
  time,
  visibleToClient,
  type Incident,
  type Operation,
} from "./mss-service";

const labels: Record<string, string> = {
  通报: "发送通报",
  替补: "联系替补",
  备注: "内部备注",
  更新进展: "发送进展",
  反馈: "反馈恢复结果",
  补充: "补充材料",
  批准: "批准本次操作",
  拒绝: "拒绝授权",
  执行: "模拟执行",
  验证通过: "提交验收",
  验证失败: "验证失败",
  验收: "确认结案",
  驳回: "驳回验收",
  确认收到: "确认收到",
};
const reasons: Partial<Record<Operation, string>> = {
  反馈: "恢复结果与验证依据",
  补充: "补充情况",
  拒绝: "拒绝理由",
  备注: "仅服务团队可见",
  更新进展: "客户可见进展",
  驳回: "未恢复的业务与原因",
  验证通过: "验证依据与残余风险",
  验证失败: "失败原因与下一步",
};
const operatorActions: Operation[] = [
  "通报",
  "替补",
  "复验采集",
  "执行",
  "验证通过",
  "验证失败",
  "更新进展",
  "备注",
];
const customerActions: Operation[] = [
  "批准",
  "拒绝",
  "反馈",
  "验收",
  "驳回",
  "确认收到",
  "补充",
];
function Actions({
  ctx,
  item,
  customer = false,
}: {
  ctx: Context;
  item: Incident;
  customer?: boolean;
}) {
  const { service } = ctx;
  const [action, choose] = useState<Operation>();
  const [error, warn] = useState("");
  const key = item.id + "/" + action;
  const message = action === "通报" || action === "替补";
  const requested = agreement(item.org) === "逐次审批";
  const template = message
    ? requested
      ? proposal(item)
      : item.system +
        "出现服务异常，请业务负责人核对可用性，完成恢复后回传业务验证结果。"
    : "";
  const text = service.drafts[key] ?? template;
  const reason = action && reasons[action];
  const title = (op: Operation) =>
    op === "通报"
      ? requested
        ? "申请客户授权"
        : "发送处置建议"
      : (labels[op] ?? op);
  const buttons = (customer ? customerActions : operatorActions).filter((op) =>
    allowed(item, op),
  );
  const source = service.items.find(
    (c) => c.id === item.id && c.org === item.org,
  )!;
  const close = () => {
    choose(undefined);
    warn("");
  };
  const latestRequest = item.events
    .slice()
    .reverse()
    .find((e) => e.name === "授权申请");
  if (!buttons.length) return <StatusText label="客户已验收" tone="ok" />;
  if (!summary(ctx.store, item.org).days)
    return <p className="ms-danger">服务到期，暂停新操作。</p>;
  return (
    <>
      <div className="sv-action">
        {buttons.map((op, i) => (
          <Button
            key={op}
            variant={
              i || op === "备注" || op === "补充" ? "outline" : "default"
            }
            onClick={() => choose(op)}
          >
            {title(op)}
          </Button>
        ))}
      </div>
      {action && (
        <SideDrawer
          title={title(action)}
          closeLabel="关闭操作"
          onDismiss={close}
        >
          <section className="detail-body">
            <RecordFacts
              items={[
                { label: "服务客户", value: item.org },
                { label: "案件", value: item.id },
                { label: "影响业务", value: item.system },
                { label: "当前状态", value: item.stage },
              ]}
            />
            {message && (
              <div className="sv-block">
                <h3>发送预览</h3>
                <p>
                  收件人　
                  {action === "替补"
                    ? "信息中心 · 替补联系人"
                    : "业务值班室 · 主联系人"}
                </p>
                <p>渠道　客户门户与电话通知</p>
                <p>共享范围　仅当前租户，附带案件编号</p>
              </div>
            )}
            {(action === "批准" || action === "执行" || action === "拒绝") && (
              <div className="sv-block">
                <h3>本次授权范围</h3>
                <p>{latestRequest?.text}</p>
              </div>
            )}
            {action === "验收" && (
              <p className="sv-space">
                确认业务已经恢复，同意以当前验证记录结案。
              </p>
            )}
            {action === "确认收到" && (
              <p className="sv-space">
                仅确认已读，操作授权及结案仍需单独决定。
              </p>
            )}
            {action === "复验采集" && (
              <p className="sv-space">
                模拟读取新的有效审计记录，仅更新采集状态，仍需独立验证业务恢复。
              </p>
            )}
            {(reason || message) && (
              <label className="sv-input">
                {reason ?? "客户可见内容"}
                <textarea
                  autoFocus
                  maxLength={600}
                  rows={6}
                  value={text}
                  onChange={(e) => {
                    const value = e.target.value;
                    service.write((old) => ({ ...old, [key]: value }));
                    warn("");
                  }}
                  aria-invalid={!!error}
                />
                <span role="alert">{error}</span>
              </label>
            )}
          </section>
          <footer>
            <Button variant="outline" onClick={close}>
              取消
            </Button>
            <Button
              onClick={() => {
                if ((reason || message) && !text.trim()) {
                  warn("请填写" + (reason ?? "客户可见内容"));
                  return;
                }
                service.act(source, { op: action, text });
                service.write((old) => {
                  const next = { ...old };
                  delete next[key];
                  return next;
                });
                close();
              }}
            >
              {message || action === "更新进展"
                ? "确认发送"
                : action === "备注"
                  ? "保存备注"
                  : "确认提交"}
            </Button>
          </footer>
        </SideDrawer>
      )}
    </>
  );
}
function useCaseList(list: Incident[], ticket: string, preferred?: Incident) {
  const [query, search] = useState("");
  const [tab, set] = useState("全部");
  const [stage, select] = useState("");
  const reset = () => {
    search("");
    set("全部");
    select("");
  };
  const shown = list.filter(
    (c) =>
      (!stage || stage === c.stage) &&
      (tab === "全部" ||
        (tab === "已结案" ? c.stage === "已关闭" : c.stage !== "已关闭")) &&
      [c.id, c.system, c.title, c.level, c.stage]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const item =
    shown.find((c) => c.id === ticket) ??
    shown.find((c) => c.id === preferred?.id) ??
    shown[0];
  return {
    query,
    search,
    tab,
    set,
    stage,
    select,
    reset,
    shown,
    item,
    total: list.length,
  };
}
function PickList({
  ctx,
  model,
  customer = false,
}: {
  ctx: Context;
  model: ReturnType<typeof useCaseList>;
  customer?: boolean;
}) {
  const {
    query,
    search,
    tab,
    set,
    stage,
    select,
    reset,
    shown,
    item: selected,
    total,
  } = model;
  const strip = useRef<HTMLDivElement>(null);
  // 只滚动案件列表，避免手机切案后整页跳到列表顶部。
  useLayoutEffect(() => {
    const box = strip.current;
    const active = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !active) return;
    const bounds = box.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (row.left < bounds.left || row.right > bounds.right)
      box.scrollLeft += row.left - bounds.left;
    if (row.top < bounds.top || row.bottom > bounds.bottom)
      box.scrollTop += row.top - bounds.top;
  }, [selected?.id, tab, query, stage]);
  return (
    <section className="sv-picker">
      <div className="ms-filter">
        <h3>
          {customer ? "我的案件" : "同户案件"} · {shown.length} / {total}
        </h3>
      </div>
      <SearchBox label="查找案件或业务" value={query} set={search} />
      <div className="sv-case-filter">
        <Tabs
          values={["全部", "未结案", "已结案"]}
          selected={tab}
          onPick={(value) => {
            set(value);
            select("");
          }}
        />
        <select
          aria-label="案件阶段"
          value={stage}
          onChange={(e) => {
            select(e.target.value);
            set("全部");
          }}
        >
          <option value="">全部阶段</option>
          {[
            "待认领",
            "研判中",
            "待授权",
            "客户处理中",
            "待执行",
            "待验证",
            "待验收",
            "已关闭",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <div ref={strip} className="sv-picks">
        {shown.map((c) => (
          <button
            key={c.id}
            aria-pressed={selected?.id === c.id}
            onClick={() => ctx.open(c.org, customer ? "portal" : "cases", c.id)}
          >
            <span className="ms-row">
              <Level item={c} />
              {c.id}
              <span className="sv-end">{time(c.opened)}</span>
            </span>
            <b>{c.title}</b>
            <span className="ms-row">
              {c.system}
              <span className="sv-end">{c.stage}</span>
            </span>
          </button>
        ))}
        {!shown.length && (
          <div className="sv-block">
            没有匹配案件
            <button className="ms-link" onClick={reset}>
              清空筛选
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
function caseOrder(a: Incident, b: Incident) {
  return (
    Number(a.stage === "已关闭") - Number(b.stage === "已关闭") ||
    a.level.localeCompare(b.level) ||
    a.due - b.due
  );
}
function ExportEvents({
  item,
  entries,
  label,
}: {
  item: Incident;
  entries: Incident["events"];
  label: string;
}) {
  return (
    <CsvButton
      label={label}
      file={item.id + "-" + label}
      columns={["案件", "业务", "时间", "类型", "内容"]}
      rows={entries
        .slice()
        .reverse()
        .map((e) => [item.id, item.system, time(e.at), e.name, e.text])}
    />
  );
}
function CaseBody({ ctx, item }: { ctx: Context; item: Incident }) {
  const [tab, set] = useState("完整时间线");
  const { tick } = ctx.service;
  const entries = item.events.filter(
    (e) => tab === "完整时间线" || e.channel === tab,
  );
  const first = item.opened + (item.level === "P1" ? 15 : 30);
  const clocks = [
    ["首次响应", first, item.response],
    ["客户通报", item.opened + 30, item.delivery],
  ] as const;
  return (
    <>
      <section className="sv-investigation">
        <div className="ms-row">
          <Level item={item} />
          <b>{item.id}</b>
          <span className="sv-end">{item.source}</span>
        </div>
        <h2>{item.title}</h2>
        <RecordFacts
          items={[
            { label: "影响业务", value: item.system },
            { label: "接收时间", value: time(item.opened) },
            { label: "负责人", value: item.owner || "待认领" },
            { label: "当前阶段", value: item.stage },
          ]}
        />
        {item.failed && (
          <p role="alert" className="ms-danger sv-space">
            主联系人未接通，通报未送达。请联系信息中心替补。
          </p>
        )}
        {item.handoff && (
          <p className="sv-space">待 {item.handoff} 签收，原责任人继续负责。</p>
        )}
        <div className="sv-tabs ms-row">
          <ExportEvents item={item} entries={entries} label="导出记录" />
          <Tabs
            values={["完整时间线", "证据", "内部", "客户"]}
            selected={tab}
            onPick={set}
          />
        </div>
        <Events items={entries} />
      </section>
      <section className="sv-inspector">
        <h3 className="ms-row">
          <Clock3 size={16} />
          履约时钟
        </h3>
        {clocks.map(([name, due, done]) => (
          <div key={name} className="ms-between">
            <span>
              {name}　{time(due)}
            </span>
            <b
              className={
                (done ?? tick) > due ? "ms-danger" : done ? "ms-good" : ""
              }
            >
              {done ? (
                time(done) + (done > due ? " 逾期" : " 达标")
              ) : name === clockName(item) ? (
                <Deadline item={item} tick={tick} />
              ) : (
                "待完成"
              )}
            </b>
          </div>
        ))}
        {item.delivery && item.stage !== "已关闭" && (
          <div className="sv-clock">
            <span>
              {clockName(item)} {time(item.due)}
            </span>
            <Deadline item={item} tick={tick} />
          </div>
        )}
        <h3 className="ms-sub">响应授权</h3>
        <p className="ms-row">
          <LockKeyhole size={15} />
          {agreement(item.org)} ·{" "}
          {agreement(item.org) === "监测通报"
            ? "由客户处置"
            : item.stage === "待执行"
              ? "已批准"
              : "按次核准"}
        </p>
        <p className="sv-space">回拨　{item.callback || "业务值班室"}</p>
        {item.gap !== undefined && (
          <p className={blind(item) ? "ms-danger" : "ms-good"}>
            采集中断 {(item.restored ?? tick) - item.gap} 分钟 ·{" "}
            {blind(item) ? "待复验" : "已恢复"}
          </p>
        )}
        {!["待认领", "研判中", "待验证"].includes(item.stage) && (
          <h3 className="ms-sub">{nextStep(item)}</h3>
        )}
        {item.stage === "待验证" && blind(item) && (
          <p className="sv-space">采集复验通过后才能提交业务验收。</p>
        )}
        {!!summary(ctx.store, item.org).days && (
          <Assignment ctx={ctx} item={item} />
        )}
        <Actions ctx={ctx} item={item} />
      </section>
    </>
  );
}
export function Cases(ctx: Context) {
  const org = ctx.orgs[0];
  const list = ctx.service.items.filter((c) => c.org === org).sort(caseOrder);
  const model = useCaseList(list, ctx.ticket),
    { item } = model;
  return (
    <>
      <Heading
        name="事件研判"
        help="证据和内部备注只对服务团队可见。首次实质回应、通报送达、客户批准与业务恢复分别记录。"
      >
        <button
          className="ms-link"
          onClick={() => ctx.open(org, "profile", item?.id)}
        >
          服务档案 <ArrowUpRight size={14} />
        </button>
        <Button
          variant="outline"
          onClick={() => ctx.open(org, "portal", item?.id)}
        >
          客户视角
        </Button>
      </Heading>
      {list.length ? (
        <div className="sv-case">
          <PickList ctx={ctx} model={model} />
          {item && <CaseBody key={item.id} item={item} ctx={ctx} />}
        </div>
      ) : (
        <div className="ms-empty">
          <CircleCheck size={26} />
          {org} 当前没有案件
          <Button onClick={() => ctx.open(org, "portal")}>
            前往客户门户报案
          </Button>
        </div>
      )}
    </>
  );
}

const formSchema = z.object({
  system: z.string().min(1),
  when: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "请填写发生时间"),
  impact: z.enum(["P1", "P2", "P3"]),
  title: z.string().trim().min(4, "请至少填写四个字").max(160),
  callback: z.string().trim().min(2, "请填写回拨联系人或分机").max(60),
});
type FormData = z.infer<typeof formSchema>;
function Report({
  ctx,
  close,
  onCreated,
}: {
  ctx: Context;
  close: () => void;
  onCreated: () => void;
}) {
  const org = ctx.orgs[0];
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      system: systems(org)[0],
      impact: "P2",
      when: time(ctx.service.tick),
      callback: "业务值班室",
    },
  });
  return (
    <SideDrawer title="紧急报案" closeLabel="取消报案" onDismiss={close}>
      <form
        id="sv-intake"
        className="detail-body"
        noValidate
        onSubmit={handleSubmit((data) => {
          const id = ctx.service.create(
            org,
            data.system,
            data.title,
            data.impact,
            data.callback,
            data.when,
          );
          close();
          onCreated();
          ctx.open(org, "portal", id);
        })}
      >
        <h3>{org}</h3>
        <div className="sv-report">
          <label className="sv-input">
            受影响业务
            <select {...register("system")}>
              {systems(org).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="sv-input">
            发生时间
            <input type="time" {...register("when")} />
            <span role="alert">{errors.when?.message}</span>
          </label>
          <label className="sv-input">
            影响程度
            <select {...register("impact")}>
              <option value="P1">P1 · 核心业务中断</option>
              <option value="P2">P2 · 部分功能异常</option>
              <option value="P3">P3 · 一般问题</option>
            </select>
          </label>
          <label className="sv-input">
            回拨方式
            <input maxLength={60} {...register("callback")} />
            <span role="alert">{errors.callback?.message}</span>
          </label>
        </div>
        <label className="sv-input">
          异常现象
          <textarea rows={5} maxLength={160} {...register("title")} />
          <span role="alert">{errors.title?.message}</span>
        </label>
      </form>
      <footer>
        <Button variant="outline" onClick={close}>
          取消
        </Button>
        <Button form="sv-intake" type="submit">
          提交报案
        </Button>
      </footer>
    </SideDrawer>
  );
}
export function Portal(ctx: Context) {
  const org = ctx.orgs[0],
    tenant = summary(ctx.store, org);
  const [reporting, show] = useState(false);
  const list = visibleToClient(ctx.service.items, org).sort(caseOrder);
  const waiting = list.filter((c) =>
    ["待验收", "客户处理中", "待授权"].includes(c.stage),
  );
  const model = useCaseList(list, ctx.ticket, waiting[0]),
    { item } = model;
  // 待办始终展示需要决策的原文，客户补充材料不会覆盖授权范围。
  const decision =
    item?.events
      .slice()
      .reverse()
      .find(
        (e) =>
          e.name ===
          (
            {
              待授权: "授权申请",
              待验收: "提交验收",
              客户处理中: "处置建议",
            } as Record<string, string>
          )[item.stage],
      ) ?? item?.events.at(-1);
  return (
    <>
      <header className="sv-portal-head">
        <ShieldCheck size={23} />
        <h2>客户确认门户</h2>
        <b>{org}</b>
        <span className="sv-end">演示环境</span>
        <button
          className="ms-link"
          onClick={() => ctx.open(org, "cases", item?.id)}
        >
          <ArrowLeft size={14} />
          返回服务端演示
        </button>
      </header>
      <div className="sv-client">
        <div className="sv-company">
          <h2>待我处理 · {waiting.length}</h2>
          <Button disabled={!tenant.days} onClick={() => show(true)}>
            <Plus />
            紧急报案
          </Button>
          <span className="sv-end">
            {tenant.tier}　{agreement(org)}　
            {tenant.days ? "服务剩余 " + tenant.days + " 天" : "服务已到期"}
          </span>
        </div>
        <div className="sv-requests">
          {waiting.map((c) => (
            <button
              key={c.id}
              aria-pressed={item === c}
              onClick={() => {
                model.reset();
                ctx.open(org, "portal", c.id);
              }}
            >
              <b>
                {c.stage === "待验收"
                  ? "恢复验收"
                  : c.stage === "待授权"
                    ? "操作授权"
                    : "恢复反馈"}
              </b>{" "}
              {c.system} · {c.id}
              <ArrowUpRight size={15} />
            </button>
          ))}
          {!waiting.length && <span className="ms-good">暂无待确认事项</span>}
        </div>
        <div className="sv-client-grid">
          <PickList ctx={ctx} customer model={model} />
          {item ? (
            <section key={item.id} className="sv-client-body">
              <div className="ms-row">
                <Level item={item} />
                {item.id}
                <StatusText
                  label={item.stage}
                  tone={item.stage === "已关闭" ? "ok" : "warning"}
                />
              </div>
              <h2>{item.title}</h2>
              <p>
                {item.system}　·　{time(item.opened)} 受理　·　{item.source}
              </p>
              <div className="sv-response">
                <h3>
                  {decision?.name}　{decision && time(decision.at)}
                </h3>
                <p>{decision?.text}</p>
                <Actions ctx={ctx} item={item} customer />
              </div>
              <h3 className="ms-sub ms-row">
                <MessageSquare size={16} />
                沟通记录{" "}
                <span className="sv-end">
                  <ExportEvents
                    item={item}
                    entries={item.events}
                    label="导出沟通"
                  />
                </span>
              </h3>
              {item.events.length > 1 ? (
                <Events items={item.events.filter((e) => e !== decision)} />
              ) : (
                <p>暂无其他沟通</p>
              )}
            </section>
          ) : (
            <div className="ms-empty">
              {list.length ? "当前筛选无结果" : "本租户暂无客户案件"}
            </div>
          )}
        </div>
      </div>
      {reporting && (
        <Report ctx={ctx} close={() => show(false)} onCreated={model.reset} />
      )}
    </>
  );
}
