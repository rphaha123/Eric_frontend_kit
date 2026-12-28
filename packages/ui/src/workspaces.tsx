import { useId, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Check,
  Clock3,
  CircleDashed,
  CalendarClock,
  Gauge,
  ChevronRight,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Input } from "./controls";
import { Button } from "./button";
import { HelpTip, TooltipButton } from "./help-tip";
import { FieldError } from "./create-page";
import { SideDrawer } from "./detail-drawer";
import { RecordFacts, StatusText, UsageMeter } from "./records";
import type { PageView, Scope } from "./business-list";
import {
  day,
  plans,
  maxSeats,
  zones,
  type Tenant,
  type Asset,
  type Alert,
  type Policy,
  type EventRow,
} from "./example-data";

const fmt = (n: number) => n.toLocaleString("zh-CN");
const rate = (used: number, total: number) =>
  total ? Math.round((used / total) * 100) : 0;
function Seats({ rows }: { rows: Tenant[] }) {
  const total = rows.reduce((n, r) => n + r.limit, 0),
    used = rows.reduce((n, r) => n + r.used, 0);
  return (
    <>
      <span>
        {fmt(used)} / {fmt(total)}
      </span>
      <UsageMeter label="席位使用率" warningAt={85} value={rate(used, total)} />
    </>
  );
}
export function TenantCapacity({
  rows,
  without,
  query: q,
  change,
}: Scope<Tenant>) {
  const peers = without("plan"),
    due = day(30);
  return (
    <section className="seat-summary">
      <div className="seat-plans">
        <div className="seat-total">
          <span className="kit-with-help">
            已分配 / 总席位
            <HelpTip
              label="席位总量"
              text="按当前结果汇总已分配席位与上限。各套餐保留其他查询条件，点击可切换套餐。"
            />
          </span>
          <Seats rows={rows} />
        </div>
        {plans.map((plan) => (
          <button
            key={plan}
            aria-pressed={q.plan === plan}
            onClick={() => change({ ...q, plan: q.plan === plan ? "" : plan })}
          >
            <b>{plan}</b>
            <Seats rows={peers.filter((r) => r.plan === plan)} />
          </button>
        ))}
      </div>
      <div className="seat-focus">
        <button
          aria-pressed={q["rate.min"] === "85"}
          onClick={() =>
            change({ ...q, "rate.min": q["rate.min"] === "85" ? "" : "85" })
          }
        >
          <Gauge size={16} />
          使用率 ≥ 85%
          <strong>
            {
              without("rate.min").filter((r) => rate(r.used, r.limit) >= 85)
                .length
            }
          </strong>
        </button>
        <button
          aria-pressed={q["expiry.max"] === due && q["expiry.min"] === day()}
          onClick={() => {
            const on = q["expiry.max"] === due && q["expiry.min"] === day();
            change({
              ...q,
              "expiry.min": on ? "" : day(),
              "expiry.max": on ? "" : due,
            });
          }}
        >
          <CalendarClock size={16} />
          30 天内到期
          <strong>
            {
              without("expiry.min", "expiry.max").filter(
                (r) => r.expiry >= day() && r.expiry <= due,
              ).length
            }
          </strong>
        </button>
      </div>
    </section>
  );
}

