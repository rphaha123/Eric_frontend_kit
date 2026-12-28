import { useState } from "react";
import {
  Globe,
  Network,
  Database,
  Boxes,
  Server,
  ChevronRight,
  Folder,
  FolderOpen,
  Check,
  LockKeyhole,
  FileCheck2,
  ArrowRight,
  Plus,
  Minus,
} from "lucide-react";
import { Bar, Facts, Measure, Switch, num } from "./layout-parts";
import { Button } from "./button";
export function Topology() {
  const [active, pick] = useState(3);
  const nodes = [
    "接入网关",
    "负载均衡",
    "订单服务",
    "支付服务",
    "库存服务",
    "交易主库",
    "缓存集群",
  ];
  const xy = [
    [10, 50],
    [34, 50],
    [61, 16],
    [61, 50],
    [61, 84],
    [88, 30],
    [88, 70],
  ];
  const edges = [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 5],
    [3, 5],
    [3, 6],
    [4, 6],
  ];
  const times = [8, 12, 44, 268, 22, 32, 5];
  return (
    <>
      <Bar title="交易链路拓扑">
        <span className="lx-risk">1 个节点响应超时</span>
      </Bar>
      <div className="lx-topo">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {edges.map(([a, b]) => (
            <path
              key={a + "-" + b}
              d={`M${xy[a]} C${xy[a][0] + 15},${xy[a][1]} ${xy[b][0] - 15},${xy[b][1]} ${xy[b]}`}
              stroke={
                a === active || b === active ? "var(--blue)" : "var(--border)"
              }
              strokeWidth={2}
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {nodes.map((n, i) => {
          const Icon = [Globe, Network, Boxes, Boxes, Boxes, Database, Server][
            i
          ];
          return (
            <button
              key={i}
              style={{ left: xy[i][0] + "%", top: xy[i][1] + "%" }}
              aria-pressed={i === active}
              onClick={() => pick(i)}
            >
              <Icon size={22} className={i === 3 ? "lx-risk" : ""} />
              {n}
            </button>
          );
        })}
      </div>
      <div className="lx-between">
        <b>{nodes[active]}</b>响应耗时　{times[active]} ms
        <span>下游依赖　{edges.filter(([a]) => a === active).length} 个</span>
      </div>
    </>
  );
}
export function Directory() {
  const tree = [
    ["运营中心", "渠道运营", "客户支持", "数据分析"],
    ["产品研发", "产品设计", "平台工程", "质量保障"],
    ["财务中心", "资金管理", "成本核算"],
  ];
  const [dep, set] = useState(0),
    [team, choose] = useState(1),
    [person, pick] = useState(0);
  const staff = [
    "林悦",
    "赵松",
    "何安",
    "陈明远",
    "周晓",
    "李萌",
    "王海成",
    "宋欣",
    "朱磊",
    "张凡",
    "季文",
    "白露",
  ];
  const members = staff.slice(dep * 3 + team - 1, dep * 3 + team + 3);
  return (
    <>
      <Bar title="组织与成员">
        <span>华东事业部</span>
      </Bar>
      <div className="lx-dir">
        <nav>
          {tree.map(([name, ...teams], i) => (
            <div key={i}>
              <button
                aria-expanded={dep === i}
                onClick={() => {
                  set(i);
                  choose(1);
                  pick(0);
                }}
              >
                {dep === i ? <FolderOpen size={16} /> : <Folder size={16} />}
                {name}
              </button>
              {i === dep &&
                teams.map((t, j) => (
                  <button
                    key={t}
                    aria-pressed={team === j + 1}
                    onClick={() => {
                      choose(j + 1);
                      pick(0);
                    }}
                  >
                    {t}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <section>
          <h4>{tree[dep][team]}</h4>
          {members.map((m, i) => (
            <button key={m} aria-pressed={person === i} onClick={() => pick(i)}>
              {m}
              <ChevronRight size={14} />
            </button>
          ))}
        </section>
        <aside>
          <div className="lx-avatar">{members[person][0]}</div>
          <h3>{members[person]}</h3>
          <Facts
            items={[
              ["部门", tree[dep][team]],
              ["岗位", person ? "专员" : "负责人"],
              ["工号", "HZ-" + (1060 + staff.indexOf(members[person]))],
              ["办公地", "杭州 · " + (3 + dep) + " 层"],
            ]}
          />
        </aside>
      </div>
    </>
  );
}
export function Compare() {
  const [only, set] = useState(0),
    [merged, merge] = useState(false);
  const before = [
      "标准防护",
      "告警",
      "中危",
      "5 分钟",
      "30 次",
      "邮件",
      "30 分钟",
    ],
    after = [
      "标准防护",
      "拦截",
      "高危",
      "5 分钟",
      "10 次",
      "邮件、站内信",
      "30 分钟",
    ];
  const labels = [
    "防护基线",
    "检测动作",
    "风险级别",
    "统计周期",
    "触发次数",
    "通知渠道",
    "静默时间",
  ];
  return (
    <>
      <Bar title="策略版本核对">
        <Switch items={["全部字段", "仅看变化"]} value={only} set={set} />
      </Bar>
      <div className="lx-diff">
        {[before, after].map((side, i) => (
          <section key={i}>
            <h4>{i ? "候选版本 v4" : "当前版本 v3"}</h4>
            {side.map((v, k) => {
              const changed = before[k] !== after[k];
              const Icon = i ? Plus : Minus;
              return (
                (!only || changed) && (
                  <div key={k} data-change={changed ? (i ? "new" : "old") : ""}>
                    {changed ? <Icon size={15} /> : <span />}
                    <span>{labels[k]}</span>
                    <b>{v}</b>
                  </div>
                )
              );
            })}
          </section>
        ))}
      </div>
      <div className="lx-between">
        4 项变化
        <Button
          variant={merged ? "outline" : "default"}
          onClick={() => merge(!merged)}
        >
          {merged ? "取消核对标记" : "标为已核对"}
        </Button>
      </div>
    </>
  );
}
export function Review() {
  const [idx, select] = useState(0),
    [results, decide] = useState(["待审核", "待审核", "待审核"]);
  const names = ["滨江物流有限公司", "星桥供应链", "湖州成峰纸业"],
    totals = [16820, 7400, 25980];
  const amount = totals[idx];
  const submit = (s: string) =>
    decide(results.map((v, i) => (idx === i ? s : v)));
  return (
    <>
      <Bar title="费用单据复核">
        <Switch
          items={["单据一", "单据二", "单据三"]}
          value={idx}
          set={select}
        />
      </Bar>
      <div className="lx-paper">
        <div>
          <section>
            <h3>费用结算单</h3>
            <div className="lx-between">
              凭证号　F-2026-120{idx + 1}
              <FileCheck2 size={20} />
            </div>
            <p>收款方　{names[idx]}</p>
            <Facts
              items={[
                ["运输服务", "¥ " + num(amount - 600)],
                ["装卸服务", "¥ 600"],
                ["合计", "¥ " + num(amount)],
              ]}
            />
          </section>
        </div>
        <aside>
          <Measure label={results[idx]} value={"¥ " + num(amount)} />
          <Facts
            items={[
              ["业务部门", "供应链部"],
              ["经办人", ["何安", "赵松", "周晓"][idx]],
              ["预算科目", "物流费用"],
            ]}
          />
          {results[idx] === "待审核" ? (
            <div className="lx-between">
              <Button variant="outline" onClick={() => submit("已退回")}>
                退回
              </Button>
              <Button onClick={() => submit("已通过")}>通过</Button>
            </div>
          ) : (
            <Button variant="outline" onClick={() => submit("待审核")}>
              撤销审核
            </Button>
          )}
        </aside>
      </div>
    </>
  );
}
export function Pipeline() {
  const [step, advance] = useState(2);
  const stages = ["构建镜像", "集成测试", "灰度验证", "全量部署", "运行复核"];
  return (
    <>
      <Bar title="应用发布流水线">
        <span>交易服务　v2.8.4</span>
      </Bar>
      <div className="lx-pipe">
        {stages.map((s, i) => (
          <div
            key={s}
            data-state={i < step ? "done" : i === step ? "now" : "later"}
          >
            <b>
              {i < step ? (
                <Check size={18} />
              ) : i === step ? (
                i + 1
              ) : (
                <LockKeyhole size={15} />
              )}
            </b>
            {s}
            {i < 4 && <ArrowRight size={17} />}
          </div>
        ))}
      </div>
      <section className="lx-log">
        {stages.slice(0, step).map((s, i) => (
          <p key={i}>
            <time>14:{12 + 3 * i}:00</time>
            {s} ·{" "}
            {
              [
                "产物校验通过",
                "86 项测试通过",
                "灰度实例健康",
                "全部实例已更新",
                "运行指标正常",
              ][i]
            }
          </p>
        ))}
        {step < 5 && (
          <p>
            <time>14:{12 + 3 * step}:00</time>等待确认 · {stages[step]}
          </p>
        )}
      </section>
      <div className="lx-between">
        <span>{step === 5 ? "发布完成" : "已完成 " + step + " / 5"}</span>
        <Button onClick={() => advance(step === 5 ? 0 : step + 1)}>
          {step === 5 ? "重新演示" : "模拟完成" + stages[step]}
        </Button>
      </div>
    </>
  );
}
