export const customers = ["江南制造", "远航物流", "星桥科技"];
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
  patches: Partial<Record<Risk, "观察" | "拦截">>;
};
export type Target = { id: string; org: string };
export type Command =
  | { type: "复检" | "安装" | "升级" | "回退" | "同步特征库" | "卸载" }
  | { type: "生成补丁" }
  | { type: "交接"; owner: string }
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
  retryOf?: string;
};
export type Store = {
  hosts: Host[];
  owners: Record<string, string>;
  urls: Record<string, string[]>;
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
export const seedUrl = "https://notice.example.invalid/update";
export function initial(): Store {
  const hosts = customers.flatMap((org, k) =>
    Array.from({ length: 20 }, (_, i): Host => ({
      id: ["JN", "YH", "XQ"][k] + "-" + (1001 + i),
      org,
      os: i % 3 === 0 ? "Linux" : "Windows",
      state:
        i >= 16
          ? "未安装"
          : i === 12 || i === k + 6
            ? "离线"
            : i === k + 2
              ? "异常"
              : "在线",
      version: i >= 16 ? "" : versions[(i + k) % 3],
      lib: i >= 16 ? "" : libraries[(i * k + i) % 4],
      previous: undefined,
      approval: i === 14 ? "已批准" : i === 15 ? "待审批" : "",
      eligible: i !== 19,
      service: i % 3,
      rules: i < k + 2 ? [seedUrl] : [],
      patches: i < 3 ? { [risks[i]]: "观察" } : {},
    })),
  );
  return {
    hosts,
    owners: Object.fromEntries(customers.map((c, i) => [c, people[i]])),
    urls: Object.fromEntries(customers.map((c) => [c, [seedUrl]])),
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
    ],
  };
}
export const installed = (h: Host) =>
  h.state === "在线" || h.state === "异常" || h.state === "离线";
export function describe(cmd: Command) {
  if ("url" in cmd) return cmd.url;
  if ("owner" in cmd) return "主值移交给 " + cmd.owner;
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
  if (!customers.includes(org)) return "不在服务范围";
  if (cmd.type === "交接")
    return !people.slice(0, -1).includes(cmd.owner)
      ? "人员不可用"
      : store.owners[org] === cmd.owner
        ? "已负责"
        : "";
  if (cmd.type === "生成补丁")
    return store.patchReady.includes(org) ? "已生成" : "";
  if (cmd.type === "生成规则")
    return !(
      cmd.manual &&
      !!cmd.url &&
      extractUrl(cmd.url) === cmd.url &&
      !evidence.some((e) => e.url === cmd.url && !e.verified)
    ) && !evidence.some((e) => e.verified && !!e.url && e.url === cmd.url)
      ? "待核实"
      : store.urls[org].includes(cmd.url)
        ? "已生成"
        : "";
  const h = store.hosts.find((h) => h.org === org && h.id === id);
  if (!h || !h.eligible) return "未授权";
  if (cmd.type === "安装") return h.state === "未安装" ? "" : "非待安装资产";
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
        return h.patches[cmd.risk] === "观察" ? "" : "仅限观察中";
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
  const results = targets.map(({ org, id }) => {
    const invalid = exclusion(store, { org, id }, cmd);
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
  });
  const ids = new Set(results.filter((r) => !r.error).map((r) => r.id));
  const next = {
    ...store,
    patchReady: [...store.patchReady],
    owners: { ...store.owners },
    urls: { ...store.urls },
    hosts: store.hosts.map((h) => (ids.has(h.id) ? apply(h, cmd) : h)),
  };
  for (const { org, error } of results) {
    if (error) continue;
    if (cmd.type === "生成补丁") next.patchReady.push(org);
    if (cmd.type === "交接") next.owners[org] = cmd.owner;
    if (cmd.type === "生成规则") next.urls[org] = [cmd.url, ...store.urls[org]];
  }
  const job = {
    id: "MS-" + (1001 + store.jobs.length),
    time: new Date().toTimeString().slice(0, 8),
    cmd,
    results,
    retryOf,
  };
  return { ...next, jobs: [job, ...store.jobs] };
}