export function QuotaEditor({
  row,
  save,
  close,
}: {
  row: Tenant;
  save: (limit: number) => void;
  close: () => void;
}) {
  const min = Math.max(row.used, 1),
    id = useId();
  const schema = z.object({
    limit: z
      .number({ error: "请输入席位上限" })
      .int("请输入整数")
      .min(min, "席位上限最小值为 " + min)
      .max(maxSeats, "席位上限不得超过 " + maxSeats),
  });
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { limit: row.limit },
  });
  const limit = watch("limit"),
    valid = schema.safeParse({ limit }).success;
  const input = register("limit", { valueAsNumber: true });
  const control = useRef<HTMLInputElement | null>(null);
  return (
    <SideDrawer
      title={"调整配额 · " + row.name}
      onDismiss={close}
      closeLabel="关闭配额调整"
      className="quota-editor"
    >
      <form
        id={id}
        className="detail-body"
        noValidate
        onSubmit={handleSubmit(({ limit }) => save(limit))}
      >
        <RecordFacts
          items={[
            { label: "当前上限", value: fmt(row.limit) },
            { label: "已分配", value: fmt(row.used) },
            { label: "套餐", value: row.plan },
            { label: "到期日期", value: row.expiry },
          ]}
        />
        <label>
          席位上限
          <Input
            autoFocus
            type="number"
            min={min}
            {...input}
            ref={(el) => {
              input.ref(el);
              control.current = el;
            }}
            aria-invalid={!!errors.limit}
            aria-describedby={errors.limit ? id + "-error" : undefined}
          />
        </label>
        {errors.limit && control.current && (
          <FieldError
            id={id + "-error"}
            control={control.current}
            message={errors.limit.message!}
          />
        )}
        <div className="quota-result" aria-live="polite">
          调整后可用 <b>{valid ? fmt(limit - row.used) : "—"}</b> 席
          <UsageMeter
            label="调整后使用率"
            warningAt={85}
            value={valid ? rate(row.used, limit) : null}
          />
        </div>
      </form>
      <footer>
        <Button variant="outline" onClick={close}>
          取消
        </Button>
        <Button form={id} type="submit" disabled={limit === row.limit}>
          保存
        </Button>
      </footer>
    </SideDrawer>
  );
}

export function Inventory({ rows, without, query: q, change }: Scope<Asset>) {
  const peers = without("site");
  return (
    <section className="inventory">
      <h3 className="kit-with-help">
        <MapPin size={15} />
        所属地
        <HelpTip
          label="地域盘点"
          text="按当前分类、状态及其余条件汇总各地数量。原值合计仅统计当前结果。"
        />
      </h3>
      <div>
        {zones.map((site) => {
          const items = peers.filter((r) => r.site === site);
          return (
            <button
              key={site}
              aria-pressed={q.site === site}
              onClick={() =>
                change({ ...q, site: q.site === site ? "" : site })
              }
            >
              {site}
              <b>{items.length}</b>
            </button>
          );
        })}
      </div>
      <h3>原值合计（元）</h3>
      <strong>
        {fmt(rows.reduce((n, r) => n + Math.round(r.cost * 100), 0) / 100)}
      </strong>
    </section>
  );
}

