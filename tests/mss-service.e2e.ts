import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

test("医院报案、替补通知、独立验收及客户可见范围", async ({ page }) => {
  await page.goto("/?view=app&example=mss");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click({ timeout: 3000 });
  const submit = async (name: string, text?: string, confirm = "确认提交") => {
    await click(name);
    if (text) await page.locator("textarea").fill(text);
    await click(confirm);
  };
  await button("认领案件").press("Enter");
  await click("进入研判");
  await click("内部备注");
  await click("保存备注");
  await expect(page.getByRole("alert")).toContainText("请填写");
  await page.locator("textarea").fill("仅内部核对电话");
  await click("保存备注");
  await expect(page.locator(".sv-investigation")).toContainText(
    "仅内部核对电话",
  );
  await submit("发送处置建议", undefined, "确认发送");
  await expect(page.getByRole("alert")).toContainText("未接通");
  await submit("联系替补", undefined, "确认发送");
  await click("客户视角");
  await expect(page.locator(".sv-client")).not.toContainText(
    /仅内部核对电话|交叉核对|江南制造/,
  );
  await expect(button("批准本次操作")).toHaveCount(0);
  await submit("反馈恢复结果", "挂号已正常");
  await click("返回服务端演示");
  await expect(button("提交验收")).toHaveCount(0);
  await submit("复验采集");
  await submit("提交验收", "日志连续，挂号抽查通过");
  await click("客户视角");
  await submit("确认结案");
  await expect(page.locator(".sv-client-body")).toContainText("已关闭");
});
test("触屏从服务档案调查缺口，报案纠错并回到原租户", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 820 },
    hasTouch: true,
  });
  try {
    await page.goto("/?view=app&example=mss&scene=profile&scope=TN-00004");
    await page.getByText(/调查缺口/).tap();
    await expect(page.locator(".sv-investigation")).toContainText("INC-2408");
    await page.getByText("客户视角").tap();
    await page.getByText("紧急报案").tap();
    await page.getByText("提交报案").tap();
    await expect(page.getByText("请至少填写四个字")).toBeVisible();
    await page.locator("textarea").fill("患者门户异常超时");
    await page.getByText("提交报案").tap();
    await expect(page.locator(".sv-client-body")).toContainText("INC-2409");
    await page.getByText("返回服务端演示").tap();
    await expect(page.locator(".sv-investigation")).toContainText(
      "患者门户异常超时",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
  } finally {
    await page.close();
  }
});

test("预设与组合筛选、导出匹配队列及无结果恢复", async ({ page }) => {
  await page.goto("/?view=app&example=mss");
  await page.getByRole("button", { name: /重大未领/ }).click();
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await page.getByLabel("受理来源").selectOption("客户报案");
  await expect(page.locator("button.sv-line")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByText("导出队列").click();
  const csv = await readFile(await (await download).path(), "utf8");
  expect(csv).toContain("INC-2408");
  expect(csv.trim().split("\n")).toHaveLength(2);
  await page.getByLabel("处理阶段").selectOption("待验证");
  await expect(page.getByText("导出队列")).toBeDisabled();
  await page.getByText("恢复全部待办").click();
  await expect(page.locator("button.sv-line")).toHaveCount(12);
});
test("采集详情和探针按业务关联，关闭后恢复焦点", async ({ page }) => {
  await page.goto("/?view=app&example=mss&scene=profile");
  await page.getByLabel("业务覆盖筛选").selectOption("采集中断");
  await expect(page.locator(".sv-strip")).toHaveCount(1);
  const strip = page.getByLabel("门诊挂号采集详情");
  await strip.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("INC-2408");
  await page.locator(".sv-hosts button").first().click();
  await expect(page.getByRole("dialog", { name: /资产详情/ })).toContainText(
    "门诊挂号",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".sv-hosts button").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(strip).toBeFocused();
});
test("筛选范围外不可操作，客户导出没有证据及内部备注", async ({ page }) => {
  await page.goto("/?view=app&example=mss&scene=cases");
  await page.getByLabel("案件阶段").selectOption("待验收");
  await expect(page.locator(".sv-investigation")).toContainText("INC-2404");
  await page.getByLabel("查找案件或业务").fill("无匹配");
  await expect(page.locator(".sv-investigation")).toHaveCount(0);
  await page.getByText("清空筛选").click();
  await page.getByText("客户视角").click();
  const download = page.waitForEvent("download");
  await page.getByText("导出沟通").click();
  const csv = await readFile(await (await download).path(), "utf8");
  expect(csv).toContain("客户报案");
  expect(csv).not.toMatch(/交叉核对|采集缺口|内部|INC-2404/);
});
test("租户操作列保持单行，小时选择联动地域接入量", async ({ page }) => {
  await page.goto("/?view=app&example=mss&scene=cloud");
  const row = page.locator(".mc-table tbody tr").first();
  expect(await row.evaluate((el) => el.clientHeight)).toBeLessThan(56);
  await page.locator(".mc-chart button").nth(7).click();
  await expect(page.locator("div.mc-region")).toContainText("7 时接入");
});
