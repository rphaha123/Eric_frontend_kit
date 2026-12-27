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
  await expect(rows.first().locator(".eq-name")).toBeFocused();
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
test("详情展示全部字段，宽屏两组同行、窄屏单列，切换后回到顶部", async ({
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
    "所在区域",
    "负责人",
    "设备型号",
    "序列号",
    "固件版本",
    "接入方式",
    "投用日期",
    "下次巡检",
  ]);
  await expect(facts.locator("dd")).toHaveText([
    "包装线控制器",
    "EQ-1086",
    "上海",
    "在线",
    "42%",
    "61%",
    "包装一线",
    "陈明远",
    "PLC-400",
    "SN-2025-32018",
    "3.2.1",
    "以太网",
    "2025-03-12",
    "2027-01-10",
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
    expect(rows).toBe(width >= 768 ? 7 : 14);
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
test("宽表横纵滚动时保留首列、操作和表头，冻结可独立关闭", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 540 });
  const grid = page.locator(".equipment .dt-scroll");
  const head = grid.locator("thead th");
  await expect(head).toHaveCount(14);
  const cell = grid.locator("tbody tr").first().locator("td");
  const before = await Promise.all(
    [head.first(), head.nth(4), head.last(), cell.first(), cell.last()].map(
      (c) => c.boundingBox(),
    ),
  );
  await grid.evaluate((el) => el.scrollTo(400, 60));
  await expect(grid).toHaveJSProperty("scrollLeft", 400);
  await expect(grid).toHaveJSProperty("scrollTop", 60);
  const after = await Promise.all(
    [head.first(), head.nth(4), head.last(), cell.first(), cell.last()].map(
      (c) => c.boundingBox(),
    ),
  );
  for (const i of [0, 2, 3, 4]) expect(after[i]!.x).toBe(before[i]!.x);
  for (const i of [0, 1, 2]) expect(after[i]!.y).toBe(before[i]!.y);
  expect(after[1]!.x).toBe(before[1]!.x - 400);
  expect(after[3]!.y).toBe(before[3]!.y - 60);
  await expect(head.last()).toHaveCSS("z-index", "3");
  const t = page.locator(".equipment");
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "显示列" }).click();
  await t.getByLabel("首列", { exact: true }).uncheck();
  await expect(cell.first()).toHaveCSS("position", "static");
  await expect(cell.last()).toHaveCSS("position", "sticky");
  await t.getByLabel("表头", { exact: true }).uncheck();
  await expect(head.nth(1)).toHaveCSS("position", "static");
  await t.getByLabel("操作列", { exact: true }).uncheck();
  await expect(cell.last()).toHaveCSS("position", "static");
  await t.getByText("恢复默认列").click();
  await expect(cell.last()).toHaveCSS("position", "sticky");
});
test("横滚到底后仍可复制编号和查看对应记录", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const grid = page.locator(".equipment .dt-scroll");
  await grid.evaluate((el) => (el.scrollLeft = el.scrollWidth));
  const row = grid.locator("tbody tr").first();
  await row.getByText("复制编号").click();
  await expect(row.getByText("已复制")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "EQ-1086",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await row.getByText("详情").click();
  await expect(page.getByRole("dialog")).toContainText("EQ-1086");
});
test("键盘切换表头时，控件不会被冻结列遮挡", async ({ page }) => {
  const grid = page.locator(".equipment .dt-scroll");
  for (const width of [1280, 1024, 768]) {
    await page.setViewportSize({ width, height: 768 });
    await grid.evaluate((el) => (el.scrollLeft = 0));
    await grid.focus();
    const controls = grid.locator("thead button");
    for (let i = 0; i < (await controls.count()); i++) {
      await page.keyboard.press("Tab");
      const button = controls.nth(i);
      await expect(button).toBeFocused();
      expect(
        await button.evaluate((el) => {
          const { left, right, top, height } = el.getBoundingClientRect();
          return [left + 2, right - 2].every((x) =>
            el.contains(document.elementFromPoint(x, top + height / 2)),
          );
        }),
      ).toBe(true);
    }
  }
});
test("专注模式收起地域栏释放全宽，保留筛选、排序和焦点", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.getByLabel("专注模式", { exact: true }).click();
  const t = page.locator(".equipment");
  const panel = t.locator(".eq-distribution");
  const grid = t.locator(".dt-scroll");
  const toggle = t.locator(".eq-title > button");
  expect((await panel.boundingBox())!.width).toBeLessThan(200);
  await panel.getByText("上海").click();
  await t.getByRole("button", { name: "CPU (%)", exact: true }).click();
  const before = await t.locator("tbody tr").allTextContents();
  const initial = (await grid.boundingBox())!.width;
  await toggle.press("Enter");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAccessibleName("展开地域筛选");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
  expect((await grid.boundingBox())!.width).toBeGreaterThan(initial);
  expect((await grid.boundingBox())!.width).toEqual(
    (await t.locator(".eq-layout").boundingBox())!.width,
  );
  expect(await t.locator("tbody tr").allTextContents()).toEqual(before);
  await toggle.press("Space");
  await expect(panel.getByRole("button", { name: /上海/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await toggle.click();
  await t.getByText("清空条件").click();
  await expect(t.locator("tbody tr")).toHaveCount(9);
  await expect(panel).toBeHidden();
});
test("手机收起地域筛选后列表上移，点按可再次展开", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const results = page.locator(".eq-results");
  const top = (await results.boundingBox())!.y;
  await page.getByLabel("收起地域筛选").click();
  expect((await results.boundingBox())!.y).toBeLessThan(top);
  await page.getByLabel("展开地域筛选").click();
  await expect(page.locator(".kit-facets")).toBeVisible();
});
test("宽表到达左右边界后继续横滚，冻结列与表头保持原位", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 540 });
  const grid = page.locator(".equipment .dt-scroll");
  await page.evaluate(() => document.fonts.ready);
  await grid.hover();
  const max = await grid.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(max).toBeGreaterThan(0);
  await expect(grid).toHaveCSS("overscroll-behavior-x", "none", {
    timeout: 1000,
  });
  for (const direction of [1, -1]) {
    await page.mouse.wheel(direction * (max + 100), 0);
    const edge = direction === 1 ? max : 0;
    await expect(grid).toHaveJSProperty("scrollLeft", edge);
    const positions = () =>
      grid.evaluate((el) =>
        [
          "thead th:first-child",
          "thead th:last-child",
          "tbody td:first-child",
          "tbody td:last-child",
        ].map(
          (selector) => el.querySelector(selector)!.getBoundingClientRect().x,
        ),
      );
    const before = await positions();
    for (let i = 0; i < 3; i++) {
      await page.mouse.wheel(direction * 280, 0);
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      expect(await positions()).toEqual(before);
      await expect(grid).toHaveJSProperty("scrollLeft", edge);
    }
  }
  await page.mouse.wheel(0, 60);
  await expect
    .poll(() => grid.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
});
