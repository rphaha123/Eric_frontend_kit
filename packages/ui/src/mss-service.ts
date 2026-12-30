import { useEffect, useState } from "react";
import { directory } from "./mss-directory";
import { people } from "./mss-model";

export const hospital = directory[3].org;
export const start = 9 * 60 + 16;
export const time = (m: number) =>
  [Math.floor(m / 60) % 24, m % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
export const systems = (org: string) =>
  org === hospital
    ? ["门诊挂号", "住院结算", "患者门户"]
    : ["订单接口", "文件服务", "门户服务"];
export type Stage =
  | "待认领"
  | "研判中"
  | "待授权"
  | "客户处理中"
  | "待执行"
  | "待验证"
  | "待验收"
  | "已关闭";
export type Entry = {
  at: number;
  name: string;
  text: string;
  channel: "内部" | "客户" | "证据";
};
export type Incident = {
  id: string;
  org: string;
  system: string;
  title: string;
  level: "P1" | "P2" | "P3";
  source: string;
  owner: string;
  stage: Stage;
  opened: number;
  due: number;
  response?: number;
  delivery?: number;
  gap?: number;
  restored?: number;
  failed?: boolean;
  escalated?: boolean;
  shared: boolean;
  events: Entry[];
  handoff?: string;
  previousShift?: boolean;
  callback?: string;
};
export const agreement = (org: string) =>
  org === hospital ? "监测通报" : "逐次审批";
export const blind = (c: Incident) =>
  c.gap !== undefined && c.restored === undefined;
export function nextStep(c: Incident) {
  if (c.failed) return "联系替补";
  return {
    待认领: "认领案件",
    研判中: agreement(c.org) === "监测通报" ? "发送处置建议" : "申请客户授权",
    待授权: "等待客户决定",
    客户处理中: "等待恢复反馈",
    待执行: "核对批准范围",
    待验证: blind(c) ? "复验采集" : "验证业务恢复",
    待验收: "等待客户验收",
    已关闭: "查看结论",
  }[c.stage];
}
export const clockName = (c: Incident) =>
  !c.response
    ? "首次响应"
    : !c.delivery
      ? "客户通报"
      : c.stage === "待验收"
        ? "验收跟进"
        : "进展更新";
export const event = (
  at: number,
  name: string,
  text: string,
  channel: Entry["channel"] = "客户",
): Entry => ({ at, name, text, channel });
export function report(
  id: string,
  org: string,
  system: string,
  title: string,
  level: Incident["level"],
  now: number,
  callback: string,
): Incident {
  return {
    id,
    org,
    system,
    title,
    level,
    opened: now,
    due: now + (level === "P1" ? 15 : 30),
    owner: "",
    stage: "待认领",
    source: "客户报案",
    callback,
    shared: true,
    events: [event(now, "客户报案", title)],
  };
}
// 样本时钟从早班 09:16 开始，历史承诺与当前跟进截止时间分开计算。
const samples: [
  number,
  number,
  string,
  Incident["level"],
  Stage,
  number,
  string,
][] = [
  [3, 0, "挂号请求超时，审计日志中断", "P1", "待认领", 3, "客户报案"],
  [0, 0, "订单接口访问异常", "P1", "待授权", 7, "主动发现"],
  [1, 1, "文件服务采集延迟", "P2", "研判中", -6, "主动发现"],
  [2, 2, "门户登录失败量上升", "P2", "待认领", 12, "客户报案"],
  [3, 1, "结算服务恢复核对", "P2", "待验收", 34, "客户报案"],
  [5, 2, "门户证书更新后访问异常", "P2", "待验证", 19, "外部通报"],
  [7, 0, "订单日志字段解析失败", "P2", "研判中", 24, "主动发现"],
  [6, 1, "文件网关心跳波动", "P3", "研判中", 43, "主动发现"],
  [8, 2, "门户服务可用性下降", "P1", "待认领", 10, "主动发现"],
  [1, 0, "订单回执缺失", "P2", "客户处理中", 28, "客户报案"],
  [4, 0, "接口调用失败率升高", "P2", "待认领", 21, "主动发现"],
  [0, 2, "门户审计恢复确认", "P3", "待验收", 55, "客户报案"],
  [3, 2, "患者门户访问恢复", "P3", "已关闭", 0, "客户报案"],
  [2, 0, "订单服务日志恢复", "P3", "已关闭", 0, "主动发现"],
];
export function initialIncidents(): Incident[] {
  return samples.map(([tenant, sys, title, level, stage, left, source], i) => {
    const org = directory[tenant].org,
      system = systems(org)[sys],
      opened =
        stage === "待认领"
          ? start + left - (level === "P1" ? 15 : 30)
          : start - 66 - i * 2;
    const c = report(
      "INC-" + (2408 - i),
      org,
      system,
      title,
      level,
      opened,
      "客户值班室",
    );
    c.stage = stage;
    c.source = source;
    c.due = start + left;
    c.shared = source === "客户报案" || !["待认领", "研判中"].includes(stage);
    c.events = [event(opened, source, title, c.shared ? "客户" : "证据")];
    if (i === 0 || i === 2 || i === 6) {
      c.gap = opened - 4;
      c.events.unshift(
        event(
          c.gap,
          "采集缺口",
          system + "审计流超过 5 分钟没有有效记录，探针心跳正常。",
          "证据",
        ),
      );
    }
    if (!i)
      c.events.push(
        event(
          opened + 3,
          "交叉核对",
          "门诊入口连续三个采样点出现超时。核对回拨记录，尚未确认恢复。",
          "证据",
        ),
      );
    if (stage !== "待认领") {
      c.owner = people[i % 4];
      c.response = opened + 5;
      c.events.push(
        event(
          c.response,
          "初步研判",
          "已核对" + system + "告警与服务范围。",
          "内部",
        ),
      );
      if (stage !== "研判中") {
        c.delivery = opened + 9;
        c.events.push(
          event(
            c.delivery,
            stage === "待授权" ? "授权申请" : "服务进展",
            stage === "待授权"
              ? proposal(c)
              : "已核对受影响业务，请确认服务恢复情况。",
          ),
        );
        if (["待验证", "待验收", "已关闭"].includes(stage))
          c.events.push(
            event(opened + 18, "恢复反馈", "业务负责人已确认功能恢复。"),
          );
        if (["待验收", "已关闭"].includes(stage))
          c.events.push(
            event(
              opened + 24,
              "提交验收",
              system + "业务抽检通过，监测数据已恢复。",
            ),
          );
        if (stage === "已关闭")
          c.events.push(event(opened + 30, "客户验收", "客户确认结案。"));
      }
    }
    if ([2, 5, 7].includes(i)) c.previousShift = true;
    return c;
  });
}
export const proposal = (c: Incident) =>
  c.system +
  " · 仅限本次事件的服务恢复与健康检查。影响范围为当前业务，异常时恢复原配置。";
export type Operation =
  | "认领"
  | "指派"
  | "升级"
  | "交班"
  | "接班"
  | "备注"
  | "通报"
  | "替补"
  | "复验采集"
  | "批准"
  | "拒绝"
  | "反馈"
  | "执行"
  | "验证失败"
  | "验证通过"
  | "验收"
  | "驳回"
  | "补充"
  | "确认收到"
  | "更新进展";
export type Change = { op: Operation; text?: string };
export function allowed(c: Incident, op: Operation) {
  if (c.stage === "已关闭") return false;
  switch (op) {
    case "认领":
      return !c.owner;
    case "指派":
      return !c.owner;
    case "升级":
      return !c.escalated;
    case "交班":
      return !!c.owner && !c.handoff;
    case "接班":
      return !!c.handoff;
    case "备注":
      return true;
    case "通报":
      return c.stage === "研判中" && !c.failed;
    case "替补":
      return !!c.failed;
    case "复验采集":
      return blind(c) && !!c.owner;
    case "批准":
    case "拒绝":
      return c.stage === "待授权" && agreement(c.org) === "逐次审批";
    case "反馈":
      return c.stage === "客户处理中";
    case "执行":
      return c.stage === "待执行" && agreement(c.org) === "逐次审批";
    case "验证通过":
      return c.stage === "待验证" && !blind(c);
    case "验证失败":
      return c.stage === "待验证";
    case "验收":
    case "驳回":
      return c.stage === "待验收";
    case "确认收到":
      return !!c.delivery && !c.events.some((e) => e.name === "确认收到");
    case "补充":
      return c.shared;
    case "更新进展":
      return !!c.delivery;
  }
}
// 认领不等于已响应。客户送达、授权、反馈、验证及验收均为独立事件。
export function transition(
  c: Incident,
  { op, text = "" }: Change,
  at: number,
): Incident {
  if (!allowed(c, op)) return c;
  const body = text.trim();
  if (
    [
      "备注",
      "补充",
      "拒绝",
      "驳回",
      "反馈",
      "验证失败",
      "验证通过",
      "更新进展",
      "通报",
      "替补",
    ].includes(op) &&
    !body
  )
    return c;
  const n = { ...c, events: [...c.events] };
  const add = (
    name: string,
    description: string,
    channel: Entry["channel"] = "客户",
  ) => n.events.push(event(at, name, description, channel));
  const internal = (name: string, description: string) =>
    add(name, description, "内部");
  switch (op) {
    case "认领":
    case "指派":
      if (op === "指派" && !people.slice(0, 4).includes(body)) return c;
      n.owner = op === "认领" ? people[0] : body;
      n.stage = "研判中";
      internal(op, n.owner + " 负责本案，等待实质响应。");
      break;
    case "升级":
      n.escalated = true;
      internal("升级协调", "当班经理已收到协作请求。");
      break;
    case "交班":
      if (body === c.owner || !people.slice(0, 4).includes(body)) return c;
      n.handoff = body;
      internal("交接待签收", c.owner + " → " + body + "，原责任保留。");
      break;
    case "接班":
      n.owner = c.handoff!;
      n.handoff = undefined;
      n.previousShift = false;
      internal("交接签收", n.owner + " 已接手。");
      break;
    case "备注":
      internal("内部备注", body);
      break;
    case "通报":
    case "替补": {
      n.response ??= at;
      if (!n.delivery) n.due = c.opened + 30;
      if (c.id === "INC-2408" && op === "通报") {
        n.failed = true;
        internal("主联系人未接通", "本次通报未送达，需改用替补联系链。");
        break;
      }
      n.failed = false;
      n.delivery ??= at;
      n.shared = true;
      n.stage = agreement(c.org) === "监测通报" ? "客户处理中" : "待授权";
      n.due = at + 30;
      add(n.stage === "待授权" ? "授权申请" : "处置建议", body);
      internal(
        "渠道已送达",
        op === "替补" ? "替补联系人 · 客户门户" : "主联系人 · 客户门户",
      );
      break;
    }
    case "批准":
      n.stage = "待执行";
      add("客户批准", "授权本次指定范围内的操作。");
      break;
    case "拒绝":
      n.stage = "研判中";
      add("客户拒绝", body);
      break;
    case "执行":
      n.stage = "待验证";
      add("任务回执", "模拟恢复任务已完成，等待独立验证。");
      break;
    case "复验采集":
      n.restored = at;
      add("采集复验", "已收到新的有效审计记录，业务可用性另行核验。", "证据");
      break;
    case "反馈":
      n.stage = "待验证";
      add("恢复反馈", body);
      break;
    case "验证失败":
      n.stage = "研判中";
      add("复核未通过", body);
      break;
    case "验证通过":
      n.stage = "待验收";
      n.due = at + 60;
      add("提交验收", body);
      break;
    case "验收":
      n.stage = "已关闭";
      add("客户验收", "客户已确认恢复并同意结案。");
      break;
    case "驳回":
      n.stage = "研判中";
      add("验收驳回", body);
      break;
    case "补充":
      add("客户补充", body);
      break;
    case "确认收到":
      add("确认收到", "客户已读本次通报。");
      break;
    case "更新进展":
      add("进展更新", body);
      if (c.stage !== "待验收") n.due = at + 30;
      break;
  }
  return n;
}
export const visibleToClient = (tickets: Incident[], org: string) =>
  tickets
    .filter((c) => c.org === org && c.shared)
    .map((c) => ({
      ...c,
      events: c.events.filter((e) => e.channel === "客户"),
    }));
export function useService() {
  const [items, set] = useState(initialIncidents),
    [tick, advance] = useState(start),
    [filter, choose] = useState("所有待办"),
    [level, selectLevel] = useState("所有等级"),
    [query, search] = useState(""),
    [focus, pick] = useState("INC-2408");
  const [criteria, refine] = useState({
    owner: "",
    source: "",
    stage: "",
    order: "优先级优先",
  });
  const [drafts, write] = useState<Record<string, string>>({});
  useEffect(() => {
    const timer = setInterval(() => advance((n) => n + 1), 60000);
    return () => clearInterval(timer);
  }, []);
  function act(c: Incident, action: Change) {
    set((all) =>
      all.map((item) => (item === c ? transition(item, action, tick) : item)),
    );
  }
  function create(
    org: string,
    system: string,
    title: string,
    priority: Incident["level"],
    callback: string,
    when: string,
  ) {
    const id = "INC-" + (2409 + items.length - samples.length);
    const item = report(id, org, system, title, priority, tick, callback);
    item.events[0].text = "发生时间 " + when + " · " + title;
    set((prev) => [item, ...prev]);
    return id;
  }
  return {
    items,
    tick,
    act,
    create,
    filter,
    choose,
    level,
    selectLevel,
    query,
    search,
    focus,
    pick,
    criteria,
    refine,
    drafts,
    write,
  };
}
