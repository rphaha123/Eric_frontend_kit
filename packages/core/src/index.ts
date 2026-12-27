import { z } from "zod";
export const presets = {
  erp: { primary: "#185ABD", pageTitle: 20, density: "compact" },
  mes: { primary: "#12635B", pageTitle: 18, density: "compact" },
  saas: { primary: "#5542BF", pageTitle: 24, density: "standard" },
} as const;
const sizes = {
  compact: { control: 32, row: 40, gap: 12 },
  standard: { control: 36, row: 44, gap: 16 },
  comfortable: { control: 40, row: 52, gap: 24 },
};
export const options = {
  minSize: [12, 13, 14],
  bodySize: [13, 14, 15, 16],
  sectionTitle: [14, 16, 18, 20],
  pageTitle: [18, 20, 22, 24, 28],
  radius: [0, 4, 6, 8],
} as const;
const fonts = {
  sans: '"Noto Sans SC Variable", "PingFang SC", "Microsoft YaHei", sans-serif',
  serif: '"Noto Serif SC Variable", "Songti SC", SimSun, serif',
  system: 'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif',
};
const weights = {
  light: [360, 430, 500],
  regular: [400, 500, 560],
  strong: [450, 550, 630],
};
const neutrals = {
  slate: ["#f1f5f9", "#0f172a", "#475569", "#cbd5e1", "#334155", "#1e293b"],
  zinc: ["#f4f4f5", "#18181b", "#52525b", "#d4d4d8", "#3f3f46", "#27272a"],
  neutral: ["#f5f5f5", "#171717", "#525252", "#d4d4d4", "#404040", "#262626"],
} as const;
function surfaces(neutral: keyof typeof neutrals) {
  const [soft, ink, muted, line, edge, panel] = neutrals[neutral];
  return {
    "--background": "light-dark(#ffffff, " + ink + ")",
    "--foreground": "light-dark(" + ink + ", " + soft + ")",
    "--muted": "light-dark(" + soft + ", " + panel + ")",
    "--muted-foreground": "light-dark(" + muted + ", " + line + ")",
    "--border": "light-dark(" + line + ", " + edge + ")",
  };
}
export const config = z
  .strictObject({
    version: z.literal(1),
    preset: z.enum(["erp", "mes", "saas"]),
    primary: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    fontFamily: z.enum(["sans", "serif", "system"]).default("serif"),
    fontWeight: z.enum(["light", "regular", "strong"]).default("light"),
    minSize: z.literal(options.minSize).default(12),
    bodySize: z.literal(options.bodySize).default(14),
    pageTitle: z.literal(options.pageTitle).optional(),
    sectionTitle: z.literal(options.sectionTitle).default(16),
    radius: z.literal(options.radius).default(6),
    mode: z.enum(["light", "dark", "system"]).default("light"),
    neutral: z.enum(["slate", "zinc", "neutral"]).default("slate"),
    density: z.enum(["compact", "standard", "comfortable"]).optional(),
  })
  .refine((v) => v.bodySize >= v.minSize, {
    path: ["bodySize"],
    message: "正文不能低于最小字号",
  })
  .refine(
    (v) =>
      v.sectionTitle >= v.bodySize &&
      v.sectionTitle <= (v.pageTitle ?? presets[v.preset].pageTitle),
    { path: ["sectionTitle"], message: "区块标题应介于正文和页面标题之间" },
  );
export type Config = z.input<typeof config>;
function primaryText(hex: string) {
  const linear = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const luminance =
    linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  const black = (luminance + 0.05) / 0.05,
    white = 1.05 / (luminance + 0.05);
  return {
    foreground: black >= white ? "#000000" : "#ffffff",
    ratio: Math.max(black, white),
  };
}
export function resolve(input: unknown) {
  const v = config.parse(input),
    base = presets[v.preset];
  const primary = v.primary ?? base.primary,
    density = v.density ?? base.density,
    pageTitle = v.pageTitle ?? base.pageTitle;
  const layout = sizes[density];
  const text = primaryText(primary);
  const [body, medium, heading] = weights[v.fontWeight];
  const tokens = {
    ...surfaces(v.neutral),
    "--afk-font": fonts[v.fontFamily],
    "--afk-weight": String(body),
    "--afk-medium": String(medium),
    "--afk-heading": String(heading),
    "--afk-mode": v.mode === "system" ? "light dark" : v.mode,
    "--radius": v.radius + "px",
    "--afk-section": v.sectionTitle + "px",
    "--primary": primary,
    "--primary-foreground": text.foreground,
    "--afk-small": v.minSize + "px",
    "--afk-body": v.bodySize + "px",
    "--afk-title": pageTitle + "px",
    "--afk-control": layout.control + "px",
    "--afk-row": layout.row + "px",
    "--afk-gap": layout.gap + "px",
  };
  return {
    ...v,
    primary,
    density,
    pageTitle,
    layout,
    tokens,
    primaryTextContrast: Number(text.ratio.toFixed(2)),
  };
}
export function css(tokens: ReturnType<typeof resolve>["tokens"]) {
  return (
    ":root {\n  color-scheme: var(--afk-mode);\n" +
    Object.entries(tokens)
      .map(([k, v]) => "  " + k + ": " + v + ";")
      .join("\n") +
    "\n}\n"
  );
}