export function ReceiptGrid({
  rows,
  actions,
  open,
  customers,
}: PageView<Policy> & { customers: Tenant[] }) {
  // 矩阵只展示本页涉及的租户，同名缩写追加租户编号以便分辨。
  const targets = customers.filter((t) =>
    rows.some((r) => r.targets.includes(t.id)),
  );
  return (
    <table className="receipts" aria-label="策略回执矩阵">
      <thead>
        <tr>
          <th>策略 / 已回执</th>
          <th>状态</th>
          {targets.map((t) => (
            <th key={t.id}>
              <TooltipButton
                className="recipient"
                label={t.name}
                text={t.name + " · " + t.id}
              >
                {targets.filter(
                  (other) => other.name.slice(0, 2) === t.name.slice(0, 2),
                ).length > 1
                  ? t.id
                  : t.name.slice(0, 2)}
              </TooltipButton>
            </th>
          ))}
          <th className="dt-actions">
            操作
            <HelpTip
              label="回执状态"
              text="对勾代表已接收，时钟代表超时，虚线圆代表草稿尚未下发。横线表示不在目标范围。"
            />
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>
              <button className="biz-link" onClick={() => open(r)}>
                {r.name}
              </button>
              <span>
                {r.targets.length - r.pending.length} / {r.targets.length}
              </span>
            </td>
            <td>
              <StatusText
                label={r.state}
                tone={
                  r.state === "待重试"
                    ? "warning"
                    : r.state === "已完成"
                      ? "ok"
                      : "normal"
                }
              />
            </td>
            {targets.map((t) => {
              const pending = r.pending.includes(t.id),
                draft = r.state === "草稿";
              const Icon = draft ? CircleDashed : pending ? Clock3 : Check;
              const state = draft ? "待下发" : pending ? "超时" : "已接收";
              return (
                <td key={t.id}>
                  {r.targets.includes(t.id) ? (
                    <span
                      className="receipt-mark"
                      data-state={state}
                      title={t.name + " · " + r.setting + " · " + state}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span className="sr-only">{t.name + " · " + state}</span>
                    </span>
                  ) : (
                    <span aria-label="未包含">—</span>
                  )}
                </td>
              );
            })}
            <td className="dt-actions">
              <div>{actions(r)}</div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function IncidentQueue({
  rows,
  actions,
  open,
  history,
}: PageView<Alert> & { history: (r: Alert) => ReactNode }) {
  const [id, choose] = useState("");
  const selected = rows.find((r) => r.id === id) ?? rows[0];
  return (
    <div className="incidents">
      <table aria-label="告警处置队列">
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} data-selected={r === selected}>
              <td>
                <button
                  aria-pressed={r === selected}
                  onClick={() => choose(r.id)}
                >
                  <StatusText
                    label={r.severity}
                    tone={
                      r.severity === "严重"
                        ? "critical"
                        : r.severity === "重要"
                          ? "warning"
                          : "normal"
                    }
                  />
                  <b>{r.name}</b>
                  <time>
                    {r.date.slice(5)} {r.clock}
                  </time>
                  <span>
                    {r.asset} · {r.site}
                  </span>
                  <span>{r.state}</span>
                </button>
              </td>
              <td className="dt-actions" onClickCapture={() => choose(r.id)}>
                <div>{actions(r)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <section aria-label="当前告警" className="incident-preview">
        <button className="biz-link" onClick={() => open(selected)}>
          {selected.id}
          <ChevronRight size={14} />
        </button>
        <h3>{selected.name}</h3>
        <p>{selected.reason}</p>
        <RecordFacts
          items={[
            { label: "资产", value: selected.asset },
            { label: "地域", value: selected.site },
            { label: "时间", value: selected.date + " " + selected.clock },
            { label: "处理人", value: selected.owner || "待认领" },
          ]}
        />
        {selected.resolution && <p>{selected.resolution}</p>}
        {history(selected)}
      </section>
    </div>
  );
}

export function AuditModules({ without, query: q, change }: Scope<EventRow>) {
  const peers = without("module"),
    modules = [...new Set(peers.map((r) => r.module))];
  return (
    <div className="audit-modules">
      {modules.map((mod) => (
        <button
          key={mod}
          aria-pressed={mod === q.module}
          onClick={() => change({ ...q, module: q.module === mod ? "" : mod })}
        >
          {mod}
          <b>{peers.filter((r) => r.module === mod).length}</b>
        </button>
      ))}
    </div>
  );
}
export function EventStream({ rows, open, actions }: PageView<EventRow>) {
  return (
    <table aria-label="操作事件流" className="event-stream">
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.id} data-failed={r.state === "失败"}>
            <td>
              <time dateTime={r.date + "T" + r.clock}>
                {rows[i - 1]?.date !== r.date && <b>{r.date}</b>}
                {r.clock}
              </time>
            </td>
            <td>
              <div className="event-line">
                <span>{r.actor}</span>
                <ArrowRight size={14} />
                <button className="biz-link" onClick={() => open(r)}>
                  {r.name}
                </button>
                <strong>{r.target}</strong>
              </div>
              {r.state === "失败" && <p>{r.note}</p>}
            </td>
            <td>
              <StatusText
                label={r.state}
                tone={r.state === "失败" ? "critical" : "ok"}
              />
            </td>
            <td className="dt-actions">
              <div>{actions(r)}</div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
