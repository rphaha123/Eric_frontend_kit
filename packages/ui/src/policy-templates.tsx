import { useId, useState } from "react";
import {
  BellRing,
  ChevronDown,
  ChevronRight,
  Copy,
  FilePlus2,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  ShieldCheck,
  Undo2,
  Braces,
  ShoppingBag,
  ScanEye,
  ShieldAlert,
  Trash2,
  SlidersHorizontal,
  Bug,
  FileSearch,
} from "lucide-react";
import { Button } from "./button";
import { HelpTip } from "./help-tip";
import { SideDrawer } from "./detail-drawer";
import type { Entry } from "./business-list";

const groups = [
  {
    name: "Web 攻击防护",
    icon: ShieldCheck,
    items: [
      "SQL 注入",
      "跨站脚本（XSS）",
      "命令注入",
      "路径遍历",
      "服务端请求伪造",
    ],
  },
  {
    name: "文件与协议安全",
    icon: FileSearch,
    items: ["恶意文件上传", "敏感文件访问", "HTTP 协议异常"],
  },
  {
    name: "自动化威胁",
    icon: Bug,
    items: ["扫描器探测", "异常爬虫", "登录频率异常"],
  },
];
const actions = ["关闭", "告警", "拦截"] as const;
type Action = (typeof actions)[number];
const levels = ["高危", "中危", "低危"];
const strengths = ["宽松", "标准", "严格"];
type Detection = {
  name: string;
  action: Action;
  level: string;
  strength: string;
};
type Exception = { name: string; path: string; field: string; reason: string };
type Profile = {
  detections: Detection[];
  exceptions: Exception[];
  scope: string;
  window: string;
  threshold: string;
  cooldown: string;
  minimum: string;
  channels: string[];
};
function profile(block: string[], strength = "标准"): Profile {
  return {
    detections: groups
      .flatMap((g) => g.items)
      .map((name, i) => ({
        name,
        action: block.includes(name) ? "拦截" : "告警",
        level: [0, 1, 2, 4, 5].includes(i) ? "高危" : i === 9 ? "低危" : "中危",
        strength,
      })),
    exceptions: [],
    scope: "来源 IP",
    window: "5 分钟",
    threshold: "10",
    cooldown: "30 分钟",
    minimum: "中危",
    channels: ["站内信"],
  };
}
const standard = [
  "SQL 注入",
  "跨站脚本（XSS）",
  "命令注入",
  "路径遍历",
  "恶意文件上传",
];
const initial = [
  { name: "门户网站防护", icon: Globe, config: profile(standard) },
  {
    name: "开放 API 防护",
    icon: Braces,
    config: profile([
      "SQL 注入",
      "命令注入",
      "服务端请求伪造",
      "HTTP 协议异常",
    ]),
  },
  {
    name: "交易系统防护",
    icon: ShoppingBag,
    config: profile([...standard, "登录频率异常", "扫描器探测"], "严格"),
  },
  { name: "观察模式", icon: ScanEye, config: profile([]), builtin: true },
  {
    name: "标准防护",
    icon: ShieldCheck,
    config: profile(standard),
    builtin: true,
  },
  {
    name: "严格防护",
    icon: ShieldAlert,
    config: profile(
      groups.flatMap((g) => g.items),
      "严格",
    ),
    builtin: true,
  },
].map((t, i) => ({
  ...t,
  id: "WAF-" + (100 + i),
  version: 1,
  saved: t.config,
}));
type Template = (typeof initial)[number];

