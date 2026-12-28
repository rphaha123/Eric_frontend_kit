import type { Entry } from "./business-list";
export const examples = {
  mss: "MSS 安全运营",
  layouts: "布局选型 · 15 种",
  tenants: "租户管理",
  templates: "策略模板",
  policies: "策略下发",
  assets: "资产管理",
  alerts: "告警处置",
  audit: "审计日志",
} as const;
export type Example = keyof typeof examples;
export function isExample(key: string | null): key is Example {
  return !!key && Object.hasOwn(examples, key);
}
export function day(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("sv-SE");
}
export function time() {
  return new Date().toTimeString().slice(0, 8);
}
export const organizations = [
  "江南精密制造",
  "宁波恒源包装",
  "苏州新程电子",
  "海成机电",
  "安达物流",
  "昆山中瑞金属",
  "嘉兴华信科技",
  "无锡东林五金",
  "湖州成峰纸业",
  "杭州启程电子",
  "星桥供应链",
  "瑞安新材料",
];
export const people = ["陈明远", "林悦", "赵松", "沈亦航", "徐颖", "周正"];
export const zones = ["上海", "苏州", "宁波", "杭州"];
export const maxSeats = 999999;
export const plans = ["标准版", "专业版", "企业版"];
export type Tenant = Entry & {
  plan: string;
  owner: string;
  region: string;
  used: number;
  limit: number;
  expiry: string;
};
export const tenants: Tenant[] = organizations.map((name, i) => {
  const limit = [200, 500, 1000, 100][i % 4];
  return {
    id: "TN-" + (1028 - i),
    name,
    plan: plans[(i + 2) % 3],
    owner: people[i % 6],
    region: zones[i % 4],
    used: Math.floor(limit * [0.86, 0.42, 0.68, 0.94, 0.33, 0.15, 0.78][i % 7]),
    limit,
    expiry: day([14, 180, 90, 8, 62, 270, 120][i % 7]),
    state: i === 5 ? "已暂停" : i % 4 === 2 ? "试用中" : "已启用",
  };
});
export const kinds = ["工作站", "服务器", "网络设备", "移动终端", "外设"];
const models = [
  ["研发工作站", "ThinkStation P3", 0],
  ["边缘计算节点", "PowerEdge R760", 1],
  ["车间交换机", "S5735", 2],
  ["仓储手持终端", "EDA52", 3],
  ["标签打印机", "ZT411", 4],
  ["质检工作站", "Precision 3680", 0],
  ["备份服务器", "ProLiant DL380", 1],
  ["无线接入点", "AP-515", 2],
  ["巡检平板", "Tab Active5", 3],
  ["条码扫描器", "DS2208", 4],
  ["财务工作站", "OptiPlex 7020", 0],
  ["无线控制器", "AC6508", 2],
  ["图形工作站", "Z4 G5", 0],
  ["应用服务器", "PowerEdge R660", 1],
] as const;
export type Asset = Entry & {
  kind: string;
  model: string;
  owner: string;
  site: string;
  serial: string;
  cost: number;
  bought: string;
};
export const assets: Asset[] = models.map(([name, model, k], i) => {
  const owner = i % 3 === 1 ? "" : people[i % 6];
  return {
    name,
    model,
    id: "AS-" + (3018 - i),
    kind: kinds[k],
    owner,
    site: zones[i % 4],
    serial: "CN" + (870241 + i),
    cost: [12800, 38500, 4200, 2690, 3560][k] + i * 60,
    bought: day(-37 - i * 19),
    state: owner ? "使用中" : "在库",
  };
});
export const rules = ["屏幕锁定", "文件留存", "采样周期", "自动备份"] as const;
export const ruleSettings: Record<string, string[]> = {
  屏幕锁定: ["空闲 5 分钟", "空闲 10 分钟", "空闲 15 分钟"],
  文件留存: ["保留 30 天", "保留 90 天", "保留 180 天"],
  采样周期: ["每分钟", "每 5 分钟", "每 15 分钟"],
  自动备份: ["每天 02:00", "每天 04:00", "每周日 02:00"],
};
export type Policy = Entry & {
  rule: string;
  setting: string;
  targets: string[];
  pending: string[];
  owner: string;
  date: string;
};
export const policies: Policy[] = [
  "办公终端自动锁屏",
  "质检记录归档",
  "产线温度采样",
  "财务数据备份",
  "共享工作站锁屏",
  "设备日志归档",
  "能耗采集频率",
  "研发文档备份",
  "仓库终端锁屏",
  "审计数据留存",
].map((name, i) => {
  const targets = tenants
    .filter((t) => t.state !== "已暂停")
    .slice(i % 4, (i % 4) + 3 + (i % 5))
    .map((t) => t.id);
  const rule = rules[i % 4],
    draft = i % 4 === 1,
    pending = draft ? targets : i % 3 === 0 ? targets.slice(-1) : [];
  return {
    id: "PL-" + (2046 - i),
    name,
    rule,
    setting: ruleSettings[rule][i % 3],
    targets,
    pending,
    owner: people[i % 6],
    date: day(-i),
    state: draft ? "草稿" : pending.length ? "待重试" : "已完成",
  };
});
export type Alert = Entry & {
  severity: string;
  asset: string;
  site: string;
  owner: string;
  date: string;
  clock: string;
  reason: string;
  resolution: string;
};
const warnings = [
  ["磁盘空间不足", "严重", "可用空间 3%，低于 10% 阈值"],
  ["备份任务超时", "重要", "任务运行 95 分钟，超过 60 分钟限制"],
  ["端口丢包", "一般", "最近 5 分钟丢包率 2.4%"],
  ["终端失联", "重要", "连续 15 分钟未收到心跳"],
  ["耗材余量低", "一般", "剩余碳带不足 10%"],
  ["内存持续过高", "严重", "连续 10 分钟内存占用超过 95%"],
];
export const alerts: Alert[] = assets.slice(0, 12).map((r, i) => {
  const [name, severity, reason] = warnings[i % 6];
  return {
    id: "AL-" + (4082 - i),
    name,
    severity,
    reason,
    site: r.site,
    asset: r.name,
    owner: i % 3 === 0 ? "" : people[i % 6],
    date: day(-Math.floor(i / 5)),
    clock: 16 - (i % 5) + ":2" + (i % 6),
    state: ["待认领", "处理中", "已解决"][i % 3],
    resolution: i % 3 === 2 ? "已现场复核，指标恢复正常。" : "",
  };
});
export type EventRow = Entry & {
  actor: string;
  module: string;
  target: string;
  date: string;
  clock: string;
  note: string;
  subject: string;
};
export const events: EventRow[] = Array.from({ length: 36 }, (_, i) => {
  const type = i % 4;
  const offset = [4, 12, 17, 20, 27, 30, 36].findIndex((end) => i < end);
  const position = i - [0, 4, 12, 17, 20, 27, 30][offset];
  const row = [
    tenants[i % 12],
    policies[i % 10],
    assets[i % 14],
    alerts[i % 12],
  ][type];
  const failed = i % 7 === 2;
  return {
    id: "EV-" + (8100 - i),
    name: ["查询租户", "查看策略", "导出资产", "查询告警"][type],
    subject: row.id,
    actor: people[(i + Math.floor(i / 6)) % 6],
    module: ["租户管理", "策略下发", "资产管理", "告警处置"][type],
    target: row.name,
    date: day(-offset),
    clock:
      String((offset === 0 ? 8 : 18) - position).padStart(2, "0") +
      ":0" +
      (i % 6) +
      ":12",
    state: failed ? "失败" : "成功",
    note: failed ? "没有该对象的访问权限，操作已拒绝。" : "操作已完成。",
  };
});
