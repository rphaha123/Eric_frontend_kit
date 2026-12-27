import { useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { resolve, type Config } from "@afk/core";
import { Button } from "@afk/ui";
import "./style.css";

const rows = [
  ["PO-24018", "江南精密制造", "待审核", "12,480"],
  ["PO-24017", "宁波恒源包装", "已完成", "6,320"],
  ["PO-24016", "苏州新程电子", "已完成", "28,100"],
  ["PO-24015", "安达物流", "待审核", "3,600"],
];
function Studio() {
  const [draft, set] = useState<Config>({ version: 1, preset: "erp" });
  const [pending, filter] = useState(false);
  const c = resolve(draft);
  const json =
    "data:application/json;charset=utf-8," +
    encodeURIComponent(JSON.stringify(draft, null, 2));
  return (
    <main className="max-w-7xl mx-auto p-5 md:p-10">
      <header className="mb-8 flex justify-between items-center">
        <h1 className="font-semibold text-xl">
          Eric{" "}
          <span className="font-normal text-slate-500">/ Frontend Kit</span>
        </h1>
        <a
          download="frontend-kit.json"
          href={json}
          className="bg-slate-900 rounded-lg text-white py-2 px-4"
        >
          导出配置 ↓
        </a>
      </header>
      <div className="grid gap-6 md:grid-cols-[248px_minmax(0,1fr)] items-start">
        <aside className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-base">项目风格</h2>
          <label>
            产品预设
            <select
              value={c.preset}
              onChange={(e) =>
                set({ version: 1, preset: e.target.value as Config["preset"] })
              }
            >
              <option value="erp">ERP · 企业管理</option>
              <option value="mes">MES · 制造执行</option>
              <option value="saas">SaaS · 在线服务</option>
            </select>
          </label>
          <p className="-mt-4 text-slate-500">切换预设会重置自定义参数</p>
          <label>
            品牌色 · {c.primary}
            <input
              type="color"
              value={c.primary}
              onChange={(e) => set({ ...draft, primary: e.target.value })}
            />
          </label>
          {(["minSize", "pageTitle"] as const).map((key) => (
            <label key={key}>
              {key === "minSize" ? "最小字号" : "页面标题"}
              <select
                value={c[key]}
                onChange={(e) =>
                  set({ ...draft, [key]: Number(e.target.value) })
                }
              >
                {(key === "minSize" ? [12, 13, 14] : [18, 20, 22, 24, 28]).map(
                  (n) => (
                    <option key={n} value={n}>
                      {n} px
                    </option>
                  ),
                )}
              </select>
            </label>
          ))}
          <label>
            信息密度
            <select
              value={c.density}
              onChange={(e) =>
                set({ ...draft, density: e.target.value as Config["density"] })
              }
            >
              <option value="compact">紧凑</option>
              <option value="standard">标准</option>
              <option value="comfortable">宽松</option>
            </select>
          </label>
        </aside>
        <section className="min-w-0">
          <div className="text-slate-500 mb-3">
            实时预览 · 控件 {c.layout.control}px · 表格行 {c.layout.row}px
          </div>
          <article
            className="rounded-xl border border-slate-200 bg-white grid"
            style={
              {
                ...c.tokens,
                padding: "var(--afk-gap)",
                gap: "var(--afk-gap)",
                fontSize: "var(--afk-body)",
              } as CSSProperties
            }
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2
                className="font-semibold"
                style={{ fontSize: "var(--afk-title)" }}
              >
                采购订单
              </h2>
              <Button aria-pressed={pending} onClick={() => filter(!pending)}>
                {pending ? "显示全部" : "只看待审核"}
              </Button>
            </div>
            <div className="overflow-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {["订单编号", "供应商", "状态", "金额（元）"].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .filter((r) => !pending || r[2] === "待审核")
                    .map((r) => (
                      <tr key={r[0]}>
                        {r.map((cell) => (
                          <td key={cell}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <p
              className="text-slate-500"
              style={{ fontSize: "var(--afk-small)" }}
            >
              示例数据 · 共 {pending ? 2 : 4} 条
            </p>
          </article>
        </section>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Studio />);
