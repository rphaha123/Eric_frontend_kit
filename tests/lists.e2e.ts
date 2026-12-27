import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("组合条件重置分页，关闭筛选恢复键盘焦点，清除后恢复全部", async ({
  page,
}) => {
  await page.goto("/");
  const table = page.locator(".orders");
  const filters = table.getByRole("button", { name: "筛选", exact: true });
  await table.getByLabel("下一页").click();
  await filters.click();
  await table.getByLabel("采购员", { exact: true }).selectOption("陈明远");
  await table.getByLabel("起始日期").fill("2026-12-21");
  await table.getByLabel("截止日期").fill("2026-12-24");
  await expect(table.locator("tbody tr")).toHaveCount(2);
  await expect(table.locator(".metrics strong").first()).toHaveText(
    "16,080.00",
  );
  await page.keyboard.press("Escape");
  await expect(filters).toBeFocused();
  await table.getByText("清空条件").click();
  await expect(table.locator("tbody tr")).toHaveCount(6);
});
test("视图恢复筛选、排序、分页和列，不保存自由搜索词", async ({ page }) => {
  await page.goto("/");
  const t = page.locator(".orders");
  await t.getByLabel("每页条数").selectOption("5");
  await page.locator(".orders").getByLabel("筛选", { exact: true }).click();
  await page.getByLabel("订单状态", { exact: true }).selectOption("待审核");
  await page.keyboard.press("Escape");
  await t.getByRole("button", { name: "金额（元）", exact: true }).click();
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "显示列" }).click();
  await expect(t.getByRole("checkbox", { name: "订单编号" })).toBeDisabled();
  await t.getByRole("checkbox", { name: "操作列" }).uncheck();
  await t.getByRole("checkbox", { name: "采购员" }).uncheck();
  await page.keyboard.press("Escape");
  await t.getByLabel("搜索订单").fill("江南");
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "常用视图" }).click();
  await t.getByText("保存当前视图").click();
  await page.reload();
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "常用视图" }).click();
  await t.getByText("应用视图").click();
  await expect(t.locator("tbody tr")).toHaveCount(3);
  await expect(t.locator("tbody tr").first()).toContainText("3,600.00");
  await expect(t.getByRole("columnheader", { name: "采购员" })).toHaveCount(0);
  await expect(t.locator("tbody .dt-actions").first()).toHaveCSS(
    "position",
    "static",
  );
  await expect(t.getByLabel("每页条数")).toHaveValue("5");
  await expect(t.getByLabel("搜索订单")).toHaveValue("");
});
test("导出仅包含可见列，按当前排序区分本页与全部匹配", async ({ page }) => {
  await page.goto("/");
  const t = page.locator(".orders");
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "显示列" }).click();
  await t.getByRole("checkbox", { name: "采购员" }).uncheck();
  await page.keyboard.press("Escape");
  await t.getByRole("button", { name: "金额（元）", exact: true }).click();
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "导出 CSV" }).click();
  for (const [name, n] of [
    ["导出本页", 6],
    ["全部匹配", 12],
  ] as const) {
    const result = page.waitForEvent("download");
    await t.getByText(name).click();
    const content = await readFile(await (await result).path(), "utf8");
    expect(content).not.toContain("采购员");
    expect(content).not.toContain("操作");
    expect(content.split("\r\n")).toHaveLength(n + 1);
    expect(content.split("\r\n")[1]).toContain("PO-24015");
  }
});
test("设备排序保持缺测在末尾，详情顺序匹配视图", async ({ page }) => {
  await page.goto("/?example=equipment");
  const t = page.locator(".equipment");
  await t.getByRole("button", { name: "CPU (%)", exact: true }).click();
  await expect(t.locator("tbody tr").first()).toContainText("环境监测终端");
  await t.getByRole("button", { name: "CPU (%)", exact: true }).click();
  await expect(t.locator("tbody tr").first()).toContainText("冷链监测终端");
  await expect(t.locator("tbody tr").last()).toContainText("仓储读码器");
  await t.locator(".eq-name").first().click();
  await t.getByText("下一台").click();
  await expect(t.getByRole("dialog")).toContainText("质检工作站");
});
test("窄屏可筛选和排序，切换桌面保留同一批记录", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const t = page.locator(".orders");
  await t.getByLabel("筛选", { exact: true }).click();
  await t.getByLabel("订单状态", { exact: true }).selectOption("待审核");
  await t.getByLabel("排序", { exact: false }).selectOption("amount:asc");
  await expect(t.locator("summary").first()).toContainText("3,600.00");
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(t.locator("tbody tr")).toHaveCount(3);
  await expect(t.locator("tbody tr").first()).toContainText("3,600.00");
});
test("按列组合筛选，区间可纠错，收起后单独清除", async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 940 });
  await page.goto("/");
  const t = page.locator(".orders");
  await t.getByLabel("筛选", { exact: true }).click();
  const fields = t.locator(".qb-field");
  await expect(fields).toHaveCount(6);
  const rowSizes = () =>
    fields.evaluateAll((nodes) => {
      const rows = new Map<number, number>();
      for (const node of nodes) {
        const top = node.getBoundingClientRect().top;
        rows.set(top, (rows.get(top) ?? 0) + 1);
      }
      return [...rows.values()];
    });
  expect(await rowSizes()).toEqual([4, 2]);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await rowSizes()).toEqual([1, 1, 1, 1, 1, 1]);
  await page.setViewportSize({ width: 1500, height: 940 });
  await t.getByLabel("供应商", { exact: true }).fill("江南");
  await t.getByLabel("金额（元）下限").fill("12480");
  await t.getByLabel("金额（元）上限").fill("12479");
  await expect(t.getByRole("alert")).toContainText("下限不能大于上限");
  await t.getByLabel("金额（元）上限").fill("12480");
  await expect(t.locator("tbody tr")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await t.locator(".qb-active").getByText(/金额/).click();
  await expect(t.locator("tbody tr")).toHaveCount(2);
});
test("新增订单校验、取消、保存与汇总联动", async ({ page }) => {
  await page.goto("/");
  const t = page.locator(".orders"),
    add = t.getByRole("button", { name: "新增" }),
    form = t.getByRole("form");
  await add.click();
  await page.keyboard.press("Escape");
  await expect(add).toBeFocused();
  await t.getByLabel("搜索订单").fill("不存在");
  await add.click();
  await page.setViewportSize({ width: 1920, height: 900 });
  const firstRowSize = () =>
    form
      .locator(".create-grid label")
      .evaluateAll(
        (labels) =>
          labels.filter(
            (label) =>
              label.getBoundingClientRect().top ===
              labels[0].getBoundingClientRect().top,
          ).length,
      );
  expect(await firstRowSize()).toBe(3);
  await page.setViewportSize({ width: 1200, height: 900 });
  expect(await firstRowSize()).toBe(3);
  await page.setViewportSize({ width: 640, height: 900 });
  expect(await firstRowSize()).toBe(2);
  await page.setViewportSize({ width: 390, height: 900 });
  expect(await firstRowSize()).toBe(1);
  await page.setViewportSize({ width: 1366, height: 900 });
  await form.getByLabel("供应商").fill("测试供应商");
  await form.getByLabel("采购员").fill("陈明远");
  await form.getByLabel("下单日期").fill("2026-12-24");
  await form.getByLabel("金额").fill("-1");
  await t.getByRole("dialog").getByText("保存").click();
  await expect(form).toBeVisible();
  await expect(form.getByRole("alert")).toContainText("最小值为 0.01");
  await form.getByLabel("金额").fill("10.50");
  await t.getByRole("dialog").getByText("保存").click();
  await expect(t.locator("tbody tr").first()).toContainText("测试供应商");
  await expect(t.locator(".order-total strong")).toHaveText("165,330.50");
  await t.getByText("PO-24019", { exact: true }).first().click();
  await expect(t.getByRole("dialog")).toContainText("待审核");
});
test("设备全列筛选和新增未采样设备", async ({ page }) => {
  await page.goto("/?example=equipment");
  const t = page.locator(".equipment");
  await t.getByLabel("筛选", { exact: true }).click();
  await t.getByText(/更多条件/).click();
  await expect(t.locator(".qb-field")).toHaveCount(14);
  await t.getByLabel("CPU (%)上限").fill("0");
  await expect(t.locator("tbody tr")).toHaveCount(1);
  await t.getByLabel("投用截止日期").fill("2025-03-17");
  await expect(t.locator("tbody tr")).toHaveCount(0);
  await t.getByRole("button", { name: "新增" }).click();
  const form = t.getByRole("form");
  const drawer = t.getByRole("dialog", { name: /新增设备/ });
  await expect(drawer).toBeVisible();
  for (const group of await form.locator(".create-grid").all()) {
    const labels = group.locator("label");
    await expect(labels).toHaveCount(3);
    const cell = labels.first();
    expect(await cell.evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(
      40,
    );
    expect(
      await cell.evaluate(
        (el) =>
          el.children[0].getBoundingClientRect().right <=
          el.children[1].getBoundingClientRect().left,
      ),
    ).toBe(true);
    expect(
      await labels.evaluateAll(
        (nodes) =>
          new Set(nodes.map((n) => n.getBoundingClientRect().top)).size,
      ),
    ).toBe(1);
  }
  const box = await drawer.boundingBox();
  expect(box!.x).toBeGreaterThan(0);
  expect(box!.x + box!.width).toBeCloseTo(page.viewportSize()!.width, 0);
  await expect(t.locator(".list-content")).toBeVisible();
  await expect(form.getByLabel("设备名称")).toHaveCSS(
    "border-top-width",
    "0px",
  );
  await expect(form.getByLabel("设备名称")).toHaveCSS("outline-style", "none");
  await expect(form.getByLabel("地域")).toHaveCSS("border-radius", "0px");
  await drawer.getByRole("button", { name: "新增设备说明" }).hover();
  await expect(drawer.getByRole("tooltip")).toContainText("自动分配");
  const layout = () =>
    drawer.locator(".create-grid, .create-actions").evaluateAll((nodes) =>
      nodes.map((node) => {
        const { top, height } = node.getBoundingClientRect();
        return [top, height];
      }),
    );
  const before = await layout();
  await drawer.getByText("下一步").click();
  await expect(form.getByLabel("设备名称")).toBeFocused();
  await expect(form.getByRole("alert")).toHaveText("请填写设备名称");
  await expect(form.getByLabel("设备名称")).toHaveAccessibleDescription(
    "请填写设备名称",
  );
  expect(await layout()).toEqual(before);
  const checkAnchor = async (label: string) => {
    const input = await form.getByLabel(label).boundingBox();
    const alert = await form.getByRole("alert").boundingBox();
    expect(Math.abs(alert!.x - input!.x)).toBeLessThan(1);
    expect(alert!.y - input!.y - input!.height).toBeGreaterThanOrEqual(0);
    expect(alert!.y - input!.y - input!.height).toBeLessThan(5);
  };
  await checkAnchor("设备名称");
  await form.getByLabel("设备名称").fill("新设备");
  await expect(form.getByRole("alert")).toHaveCount(0);
  await drawer.getByText("下一步").click();
  await expect(form.getByRole("alert")).toHaveText("请填写负责人");
  await checkAnchor("负责人");
  expect(await layout()).toEqual(before);
  await form.getByLabel("负责人").fill("王飞");
  await form.getByLabel("设备型号").fill("T-300");
  await drawer.getByText("下一步").click();
  await form.getByLabel("接入方式").selectOption("以太网");
  await form.getByLabel("投用日期").fill("2026-01-03");
  await form.getByLabel("下次巡检").fill("2026-01-02");
  await t.getByRole("dialog").getByText("保存").click();
  await expect(form.getByLabel("下次巡检")).toBeFocused();
  await expect(form.getByRole("alert")).toContainText(
    "日期不能早于 2026-01-03",
  );
  await form.getByLabel("下次巡检").fill("2026-02-01");
  await drawer.getByText("上一步").click();
  await expect(form.getByLabel("设备名称")).toHaveValue("新设备");
  await drawer.getByText("下一步").click();
  await expect(form.getByLabel("投用日期")).toHaveValue("2026-01-03");
  await t.getByRole("dialog").getByText("保存").click();
  const dialog = t.getByRole("dialog");
  await t.locator(".eq-name").first().click();
  await expect(dialog).toContainText("新设备");
  await expect(dialog).toContainText("暂无采样记录");
});
test("窄屏新增抽屉独立滚动，操作区保持可见，取消返回原列表", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 430 });
  await page.goto("/?example=equipment");
  const t = page.locator(".equipment");
  await t.getByLabel("搜索设备").fill("冷链");
  await t.getByRole("button", { name: "新增" }).click();
  const body = t.locator(".create-body"),
    next = t.getByText("下一步");
  const top = (await next.boundingBox())!.y;
  expect(
    await body.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    }),
  ).toBeGreaterThan(0);
  await expect(t.getByLabel("序列号", { exact: true })).toBeInViewport();
  expect((await next.boundingBox())!.y).toBe(top);
  await t.getByRole("button", { name: "取消" }).click();
  await expect(t.getByLabel("搜索设备")).toHaveValue("冷链");
});
test("列表工具栏不重复标题，常用操作靠左，查询靠右", async ({ page }) => {
  for (const example of ["orders", "equipment"]) {
    await page.goto("/?example=" + example);
    const bar = page.locator("." + example + " .qb-main");
    await expect(bar.getByRole("heading")).toHaveCount(0);
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const box = (await bar.boundingBox())!;
      const add = (await bar
        .getByRole("button", { name: "新增" })
        .boundingBox())!;
      const search = (await bar.locator(".qb-search").boundingBox())!;
      const more = (await bar.getByLabel("更多操作").boundingBox())!;
      expect(add.x).toBeCloseTo(box.x, 0);
      expect(more.x + more.width).toBeCloseTo(box.x + box.width, 0);
      expect(add.x + add.width).toBeLessThan(search.x);
      expect(search.x + search.width).toBeLessThan(more.x);
      expect(add.y + add.height / 2).toBeCloseTo(more.y + more.height / 2, 0);
      if (width === 1440)
        expect(search.x).toBeGreaterThan(box.x + box.width / 2);
    }
  }
});
