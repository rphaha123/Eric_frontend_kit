import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  Building2,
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
import { Scope, Cloud, useQueue } from "./mss-cloud";
import { byOrg, parseScope } from "./mss-directory";
import { activate, initial, run, summary } from "./mss-model";
import { Preview, type Plan, type Context } from "./mss-parts";
const scenes: [string, string, typeof Activity, ComponentType<Context>][] = [
  ["cloud", "租户运营", Building2, Cloud],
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
  const [orgs, select] = useState(parseScope);
  const [store, set] = useState(() => activate(initial(), orgs)),
    [plan, review] = useState<Plan>(),
    [recent, show] = useState(false);
  const [scene, change] = useState(
    () => new URLSearchParams(location.search).get("scene") || "cloud",
  );
  const [key, title, , Screen] =
    scenes.find((s) => s[0] === scene) ?? scenes[0];
  const pane = useRef<HTMLElement>(null);
  useEffect(() => {
    function back() {
      const restored = parseScope();
      select(restored);
      set((s) => activate(s, restored));
      review(undefined);
      show(false);
      change(new URLSearchParams(location.search).get("scene") || "cloud");
    }
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    const node = pane.current;
    if (!node?.getClientRects().length) return;
    if (node.closest(".mss-app")) {
      document.title = title + " · MSS 安全运营";
      window.scrollTo(0, 0);
    } else node.closest(".stage")?.scrollTo(0, 0);
    node.focus({ preventScroll: true });
  }, [key, title]);
  const scope = orgs.join(",");
  const expired = orgs.filter((o) => !summary(store, o).days);
  const queue = useQueue();
  const ctx: Context = {
    queue,
    store,
    orgs,
    hosts: store.hosts,
    navigate: (names, v) => go(v ?? key, names),
    tenants: orgs.map((org) => ({ id: org, org })),
    review,
  };
  const last = store.jobs[0],
    errors = last?.results.filter((r) => r.error).length;
  function link(v: string, names = orgs) {
    const url = new URL(location.href);
    url.searchParams.set("example", "mss");
    url.searchParams.set("scene", v);
    if (names.length)
      url.searchParams.set(
        "scope",
        names.map((o) => byOrg.get(o)!.id).join(","),
      );
    return url.href;
  }
  function go(v: string, names = orgs) {
    show(false);
    change(v);
    if (names.join() !== scope) {
      select(names);
      set((s) => activate(s, names));
    }
    if (key !== v || names.join() !== scope)
      history.pushState(null, "", link(v, names));
  }
  return (
    <div className="ms" data-large={orgs.length > 3}>
      <div className="ms-top">
        <h2>MSS 安全运营</h2>
        <span>模拟环境</span>
        {key === "cloud" ? (
          <span className="mc-platform">全平台 · 10,000 户</span>
        ) : (
          <Scope ctx={ctx} />
        )}
      </div>
      <div className="ms-shell">
        <nav aria-label="运营场景">
          {scenes.map(([v, title, Icon]) => (
            <a
              key={v}
              href={link(v)}
              aria-current={v === key ? "page" : undefined}
              onClick={(e) => {
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.button !== 0
                )
                  return;
                e.preventDefault();
                go(v);
              }}
            >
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
            </a>
          ))}
        </nav>
        <main ref={pane} tabIndex={-1} aria-label={title}>
          {last && recent && key !== "jobs" && (
            <div role="status" className="ms-notice">
              {last.id} · {last.cmd.type}　成功 {last.results.length - errors}　
              <span className={errors ? "ms-danger" : ""}>失败 {errors}</span>
              <button
                onClick={() =>
                  go(
                    "jobs",
                    key === "cloud"
                      ? [...new Set(last.results.map((r) => r.org))]
                      : orgs,
                  )
                }
              >
                查看回执
                <ChevronRight size={14} />
              </button>
            </div>
          )}
          {key !== "cloud" && expired.length > 0 && (
            <div className="ms-notice ms-danger">
              {expired.join("、")} 服务已到期，仅可查看。
              <button
                onClick={() => {
                  queue.search(
                    expired.length === 1 ? byOrg.get(expired[0])!.id : "",
                  );
                  queue.setTier("全部套餐");
                  queue.setRegion("");
                  queue.filter(5);
                  queue.move(0);
                  go("cloud", expired);
                }}
              >
                管理服务
              </button>
            </div>
          )}
          {key !== "cloud" && !orgs.length ? (
            <p role="alert">租户范围无效，请重新选择租户。</p>
          ) : (
            <Screen
              key={
                (key === "cloud" ? "cloud" : scope) +
                (key === "jobs" ? store.jobs.length : "")
              }
              {...ctx}
            />
          )}
        </main>
      </div>
      {plan && (
        <Preview
          plan={plan}
          store={store}
          close={() => review(undefined)}
          submit={(targets) => {
            set(run(store, targets, plan.cmd, plan.retryOf));
            if (key === "cloud") queue.select([]);
            review(undefined);
            show(true);
          }}
        />
      )}
    </div>
  );
}
