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
export const config = z
  .strictObject({
    version: z.literal(1),
    preset: z.enum(["erp", "mes", "saas"]),
    primary: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    minSize: z.literal([12, 13, 14]).default(12),
    bodySize: z.literal([13, 14, 15, 16]).default(14),
    pageTitle: z.literal([18, 20, 22, 24, 28]).optional(),
    density: z.enum(["compact", "standard", "comfortable"]).optional(),
  })
  .refine((v) => v.bodySize >= v.minSize, {
    path: ["bodySize"],
    message: "正文不能低于最小字号",
  });
export type Config = z.input<typeof config>;
function foreground(hex: string) {
  const linear = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const luminance =
    linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  return (luminance + 0.05) ** 2 >= 1.05 * 0.05 ? "#000000" : "#ffffff";
}
export function resolve(input: unknown) {
  const v = config.parse(input),
    base = presets[v.preset];
  const primary = v.primary ?? base.primary,
    density = v.density ?? base.density,
    pageTitle = v.pageTitle ?? base.pageTitle;
  const layout = sizes[density];
  const tokens = {
    "--primary": primary,
    "--primary-foreground": foreground(primary),
    "--afk-small": v.minSize + "px",
    "--afk-body": v.bodySize + "px",
    "--afk-title": pageTitle + "px",
    "--afk-control": layout.control + "px",
    "--afk-row": layout.row + "px",
    "--afk-gap": layout.gap + "px",
  };
  return { ...v, primary, density, pageTitle, layout, tokens };
}
export function css(tokens: ReturnType<typeof resolve>["tokens"]) {
  return (
    ":root {\n" +
    Object.entries(tokens)
      .map(([k, v]) => "  " + k + ": " + v + ";")
      .join("\n") +
    "\n}\n"
  );
}
