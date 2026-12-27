import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("业务示例").selectOption("equipment");
});
test("交叉筛选保留同维度的选项，详情按结果集切换", async ({ page }) => {
  const rows = page.locator(".equipment tbody tr");
  await expect(rows).toHaveCount(9);
  await page.locator(".kit-metrics").getByText("高负载").click();
  await expect(rows).toHaveCount(2);
  await page.locator(".kit-facets").getByText("苏州").click();
  await expect(page.locator(".kit-metrics button").first()).toContainText("3");
  await expect(page.locator(".kit-facets")).toContainText("100%");
  await rows.first().click();
  const drawer = page.getByRole("dialog", { name: "设备详情" });
  await expect(drawer).toContainText("冷链监测终端");
  await drawer.getByText("下一台").click();
  await expect(drawer).toContainText("质检工作站");
  await page.keyboard.press("Escape");
  await expect(rows.first().locator("button")).toBeFocused();
  await page.getByLabel("业务示例").selectOption("orders");
  await page.getByLabel("业务示例").selectOption("equipment");
  await expect(rows).toHaveCount(2);
});
test("零值、未上报和没有匹配项可区分", async ({ page }) => {
  const input = page.getByLabel("搜索设备");
  await input.fill("环境");
  await expect(page.locator(".equipment tbody tr")).toContainText("0%");
  await input.fill("仓储");
  await expect(page.locator(".equipment tbody tr")).toContainText("—");
  await input.fill("无匹配");
  await expect(page.locator(".eq-empty")).toBeVisible();
  await expect(page.locator(".kit-facets")).not.toContainText("NaN");
  await page.getByText("清空条件").click();
  await expect(page.locator(".equipment tbody tr")).toHaveCount(9);
});
test("窄屏明细不溢出", async ({ page }) => {
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".equipment")).toBeVisible();
    expect(
      await page
        .locator(".equipment")
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
  }
});
test("键盘打开深色设备详情，时间线区分离线与未上报", async ({ page }) => {
  await page.getByRole("button", { name: "深色" }).click();
  await page.locator(".kit-metrics").getByText("离线").click();
  const row = page.locator(".equipment tbody .eq-name");
  await row.focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "设备详情" });
  await expect(drawer).toHaveCSS("background-color", "rgb(15, 23, 42)");
  await expect(drawer).toContainText("未收到数据");
  await expect(drawer.getByText("下一台")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(row).toBeFocused();
});
test("桌面标题与状态同行，地域单行且保留点击高度", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const t = page.locator(".equipment");
  await expect(t).not.toContainText("示例快照");
  await expect(t.locator(".eq-results > p")).toHaveCount(0);
  const [title, metrics] = await Promise.all(
    ["h2", ".kit-metrics"].map((s) =>
      t.locator(s).evaluate((el) => {
        const box = el.getBoundingClientRect();
        return box.y + box.height / 2;
      }),
    ),
  );
  expect(Math.abs(title - metrics)).toBeLessThan(2);
  const height = await t
    .locator(".kit-facets button")
    .first()
    .evaluate((el) => el.clientHeight);
  expect(height).toBeGreaterThanOrEqual(32);
  expect(height).toBeLessThanOrEqual(36);
});
test("工具栏保留筛选与更多，键盘可进入和退出二级操作", async ({ page }) => {
  const t = page.locator(".equipment");
  const more = t.getByLabel("更多操作");
  await expect(t.locator(".qb-tools button")).toHaveCount(2);
  await more.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(t.getByRole("button", { name: "显示列" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(t.getByText("恢复默认列")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await more.click();
  await t.getByLabel("搜索设备").click();
  await expect(t.getByRole("group", { name: "表格操作" })).toBeHidden();
});
test("地域选中与悬停可区分，键盘焦点独立显示", async ({ page }) => {
  const regions = page.locator(".kit-facets button");
  const shanghai = regions.first();
  const suzhou = regions.nth(1);
  await shanghai.click();
  await expect(shanghai).toHaveAttribute("aria-pressed", "true");
  await expect(shanghai).toHaveCSS("outline-style", "none");
  await suzhou.hover();
  const hover = await suzhou.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await expect(shanghai).not.toHaveCSS("background-color", hover);
  await page.keyboard.press("Tab");
  await expect(suzhou).toBeFocused();
  await expect(suzhou).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(shanghai).toHaveAttribute("aria-pressed", "false");
  await expect(suzhou).toHaveAttribute("aria-pressed", "true");
});
test("详情首屏展示六个字段，宽屏三行、窄屏单列，切换后回到顶部", async ({
  page,
}) => {
  await page.locator(".equipment tbody .eq-name").first().click();
  const drawer = page.getByRole("dialog");
  const facts = drawer.locator(".detail-body > .kit-facts:first-child");
  await expect(facts.locator("dt")).toHaveText([
    "设备名称",
    "设备编号",
    "地域",
    "状态",
    "CPU",
    "内存",
  ]);
  await expect(facts.locator("dd")).toHaveText([
    "包装线控制器",
    "EQ-1086",
    "上海",
    "在线",
    "42%",
    "61%",
  ]);
  await expect(drawer.getByText("当班记录")).toBeVisible();
  expect((await drawer.boundingBox())!.width).toBeGreaterThanOrEqual(680);
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 600 });
    const rows = await facts
      .locator("dt")
      .evaluateAll(
        (nodes) =>
          new Set(nodes.map((el) => el.getBoundingClientRect().top)).size,
      );
    expect(rows).toBe(width >= 768 ? 3 : 6);
    expect(await facts.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
      0,
    );
  }
  const body = drawer.locator(".detail-body");
  await body.evaluate((el) => (el.scrollTop = el.scrollHeight));
  expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await drawer.getByText("下一台").click();
  await expect(facts).toContainText("冷链监测终端");
  await expect(body).toHaveJSProperty("scrollTop", 0);
});
