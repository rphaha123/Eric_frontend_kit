import { useState, type ComponentType } from "react";
import {
  Activity,
  Download,
  ArrowUpCircle,
  Database,
  PackageMinus,
  Users,
  ScanSearch,
  Link2,
  ShieldPlus,
  History,
  ChevronRight,
} from "lucide-react";
import { Health, Install, Upgrade, Library, Retire } from "./mss-fleet";
import { Team, Intel, Url, Patch, Jobs } from "./mss-defense";
import { customers, initial, run } from "./mss-model";
import { Preview, Tabs, type Plan, type Context } from "./mss-parts";
const scenes: [string, string, typeof Activity, ComponentType<Context>][] = [
  ["health", "运行巡检", Activity, Health],
  ["install", "批量安装", Download, Install],
  ["upgrade", "软件升级", ArrowUpCircle, Upgrade],
  ["library", "特征库", Database, Library],
  ["retire", "审批卸载", PackageMinus, Retire],
  ["team", "值班团队", Users, Team],
  ["intel", "情报提炼", ScanSearch, Intel],
  ["url", "URL 防护", Link2, Url],
  ["patch", "虚拟补丁", ShieldPlus, Patch],
  ["jobs", "任务回执", History, Jobs],
];
export default function Mss() {
  const [store, set] = useState(initial),
    [scope, select] = useState("全部客户"),
    [plan, review] = useState<Plan>(),
    [recent, show] = useState(false);
  const [scene, change] = useState(
    () => new URLSearchParams(location.search).get("scene") || "health",
  );
  const [key, , , Screen] = scenes.find((s) => s[0] === scene) ?? scenes[0];
  const orgs = scope === "全部客户" ? customers : [scope];
  const ctx: Context = {
    store,
    orgs,
    hosts: store.hosts.filter((h) => orgs.includes(h.org)),
    tenants: orgs.map((org) => ({ id: org, org })),
    review,
  };
  const last = store.jobs[0],
    errors = last?.results.filter((r) => r.error).length;
  function go(v: string) {
    show(false);
    change(v);
    const url = new URL(location.href);
    url.searchParams.set("scene", v);
    history.replaceState(null, "", url);
  }
  return (
    <div className="ms">
      <div className="ms-top">
        <h2>MSS 安全运营</h2>
        <span>模拟环境</span>
        <Tabs
          values={["全部客户", ...customers]}
          selected={scope}
          onPick={(v) => {
            select(v);
            show(false);
          }}
        />
      </div>
      <div className="ms-shell">
        <nav aria-label="运营场景">
          {scenes.map(([v, title, Icon]) => (
            <button key={v} aria-pressed={v === key} onClick={() => go(v)}>
              <Icon size={16} />
              {title}
              {v === "jobs" && (
                <b>
                  {
                    store.jobs.filter((j) =>
                      j.results.some((t) => orgs.includes(t.org)),
                    ).length
                  }
                </b>
              )}
            </button>
          ))}
        </nav>
        <main>
          {last && recent && key !== "jobs" && (
            <div role="status" className="ms-notice">
              {last.id} · {last.cmd.type}　成功 {last.results.length - errors}　
              <span className={errors ? "ms-danger" : ""}>失败 {errors}</span>
              <button onClick={() => go("jobs")}>
                查看回执
                <ChevronRight size={14} />
              </button>
            </div>
          )}
          <Screen
            key={scope + (key === "jobs" ? store.jobs.length : "")}
            {...ctx}
          />
        </main>
      </div>
      {plan && (
        <Preview
          plan={plan}
          store={store}
          close={() => review(undefined)}
          submit={(targets) => {
            set(run(store, targets, plan.cmd, plan.retryOf));
            review(undefined);
            show(true);
          }}
        />
      )}
    </div>
  );
}
