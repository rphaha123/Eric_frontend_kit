import { Download } from "lucide-react";
import { downloadCsv } from "./data-table";
import type { useQueue } from "./mss-cloud";
import { useState, type ReactNode } from "react";
import { Button } from "./button";
import { SideDrawer } from "./detail-drawer";
import { HelpTip } from "./help-tip";
import { StatusText } from "./records";
import {
  describe,
  summary,
  planTargets,
  type Command,
  type Host,
  type Target,
  type Store,
} from "./mss-model";
export type Plan = { cmd: Command; targets: Target[]; retryOf?: string };
export type Context = {
  service: ReturnType<typeof import("./mss-service").useService>;
  ticket: string;
  open: (org: string, scene: string, ticket?: string) => void;
  queue: ReturnType<typeof useQueue>;
  navigate: (names: string[], scene?: string) => void;
  store: Store;
  orgs: string[];
  hosts: Host[];
  tenants: Target[];
  review: (plan: Plan) => void;
};
export const tone = (s: string) =>
  s === "在线" || s === "已完成"
    ? "ok"
    : s === "离线" || s === "失败"
      ? "critical"
      : s === "异常"
        ? "warning"
        : "normal";
export function Heading({
  name,
  help,
  children,
}: {
  name: string;
  help: string;
  children?: ReactNode;
}) {
  return (
    <header className="ms-head">
      <h2>{name}</h2>
      <HelpTip label={name} text={help} />
      <div className="ms-row">{children}</div>
    </header>
  );
}
export function Tabs({
  values,
  selected,
  onPick,
}: {
  values: string[];
  selected: string;
  onPick: (s: string) => void;
}) {
  return (
    <div className="ms-tabs">
      {values.map((v) => (
        <button key={v} aria-pressed={v === selected} onClick={() => onPick(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
export function Count({ title, n }: { title: string; n: ReactNode }) {
  return (
    <div className="ms-count">
      {title}
      <strong>{n}</strong>
    </div>
  );
}
export function Action({
  ctx,
  cmd,
  targets,
  label,
  secondary,
  retryOf,
}: {
  ctx: Context;
  cmd: Command;
  targets: Target[];
  label?: string;
  secondary?: boolean;
  retryOf?: string;
}) {
  const count = planTargets(ctx.store, targets, cmd).filter(
    (t) => !t.why,
  ).length;
  return (
    <Button
      variant={secondary ? "outline" : "default"}
      disabled={!count}
      onClick={() => ctx.review({ cmd, targets, retryOf })}
    >
      {label ?? cmd.type}（{count}）
    </Button>
  );
}
export function Groups({
  ctx,
  children,
}: {
  ctx: Context;
  children: (items: Host[], org: string) => ReactNode;
}) {
  return (
    <>
      {ctx.orgs.map((org) => (
        <section className="ms-group" key={org}>
          <h3>{org}</h3>
          {children(
            ctx.hosts.filter((h) => h.org === org),
            org,
          )}
        </section>
      ))}
    </>
  );
}
export function Preview({
  store,
  plan,
  close,
  submit,
}: {
  store: Store;
  plan: Plan;
  close: () => void;
  submit: (targets: Target[]) => void;
}) {
  const [excluded, omit] = useState<string[]>([]),
    [accept, agree] = useState(false);
  const { cmd, targets } = plan;
  const rows = planTargets(store, targets, cmd);
  const allowed = rows.filter((t) => !t.why),
    selected = allowed.filter((t) => !excluded.includes(t.id));
  const risk = cmd.type === "卸载";
  const all = selected.length === allowed.length;
  return (
    <SideDrawer
      className="ms-preview"
      title={"变更核对 · " + cmd.type}
      closeLabel="关闭核对"
      onDismiss={close}
    >
      <div className="detail-body">
        <h3>{describe(cmd)}</h3>
        <div className="ms-row ms-summary">
          <b>
            已选 {selected.length} / {targets.length}
          </b>
          <span>自动排除 {targets.length - allowed.length}</span>
          <button
            className="ms-link"
            onClick={() => omit(all ? allowed.map((t) => t.id) : [])}
          >
            {all ? "取消全选" : "全选可用"}
          </button>
        </div>
        {risk && (
          <p className="ms-danger">
            卸载后将停止采集，所选终端不再受探针保护。
          </p>
        )}
        {Array.from(new Set(rows.map((t) => t.org))).map((org) => {
          const subset = rows.filter((t) => t.org === org);
          const ids = subset.filter((t) => !t.why).map((t) => t.id);
          const on =
            ids.length > 0 && ids.every((id) => !excluded.includes(id));
          return (
            <section key={org}>
              <h4>
                <label>
                  <input
                    type="checkbox"
                    aria-label={"整组选择" + org}
                    checked={on}
                    disabled={!ids.length}
                    onChange={() =>
                      omit(
                        on
                          ? [...excluded, ...ids]
                          : excluded.filter((id) => !ids.includes(id)),
                      )
                    }
                  />
                  {org}
                </label>
              </h4>
              <div className="ms-checks">
                {subset.map((t) => {
                  const h = store.hosts.find((h) => h.id === t.id);
                  const detail = h
                    ? cmd.type === "回退"
                      ? h.version + " → " + h.previous
                      : cmd.type === "升级"
                        ? h.version
                        : cmd.type === "同步特征库"
                          ? h.lib
                          : h.os
                    : "amount" in cmd
                      ? cmd.type === "日志增配"
                        ? summary(store, org).gb +
                          " GB → " +
                          (summary(store, org).gb + cmd.amount) +
                          " GB"
                        : cmd.type === "扩容"
                          ? summary(store, org).quota +
                            " 席 → " +
                            (summary(store, org).quota + cmd.amount) +
                            " 席"
                          : summary(store, org).days +
                            " 天 → " +
                            (summary(store, org).days + cmd.amount) +
                            " 天"
                      : cmd.type === "交接"
                        ? (cmd.backup ? store.backups : store.owners)[org] +
                          " → " +
                          cmd.owner +
                          ((cmd.backup ? store.owners : store.backups)[org] ===
                          cmd.owner
                            ? " · 主备互换"
                            : "")
                        : "本客户规则";
                  return (
                    <label key={t.id}>
                      <input
                        type="checkbox"
                        disabled={!!t.why}
                        checked={!t.why && !excluded.includes(t.id)}
                        onChange={(e) =>
                          omit(
                            e.target.checked
                              ? excluded.filter((id) => id !== t.id)
                              : [...excluded, t.id],
                          )
                        }
                      />
                      {t.id}
                      <span>{t.why || detail}</span>
                    </label>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <footer>
        {risk ? (
          <label>
            <input
              type="checkbox"
              checked={accept}
              onChange={(e) => agree(e.target.checked)}
            />
            确认防护缺口
          </label>
        ) : (
          <span>模拟执行</span>
        )}
        <Button variant="outline" onClick={close}>
          取消
        </Button>
        <Button
          disabled={!selected.length || (risk && !accept)}
          onClick={() => submit(selected)}
        >
          确认{cmd.type}
        </Button>
      </footer>
    </SideDrawer>
  );
}
export function Results({
  items,
  changes,
}: {
  changes?: Record<string, string>;
  items: (Target & { error?: string })[];
}) {
  return (
    <div className="ms-results">
      {items.map((r) => (
        <div key={r.id}>
          <b>{r.id}</b>
          {r.org}
          <span>{changes?.[r.id] ?? (r.error ? "未变更" : "已生效")}</span>
          <StatusText
            tone={r.error ? "critical" : "ok"}
            label={r.error ?? "已完成"}
          />
        </div>
      ))}
    </div>
  );
}

export function CsvButton({
  label,
  file,
  columns,
  rows,
}: {
  label: string;
  file: string;
  columns: string[];
  rows:
    | (string | number)[][]
    | { length: number; read: () => (string | number)[][] };
}) {
  return (
    <Button
      variant="outline"
      disabled={!rows.length}
      title={label + " · " + rows.length + " 条 CSV"}
      onClick={() =>
        downloadCsv(file, [
          columns,
          ...(Array.isArray(rows) ? rows : rows.read()),
        ])
      }
    >
      <Download />
      {label}
    </Button>
  );
}
