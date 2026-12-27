import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Ban,
  CheckCircle2,
  Copy,
  FilePlus2,
  Globe,
  LockKeyhole,
  Monitor,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Server,
  ShieldCheck,
  ShieldX,
  Trash2,
  Undo2,
  BrickWall,
} from "lucide-react";
import { Button } from "./button";
import { HelpTip } from "./help-tip";
import { SideDrawer } from "./detail-drawer";
import type { Entry } from "./business-list";

const any = "任意";
const zones = [
  "办公区",
  "研发区",
  "访客区",
  "运维区",
  "业务区",
  "数据库区",
  "互联网",
];
const services = [
  "HTTPS · 443",
  "HTTP · 80",
  "SSH · 22",
  "RDP · 3389",
  "MySQL · 3306",
  "DNS · 53",
];
type Flow = { from: string; to: string; service: string };
type Rule = Flow & { name: string; allow: boolean; enabled: boolean };
function rule(
  name: string,
  from: string,
  to: string,
  service: string,
  allow = true,
): Rule {
  return { name, from, to, service, allow, enabled: true };
}
const [office, dev, guest, ops, app, db, wan] = zones;
const [https, http, ssh, rdp, sql, dns] = services;
const isolate = rule("隔离访客终端", guest, any, any, false);
const directDB = rule("禁止直连数据库", any, db, any, false);
const web = rule("访问业务门户", office, app, https);
const remote = rule("远程维护", ops, app, ssh);
const backend = rule("应用读写数据", app, db, sql);
const internet = rule("外网安全浏览", office, wan, https);
const resolve = rule("域名解析", any, wan, dns);
const initial = [
  {
    name: "办公网访问控制",
    icon: Network,
    rules: [isolate, web, remote, backend, directDB, resolve, internet],
  },
  {
    name: "研发环境隔离",
    icon: Monitor,
    rules: [
      rule("研发部署", dev, app, ssh),
      rule("研发接口联调", dev, app, https),
      rule("限制跨区访问", dev, any, any, false),
      web,
    ],
  },
  {
    name: "数据中心边界",
    icon: Server,
    rules: [backend, directDB, remote, rule("远程桌面运维", ops, app, rdp)],
  },
  {
    name: "访客网络",
    icon: Globe,
    rules: [
      rule("访客解析", guest, wan, dns),
      rule("访客上网", guest, wan, https),
      isolate,
    ],
  },
  { name: "最小权限", icon: LockKeyhole, rules: [web, backend], builtin: true },
  {
    name: "互联网出口",
    icon: Globe,
    rules: [resolve, internet, rule("禁止明文访问", any, wan, http, false)],
    builtin: true,
  },
  {
    name: "运维专用通道",
    icon: BrickWall,
    rules: [remote, rule("数据库维护", ops, db, ssh), directDB],
    builtin: true,
  },
].map((t, i) => ({ ...t, id: "TPL-" + (100 + i), version: 1, saved: t.rules }));
type Template = (typeof initial)[number];
const fields = ["from", "to", "service"] as const;
const labels = { from: "源区域", to: "目的区域", service: "服务" };
function covers(r: Rule, f: Flow) {
  return r.enabled && fields.every((k) => r[k] === any || r[k] === f[k]);
}
function ZoneIcon({ zone }: { zone: string }) {
  const Icon =
    zone === wan ? Globe : zone === app || zone === db ? Server : Monitor;
  return <Icon size={28} strokeWidth={1.6} />;
}
function Traffic({
  rules,
  hit,
  flow,
  set,
}: {
  rules: Rule[];
  hit: number;
  flow: Flow;
  set: (flow: Flow) => void;
}) {
  const allow = rules[hit]?.allow ?? false;
  const Shield = allow ? ShieldCheck : ShieldX;
  function select(k: keyof Flow) {
    return (
      <select
        aria-label={"模拟" + labels[k]}
        value={flow[k]}
        onChange={(e) => set({ ...flow, [k]: e.target.value })}
      >
        {(k === "service" ? services : zones).map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    );
  }
  return (
    <section className="pt-flow" aria-label="流量模拟">
      <div className="pt-bar">
        <h3>流量模拟</h3>
        <HelpTip
          label="流量模拟"
          text="切换两端区域或服务，即时检查当前草稿。按规则试算时，“任意”沿用当前值，仍按顺序匹配。仅本地模拟。"
        />
        {rules.length > 0 && (
          <select
            className="pt-test"
            aria-label="按规则试算"
            value=""
            onChange={(e) => {
              const target = rules[Number(e.target.value)];
              set({
                from: target.from === any ? flow.from : target.from,
                to: target.to === any ? flow.to : target.to,
                service: target.service === any ? flow.service : target.service,
              });
            }}
          >
            <option value="" disabled>
              按规则试算
            </option>
            {rules.map((r, i) => (
              <option key={i} value={i}>
                #{i + 1} {r.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="pt-route" data-pass={allow} role="status">
        <div>
          <ZoneIcon zone={flow.from} />
          {select("from")}
        </div>
        <div className="pt-wire">
          {select("service")}
          <ArrowRight />
        </div>
        <div className="pt-gate">
          <Shield size={34} strokeWidth={1.7} />
          <b>{hit < 0 ? "默认拒绝" : "命中 #" + (hit + 1)}</b>
        </div>
        <div className="pt-wire">
          <strong>{allow ? "允许访问" : "拒绝访问"}</strong>
          {allow ? <ArrowRight /> : <Ban />}
        </div>
        <div>
          <ZoneIcon zone={flow.to} />
          {select("to")}
        </div>
      </div>
    </section>
  );
}

const samples = zones.flatMap((from) =>
  zones.flatMap((to) => services.map((service) => ({ from, to, service }))),
);
function Impact({ before, after }: { before: Rule[]; after: Rule[] }) {
  const permits = (rules: Rule[], f: Flow) =>
    rules.find((r) => covers(r, f))?.allow ?? false;
  const changed = samples.filter(
    (f) => permits(before, f) !== permits(after, f),
  );
  const opened = changed.filter((f) => permits(after, f)).length;
  return (
    <section className="pt-impact">
      <div className="pt-bar">
        <h3>访问变化</h3>
        <HelpTip
          label="访问变化"
          text={`对比修改前后的草稿，逐一检查 ${zones.length} 个源区域、${zones.length} 个目的区域与 ${services.length} 种服务的全部组合。只统计允许与拒绝之间的变化。`}
        />
      </div>
      <div role="status" className="pt-bar">
        <span className="pt-action" data-pass="true">
          新增允许 {opened}
        </span>
        <span className="pt-action" data-pass="false">
          新增拒绝 {changed.length - opened}
        </span>
      </div>
      {changed.length > 0 && (
        <details>
          <summary>查看 {changed.length} 个受影响的组合</summary>
          {changed.map((f) => (
            <div key={f.from + f.to + f.service} className="pt-bar">
              {f.from} → {f.to} · {f.service}
              <span className="pt-action" data-pass={permits(after, f)}>
                {permits(after, f) ? "允许" : "拒绝"}
              </span>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
function RuleEditor({
  value,
  index,
  rules,
  close,
  apply,
  remove,
}: {
  value: Rule;
  index: number;
  rules: Rule[];
  close: () => void;
  apply: (next: Rule[]) => void;
  remove?: () => void;
}) {
  const [draft, set] = useState(value);
  const [position, place] = useState(index);
  const rest = rules.filter((_, i) => i !== index);
  const next = rest.slice();
  next.splice(position, 0, { ...draft, name: draft.name.trim() });
  const shadow = next.findIndex((r, i) => i < position && covers(r, draft));
  return (
    <SideDrawer
      title={remove ? "编辑规则 #" + (index + 1) : "新增规则"}
      className="pt-drawer"
      closeLabel="关闭规则"
      onDismiss={close}
    >
      <form
        className="detail-body"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.name.trim()) apply(next);
        }}
      >
        <label>
          规则名称
          <input
            autoFocus
            required
            maxLength={24}
            value={draft.name}
            onChange={(e) => set({ ...draft, name: e.target.value })}
          />
        </label>
        {fields.map((k) => (
          <label key={k}>
            {labels[k]}
            <select
              value={draft[k]}
              onChange={(e) => set({ ...draft, [k]: e.target.value })}
            >
              {[any, ...(k === "service" ? services : zones)].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          插入位置
          <select
            value={position}
            onChange={(e) => place(Number(e.target.value))}
          >
            {rest.map((r, i) => (
              <option key={i} value={i}>
                第 {i + 1} 条 · 在「{r.name}」之前
              </option>
            ))}
            <option value={rest.length}>第 {rest.length + 1} 条 · 末尾</option>
          </select>
        </label>
        <fieldset>
          <legend>命中动作</legend>
          {[true, false].map((pass) => (
            <label key={String(pass)}>
              <input
                type="radio"
                name="action"
                checked={pass === draft.allow}
                onChange={() => set({ ...draft, allow: pass })}
              />
              {pass ? "允许" : "拒绝"}
            </label>
          ))}
        </fieldset>
        {!draft.enabled ? (
          <div>此规则已停用</div>
        ) : (
          shadow >= 0 && (
            <div className="pt-warn">已被第 {shadow + 1} 条规则覆盖</div>
          )
        )}
        <Impact before={rules} after={next} />
        <div className="pt-bar">
          {remove && (
            <button type="button" className="pt-remove" onClick={remove}>
              <Trash2 size={15} />
              删除规则
            </button>
          )}
          <Button disabled={!draft.name.trim()}>应用到草稿</Button>
        </div>
      </form>
    </SideDrawer>
  );
}
function TemplateForm({
  copy,
  names,
  close,
  create,
}: {
  copy?: string;
  names: string[];
  close: () => void;
  create: (name: string) => void;
}) {
  const [value, set] = useState(copy ? copy + " 副本" : "");
  const name = value.trim(),
    duplicate = names.includes(name);
  return (
    <SideDrawer
      title={copy ? "复制模板" : "新建模板"}
      className="pt-drawer"
      closeLabel="关闭模板表单"
      onDismiss={close}
    >
      <form
        className="detail-body"
        onSubmit={(e) => {
          e.preventDefault();
          if (name && !duplicate) create(name);
        }}
      >
        <label>
          模板名称
          <input
            autoFocus
            maxLength={32}
            required
            value={value}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        {duplicate && <div role="alert">模板名称已存在</div>}
        <Button disabled={!name || duplicate}>确认创建</Button>
      </form>
    </SideDrawer>
  );
}

export function PolicyTemplates({
  log,
}: {
  log: (action: string, row: Entry, note: string) => void;
}) {
  const [items, set] = useState(initial);
  const [active, choose] = useState(initial[0].id);
  const [query, search] = useState("");
  const [collapsed, toggle] = useState(false);
  const [modal, open] = useState<number | "new" | "copy" | null>(null);
  const [flow, simulate] = useState<Flow>({
    from: office,
    to: app,
    service: https,
  });
  const current = items.find((t) => t.id === active)!;
  const { rules, builtin, saved } = current;
  const dirty = JSON.stringify(saved) !== JSON.stringify(rules);
  const hit = rules.findIndex((r) => covers(r, flow));
  const visible = items.filter((t) => t.name.includes(query.trim()));
  function update(changes: Partial<Template>) {
    set(items.map((t) => (t === current ? { ...t, ...changes } : t)));
  }
  function record(t: Template, action: string) {
    log(
      action,
      { id: t.id, name: t.name, state: "已保存" },
      "版本 " + t.version + " · " + t.rules.length + " 条规则",
    );
  }
  function create(name: string) {
    const list = modal === "copy" ? rules : [];
    const item = {
      id: "TPL-" + (100 + items.length),
      name,
      rules: list,
      saved: list,
      version: 1,
      icon: Network,
    };
    set([item, ...items]);
    choose(item.id);
    record(item, "创建策略模板");
    search("");
    open(null);
  }
  function move(i: number, d: number) {
    const next = rules.slice();
    next.splice(i + d, 0, ...next.splice(i, 1));
    update({ rules: next });
  }
  const close = () => open(null);
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <div className="pt">
      <div className="pt-work" data-fold={collapsed}>
        {!collapsed && (
          <aside>
            <div className="pt-bar">
              <h2>策略模板</h2>
              <Button onClick={() => open("new")}>
                <Plus />
                新建
              </Button>
            </div>
            <label className="pt-search">
              <Search size={16} />
              <input
                aria-label="搜索模板"
                placeholder="搜索模板"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {!visible.length && (
              <button onClick={() => search("")}>无匹配，清空搜索</button>
            )}
            {[false, true].map((system) => (
              <section key={String(system)}>
                {visible.some((t) => !!t.builtin === system) && (
                  <h3>{system ? "内置模板" : "自定义"}</h3>
                )}
                {visible
                  .filter((t) => !!t.builtin === system)
                  .map((t) => (
                    <button
                      key={t.id}
                      aria-pressed={t === current}
                      onClick={() => choose(t.id)}
                    >
                      <t.icon size={16} />
                      <span>{t.name}</span>
                      {JSON.stringify(t.rules) !== JSON.stringify(t.saved) && (
                        <i aria-label="未保存" />
                      )}
                    </button>
                  ))}
              </section>
            ))}
          </aside>
        )}
        <article>
          <header className="pt-bar">
            <button
              className="pt-fold"
              aria-label={collapsed ? "展开模板库" : "收起模板库"}
              onClick={() => toggle(!collapsed)}
            >
              <Icon size={17} />
            </button>
            <select
              aria-label="选择模板"
              value={active}
              onChange={(e) => choose(e.target.value)}
            >
              {items.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <h2>{current.name}</h2>
            <span className="pt-version" aria-live="polite">
              {builtin
                ? "内置 · 只读"
                : dirty
                  ? "未保存"
                  : "v" + current.version}
            </span>
            <div className="pt-bar pt-tools">
              <Button className="pt-new" onClick={() => open("new")}>
                <FilePlus2 />
                新建
              </Button>
              {dirty && (
                <button
                  aria-label="撤销全部更改"
                  title="撤销全部更改"
                  onClick={() => update({ rules: saved })}
                >
                  <Undo2 size={16} />
                </button>
              )}
              <Button variant="outline" onClick={() => open("copy")}>
                <Copy />
                复制模板
              </Button>
              {!builtin && (
                <Button
                  disabled={!dirty}
                  onClick={() => {
                    const next = {
                      ...current,
                      saved: rules,
                      version: current.version + 1,
                    };
                    update(next);
                    record(next, "保存策略模板");
                  }}
                >
                  保存模板
                </Button>
              )}
            </div>
          </header>
          <Traffic hit={hit} rules={rules} flow={flow} set={simulate} />
          <div className="pt-bar pt-caption">
            {!builtin && (
              <Button onClick={() => open(rules.length)}>
                <Plus />
                新增规则
              </Button>
            )}
            <span>规则顺序</span>
            <HelpTip
              label="规则顺序"
              text="按优先级从上到下检查已启用的规则，首次命中即停止。完全被前序规则覆盖的条件会标出遮挡来源。未命中时默认拒绝。"
            />
            <span className="pt-count">
              已启用 {rules.filter((r) => r.enabled).length} / {rules.length}
            </span>
          </div>
          <ol>
            {rules.map((r, i) => {
              const blocked = r.enabled
                ? rules.findIndex((earlier, j) => j < i && covers(earlier, r))
                : -1;
              const Action = r.allow ? CheckCircle2 : Ban;
              return (
                <li key={i} data-hit={hit === i} data-off={!r.enabled}>
                  <span className="pt-num">{i + 1}</span>
                  <button
                    className="pt-rule"
                    disabled={builtin}
                    title={builtin ? undefined : "编辑规则"}
                    aria-label={(builtin ? "" : "编辑") + r.name}
                    onClick={() => open(i)}
                  >
                    <b>{r.name}</b>
                    <span>
                      {r.from}
                      <ArrowRight size={14} />
                      {r.to}
                    </span>
                    <span>{r.service}</span>
                  </button>
                  <span className="pt-action" data-pass={r.allow}>
                    <Action size={15} />
                    {r.allow ? "允许" : "拒绝"}
                  </span>
                  {!builtin && (
                    <div className="pt-controls">
                      <button
                        aria-label={"上移" + r.name}
                        disabled={!i}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        aria-label={"下移" + r.name}
                        disabled={i === rules.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown />
                      </button>
                      <button
                        role="switch"
                        aria-label={r.name}
                        aria-checked={r.enabled}
                        onClick={() =>
                          update({
                            rules: rules.map((row) =>
                              row === r ? { ...r, enabled: !r.enabled } : row,
                            ),
                          })
                        }
                      >
                        <i />
                      </button>
                    </div>
                  )}
                  {blocked >= 0 && (
                    <div role="status" className="pt-warn">
                      已被第 {blocked + 1} 条规则覆盖
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          <footer className="pt-bar">
            <LockKeyhole size={15} />
            未匹配流量
            <span className="pt-action" data-pass="false">
              <Ban size={15} />
              默认拒绝
            </span>
          </footer>
        </article>
      </div>
      {typeof modal === "number" ? (
        <RuleEditor
          value={
            rules[modal] ?? rule("", flow.from, flow.to, flow.service, false)
          }
          index={modal}
          rules={rules}
          close={close}
          apply={(next) => {
            update({ rules: next });
            close();
          }}
          remove={
            rules[modal]
              ? () => {
                  update({ rules: rules.filter((_, i) => i !== modal) });
                  close();
                }
              : undefined
          }
        />
      ) : (
        modal && (
          <TemplateForm
            copy={modal === "copy" ? current.name : undefined}
            names={items.map((t) => t.name)}
            close={close}
            create={create}
          />
        )
      )}
    </div>
  );
}
