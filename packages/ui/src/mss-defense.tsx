import { useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  Link2,
  ShieldCheck,
  FileSearch,
  UsersRound,
} from "lucide-react";
import { StatusText } from "./records";
import {
  Action,
  Count,
  Groups,
  Heading,
  Results,
  Tabs,
  type Context,
} from "./mss-parts";
import {
  describe,
  extractUrl,
  evidence,
  installed,
  people,
  risks,
  internalRisk,
  applicable,
  type Risk,
} from "./mss-model";
export function Team(ctx: Context) {
  const [owner, pick] = useState(people[3]);
  return (
    <>
      <Heading
        name="值班团队"
        help="主值负责所选客户的告警接收与升级协调。交接仅更新值班责任，不扩展客户访问权限。每个客户必须有一名主值。"
      >
        <Action
          ctx={ctx}
          targets={ctx.tenants}
          cmd={{ type: "交接", owner }}
          label="移交主值"
        />
      </Heading>
      <div className="ms-team">
        <section>
          <h3>客户责任区</h3>
          {ctx.orgs.map((org) => (
            <div className="ms-duty" key={org}>
              <b>{org}</b>
              <span>{ctx.store.owners[org]}</span>
              <ArrowRight size={16} />
              <strong>{owner}</strong>
            </div>
          ))}
        </section>
        <section>
          <h3>接班人员</h3>
          {people.map((p, i) => {
            const n = ctx.orgs.filter(
              (org) => ctx.store.owners[org] === p,
            ).length;
            return (
              <button
                key={p}
                disabled={i === 4}
                aria-pressed={p === owner}
                onClick={() => pick(p)}
              >
                <span>{p[0]}</span>
                <b>{p}</b>
                <meter
                  aria-label={p + "负责客户数"}
                  min={0}
                  max={ctx.orgs.length}
                  value={n}
                />
                {n} 户
                <StatusText
                  label={i === 4 ? "休假" : i === 3 ? "机动" : "在岗"}
                  tone={i === 4 ? "normal" : "ok"}
                />
              </button>
            );
          })}
        </section>
      </div>
    </>
  );
}
export function Intel(ctx: Context) {
  const [index, pick] = useState(0);
  const [raw, write] = useState("");
  const url = extractUrl(raw);
  const event = raw
    ? {
        name: "内部研判",
        url,
        sources: ["人工录入"],
        verified: !!url && !evidence.some((e) => e.url === url && !e.verified),
      }
    : evidence[index];
  const patch = event.name === internalRisk;
  const sources = Array.from(new Set(event.sources));
  return (
    <>
      <Heading
        name="情报提炼"
        help="来自内部研判库的脱敏样本。相同来源去重，核实过的 URL 可生成告警规则，已关联服务的风险可生成虚拟补丁。此处不自动发布。"
      >
        <Action
          ctx={ctx}
          targets={ctx.tenants}
          cmd={
            patch
              ? { type: "生成补丁" }
              : { type: "生成规则", url: event.url, manual: !!raw }
          }
        />
      </Heading>
      <label className="ms-import">
        内部研判记录
        <textarea
          aria-label="内部研判记录"
          maxLength={1024}
          rows={2}
          placeholder="粘贴已核实的记录，提取一个不含凭据、查询串和片段的 HTTP(S) 地址"
          value={raw}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      {raw && !url && (
        <p role="alert" className="ms-danger">
          需要一个有效的脱敏 URL，请移除凭据、查询串、片段和通配符。
        </p>
      )}
      <div className="ms-intel">
        <section>
          <h3>候选线索</h3>
          {evidence.map((e, i) => (
            <button
              key={i}
              aria-pressed={!raw && i === index}
              onClick={() => {
                write("");
                pick(i);
              }}
            >
              <FileSearch size={16} />
              {e.name}
              <ChevronRight size={14} />
            </button>
          ))}
        </section>
        <section>
          <h3>证据合并</h3>
          <div className="ms-evidence">
            {sources.map((source) => (
              <div className="ms-between" key={source}>
                {source}
                <b>× {event.sources.filter((v) => v === source).length}</b>
              </div>
            ))}
          </div>
          <p>
            {event.sources.length} 条记录 · {sources.length} 个来源
          </p>
        </section>
        <aside>
          <div className="ms-row">
            {patch ? <ShieldCheck size={17} /> : <Link2 size={17} />}
            <h3>{patch ? "虚拟补丁" : "URL 检测规则"}</h3>
          </div>
          <code>{patch ? internalRisk : event.url}</code>
          <p>{patch ? "门户服务 · 入库后需启用观察" : "精确匹配 · 仅告警"}</p>
          <StatusText
            label={
              event.verified
                ? raw
                  ? "人工录入 · 提交即确认核实"
                  : "已核实"
                : "待核实，不能生成"
            }
            tone={event.verified ? "ok" : "warning"}
          />
          <p>
            {patch ? "已有补丁" : "已有规则"}{" "}
            {
              ctx.orgs.filter((o) =>
                patch
                  ? ctx.store.patchReady.includes(o)
                  : ctx.store.urls[o].includes(event.url),
              ).length
            }{" "}
            / {ctx.orgs.length} 户
          </p>
        </aside>
      </div>
    </>
  );
}
export function Url(ctx: Context) {
  const urls = Array.from(new Set(ctx.orgs.flatMap((o) => ctx.store.urls[o])));
  const [selected, pick] = useState("");
  const url = urls.includes(selected) ? selected : urls[0];
  const hosts = ctx.hosts.filter(installed);
  return (
    <>
      <Heading
        name="URL 防护"
        help="仅在已生成该规则的客户内发布，精确匹配后告警。未生成、非在线和已发布对象自动跳过。撤回只影响当前规则。"
      >
        <Action
          ctx={ctx}
          cmd={{ type: "发布 URL", url }}
          targets={hosts}
          label="批量发布"
        />
        <Action
          ctx={ctx}
          cmd={{ type: "撤回 URL", url }}
          targets={hosts.filter((h) => h.rules.includes(url))}
          secondary
          label="撤回"
        />
      </Heading>
      <div className="ms-url">
        <section>
          <h3>内部规则库</h3>
          {urls.map((u) => (
            <button key={u} aria-pressed={u === url} onClick={() => pick(u)}>
              <Link2 size={16} />
              {u}
            </button>
          ))}
        </section>
        <section>
          <h3>探针覆盖 · 仅告警</h3>
          <Groups ctx={ctx}>
            {(items, org) => {
              const all = items.filter(installed),
                n = all.filter((h) => h.rules.includes(url)).length;
              return ctx.store.urls[org].includes(url) ? (
                <div className="ms-row">
                  <progress
                    aria-label={org + "覆盖进度"}
                    max={all.length}
                    value={n}
                  />
                  <b>
                    {n} / {all.length}
                  </b>
                </div>
              ) : (
                <span>此客户未生成</span>
              );
            }}
          </Groups>
        </section>
      </div>
    </>
  );
}
export function Patch(ctx: Context) {
  const [risk, pick] = useState<Risk>(risks[0]);
  const ready = ctx.orgs.filter((o) => ctx.store.patchReady.includes(o));
  const targets = ctx.hosts.filter(
    (h) => installed(h) && applicable(ctx.store, h, risk),
  );
  return (
    <>
      <Heading
        name="虚拟补丁"
        help="模拟应用层临时防护，不改变主机软件。仅对受影响的在线探针启用。观察后才可转为拦截，支持直接撤回。"
      />
      <div className="ms-risklist">
        {risks
          .filter((r) => r !== internalRisk || ready.length)
          .map((item) => (
            <button
              key={item}
              aria-pressed={risk === item}
              onClick={() => pick(item)}
            >
              <ShieldCheck size={18} />
              {item}
            </button>
          ))}
      </div>
      {risk === internalRisk && <p>已生成补丁的客户　{ready.join("、")}</p>}
      <div className="ms-stages">
        {["未覆盖", "观察", "拦截"].map((stage, i) => {
          const items = targets.filter(
            (t) => (t.patches[risk] ?? "未覆盖") === stage,
          );
          return (
            <section key={stage}>
              <Count title={stage} n={items.length + " 台"} />
              {i < 2 && <ArrowRight size={18} />}
              <div>
                {items.map((h) => (
                  <span
                    key={h.id}
                    className={h.state === "在线" ? "" : "ms-danger"}
                  >
                    {h.id}
                  </span>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <div className="ms-row">
        <Action ctx={ctx} targets={targets} cmd={{ type: "启用观察", risk }} />
        <Action
          ctx={ctx}
          targets={targets}
          secondary
          cmd={{ type: "转为拦截", risk }}
        />
        <Action
          ctx={ctx}
          targets={targets.filter((h) => !!h.patches[risk])}
          secondary
          cmd={{ type: "撤回补丁", risk }}
        />
      </div>
    </>
  );
}
export function Jobs(ctx: Context) {
  const [id, pick] = useState(""),
    [filter, set] = useState("全部结果");
  const jobs = ctx.store.jobs
    .map((j) => ({
      ...j,
      results: j.results.filter((r) => ctx.orgs.includes(r.org)),
    }))
    .filter((j) => j.results.length);
  const job = jobs.find((j) => j.id === id) ?? jobs[0];
  if (!job)
    return (
      <div className="ms-empty">
        <UsersRound size={25} />
        当前客户暂无变更任务
      </div>
    );
  const failed = job.results.filter((r) => r.error);
  const items = filter === "仅失败" ? failed : job.results;
  return (
    <>
      <Heading
        name="任务回执"
        help="展示当前客户范围内的结果。重试生成独立任务并保留原始失败记录。已完成或已不符合条件的对象不会重复执行。"
      >
        <Action
          ctx={ctx}
          cmd={job.cmd}
          targets={failed}
          retryOf={job.id}
          label="重试失败项"
        />
      </Heading>
      <div className="ms-jobs">
        <nav>
          {jobs.map((j) => (
            <button
              key={j.id}
              aria-pressed={job.id === j.id}
              onClick={() => {
                pick(j.id);
                set("全部结果");
              }}
            >
              <b>{j.cmd.type}</b>
              <time>{j.time}</time>
              <span>{j.id}</span>
              <StatusText
                label={j.results.some((t) => t.error) ? "有失败" : "已完成"}
                tone={j.results.some((t) => t.error) ? "critical" : "ok"}
              />
            </button>
          ))}
        </nav>
        <section>
          <div className="ms-between">
            <h3>
              {job.id} · {job.cmd.type}
            </h3>
            <Tabs
              values={["全部结果", "仅失败"]}
              selected={filter}
              onPick={set}
            />
          </div>
          <p>{describe(job.cmd)}</p>
          {job.retryOf && <p>重试来源　{job.retryOf}</p>}
          <div className="ms-row">
            成功 {job.results.length - failed.length}　失败 {failed.length}
          </div>
          {items.length ? <Results items={items} /> : <p>没有失败对象</p>}
        </section>
      </div>
    </>
  );
}
