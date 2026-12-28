import { Toaster, toast } from "sonner";
import {
  Columns2,
  Upload,
  Download,
  SlidersHorizontal,
  Sun,
  Moon,
  SunMoon,
  Undo2,
  Redo2,
  X,
  PanelLeft,
  RotateCcw,
  Monitor,
  Tablet,
  Smartphone,
  Check,
  Braces,
  PanelsTopLeft,
  Layers3,
  Copy,
  Maximize2,
  Minimize2,
  ChevronDown,
} from "lucide-react";
import { css } from "@afk/core";
import { useRef, useEffect, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { resolve, config, options, type Config } from "@afk/core";
import { Orders, Equipment, examples, isExample, Operations } from "@afk/ui";
import "./style.css";

const labels = {
  minSize: "最小字号",
  bodySize: "正文字号",
  pageTitle: "页面标题",
  sectionTitle: "区块标题",
  radius: "圆角",
};
const choices = {
  fontFamily: { sans: "Noto 黑体", serif: "Noto 宋体", system: "系统字体" },
  fontWeight: { light: "轻盈", regular: "常规", strong: "加重" },
  neutral: { slate: "蓝灰", zinc: "锌灰", neutral: "中性灰" },
};
function BrandValue({
  color,
  change,
}: {
  color: string;
  change: (value: string) => void;
}) {
  const [value, edit] = useState(color);
  const valid = /^#?[a-f0-9]{6}$/i.test(value);
  return (
    <div className="brand">
      <label htmlFor="brand-hex">品牌色</label>
      <input
        id="brand-hex"
        aria-label="品牌色 HEX"
        autoComplete="off"
        spellCheck={false}
        value={value}
        aria-invalid={!valid}
        aria-describedby={valid ? undefined : "hex-error"}
        onFocus={(e) => e.target.select()}
        onChange={(e) => edit(e.target.value.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter" && valid) e.currentTarget.blur();
          if (e.key === "Escape") {
            edit(color);
            e.preventDefault();
          }
        }}
        onBlur={() => {
          if (valid) {
            const hex = "#" + value.replace(/^#/, "").toUpperCase();
            edit(hex);
            if (hex !== color) change(hex);
          } else edit(color);
        }}
      />
      {!valid && <small id="hex-error">请输入六位色值，例如 #185ABD</small>}
    </div>
  );
}
function Studio() {
  const [versions, save] = useState<Config[]>([{ version: 1, preset: "erp" }]);
  const [position, jump] = useState(0);
  const draft = versions[position];
  const [mobile, changeLayout] = useState(
    () => matchMedia("(max-width: 790px)").matches,
  );
  const [height, setHeight] = useState(window.innerHeight);
  useEffect(() => {
    const update = () => setHeight(window.innerHeight);
    window.addEventListener("resize", update);
    update();
    return () => window.removeEventListener("resize", update);
  }, []);
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const query = matchMedia("(max-width: 790px)");
    const update = () => changeLayout(query.matches);
    query.addEventListener("change", update);
    update();
    return () => query.removeEventListener("change", update);
  }, []);
  function restore(index: number) {
    showPreset(false);
    jump(index);
    warn("");
  }
  const [error, warn] = useState("");
  const c = resolve(draft);
  const [compare, showPreset] = useState(false);
  const preset = resolve({ version: 1, preset: draft.preset });
  const preview = compare ? preset : c;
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
    if (JSON.stringify(next) !== JSON.stringify(draft)) {
      const history = [
        ...versions.slice(0, position + 1),
        next as Config,
      ].slice(-50);
      showPreset(false);
      save(history);
      jump(history.length - 1);
    }
    warn("");
    return true;
  }
  async function load(file: File) {
    try {
      if (apply(JSON.parse(await file.text()))) toast.success("已导入项目配置");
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
  const [sample, choose] = useState(() => {
    const key = new URLSearchParams(location.search).get("example");
    return key === "equipment" || isExample(key) ? key : "orders";
  });
  const [tab, view] = useState("页面预览");
  const [width, resize] = useState(0);
  const [collapsed, toggle] = useState(sample === "mss");
  useEffect(() => {
    const sync = () => {
      const key = new URLSearchParams(location.search).get("example");
      choose(key === "equipment" || isExample(key) ? key : "orders");
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const [focus, expand] = useState(false);
  const code =
    tab === "设计变量" ? css(c.tokens) : JSON.stringify(draft, null, 2);
  const fields = (keys: (keyof typeof labels | keyof typeof choices)[]) =>
    keys.map((key) => {
      const title = {
        ...labels,

        fontFamily: "项目字体",
        fontWeight: "字重",
        neutral: "中性色",
      }[key];
      return (
        <label key={key}>
          {title}
          <span className="select-box">
            <select
              aria-label={title}
              style={
                key === "fontFamily"
                  ? { fontFamily: c.tokens["--afk-font"] }
                  : undefined
              }
              value={c[key]}
              onChange={(e) =>
                apply({
                  ...draft,
                  [key]:
                    key in options ? Number(e.target.value) : e.target.value,
                })
              }
            >
              {key in options
                ? options[key as keyof typeof options].map((n) => (
                    <option key={n} value={n}>
                      {n} px
                    </option>
                  ))
                : Object.entries(choices[key as keyof typeof choices]).map(
                    ([v, name]) => (
                      <option key={v} value={v}>
                        {name}
                      </option>
                    ),
                  )}
            </select>
            <ChevronDown />
          </span>
        </label>
      );
    });
  const settings = (
    <div className="settings">
      <div className="settings-title">
        <h2>项目配置</h2>
        <button
          title="撤销"
          aria-label="撤销"
          disabled={!position}
          onClick={() => restore(position - 1)}
        >
          <Undo2 />
        </button>
        <button
          title="重做"
          aria-label="重做"
          disabled={position === versions.length - 1}
          onClick={() => restore(position + 1)}
        >
          <Redo2 />
        </button>
        <button onClick={() => reset(c.preset)}>
          <RotateCcw />
          重置
        </button>
        {mobile && (
          <button aria-label="关闭配置" onClick={() => panel.current?.close()}>
            <X />
          </button>
        )}
      </div>
      <fieldset>
        <legend>产品预设</legend>
        <label className="full">
          <span className="select-box">
            <select
              aria-label="产品预设"
              value={c.preset}
              onChange={(e) => reset(e.target.value as Config["preset"])}
            >
              <option value="erp">ERP · 企业管理</option>
              <option value="mes">MES · 制造执行</option>
              <option value="saas">SaaS · 在线服务</option>
            </select>
            <ChevronDown />
          </span>
        </label>
      </fieldset>
      <fieldset>
        <legend>色彩与主题</legend>
        <div className="full">
          <BrandValue
            key={c.primary}
            color={c.primary.toUpperCase()}
            change={(primary) => apply({ ...draft, primary })}
          />
          <div className="colors">
            {[
              "#185ABD",
              "#5542BF",
              "#9333EA",
              "#C02666",
              "#D65A12",
              "#12635B",
              "#07889B",
            ].map((color) => (
              <button
                key={color}
                style={{ background: color }}
                aria-label={"品牌色 " + color}
                aria-pressed={color === c.primary.toUpperCase()}
                onClick={() => apply({ ...draft, primary: color })}
              >
                {color === c.primary.toUpperCase() && <Check />}
              </button>
            ))}
            <input
              type="color"
              aria-label="自定义品牌色"
              title="自定义品牌色"
              value={c.primary}
              onChange={(e) => apply({ ...draft, primary: e.target.value })}
            />
          </div>
        </div>
        <div className="contrast full">
          <span
            style={{
              background: c.primary,
              color: c.tokens["--primary-foreground"],
            }}
          >
            Aa
          </span>
          主按钮文字对比度{" "}
          <output>{c.primaryTextContrast.toFixed(2)} : 1</output>
        </div>
        {fields(["neutral"])}
        <div className="modes">
          主题
          <div className="theme-options" role="group" aria-label="外观模式">
            {(
              [
                ["light", "浅色", Sun],
                ["dark", "深色", Moon],
                ["system", "跟随系统", SunMoon],
              ] as const
            ).map(([v, name, Icon]) => (
              <button
                key={v}
                title={name}
                aria-label={name}
                aria-pressed={c.mode === v}
                onClick={() => apply({ ...draft, mode: v })}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
      </fieldset>
      <fieldset>
        <legend>字体与字号</legend>
        {fields(["fontFamily", "fontWeight"])}
        {fields(["minSize", "bodySize", "sectionTitle", "pageTitle"])}
      </fieldset>
      <fieldset>
        <legend>信息密度与圆角</legend>
        <div className="full density" role="group" aria-label="信息密度">
          {(
            [
              ["compact", "紧凑", 2],
              ["standard", "标准", 4],
              ["comfortable", "宽松", 6],
            ] as const
          ).map(([v, name, gap]) => (
            <button
              key={v}
              aria-pressed={c.density === v}
              onClick={() => apply({ ...draft, density: v })}
            >
              <span style={{ gap }} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {name}
            </button>
          ))}
        </div>
        {fields(["radius"])}
      </fieldset>
    </div>
  );
  if (
    sample === "mss" &&
    new URLSearchParams(location.search).get("view") === "app"
  ) {
    return (
      <div className="mss-app" style={preview.tokens as CSSProperties}>
        <Operations active="mss" />
      </div>
    );
  }
  return (
    <main
      className={
        "studio" + (collapsed ? " collapsed" : "") + (focus ? " focus" : "")
      }
      onKeyDown={(e) => {
        if (e.key === "Escape") expand(false);
      }}
    >
      <header className="mast">
        <h1>
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#265bea" />
            <path
              d="M8 8H26L22 12H8ZM8 14H22L18 18H8ZM8 20H24L20 24H8Z"
              fill="white"
            />
          </svg>
          Eric Frontend Kit
        </h1>
        <nav aria-label="工作区">
          {(
            [
              ["页面预览", PanelsTopLeft],
              ["设计变量", Layers3],
              ["配置源码", Braces],
            ] as const
          ).map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={tab === name}
              onClick={() => {
                showPreset(false);
                view(name);
              }}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <div className="actions">
          <label>
            <Upload />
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
          <a href={json} download="frontend-kit.json">
            <Download />
            导出配置
          </a>
        </div>
      </header>
      {mobile ? (
        <dialog ref={panel} aria-label="项目配置">
          {error && (
            <p role="alert" className="p-3 text-red-800">
              {error}
            </p>
          )}
          {settings}
        </dialog>
      ) : (
        <aside>{settings}</aside>
      )}
      <section className="workspace">
        <div className="tools">
          {!focus && (
            <button
              title={mobile ? "项目配置" : collapsed ? "展开配置" : "收起配置"}
              aria-label={
                mobile ? "项目配置" : collapsed ? "展开配置" : "收起配置"
              }
              onClick={() =>
                mobile ? panel.current?.showModal() : toggle(!collapsed)
              }
            >
              {mobile ? (
                <>
                  <SlidersHorizontal />
                  配置
                </>
              ) : (
                <PanelLeft />
              )}
            </button>
          )}
          {tab === "页面预览" ? (
            <select
              aria-label="业务示例"
              className="sample"
              value={sample}
              onChange={(e) => {
                const key = e.target.value;
                if (key === "orders" || key === "equipment" || isExample(key)) {
                  choose(key);
                  if (key === "mss") toggle(true);
                  const url = new URL(location.href);
                  url.searchParams.set("example", key);
                  history.replaceState(null, "", url);
                }
              }}
            >
              <option value="orders">采购订单</option>
              <option value="equipment">设备台账</option>
              {Object.entries(examples).map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
            </select>
          ) : (
            <strong>
              {tab === "设计变量" ? "tokens.css" : "frontend-kit.json"}
            </strong>
          )}
          {sample === "mss" && tab === "页面预览" && !mobile && (
            <button
              onClick={() => {
                const url = new URL(location.href);
                url.searchParams.set("view", "app");
                window.open(url.href, "_blank", "noopener");
              }}
            >
              独立打开
            </button>
          )}
          {tab === "页面预览" ? (
            <>
              <button
                className="compare"
                aria-pressed={compare}
                title="查看原始预设"
                onClick={() => showPreset(!compare)}
              >
                <Columns2 />
                {compare ? "返回草稿" : "对照预设"}
              </button>
              <div className="devices">
                {(
                  [
                    [0, Monitor, "自适应"],
                    [768, Tablet, "平板"],
                    [390, Smartphone, "手机"],
                  ] as const
                ).map(([n, Icon, label]) => (
                  <button
                    key={n}
                    aria-label={label}
                    title={label}
                    aria-pressed={width === n}
                    onClick={() => resize(n)}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button
              className="copy"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  toast.success("已复制");
                } catch {
                  toast.error("请选中文本手动复制");
                }
              }}
            >
              <Copy />
              复制
            </button>
          )}
          <button
            title={focus ? "退出专注模式" : "专注模式"}
            aria-label={focus ? "退出专注模式" : "专注模式"}
            onClick={() => expand(!focus)}
          >
            {focus ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
        {error && <p role="alert">未应用更改 · {error}</p>}
        <div className="stage">
          <div
            className="canvas"
            hidden={tab !== "页面预览"}
            style={
              { ...preview.tokens, width: width || "100%" } as CSSProperties
            }
          >
            <div hidden={sample !== "orders"}>
              <Orders
                limit={
                  mobile || width === 390
                    ? 6
                    : Math.min(
                        12,
                        Math.max(
                          6,
                          Math.floor((height - 500) / preview.layout.row),
                        ),
                      )
                }
              />
            </div>
            <div hidden={sample !== "equipment"}>
              <Equipment />
            </div>
            <Operations active={isExample(sample) ? sample : null} />
          </div>
          {tab !== "页面预览" && <pre>{code}</pre>}
        </div>
        <footer className="status">
          <span>{compare ? "原始预设 · 导出仍使用草稿" : "当前草稿"}</span>
          <span>{c.preset.toUpperCase()}</span>
          <span>控件 {preview.layout.control}px</span>
          <span>表格行 {preview.layout.row}px</span>
          <span>间距 {preview.layout.gap}px</span>
        </footer>
      </section>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <>
    <Studio />
    <Toaster position="bottom-right" />
  </>,
);
