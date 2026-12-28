import { useState, type ReactNode } from "react";
import { ChevronRight, Search } from "lucide-react";
import { Input } from "./controls";
import { DetailDrawer } from "./detail-drawer";
import { StatusText, ActivityTimeline } from "./records";
import {
  exclusion,
  describe,
  installed,
  type Host,
  type Command,
} from "./mss-model";
import { Action, Tabs, tone, type Context } from "./mss-parts";

export const serviceOf = (h: Host) =>
  ["订单接口", "文件服务", "门户服务"][h.service];
export const siteOf = (h: Host) =>
  Number(h.id.slice(-2)) % 2 ? "生产一区" : "生产二区";
export const business = (h: Host) => serviceOf(h) + " · " + siteOf(h);

export function SearchBox({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
}) {
  return (
    <label className="ms-search">
      <Search size={15} />
      <Input
        aria-label={label}
        type="search"
        placeholder={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}

// 只在客户范围内查找记录。详情的前后翻页遵循当前检索结果。
export function HostDetail({
  ctx,
  rows,
  index,
  pick,
}: {
  ctx: Context;
  rows: Host[];
  index: number;
  pick: (n: number) => void;
}) {
  const host = rows[index];
  if (!host) return null;
  const history = ctx.store.jobs.flatMap((j) =>
    j.results
      .filter((r) => r.id === host.id && r.org === host.org)
      .map((r) => ({
        id: j.id,
        title: j.id + " · " + j.cmd.type,
        time: j.time,
        description: r.error || describe(j.cmd),
      })),
  );
  const facts = [
    ["所属客户", host.org],
    ["业务服务", serviceOf(host)],
    ["部署区域", siteOf(host)],
    ["运行状态", host.state],
    ["操作系统", host.os + " x64"],
    ["主值", ctx.store.owners[host.org]],
    ["软件版本", host.version || "—"],
    ["特征库", host.lib || "—"],
    ["备值", ctx.store.backups[host.org]],
    ["安装授权", host.eligible ? "已授权" : "未授权"],
    ["退役工单", host.approval || "无"],
    ["可回退至", host.previous || "—"],
  ];
  return (
    <DetailDrawer
      title={host.id + " · 资产详情"}
      unit="台"
      index={index}
      count={rows.length}
      onMove={pick}
      onDismiss={() => pick(-1)}
      facts={facts.map(([label, value]) => ({ label, value }))}
    >
      {installed(host) && (
        <>
          <h3>探针防护</h3>
          {host.rules.map((url) => (
            <p key={url}>URL 告警　{url}</p>
          ))}
          {Object.entries(host.patches).map(
            ([name, value]) =>
              value && (
                <p key={name}>
                  {name}　{value}
                </p>
              ),
          )}
          {!host.rules.length && !Object.values(host.patches).some(Boolean) && (
            <p>未发布 URL 规则或虚拟补丁</p>
          )}
        </>
      )}
      <h3>变更记录</h3>
      <ActivityTimeline items={history} />
    </DetailDrawer>
  );
}

type Props = {
  ctx: Context;
  title: string;
  rows: Host[];
  cmd: Command;
  attribute: string;
  value: (h: Host) => ReactNode;
  filter?: (h: Host) => string;
  all?: string;
  initial?: string;
  planned?: Host[];
  onInspect?: (h: Host) => void;
};
export function Objects({
  ctx,
  title,
  rows,
  cmd,
  attribute,
  value,
  filter,
  all = "全部",
  initial,
  planned,
  onInspect,
}: Props) {
  const [query, search] = useState(""),
    [tab, select] = useState(initial || all),
    [current, pick] = useState(-1);
  const group =
    filter ??
    ((h: Host) => (exclusion(ctx.store, h, cmd) ? "暂不可用" : "可执行"));
  const options = Array.from(new Set([all, ...rows.map(group)]));
  const active = options.includes(tab) ? tab : all;
  const shown = rows.filter(
    (h) =>
      (active === all || active === group(h)) &&
      [h.org, h.id, h.os, business(h), h.state, h.lib, h.version]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="ms-objects">
      <div className="ms-filter">
        <h3>
          {title}　{shown.length} 台
        </h3>
        {options.length > 1 && (
          <Tabs values={options} selected={active} onPick={select} />
        )}
        <SearchBox label="编号、客户或服务" value={query} set={search} />
        {(query || active !== all) && (
          <Action
            ctx={ctx}
            targets={planned ? shown.filter((h) => planned.includes(h)) : shown}
            cmd={cmd}
            label={"按结果" + cmd.type}
            secondary
          />
        )}
      </div>
      <div className="ms-scroll">
        <div className="ms-record ms-legend">
          <span>探针 / 资产</span>
          <span>客户</span>
          <span>业务位置</span>
          <span>{attribute}</span>
          <span>状态</span>
          <span>{cmd.type}预检</span>
          <span>操作</span>
        </div>
        {shown.map((h, i) => {
          const why =
            exclusion(ctx.store, h, cmd) ||
            (planned && !planned.includes(h) ? "后续批次" : "");
          return (
            <div key={h.id} className="ms-record">
              <button className="ms-link" onClick={() => pick(i)}>
                {h.id}
              </button>
              <span>{h.org}</span>
              <span>{business(h)}</span>
              <span>{value(h)}</span>
              <StatusText label={h.state} tone={tone(h.state)} />
              <span className={why ? "" : "ms-good"}>{why || "通过"}</span>
              <div className="ms-row">
                <button
                  className="ms-link"
                  onClick={() => (onInspect ? onInspect(h) : pick(i))}
                >
                  {onInspect ? "定位" : "详情"}
                </button>
                <button
                  disabled={!!why}
                  onClick={() => ctx.review({ cmd, targets: [h] })}
                >
                  {cmd.type}
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          );
        })}
        {!shown.length && (
          <p className="ms-blank">
            {rows.length ? "没有匹配对象" : "当前范围没有对象"}　
            {(query || active !== all) && (
              <button
                className="ms-link"
                onClick={() => {
                  search("");
                  select(all);
                }}
              >
                清空筛选
              </button>
            )}
          </p>
        )}
      </div>
      <HostDetail ctx={ctx} rows={shown} index={current} pick={pick} />
    </section>
  );
}

export function Coverage({
  ctx,
  rows,
  checks,
  select,
}: {
  ctx: Context;
  rows: Host[];
  checks: [string, (h: Host) => boolean][];
  select?: (org: string) => void;
}) {
  return (
    <section className="ms-cover">
      {ctx.orgs.map((org) => {
        const subset = rows.filter((h) => h.org === org);
        return (
          <div key={org}>
            <h3>
              {select ? (
                <button className="ms-link" onClick={() => select(org)}>
                  {org}
                </button>
              ) : (
                org
              )}
              　{subset.length} 台
            </h3>
            <div className="ms-track">
              {checks.map(([name, fn]) => (
                <i key={name} style={{ flex: subset.filter(fn).length }} />
              ))}
            </div>
            <div className="ms-row">
              {checks.map(([name, fn]) => (
                <span key={name}>
                  {name} {subset.filter(fn).length}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
