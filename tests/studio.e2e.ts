import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("切换主题、字号和密度时保留筛选", async ({ page }) => {
  await page.goto("/");
  const orders = page.locator(".orders");
  const btn = orders.locator("[data-slot=button]");
  await page.locator(".orders").getByLabel("筛选", { exact: true }).click();
  await page.getByLabel("订单状态", { exact: true }).selectOption("待审核");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "深色" }).click();
  await expect(orders).toHaveCSS("background-color", "rgb(15, 23, 42)");
  await page.getByLabel("最小字号").selectOption("14");
  await page.getByLabel("正文字号").selectOption("16");
  await page.getByLabel("页面标题").selectOption("24");
  await page.getByLabel("圆角").selectOption("8");
  await page.getByRole("button", { name: "宽松" }).click();
  await expect(orders.locator("footer")).toHaveCSS("font-size", "14px");
  await expect(orders.locator("h2")).toHaveCSS("font-size", "24px");
  await expect(btn).toHaveCSS("font-size", "16px");
  await expect(btn).toHaveCSS("border-radius", "8px");
  await expect(btn).toHaveCSS("min-height", "40px");
  await expect(orders.locator("tbody tr")).toHaveCount(3);
  await page.getByRole("button", { name: "跟随系统" }).click();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(orders).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(orders).toHaveCSS("background-color", "rgb(15, 23, 42)");
});
test("失败的导入和取消重置不丢失已导入配置", async ({ page }) => {
  await page.goto("/");
  const upload = page.getByLabel("导入配置");
  await upload.setInputFiles("examples/erp.json");
  await upload.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":2}'),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByText("重置", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByText("导出配置").click();
  expect(
    JSON.parse(await readFile(await (await download).path(), "utf8")),
  ).toEqual(JSON.parse(await readFile("examples/erp.json", "utf8")));
});
test("从明细切换到生成内容再返回，查询和排序仍生效", async ({ page }) => {
  await page.goto("/");
  const rows = page.locator(".orders tbody tr");
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(rows.first()).toContainText("PO-24012");
  await page.getByRole("button", { name: "金额（元）", exact: true }).click();
  await expect(rows.first()).toContainText("3,600.00");
  await page.getByLabel("搜索订单").fill("江南");
  await expect(rows).toHaveCount(2);
  await page.getByLabel("圆角").selectOption("8");
  await page.getByRole("button", { name: "设计变量" }).click();
  await expect(page.locator("pre")).toContainText("--radius: 8px");
  await page.getByRole("button", { name: "配置源码" }).click();
  await expect(page.locator("pre")).toContainText('"radius": 8');
  await page.getByRole("button", { name: "页面预览" }).click();
  await expect(rows).toHaveCount(2);
  await page.getByLabel("搜索订单").fill("无匹配订单");
  await page.getByRole("button", { name: "清空筛选" }).click();
  await expect(rows).toHaveCount(6);
});
test("工作台导航与工具栏不重叠，窄屏可逐笔核对订单", async ({ page }) => {
  await page.goto("/");
  for (const width of [1366, 1440, 1920, 390]) {
    await page.setViewportSize({ width, height: 768 });
    const nav = await page.locator(".mast nav").boundingBox();
    const tools = await page.locator(".tools").boundingBox();
    expect(nav!.y + nav!.height).toBeLessThanOrEqual(tools!.y);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.getByLabel("专注模式", { exact: true }).click();
  await expect(page.locator(".mast")).toBeHidden();
  const first = page.locator(".order-list details").first();
  await expect(first).toBeVisible();
  await expect(first).toContainText("12,480.00");
  await first.locator("summary").click();
  await expect(first.locator("p")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".mast")).toBeVisible();
});
test("按筛选结果汇总，撤销重做不改变查询", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("搜索订单").fill("江南");
  const metrics = page.locator(".metrics");
  await expect(metrics).toContainText("25,360.00");
  await page.locator(".orders").getByLabel("筛选", { exact: true }).click();
  await page.getByLabel("订单状态", { exact: true }).selectOption("待审核");
  await page.keyboard.press("Escape");
  await expect(metrics).toContainText("12,480.00");
  await page.getByRole("button", { name: "宽松" }).click();
  await page.getByRole("button", { name: "撤销" }).click();
  await expect(page.getByRole("button", { name: "紧凑" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "重做" }).click();
  await expect(page.locator(".orders tbody tr")).toHaveCount(1);
  await page.getByLabel("搜索订单").fill("无结果");
  await expect(metrics.locator("strong").first()).toHaveText("0.00");
});
test("手机配置面板关闭后焦点回到触发按钮", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "项目配置" });
  await open.click();
  await page.getByRole("button", { name: "深色" }).click();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await expect(page.locator(".orders")).toHaveCSS(
    "background-color",
    "rgb(15, 23, 42)",
  );
});
test("桌面按高度调整每页笔数", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator(".orders tbody tr")).toHaveCount(10);
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(page.locator(".orders tbody tr")).toHaveCount(6);
});
test("品牌色校验、文字对比度和原始预设对照", async ({ page }) => {
  await page.goto("/");
  const hex = page.getByLabel("品牌色 HEX");
  await hex.fill("xyz");
  await expect(hex).toHaveAttribute("aria-invalid", "true");
  await hex.press("Escape");
  await expect(hex).toHaveValue("#185ABD");
  await hex.fill("ffffff");
  await hex.press("Enter");
  await expect(page.locator(".contrast output")).toHaveText("21.00 : 1");
  const btn = page.locator(".orders").getByRole("button", { name: "新增" });
  await expect(btn).toHaveCSS("color", "rgb(0, 0, 0)");
  await page.getByRole("button", { name: "对照预设" }).click();
  await expect(btn).toHaveCSS("background-color", "rgb(24, 90, 189)");
  await page.getByRole("button", { name: "返回草稿" }).click();
  await expect(btn).toHaveCSS("background-color", "rgb(255, 255, 255)");
});
test("抽屉按筛选与排序连续核对，关闭恢复焦点", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("搜索订单").fill("江南");
  await page.getByRole("button", { name: "金额（元）", exact: true }).click();
  const trigger = page.getByRole("button", { name: "PO-24018" });
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "订单详情" });
  await expect(drawer.locator(".kit-facts dt")).toHaveCount(6);
  await expect(drawer.locator(".kit-facts")).toContainText("12,480.00");
  const bounds = await drawer.boundingBox();
  expect(bounds!.x + bounds!.width).toBe(page.viewportSize()!.width);
  expect(bounds!.height).toBe(page.viewportSize()!.height);
  await drawer.getByText("下一笔").click();
  await expect(drawer).toContainText("12,880.00");
  await expect(drawer.getByText("下一笔")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
});
test("窄屏订单抽屉沿用项目主题并返回原记录", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "项目配置" }).click();
  await page.getByRole("button", { name: "深色" }).click();
  await page.getByRole("button", { name: "关闭配置" }).click();
  await page.locator("summary").first().click();
  const trigger = page.getByRole("button", { name: "查看详情" });
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "订单详情" });
  await expect(drawer).toHaveCSS("background-color", "rgb(15, 23, 42)");
  await expect(drawer).toContainText("江南精密制造");
  await drawer.getByRole("button", { name: "关闭详情" }).click();
  await expect(trigger).toBeFocused();
});
test("字体和字重同步到表格与详情，可撤销、导出和恢复", async ({ page }) => {
  await page.goto("/?example=equipment");
  const font = page.getByLabel("项目字体"),
    weight = page.getByLabel("字重", { exact: true });
  const t = page.locator(".equipment");
  await expect(t).toHaveCSS("font-weight", "360");
  await expect(t.locator("h2")).toHaveCSS("font-weight", "500");
  await expect(font).toHaveValue("serif");
  await expect(weight).toHaveValue("light");
  await font.selectOption("sans");
  await weight.selectOption("regular");
  await expect(t.locator("tbody td").first()).toHaveCSS(
    "font-family",
    /Noto Sans SC/,
  );
  await expect(t).toHaveCSS("font-weight", "400");
  await page.getByLabel("撤销").click();
  await expect(weight).toHaveValue("light");
  await page.getByLabel("重做").click();
  const download = page.waitForEvent("download");
  await page.getByText("导出配置").click();
  const path = await (await download).path();
  expect(JSON.parse(await readFile(path, "utf8"))).toMatchObject({
    fontFamily: "sans",
    fontWeight: "regular",
  });
  await font.selectOption("system");
  await page.getByLabel("导入配置").setInputFiles(path);
  await expect(font).toHaveValue("sans");
  await t.locator(".eq-name").first().click();
  await expect(page.getByRole("dialog")).toHaveCSS(
    "font-family",
    /Noto Sans SC/,
  );
  await expect(page.getByRole("dialog")).toHaveCSS("font-weight", "400");
});
test("按日汇总，点击单日、取消和组合筛选", async ({ page }) => {
  await page.goto("/");
  const chart = page.getByRole("figure", { name: "每日采购金额（元）" });
  const totals = chart.locator(".trend-sum");
  await expect(totals).toHaveText([
    "12,880",
    "18,900",
    "6,600",
    "9,780",
    "24,900",
    "15,720",
    "8,240",
    "17,800",
    "3,600",
    "28,100",
    "6,320",
    "12,480",
  ]);
  const last = chart.getByRole("button").last();
  await page.locator(".orders").getByLabel("下一页").click();
  await last.click();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".orders tbody tr")).toHaveCount(1);
  await expect(page.locator(".order-total strong")).toHaveText("12,480.00");
  await expect(page.locator(".qb-active button")).toHaveCount(2);
  await last.click();
  await expect(page.locator(".order-total strong")).toHaveText("165,320.00");
  await page.locator(".orders").getByLabel("筛选", { exact: true }).click();
  await page.getByLabel("订单状态", { exact: true }).selectOption("待审核");
  await page.keyboard.press("Escape");
  await expect(chart.locator(".trend-done")).toHaveCount(0);
  await expect(chart.locator(".trend-wait")).toHaveCount(3);
  await page.getByLabel("搜索订单").fill("不存在");
  await expect(totals).toHaveText(Array(12).fill("0"));
  await expect(chart.locator(".trend-stack > span")).toHaveCount(0);
});
test("反向拖选跨日，起止日期与选区双向同步，单独清除日期", async ({ page }) => {
  await page.goto("/");
  await page.locator(".orders").getByLabel("筛选", { exact: true }).click();
  await page.getByLabel("采购员", { exact: true }).selectOption("陈明远");
  const buttons = page.locator(".trend-period");
  const first = await buttons.nth(8).boundingBox(),
    last = await buttons.last().boundingBox();
  await page.mouse.move(last!.x + 20, last!.y + 50);
  await page.mouse.down();
  await page.mouse.move(first!.x + 20, first!.y + 50, { steps: 10 });
  await expect(page.locator(".trend-period[aria-pressed=true]")).toHaveCount(4);
  await page.mouse.up();
  await expect(page.getByLabel("起始日期")).toHaveValue("2026-12-21");
  await expect(page.getByLabel("截止日期")).toHaveValue("2026-12-24");
  await expect(page.locator(".order-total strong")).toHaveText("16,080.00");
  await page.getByLabel("截止日期").fill("2026-12-22");
  await expect(page.locator(".trend-period[aria-pressed=true]")).toHaveCount(2);
  await page.getByRole("button", { name: /日期 · 2026-12-21/ }).click();
  await expect(page.getByLabel("采购员", { exact: true })).toHaveValue(
    "陈明远",
  );
  await expect(page.locator(".trend-period[aria-pressed=true]")).toHaveCount(0);
});
test.describe("手机采购趋势", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("横向浏览后点按日期筛选当天", async ({ page }) => {
    await page.goto("/");
    const chart = page.locator(".trend");
    await chart.locator("button").last().tap();
    await expect(page.getByRole("tooltip")).toContainText("12,480.00");
    await expect(page.locator(".order-total strong")).toHaveText("12,480.00");
    await expect(page.locator(".orders summary")).toHaveCount(1);
  });
});
test("键盘选择日期时横轴位置稳定，Shift 可扩展范围", async ({ page }) => {
  await page.goto("/");
  const bars = page.locator(".trend-period");
  await bars.first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const before = await bars.nth(4).boundingBox();
  await bars.nth(4).press("Enter");
  await expect(bars.nth(4)).toHaveCSS("border-radius", "0px");
  await expect(bars.nth(4).locator(".trend-date")).toHaveCSS(
    "text-decoration-line",
    "underline",
  );
  expect((await bars.nth(4).boundingBox())!.x).toBeCloseTo(before!.x, 1);
  await bars.nth(7).press("Shift+Enter");
  await expect(page.locator(".trend-period[aria-pressed=true]")).toHaveCount(4);
  await expect(page.locator(".orders tbody tr")).toHaveCount(4);
});
