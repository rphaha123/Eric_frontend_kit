import { favorites as customers, byOrg, directory } from "./mss-directory";
export const people = ["周晓", "林悦", "赵松", "何安", "陈明远"];
export const latest = "6.4.2",
  signature = "12.29.03";
export const versions = [latest, "6.4.1", "6.3.8"];
export const libraries = [signature, "12.29.01", "12.28.02", "12.26.01"];
export const internalRisk = "门户会话异常";
export const services = {
  订单接口异常请求: 0,
  文件服务异常上传: 1,
  门户异常访问: 2,
  [internalRisk]: 2,
};
export type Risk = keyof typeof services;
export const risks = Object.keys(services) as Risk[];
export function applicable(store: Store, h: Host, risk: Risk) {
  return (
    h.service === services[risk] &&
    (risk !== internalRisk || store.patchReady.includes(h.org))
  );
}
export type Host = {
  id: string;
  org: string;
  os: string;
  state: "在线" | "异常" | "离线" | "未安装" | "已卸载";
  version: string;
  previous?: string;
  lib: string;
  approval: "已批准" | "待审批" | "";
  eligible: boolean;
  service: number;
  rules: string[];
  reviewRequired: boolean;
  patches: Partial<Record<Risk, "观察" | "拦截">>;
};
export type Target = { id: string; org: string };
export type Command =
  | { type: "复检" | "安装" | "升级" | "回退" | "同步特征库" | "卸载" }
  | { type: "生成补丁" }
  | { type: "扩容" | "续期" | "日志增配"; amount: number }
  | { type: "核实线索"; url: string }
  | { type: "交接"; owner: string; backup?: boolean }
  | {
      type: "生成规则" | "发布 URL" | "撤回 URL";
      url: string;
      manual?: boolean;
    }
  | { type: "启用观察" | "转为拦截" | "撤回补丁"; risk: Risk };
