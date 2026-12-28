import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Star,
  Copy,
  Columns2,
  LayoutGrid,
} from "lucide-react";
import { HelpTip } from "./help-tip";
import { Button } from "./button";
import { Pulse, CostMap, Heat, Funnel, Flow } from "./layout-analysis";
import {
  Board,
  Schedule,
  Calendar,
  Budget,
  Warehouse,
} from "./layout-planning";
import {
  Topology,
  Directory,
  Compare,
  Review,
  Pipeline,
} from "./layout-operations";

const groups = ["全部", "数据分析", "任务协作", "资源调度", "运维排查"];
const layouts: [string, string, number, ComponentType][] = [
  ["泳道看板", "工单分派", 2, Board],
  ["服务拓扑", "故障定位", 4, Topology],
  ["趋势监控", "小时交易量", 1, Pulse],
  ["甘特排期", "项目进度", 3, Schedule],
  ["矩形树图", "云成本拆分", 1, CostMap],
  ["单据复核", "费用审批", 2, Review],
  ["时段热力图", "客服排班", 1, Heat],
  ["多级目录", "组织成员", 2, Directory],
  ["发布流水线", "分阶段部署", 4, Pipeline],
  ["仓储平面图", "库存盘点", 3, Warehouse],
  ["双栏差异", "策略版本", 4, Compare],
  ["桑基流向", "来源归因", 1, Flow],
  ["周日历", "会议预约", 3, Calendar],
  ["转化漏斗", "用户增长", 1, Funnel],
  ["配额分配", "预算试算", 3, Budget],
];
const key = "afk:layouts:v1";
const code = (i: number) => String(i + 1).padStart(2, "0");
function read() {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(items)
      ? [
          ...new Set<number>(
            items.filter((i) => Number.isInteger(i) && !!layouts[i]),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}
function Example({ id }: { id: number }) {
  const View = layouts[id][3];
  return (
    <section className="lx-scene" aria-label={layouts[id][0]}>
      <View />
    </section>
  );
}
function Mini({ id }: { id: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current!;
    // 预览沿用同一组件，固定桌面宽度后等比缩放，避免误触预览内的控件。
    const observer = new ResizeObserver(([e]) =>
      box.style.setProperty("--scale", String(e.contentRect.width / 900)),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="lx-mini" inert aria-hidden="true">
      <div>
        <Example id={id} />
      </div>
    </div>
  );
}
export default function LayoutGallery() {
  const [group, filter] = useState(0),
    [saved, set] = useState(read),
    [notice, say] = useState("");
  const [view, change] = useState(() => {
    const n = Number(new URLSearchParams(location.search).get("layout"));
    return layouts[n - 1] ? n - 1 : -1;
  });
  const [pair, compare] = useState<number[]>([]);
  const top = useRef<HTMLDivElement>(null);
  const visible = layouts
    .map((_, i) => i)
    .filter(
      (i) =>
        group === 0 ||
        (group === 5 ? saved.includes(i) : layouts[i][2] === group),
    );
  // 页面切换提交时恢复焦点，避免延迟帧把键盘焦点从已经选中的网格单元移走。
  const previousView = useRef(view);
  useLayoutEffect(() => {
    const previous = previousView.current;
    previousView.current = view;
    const el = top.current;
    if (!el || previous === view) return;
    el.scrollIntoView({ block: "start" });
    const target =
      view === -1 && previous >= 0
        ? el.querySelector<HTMLButtonElement>(
            '[data-choice="' + previous + '"]',
          )
        : null;
    if (target) target.focus();
    else el.focus({ preventScroll: true });
  }, [view]);
  function go(id: number) {
    const url = new URL(location.href);
    if (id >= 0) url.searchParams.set("layout", String(id + 1));
    else url.searchParams.delete("layout");
    history.replaceState(null, "", url);
    change(id);
  }
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => say(""), 3000);
    return () => clearTimeout(id);
  }, [notice]);
  function favorite(i: number) {
    const next = saved.includes(i)
      ? saved.filter((x) => x !== i)
      : [...saved, i];
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      say("浏览器存储不可用，本次选择仅保留到刷新");
    }
  }
  function star(i: number) {
    return (
      <button
        className="lx-star"
        aria-label={"收藏" + layouts[i][0]}
        aria-pressed={saved.includes(i)}
        onClick={() => favorite(i)}
      >
        <Star size={16} fill={saved.includes(i) ? "currentColor" : "none"} />
      </button>
    );
  }
  function start() {
    compare(
      [...new Set([...saved, ...visible, ...layouts.map((_, i) => i)])].slice(
        0,
        2,
      ),
    );
    go(-2);
  }
  const list = saved.map((i) => code(i) + " " + layouts[i][0]).join("、");
  const step = (d: number) => {
    const seq =
      visible.length > 1 && visible.includes(view)
        ? visible
        : layouts.map((_, i) => i);
    go(seq[(seq.indexOf(view) + d + seq.length) % seq.length]);
  };
  return (
    <div className="lx" tabIndex={-1} ref={top}>
      <header>
        {view === -1 ? (
          <>
            <h2>布局选型</h2>
            <HelpTip
              label="布局选型"
              text="点击缩略图试用，星标收藏。对比默认使用最早收藏的两项，也可以独立切换。演示数据不写入业务页面。"
            />
          </>
        ) : (
          <button className="lx-back" onClick={() => go(-1)}>
            <ArrowLeft size={16} />
            全部布局
          </button>
        )}
        {view >= 0 && (
          <>
            <h2>
              {code(view)}　{layouts[view][0]}
            </h2>
            {star(view)}
          </>
        )}
        {view === -2 && <h2>并排对比</h2>}
        <span className="lx-space" />
        {view >= 0 ? (
          <>
            <button aria-label="上一个布局" onClick={() => step(-1)}>
              <ChevronLeft size={18} />
            </button>
            <button aria-label="下一个布局" onClick={() => step(1)}>
              <ChevronRight size={18} />
            </button>
          </>
        ) : (
          <>
            <button
              className="lx-copy"
              disabled={!saved.length}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(list);
                  say("已复制 " + saved.length + " 个布局");
                } catch {
                  say(list);
                }
              }}
            >
              <Copy size={15} />
              复制选择（{saved.length}）
            </button>
            {view === -1 && (
              <Button onClick={start}>
                <Columns2 />
                对比
              </Button>
            )}
          </>
        )}
      </header>
      {notice && <div role="status">{notice}</div>}
      {view === -1 ? (
        <>
          <nav>
            {[...groups, "已收藏"].map((g, i) => (
              <button
                key={g}
                aria-pressed={group === i}
                onClick={() => filter(i)}
              >
                {i === 0 ? (
                  <LayoutGrid size={14} />
                ) : i === 5 ? (
                  <Star size={14} />
                ) : null}
                {g} {i === 0 ? layouts.length : i === 5 ? saved.length : ""}
              </button>
            ))}
          </nav>
          <div className="lx-grid">
            {visible.map((i) => (
              <article key={i}>
                <Mini id={i} />
                <footer>
                  <button data-choice={i} onClick={() => go(i)}>
                    <b>{code(i)}</b>
                    {layouts[i][0]}
                    <span>{layouts[i][1]}</span>
                  </button>
                  {star(i)}
                </footer>
              </article>
            ))}
          </div>
          {!visible.length && (
            <div className="lx-empty">
              还没有收藏布局
              <Button variant="outline" onClick={() => filter(0)}>
                浏览全部
              </Button>
            </div>
          )}
        </>
      ) : view === -2 ? (
        <div className="lx-compare">
          {pair.map((id, j) => (
            <section key={j}>
              <div className="lx-between">
                <select
                  aria-label={"对比布局" + (j + 1)}
                  value={id}
                  onChange={(e) =>
                    compare(
                      pair.map((x, k) =>
                        k === j ? Number(e.target.value) : x,
                      ),
                    )
                  }
                >
                  {layouts.map(([label], i) => (
                    <option key={i} value={i} disabled={i === pair[1 - j]}>
                      {code(i)}　{label}
                    </option>
                  ))}
                </select>
                {star(id)}
                <button className="lx-link" onClick={() => go(id)}>
                  放大
                </button>
              </div>
              <Example id={id} />
            </section>
          ))}
        </div>
      ) : (
        <Example id={view} />
      )}
    </div>
  );
}
