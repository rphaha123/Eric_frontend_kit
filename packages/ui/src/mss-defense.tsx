import { HostDetail, Objects, SearchBox, Coverage } from "./mss-objects";
import { ActivityTimeline, RecordFacts } from "./records";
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
  exclusion,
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
  const [owner, pick] = useState(people[3]),
    [role, setRole] = useState("主值");
  const backup = role === "备值";
  const duty = backup ? ctx.store.backups : ctx.store.owners;
  const alternate = backup ? ctx.store.owners : ctx.store.backups;
  return (
    <>
      <Heading
        name="值班团队"
        help="主值负责所选客户的告警接收与升级协调。交接仅更新值班责任，不扩展客户访问权限。每个客户必须有一名主值。"
      >
        <Action
          ctx={ctx}
          targets={ctx.tenants}
          cmd={{ type: "交接", owner, backup }}
          label={"移交" + role}
        />
      </Heading>
      <div className="ms-filter">
        <Tabs values={["主值", "备值"]} selected={role} onPick={setRole} />
        <span>接班人　{owner}</span>
        <span>
          主备互换　{ctx.orgs.filter((o) => alternate[o] === owner).length} 户
        </span>
      </div>
      <div className="ms-team">
        <section>
          <h3>客户责任区</h3>
          {ctx.orgs.map((org) => (
            <div className="ms-duty" key={org}>
              <b>{org}</b>
              <span>{duty[org]}</span>
              <ArrowRight size={16} />
              <strong>{owner}</strong>
              <span>
                {alternate[org] === owner
                  ? "主备互换"
                  : duty[org] === owner
                    ? "已负责"
                    : "移交"}
              </span>
            </div>
          ))}
        </section>
        <section>
          <h3>当前接班组 · 全平台{role}负载</h3>
          {people.map((p, i) => {
            const n = Object.keys(duty).filter((org) => duty[org] === p).length;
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
                  max={Math.max(100, n)}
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
      <h3 className="ms-sub">当前班次 · 客户责任与待办</h3>
      <div className="ms-roster">
        {ctx.orgs.map((org) => {
          const hosts = ctx.hosts.filter((h) => h.org === org);
          return (
            <section key={org}>
              <h3>{org}</h3>
              <div className="ms-between">
                主值　{ctx.store.owners[org]}
                <span>备值　{ctx.store.backups[org]}</span>
              </div>
              <div className="ms-between">
                异常 / 离线
                <b>
                  {hosts.filter((h) => h.state === "异常").length} /{" "}
                  {hosts.filter((h) => h.state === "离线").length} 台
                </b>
              </div>
              <div className="ms-between">
                待部署 · 已授权
                <b>
                  {
                    hosts.filter((h) => h.state === "未安装" && h.eligible)
                      .length
                  }{" "}
                  台
                </b>
              </div>
              <div className="ms-between">
                待审批退役
                <b>{hosts.filter((h) => h.approval === "待审批").length} 份</b>
              </div>
              <Action
                ctx={ctx}
                targets={[{ org, id: org }]}
                cmd={{ type: "交接", owner, backup }}
                label={"仅移交本户" + role}
                secondary
              />
            </section>
          );
        })}
      </div>
      <h3 className="ms-sub">交接记录</h3>
      <ActivityTimeline
        items={ctx.store.jobs
          .filter((j) => j.cmd.type === "交接")
          .flatMap((j) =>
            j.results
              .filter((r) => ctx.orgs.includes(r.org))
              .map((r) => ({
                time: j.time,
                id: j.id + r.org,
                title: r.org + " · " + describe(j.cmd),
                description: j.id + "　" + j.changes?.[r.id],
              })),
          )}
      />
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
  const known = ctx.orgs.filter((o) =>
    ctx.store.verified[o].includes(event.url),
  );
  const needsReview =
    !!event.url && !event.verified && known.length < ctx.orgs.length;
  const [source, select] = useState("全部来源");
  const sources = Array.from(new Set(event.sources));
  return (
    <>
      <Heading
        name="情报提炼"
        help="来自内部研判库的脱敏样本。相同来源去重，核实过的 URL 可生成告警规则，已关联服务的风险可生成虚拟补丁。此处不自动发布。"
      >
        {needsReview && (
          <Action
            ctx={ctx}
            targets={ctx.tenants}
            cmd={{ type: "核实线索", url: event.url }}
            label="标记已核实"
            secondary
          />
        )}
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
          onChange={(e) => {
            write(e.target.value);
            select("全部来源");
          }}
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
                select("全部来源");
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
              known.length
                ? "已核实 " + known.length + " 户"
                : event.verified
                  ? raw
                    ? "人工录入 · 提交即确认核实"
                    : "已核实"
                  : "待核实，不能生成"
            }
            tone={event.verified || known.length ? "ok" : "warning"}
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
      <div className="ms-split">
        <section>
          <div className="ms-filter">
            <h3>来源记录</h3>
            <Tabs
              values={["全部来源", ...sources]}
              selected={source}
              onPick={select}
            />
          </div>
          <ActivityTimeline
            items={event.sources.flatMap((name, i) =>
              source === "全部来源" || source === name
                ? [
                    {
                      id: String(i),
                      time: raw ? "本次录入" : "09:" + (42 - i * 7),
                      title: name + " · " + event.name,
                      description: raw
                        ? url || "待校验"
                        : (
                            {
                              邮件沙箱: "邮件链接重定向至相同落地页",
                              终端告警: "终端访问记录与候选地址一致",
                              网关日志: "网关记录到跨域跳转",
                              分析员上报: "单一来源，需人工交叉核实",
                              门户日志: "门户会话异常重复出现",
                              应用审计: "应用侧已核对受影响服务",
                            } as Record<string, string>
                          )[name],
                    },
                  ]
                : [],
            )}
          />
        </section>
        <section>
          <h3>客户核实与入库</h3>
          {ctx.orgs.map((o) => (
            <div className="ms-between" key={o}>
              <b>
                {o} · {ctx.store.owners[o]}
              </b>
              <span>
                {raw && event.verified
                  ? "提交时确认"
                  : event.verified || known.includes(o)
                    ? "已核实"
                    : "待核实"}
              </span>
              <span>
                {(
                  patch
                    ? ctx.store.patchReady.includes(o)
                    : ctx.store.urls[o].includes(event.url)
                )
                  ? "已入库"
                  : "未入库"}
              </span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
export function Url(ctx: Context) {
  const [query, search] = useState("");
  const urls = Array.from(new Set(ctx.orgs.flatMap((o) => ctx.store.urls[o])));
  const [selected, pick] = useState("");
  const choices = urls.filter((u) =>
    u.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const url = choices.includes(selected) ? selected : choices[0];
  const hosts = url ? ctx.hosts.filter(installed) : [];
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
          <SearchBox label="查找规则地址" value={query} set={search} />
          {!choices.length && <p>未匹配规则，请修改搜索条件</p>}
          {choices.map((u) => (
            <button key={u} aria-pressed={u === url} onClick={() => pick(u)}>
              <Link2 size={16} />
              {u}
            </button>
          ))}
        </section>
        {url && (
          <section>
            <h3>探针覆盖 · 仅告警</h3>
            <code>{url}</code>
            <p>
              精确匹配　
              {ctx.store.jobs.some(
                (j) =>
                  j.cmd.type === "生成规则" &&
                  j.cmd.url === url &&
                  j.results.some((r) => ctx.orgs.includes(r.org)),
              )
                ? "内部研判"
                : "预置情报库"}
              　已发布 {hosts.filter((h) => h.rules.includes(url)).length} 台
            </p>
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
        )}
      </div>
      <Objects
        ctx={ctx}
        title="发布范围"
        key={url}
        rows={hosts}
        cmd={{ type: "发布 URL", url }}
        attribute="规则覆盖"
        value={(h) => (h.rules.includes(url) ? "已发布" : "未发布")}
        filter={(h) =>
          !ctx.store.urls[h.org].includes(url)
            ? "未入库"
            : h.rules.includes(url)
              ? "已发布"
              : !exclusion(ctx.store, h, { type: "发布 URL", url })
                ? "待发布"
                : "暂缓"
        }
      />
    </>
  );
}
export function Patch(ctx: Context) {
  const [selected, open] = useState(-1);
  const [risk, pick] = useState<Risk>(risks[0]);
  const ready = ctx.orgs.filter((o) => ctx.store.patchReady.includes(o));
  const targets = ctx.hosts.filter(
    (h) => installed(h) && applicable(ctx.store, h, risk),
  );
  return (
    <>
      <Heading
        name="虚拟补丁"
        help="模拟应用层临时防护，不改变主机软件。仅对受影响的在线探针启用。观察后才可转为拦截，待复核样本自动排除。样本量为模拟回放结果，支持直接撤回。"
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
      <RecordFacts
        items={[
          { label: "防护对象", value: risk },
          {
            label: "来源",
            value: risk === internalRisk ? "内部研判" : "预置防护库",
          },
          { label: "适用范围", value: targets.length + " 台" },
          {
            label: "可观察",
            value:
              targets.filter(
                (h) => !exclusion(ctx.store, h, { type: "启用观察", risk }),
              ).length + " 台",
          },
          {
            label: "观察中",
            value:
              targets.filter((h) => h.patches[risk] === "观察").length + " 台",
          },
          {
            label: "暂不可变更",
            value: targets.filter((h) => h.state !== "在线").length + " 台",
          },
        ]}
      />
      <HostDetail ctx={ctx} rows={targets} index={selected} pick={open} />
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
                  <button
                    onClick={() => open(targets.indexOf(h))}
                    key={h.id}
                    className={h.state === "在线" ? "" : "ms-danger"}
                  >
                    {h.id}
                  </button>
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
      <h3 className="ms-sub">客户防护阶段</h3>
      <Coverage
        ctx={ctx}
        rows={targets}
        checks={[
          ["拦截", (h) => h.patches[risk] === "拦截"],
          ["观察", (h) => h.patches[risk] === "观察"],
          ["未覆盖", (h) => !h.patches[risk]],
        ]}
      />
      <Objects
        ctx={ctx}
        title="观察评估"
        key={risk}
        rows={targets.filter((h) => h.patches[risk] === "观察")}
        attribute="观察样本 / 待复核"
        value={(h) =>
          h.state !== "在线"
            ? "暂无遥测"
            : Number(h.id.slice(-2)) * 3 +
              7 +
              " / " +
              (h.reviewRequired ? 1 : 0)
        }
        cmd={{ type: "转为拦截", risk }}
      />
    </>
  );
}
export function Jobs(ctx: Context) {
  const [id, pick] = useState(""),
    [filter, set] = useState("全部结果");
  const [query, search] = useState(""),
    [status, choose] = useState("全部任务");
  const jobs = ctx.store.jobs
    .map((j) => ({
      ...j,
      results: j.results.filter((r) => ctx.orgs.includes(r.org)),
    }))
    .filter((j) => j.results.length);
  const listed = jobs.filter(
    (j) =>
      (status === "全部任务" ||
        (status === "有失败"
          ? j.results.some((r) => r.error)
          : !j.results.some((r) => r.error))) &&
      [j.id, j.cmd.type, describe(j.cmd), ...j.results.map((r) => r.id)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const job = listed.find((j) => j.id === id) ?? listed[0];
  const tools = (
    <div className="ms-filter">
      <Tabs
        values={["全部任务", "有失败", "全部成功"]}
        selected={status}
        onPick={choose}
      />
      <SearchBox label="任务号、操作或对象" value={query} set={search} />
      <span>{listed.length} 项任务</span>
    </div>
  );
  if (!job)
    return (
      <>
        <Heading
          name="任务回执"
          help="按当前操作范围查询任务及失败重试记录。"
        />
        {tools}
        <div className="ms-empty">
          <UsersRound size={25} />
          {jobs.length ? "未找到匹配任务" : "当前范围暂无任务记录"}
          <button
            className="ms-link"
            onClick={() => {
              search("");
              choose("全部任务");
            }}
          >
            重置筛选
          </button>
        </div>
      </>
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
      {tools}
      <div className="ms-jobs">
        <nav>
          {listed.map((j) => (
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
          <div className="ms-filter">
            <span>提交时间　{job.time}</span>
            <a
              className="ms-link"
              download={job.id + ".json"}
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(
                  JSON.stringify(
                    {
                      ...job,
                      changes: Object.fromEntries(
                        job.results.map((r) => [r.id, job.changes?.[r.id]]),
                      ),
                    },
                    null,
                    2,
                  ),
                )
              }
            >
              导出当前范围回执
            </a>
          </div>
          {ctx.orgs.map((o) => {
            const subset = job.results.filter((r) => r.org === o);
            if (!subset.length) return null;
            return (
              <div className="ms-between" key={o}>
                <b>{o}</b>
                <span>
                  成功 {subset.filter((r) => !r.error).length} / {subset.length}
                </span>
                <span>失败 {subset.filter((r) => r.error).length}</span>
              </div>
            );
          })}
          {jobs
            .filter((j) => j.retryOf === job.id)
            .map((j) => (
              <p key={j.id}>
                后续重试　
                <button
                  className="ms-link"
                  onClick={() => {
                    choose("全部任务");
                    search("");
                    pick(j.id);
                    set("全部结果");
                  }}
                >
                  {j.id}
                </button>
              </p>
            ))}
          {job.retryOf && <p>重试来源　{job.retryOf}</p>}
          <div className="ms-row">
            成功 {job.results.length - failed.length}　失败 {failed.length}
          </div>
          {items.length ? (
            <Results items={items} changes={job.changes} />
          ) : (
            <p>没有失败对象</p>
          )}
        </section>
      </div>
    </>
  );
}