function Choice({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: string[];
  change: (v: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

function Notifications({
  config: c,
  patch,
  readonly,
}: {
  readonly: boolean;
  config: Profile;
  patch: (p: Partial<Profile>) => void;
}) {
  const [details, expand] = useState(false);
  const eligible = c.detections.filter(
    (d) =>
      d.action !== "关闭" &&
      levels.indexOf(d.level) <= levels.indexOf(c.minimum),
  );
  return (
    <section className="pt-notice">
      <div className="pt-bar">
        <BellRing size={16} />
        <h3>告警通知</h3>
        <HelpTip
          label="告警通知"
          text="告警和拦截都会记录安全事件。仅统计达到风险级别的事件，按所选维度分别累计。静默期间仍记录和防护，不重复通知。"
        />
        <button
          className="pt-more"
          aria-expanded={details}
          onClick={() => expand(!details)}
        >
          <SlidersHorizontal size={15} />
          {c.channels.join("、") || "不通知"}
          {details ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>
      <fieldset disabled={readonly} className="pt-bar">
        <span className="pt-bar">
          同一
          <Choice
            label="聚合维度"
            value={c.scope}
            options={["来源 IP", "受保护站点", "请求路径"]}
            change={(scope) => patch({ scope })}
          />
        </span>
        <span className="pt-bar">
          <Choice
            label="统计周期"
            value={c.window}
            options={["1 分钟", "5 分钟", "15 分钟", "1 小时"]}
            change={(window) => patch({ window })}
          />
          内
        </span>
        <span className="pt-bar">
          <Choice
            label="最低风险"
            value={c.minimum}
            options={levels}
            change={(minimum) => patch({ minimum })}
          />
          及以上
        </span>
        <span className="pt-bar">
          累计
          <Choice
            label="触发次数"
            value={c.threshold}
            options={["1", "3", "5", "10", "20", "50", "100"]}
            change={(threshold) => patch({ threshold })}
          />
          次触发
        </span>
        <span className="pt-bar">
          静默
          <Choice
            label="静默时间"
            value={c.cooldown}
            options={["0 分钟", "5 分钟", "15 分钟", "30 分钟", "1 小时"]}
            change={(cooldown) => patch({ cooldown })}
          />
        </span>
      </fieldset>
      {details && (
        <fieldset disabled={readonly} className="pt-bar pt-channels">
          <span>通知渠道</span>
          {["站内信", "邮件", "企业微信"].map((ch) => (
            <label key={ch}>
              <input
                type="checkbox"
                checked={c.channels.includes(ch)}
                onChange={(e) =>
                  patch({
                    channels: e.target.checked
                      ? [...c.channels, ch]
                      : c.channels.filter((v) => v !== ch),
                  })
                }
              />
              {ch}
            </label>
          ))}
          <span>参与统计 {eligible.length} 项</span>
        </fieldset>
      )}
      {(!eligible.length || !c.channels.length) && (
        <div role="status">
          {!eligible.length
            ? "没有符合通知级别的检测项"
            : "未选择通知渠道，安全事件仅留存记录"}
        </div>
      )}
    </section>
  );
}

function Exceptions({
  name,
  items,
  save,
  close,
  readonly,
}: {
  name: string;
  items: Exception[];
  save: (items: Exception[]) => void;
  close: () => void;
  readonly: boolean;
}) {
  const formId = useId();
  const [list, set] = useState(items);
  const [path, input] = useState("");
  const [field, param] = useState("");
  const [reason, note] = useState("");
  const duplicate = list.some(
    (e) => e.path === path.trim() && e.field === field.trim(),
  );
  const pending = !!(path || field || reason);
  return (
    <SideDrawer
      title={name + " · 误报例外"}
      closeLabel="关闭例外"
      onDismiss={close}
      className="pt-drawer"
    >
      <section className="detail-body">
        <div className="pt-bar">
          <h3>仅对此检测项生效</h3>
          <HelpTip
            label="误报例外"
            text="仅排除精确路径下指定名称的请求参数。其余参数和其他检测项继续检查。不支持通配符。"
          />
        </div>
        {list.map((e, i) => (
          <div className="pt-ex" key={e.path + "?" + e.field}>
            <div>
              <b>
                {e.path} · {e.field}
              </b>
              <p>{e.reason}</p>
            </div>
            {!readonly && (
              <button
                aria-label={"移除" + e.field}
                onClick={() => set(list.filter((_, j) => i !== j))}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
        {!list.length && readonly && <p>未配置例外</p>}
        {!readonly && (
          <form
            id={formId}
            onSubmit={(e) => {
              e.preventDefault();
              if (!pending) return save(list);
              if (duplicate || !reason.trim()) return;
              save([
                ...list,
                {
                  name,
                  path: path.trim(),
                  field: field.trim(),
                  reason: reason.trim(),
                },
              ]);
            }}
          >
            <label>
              精确路径
              <input
                value={path}
                onChange={(e) => input(e.target.value)}
                placeholder="/articles/edit"
                required={pending}
                pattern={"/[^*?#\\s]*"}
                maxLength={150}
              />
            </label>
            <label>
              请求参数
              <input
                value={field}
                onChange={(e) => param(e.target.value)}
                placeholder="content"
                required={pending}
                pattern={"[^*\\s]+"}
                maxLength={64}
              />
            </label>
            <label>
              例外原因
              <input
                value={reason}
                onChange={(e) => note(e.target.value)}
                placeholder="富文本内容误报"
                maxLength={80}
                required={pending}
              />
            </label>
            {duplicate && <div role="alert">该路径和参数已添加</div>}
          </form>
        )}
      </section>
      {!readonly && (
        <footer>
          <Button variant="outline" onClick={close}>
            取消
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={duplicate || (pending && !reason.trim())}
          >
            应用到草稿
          </Button>
        </footer>
      )}
    </SideDrawer>
  );
}

function Protection({
  config,
  patch,
  readonly,
}: {
  config: Profile;
  patch: (v: Partial<Profile>) => void;
  readonly: boolean;
}) {
  const [fold, setFold] = useState<string[]>([]);
  const [editing, edit] = useState("");
  const [filter, show] = useState<Action | "全部">("全部");
  const rules = config.detections;
  const count = (a: Action) => rules.filter((r) => r.action === a).length;
  function change(r: Detection, changes: Partial<Detection>) {
    patch({
      detections: rules.map((row) =>
        r === row ? { ...row, ...changes } : row,
      ),
    });
  }
  return (
    <>
      <Notifications config={config} patch={patch} readonly={readonly} />
      <div className="pt-bar pt-summary">
        <h3>防护检测项</h3>
        <HelpTip
          label="防护动作"
          text="告警仅记录事件，拦截同时阻止请求并记录事件。关闭后停止该项检测。上方通知条件只决定何时发送消息。"
        />
        <div className="pt-bar">
          {(["全部", ...actions] as const).map((a) => (
            <button
              key={a}
              aria-pressed={filter === a}
              onClick={() => {
                show(a);
                setFold([]);
              }}
            >
              {a} {a === "全部" ? rules.length : count(a)}
            </button>
          ))}
        </div>
      </div>
      {filter !== "全部" && !count(filter) && (
        <button className="pt-empty" onClick={() => show("全部")}>
          暂无{filter}项，查看全部
        </button>
      )}
      {groups.map((g) => {
        const rows = rules.filter(
          (r) =>
            g.items.includes(r.name) &&
            (filter === "全部" || filter === r.action),
        );
        if (!rows.length) return null;
        const closed = fold.includes(g.name);
        return (
          <section className="pt-group" key={g.name}>
            <div className="pt-grid pt-heading">
              <button
                aria-expanded={!closed}
                onClick={() =>
                  setFold(
                    closed
                      ? fold.filter((v) => v !== g.name)
                      : [...fold, g.name],
                  )
                }
              >
                {closed ? (
                  <ChevronRight size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
                <g.icon size={16} />
                {g.name} {rows.length}
              </button>
              {!closed && (
                <>
                  <span>风险级别</span>
                  <span>
                    灵敏度
                    <HelpTip
                      label="灵敏度"
                      text="严格模式覆盖更多可疑特征，也可能增加误报。宽松模式只检查高置信度特征。"
                    />
                  </span>
                  <span>防护动作</span>
                  <span>误报例外</span>
                </>
              )}
            </div>
            {!closed &&
              rows.map((r) => {
                const disabled = readonly || r.action === "关闭";
                const n = config.exceptions.filter(
                  (e) => e.name === r.name,
                ).length;
                return (
                  <div key={r.name} className="pt-grid pt-detection">
                    <b>{r.name}</b>
                    <fieldset disabled={disabled} data-level={r.level}>
                      <i />
                      <Choice
                        label={r.name + "风险级别"}
                        options={levels}
                        value={r.level}
                        change={(level) => change(r, { level })}
                      />
                    </fieldset>
                    <fieldset disabled={disabled}>
                      <Choice
                        label={r.name + "灵敏度"}
                        options={strengths}
                        value={r.strength}
                        change={(strength) => change(r, { strength })}
                      />
                    </fieldset>
                    <div
                      role="group"
                      className="pt-segment"
                      aria-label={r.name + "防护动作"}
                    >
                      {actions.map((a) => (
                        <button
                          disabled={readonly}
                          key={a}
                          data-action={a}
                          aria-pressed={r.action === a}
                          onClick={() => change(r, { action: a })}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                    <button
                      className="pt-link"
                      aria-label={r.name + "误报例外"}
                      onClick={() => edit(r.name)}
                    >
                      {n ? n + " 项" : readonly ? "查看" : "例外"}
                      <ChevronRight size={13} />
                    </button>
                  </div>
                );
              })}
          </section>
        );
      })}
      {editing && (
        <Exceptions
          name={editing}
          readonly={readonly}
          items={config.exceptions.filter((e) => e.name === editing)}
          close={() => edit("")}
          save={(list) => {
            patch({
              exceptions: [
                ...config.exceptions.filter((e) => e.name !== editing),
                ...list,
              ],
            });
            edit("");
          }}
        />
      )}
    </>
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
  create: (name: string, base: Profile) => void;
}) {
  const bases = initial.filter((t) => t.builtin);
  const [base, selectBase] = useState(bases[0].name);
  const [value, set] = useState(copy ? copy.slice(0, 29) + " 副本" : "");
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
          if (name && !duplicate)
            create(name, bases.find((t) => t.name === base)!.config);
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
        {!copy && (
          <label>
            防护基线
            <Choice
              label="防护基线"
              value={base}
              options={bases.map((t) => t.name)}
              change={selectBase}
            />
          </label>
        )}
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
  const [modal, open] = useState<"new" | "copy" | null>(null);
  const current = items.find((t) => t.id === active)!;
  const { config, builtin, saved } = current;
  const dirty = JSON.stringify(saved) !== JSON.stringify(config);

  const visible = items.filter((t) =>
    t.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function update(changes: Partial<Template>) {
    set(items.map((t) => (t === current ? { ...t, ...changes } : t)));
  }
  function record(t: Template, action: string) {
    log(
      action,
      { id: t.id, name: t.name, state: "已保存" },
      "版本 " +
        t.version +
        " · " +
        t.config.detections.filter((d) => d.action !== "关闭").length +
        " 个检测项启用",
    );
  }
  function create(name: string, base: Profile) {
    const list = modal === "copy" ? config : base;
    const item = {
      id: "WAF-" + (100 + items.length),
      name,
      config: list,
      saved: list,
      version: 1,
      icon: ShieldCheck,
    };
    set([item, ...items]);
    choose(item.id);
    record(item, "创建策略模板");
    search("");
    open(null);
  }
  const close = () => open(null);
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <div className="pt">
      <div className="pt-work" data-fold={collapsed}>
        {!collapsed && (
          <aside>
            <div className="pt-bar">
              <h2>WAF 模板</h2>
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
                      {JSON.stringify(t.config) !== JSON.stringify(t.saved) && (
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
                  onClick={() => update({ config: saved })}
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
                      saved: config,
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
          <Protection
            key={active}
            config={config}
            readonly={!!builtin}
            patch={(changes) => update({ config: { ...config, ...changes } })}
          />
        </article>
      </div>
      {modal && (
        <TemplateForm
          copy={modal === "copy" ? current.name : undefined}
          names={items.map((t) => t.name)}
          close={close}
          create={create}
        />
      )}
    </div>
  );
}
