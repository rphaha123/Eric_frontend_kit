import { useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { resolve, config, options, type Config } from "@afk/core";
import { Orders } from "@afk/ui";
import "./style.css";

const labels = {
  minSize: "最小字号",
  bodySize: "正文字号",
  pageTitle: "页面标题",
  sectionTitle: "区块标题",
  radius: "圆角",
};
const choices = {
  mode: { light: "浅色", dark: "深色", system: "跟随系统" },
  density: { compact: "紧凑", standard: "标准", comfortable: "宽松" },
  neutral: { slate: "蓝灰", zinc: "锌灰", neutral: "中性灰" },
};
function Studio() {
  const [draft, set] = useState<Config>({ version: 1, preset: "erp" });
  const [error, warn] = useState("");
  const c = resolve(draft);
  const json =
    "data:application/json;charset=utf-8," +
    encodeURIComponent(JSON.stringify(draft, null, 2));
  function apply(next: unknown) {
    const result = config.safeParse(next);
    if (!result.success) {
      warn(
        result.error.issues
          .map((i) => i.path.join(".") + " " + i.message)
          .join(" · "),
      );
      return;
    }
    set(next as Config);
    warn("");
  }
  async function load(file: File) {
    try {
      apply(JSON.parse(await file.text()));
    } catch {
      warn("无法读取 JSON，请检查文件内容。");
    }
  }
  function reset(preset: Config["preset"]) {
    if (
      Object.keys(draft).length > 2 &&
      !window.confirm("重置将清除当前自定义参数，是否继续？")
    )
      return;
    apply({ version: 1, preset });
  }
  return (
    <main className="max-w-7xl mx-auto p-5 md:p-9">
      <header className="mb-6 flex justify-between items-center flex-wrap gap-3">
        <h1 className="font-semibold text-xl">
          Eric{" "}
          <span className="font-normal text-slate-500">/ Frontend Kit</span>
        </h1>
        <div className="flex items-center gap-4">
          <label className="cursor-pointer rounded-md focus-within:ring-2">
            导入配置
            <input
              className="sr-only"
              type="file"
              accept=".json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void load(f);
                e.target.value = "";
              }}
            />
          </label>
          <a
            download="frontend-kit.json"
            href={json}
            className="bg-slate-900 rounded-lg text-white py-2 px-4"
          >
            导出配置 ↓
          </a>
        </div>
      </header>
      <div className="grid gap-6 md:grid-cols-[286px_minmax(0,1fr)] items-start">
        <aside className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="col-span-2 flex justify-between">
            <h2 className="font-semibold text-base">项目风格</h2>
            <button className="text-blue-700" onClick={() => reset(c.preset)}>
              重置
            </button>
          </div>
          <label className="col-span-2">
            产品预设
            <select
              value={c.preset}
              onChange={(e) => reset(e.target.value as Config["preset"])}
            >
              <option value="erp">ERP · 企业管理</option>
              <option value="mes">MES · 制造执行</option>
              <option value="saas">SaaS · 在线服务</option>
            </select>
          </label>
          <label className="col-span-2">
            品牌色 · {c.primary}
            <input
              type="color"
              value={c.primary}
              onChange={(e) => apply({ ...draft, primary: e.target.value })}
            />
          </label>
          {(Object.keys(choices) as (keyof typeof choices)[]).map((key) => (
            <label key={key}>
              {{ mode: "主题", neutral: "中性色", density: "信息密度" }[key]}
              <select
                value={c[key]}
                onChange={(e) => apply({ ...draft, [key]: e.target.value })}
              >
                {Object.entries(choices[key]).map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
            <label key={key}>
              {labels[key]}
              <select
                value={c[key]}
                onChange={(e) =>
                  apply({ ...draft, [key]: Number(e.target.value) })
                }
              >
                {options[key].map((n) => (
                  <option key={n} value={n}>
                    {n} px
                  </option>
                ))}
              </select>
            </label>
          ))}
        </aside>
        <section className="min-w-0">
          {error && (
            <p role="alert" className="mb-4 text-red-800 break-words">
              未应用更改 · {error}
            </p>
          )}
          <div className="text-slate-600 mb-3">
            实时预览 · 控件 {c.layout.control}px · 表格行 {c.layout.row}px ·
            间距 {c.layout.gap}px
          </div>
          <div style={c.tokens as CSSProperties}>
            <Orders />
          </div>
        </section>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Studio />);