export type Result = Target & { error?: string };
export type Job = {
  id: string;
  time: string;
  cmd: Command;
  results: Result[];
  changes?: Record<string, string>;
  retryOf?: string;
};
export type Store = {
  hosts: Host[];
  snapshots: Record<string, Host[]>;
  logQuota: Record<string, number>;
  capacity: Record<string, number>;
  terms: Record<string, number>;
  backups: Record<string, string>;
  owners: Record<string, string>;
  urls: Record<string, string[]>;
  verified: Record<string, string[]>;
  patchReady: string[];
  jobs: Job[];
};
export const evidence = [
  {
    name: "仿冒登录页",
    url: "https://identity.example.invalid/signin",
    sources: ["邮件沙箱", "终端告警", "邮件沙箱"],
    verified: true,
  },
  {
    name: "异常重定向",
    url: "https://redirect.example.invalid/start",
    sources: ["网关日志", "终端告警"],
    verified: true,
  },
  {
    name: "可疑下载页",
    url: "https://review.example.invalid/file",
    sources: ["分析员上报"],
    verified: false,
  },
  {
    name: internalRisk,
    url: "",
    sources: ["门户日志", "应用审计"],
    verified: true,
  },
];
// 只从本地文本提取地址，不请求 URL。拒绝带凭据或查询串的地址，避免将令牌写入任务。
export function extractUrl(text: string) {
  const matches = text.match(/https?:\/\/[^\s，。；<>"']+/gi) ?? [];
  if (!matches.length) return "";
  const urls = new Set<string>();
  for (const match of matches) {
    try {
      const u = new URL(match);
      if (
        u.username ||
        u.password ||
        u.search ||
        u.hash ||
        u.href.includes("*") ||
        !u.hostname.includes(".")
      )
        return "";
      urls.add(u.href);
    } catch {
      return "";
    }
  }
  return urls.size === 1 ? [...urls][0] : "";
}
export const priorUrls = [
  "https://billing.example.invalid/verify",
  "https://support.example.invalid/auth",
  "https://docs.example.invalid/view",
];
export const seedUrl = "https://notice.example.invalid/update";
function makeHosts(org: string): Host[] {
  const { i: k, assets, used, abnormal, id } = byOrg.get(org)!;
  return Array.from({ length: assets }, (_, i): Host => ({
    id: (["JN", "YH", "XQ"][k] ?? id) + "-" + (1001 + i),
    org,
    os: i % 3 === 0 ? "Linux" : "Windows",
    state:
      i >= used
        ? "未安装"
        : k < 3
          ? i === 12 || i === k + 6
            ? "离线"
            : i === k + 2
              ? "异常"
              : "在线"
          : i < abnormal
            ? i % 2
              ? "异常"
              : "离线"
            : "在线",
    version: i >= used ? "" : versions[(i + k) % 3],
    lib: i >= used ? "" : libraries[(i * k + i) % 4],
    approval: i === used - 2 ? "已批准" : i === used - 1 ? "待审批" : "",
    eligible: i !== assets - 1,
    service: i % 3,
    rules: i < (k % 3) + 2 ? [seedUrl] : [],
    reviewRequired: i === 9,
    patches: i < 3 ? { [risks[i]]: "观察" } : {},
  }));
}
export function activate(store: Store, orgs: string[]): Store {
  return {
    ...store,
    hosts: orgs.flatMap((o) => store.snapshots[o] ?? makeHosts(o)),
  };
}
export function summary(store: Store, org: string) {
  const t = byOrg.get(org)!,
    hosts = store.snapshots[org];
  return {
    ...t,
    gb: store.logQuota[org] ?? t.gb,
    quota: store.capacity[org] ?? t.quota,
    days: store.terms[org] ?? t.days,
    used: hosts ? hosts.filter(installed).length : t.used,
    abnormal: hosts
      ? hosts.filter((h) => h.state === "离线" || h.state === "异常").length
      : t.abnormal,
  };
}
export function initial(): Store {
  const hosts = customers.flatMap(makeHosts);
  const names = directory.map((t) => t.org);
  // 运营组内使用轮班岗位，全平台不把万户集中分配给同一组个人。
  const assigned = (i: number, offset: number) =>
    i < 100
      ? people[(i + offset) % 4]
      : directory[i].group +
        " · " +
        ["甲", "乙", "丙", "丁"][(i + offset) % 4] +
        "岗";
  return {
    hosts,
    snapshots: {},
    logQuota: {},
    capacity: {},
    terms: {},
    backups: Object.fromEntries(
      names.map((c, i) => [c, i < 3 ? people[3] : assigned(i, 1)]),
    ),
    owners: Object.fromEntries(names.map((c, i) => [c, assigned(i, 0)])),
    urls: Object.fromEntries(names.map((c) => [c, [seedUrl, ...priorUrls]])),
    verified: Object.fromEntries(names.map((c) => [c, []])),
    patchReady: [],
    jobs: [
      {
        id: "MS-1002",
        time: "09:14:08",
        cmd: { type: "同步特征库" },
        results: hosts
          .filter((h) => h.id.endsWith("1001") || h.id === "JN-1002")
          .map(({ org, id }) => ({
            org,
            id,
            error: id === "JN-1002" ? "同步超时" : undefined,
          })),
      },
      {
        id: "MS-1001",
        time: "08:50:12",
        cmd: { type: "发布 URL", url: seedUrl },
        results: hosts
          .filter((h) => h.rules.length)
          .map(({ org, id }) => ({ org, id })),
      },
      ...customers.map((org, i): Job => ({
        id: "MS-" + (1000 - i),
        time: "08:0" + (8 - i) + ":00",
        cmd: { type: "交接", owner: people[i] },
        results: [{ org, id: org }],
        changes: { [org]: people[3] + " → " + people[i] },
      })),
      ...risks.slice(0, 3).map((risk, i): Job => ({
        id: "MS-" + (997 - i),
        time: "07:4" + (8 - i) + ":00",
        cmd: { type: "启用观察", risk },
        results: hosts
          .filter((h) => h.patches[risk])
          .map(({ id, org }) => ({ id, org })),
      })),
    ],
  };
}
export const installed = (h: Host) =>
  h.state === "在线" || h.state === "异常" || h.state === "离线";
export function describe(cmd: Command) {
  if ("amount" in cmd)
    return cmd.type === "续期"
      ? "服务期延长 " + cmd.amount + " 天"
      : cmd.type === "日志增配"
        ? "增加 " + cmd.amount + " GB 每日日志额度"
        : "增加 " + cmd.amount + " 个探针席位";
  if ("url" in cmd) return cmd.url;
  if ("owner" in cmd)
    return (cmd.backup ? "备值" : "主值") + "移交给 " + cmd.owner;
  if ("risk" in cmd) return cmd.risk;
  return {
    生成补丁: internalRisk + " · 仅入库，不下发",
    复检: "重新核对心跳与进程",
    安装: "安装探针 " + latest,
    升级: "升级至 " + latest,
    回退: "恢复各探针的上一个软件版本",
    同步特征库: "更新至 " + signature,
    卸载: "停止采集并撤销防护覆盖",
  }[cmd.type];
}
// 预检与执行共用判断。历史任务只保留标识，重试时按最新状态重新核对。
export function exclusion(store: Store, target: Target, cmd: Command): string {
  const { org, id } = target;
  if (!byOrg.has(org)) return "不在服务范围";
  const t = summary(store, org);
  if ("amount" in cmd)
    return !Number.isInteger(cmd.amount) || cmd.amount <= 0 || cmd.amount > 1000
      ? "数量无效"
      : cmd.type !== "续期" && !t.days
        ? "服务已到期"
        : "";
  if (!t.days) return "服务已到期";
  if (cmd.type === "交接")
    return !people.slice(0, -1).includes(cmd.owner)
      ? "人员不可用"
      : (cmd.backup ? store.backups : store.owners)[org] === cmd.owner
        ? "已负责"
        : "";
  if (cmd.type === "生成补丁")
    return store.patchReady.includes(org) ? "已生成" : "";
  if (cmd.type === "核实线索")
    return !evidence.some((e) => !e.verified && e.url === cmd.url)
      ? "无待核实记录"
      : store.verified[org].includes(cmd.url)
        ? "已核实"
        : "";
  if (cmd.type === "生成规则")
    return !store.verified[org].includes(cmd.url) &&
      !(
        cmd.manual &&
        !!cmd.url &&
        extractUrl(cmd.url) === cmd.url &&
        !evidence.some((e) => e.url === cmd.url && !e.verified)
      ) &&
      !evidence.some((e) => e.verified && !!e.url && e.url === cmd.url)
      ? "待核实"
      : store.urls[org].includes(cmd.url)
        ? "已生成"
        : "";
  const h = store.hosts.find((h) => h.org === org && h.id === id);
  if (!h || !h.eligible) return "未授权";
  if (cmd.type === "安装") {
    if (h.state !== "未安装") return "非待安装资产";
    return t.used >= t.quota ? "席位已满" : "";
  }
  if (!installed(h)) return "未部署";
  if (cmd.type === "复检") return h.state === "在线" ? "运行正常" : "";
  if (h.state !== "在线") return h.state;
  switch (cmd.type) {
    case "卸载":
      return h.approval === "已批准" ? "" : "未获退役批准";
    case "升级":
      return h.version === latest ? "已最新" : "";
    case "回退":
      return h.previous ? "" : "无回退版本";
    case "同步特征库":
      return h.lib === signature ? "已最新" : "";
    case "发布 URL":
    case "撤回 URL":
      if (!store.urls[org].includes(cmd.url)) return "该客户无此规则";
      return h.rules.includes(cmd.url) === (cmd.type === "发布 URL")
        ? cmd.type === "发布 URL"
          ? "已发布"
          : "未发布"
        : "";
    case "启用观察":
    case "转为拦截":
    case "撤回补丁":
      if (!applicable(store, h, cmd.risk)) return "服务不匹配";
      if (cmd.type === "撤回补丁") return !h.patches[cmd.risk] ? "未覆盖" : "";
      if (cmd.type === "转为拦截")
        return h.patches[cmd.risk] !== "观察"
          ? "仅限观察中"
          : h.reviewRequired
            ? "样本待复核"
            : "";
      return !h.patches[cmd.risk] ? "" : "已覆盖";
  }
  return "不支持的变更";
}
function apply(h: Host, c: Command): Host {
  switch (c.type) {
    case "复检":
      return { ...h, state: "在线" };
    case "安装":
      return { ...h, state: "在线", version: latest, lib: signature };
    case "卸载":
      return {
        ...h,
        state: "已卸载",
        lib: "",
        version: "",
        previous: undefined,
        rules: [],
        patches: {},
      };
    case "升级":
      return { ...h, previous: h.version, version: latest };
    case "回退":
      return { ...h, version: h.previous!, previous: undefined };
    case "同步特征库":
      return { ...h, lib: signature };
    case "发布 URL":
      return { ...h, rules: [...h.rules, c.url] };
    case "撤回 URL":
      return { ...h, rules: h.rules.filter((u) => u !== c.url) };
    case "启用观察":
    case "转为拦截":
    case "撤回补丁":
      return {
        ...h,
        patches: {
          ...h.patches,
          [c.risk]:
            c.type === "启用观察"
              ? "观察"
              : c.type === "转为拦截"
                ? "拦截"
                : undefined,
        },
      };
    default:
      return h;
  }
}
export function run(
  store: Store,
  targets: Target[],
  cmd: Command,
  retryOf?: string,
): Store {
  const results = planTargets(store, targets, cmd).map(
    ({ org, id, why: invalid }) => {
      // 固定一个首次超时样本，便于演练部分成功与定向重试。
      const timeout =
        cmd.type === "安装" &&
        id === "JN-1017" &&
        !store.jobs.some(
          (j) => j.cmd.type === "安装" && j.results.some((r) => r.id === id),
        );
      return {
        org,
        id,
        error: invalid || (timeout ? "安装回执超时" : undefined),
      };
    },
  );
  const ids = new Set(results.filter((r) => !r.error).map((r) => r.id));
  const next = {
    ...store,
    snapshots: { ...store.snapshots },
    logQuota: { ...store.logQuota },
    capacity: { ...store.capacity },
    terms: { ...store.terms },
    verified: { ...store.verified },
    patchReady: [...store.patchReady],
    owners: { ...store.owners },
    backups: { ...store.backups },
    urls: { ...store.urls },
    hosts: store.hosts.map((h) => (ids.has(h.id) ? apply(h, cmd) : h)),
  };
  for (const { org, error } of results) {
    if (error) continue;
    if (cmd.type === "日志增配")
      next.logQuota[org] = summary(store, org).gb + cmd.amount;
    if (cmd.type === "扩容")
      next.capacity[org] = summary(store, org).quota + cmd.amount;
    if (cmd.type === "续期")
      next.terms[org] = summary(store, org).days + cmd.amount;
    if (cmd.type === "核实线索")
      next.verified[org] = [...store.verified[org], cmd.url];
    if (cmd.type === "生成补丁") next.patchReady.push(org);
    if (cmd.type === "交接") {
      // 原备值接班时交换岗位，始终保留两名不同责任人。
      const primary = cmd.backup ? next.backups : next.owners,
        alternate = cmd.backup ? next.owners : next.backups;
      if (alternate[org] === cmd.owner) alternate[org] = primary[org];
      primary[org] = cmd.owner;
    }
    if (cmd.type === "生成规则") next.urls[org] = [cmd.url, ...store.urls[org]];
  }
  for (const org of new Set(next.hosts.map((h) => h.org)))
    next.snapshots[org] = next.hosts.filter((h) => h.org === org);
  // 留下提交时快照，后续变更不能改写历史回执。
  const changes: Record<string, string> = {};
  for (const r of results) {
    const before = store.hosts.find((h) => h.id === r.id),
      after = next.hosts.find((h) => h.id === r.id);
    if (r.error) {
      changes[r.id] = "未变更";
      continue;
    }
    if ("amount" in cmd) {
      const field =
        cmd.type === "扩容" ? "quota" : cmd.type === "日志增配" ? "gb" : "days";
      changes[r.id] =
        summary(store, r.org)[field] + " → " + summary(next, r.org)[field];
    } else if (cmd.type === "交接") {
      const role = cmd.backup ? "backups" : "owners";
      changes[r.id] = store[role][r.org] + " → " + next[role][r.org];
    } else if (before && after) {
      const snapshot = (h: Host) =>
        cmd.type === "同步特征库"
          ? h.lib
          : cmd.type === "升级" || cmd.type === "回退"
            ? h.version
            : "risk" in cmd
              ? h.patches[cmd.risk] || "未覆盖"
              : "url" in cmd
                ? h.rules.includes(cmd.url)
                  ? "已发布"
                  : "未发布"
                : h.state;
      changes[r.id] = snapshot(before) + " → " + snapshot(after);
    } else changes[r.id] = cmd.type === "核实线索" ? "已核实" : "已入库";
  }
  const job = {
    changes,
    id: "MS-" + (Number(store.jobs[0]?.id.split("-")[1] ?? 1000) + 1),
    time: new Date().toTimeString().slice(0, 8),
    cmd,
    results,
    retryOf,
  };
  return { ...next, jobs: [job, ...store.jobs] };
}

// 同一租户按候选清单顺序分配剩余席位，预检、主按钮和执行使用同一份规则。
export function planTargets(store: Store, targets: Target[], cmd: Command) {
  const available = new Map<string, number>();
  return targets.map(({ org, id }) => {
    let why = exclusion(store, { org, id }, cmd);
    if (!why && cmd.type === "安装") {
      const t = summary(store, org);
      const left = available.get(org) ?? t.quota - t.used;
      if (!left) why = "席位不足";
      else available.set(org, left - 1);
    }
    return { id, org, why };
  });
}
