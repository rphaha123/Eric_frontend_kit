import { test, expect } from "@playwright/test";
const cases = [
  ["运行巡检", "", "复检异常", "复检"],
  ["批量安装", "Windows", "批量安装", "安装"],
  ["软件升级", "全部旧版", "发布升级", "升级"],
  ["特征库", "12.28.02", "同步所选", "同步特征库"],
  ["审批卸载", "", "核对卸载", "卸载"],
  ["值班团队", "林悦", "移交主值", "交接"],
  ["情报提炼", "异常重定向", "生成规则", "生成规则"],
  ["URL 防护", "notice.example", "批量发布", "发布 URL"],
  ["虚拟补丁", "文件服务异常上传", "启用观察", "启用观察"],
  ["任务回执", "MS-1002", "重试失败项", "同步特征库"],
];
for (const [scene, option, button, confirm] of cases) {
  test("MSS 五击内 · " + scene, async ({ page }) => {
    await page.goto("/?example=mss");
    const m = page.locator(".ms"),
      area = m.locator("main"),
      d = m.getByRole("dialog");
    await m.waitFor();
    await page.evaluate(() => {
      document.body.dataset.clicks = "0";
      document.addEventListener(
        "pointerdown",
        () =>
          (document.body.dataset.clicks = String(
            Number(document.body.dataset.clicks) + 1,
          )),
        true,
      );
    });
    await m
      .getByRole("navigation", { name: "运营场景" })
      .getByText(scene)
      .click();
    await m.locator(".ms-top").getByText("江南制造").click();
    if (option)
      await area
        .getByRole("button", { name: new RegExp(option) })
        .first()
        .click();
    await area.getByRole("button", { name: new RegExp(button + "（") }).click();
    await expect(d).not.toContainText("远航物流");
    if (scene === "审批卸载") {
      await expect(d.getByLabel(/JN-1016/)).toBeDisabled();
      await expect(d.getByText("确认卸载")).toBeDisabled();
      await d.getByText("确认防护缺口").click();
    }
    if (scene === "批量安装")
      await expect(d.getByLabel(/JN-1020/)).toBeDisabled();
    await d.getByText("确认" + confirm, { exact: true }).click();
    await expect(d).toHaveCount(0);
    const clicks = Number(
      await page.locator("body").getAttribute("data-clicks"),
    );
    expect(clicks).toBeLessThanOrEqual(5);
    expect(clicks).toBe(option || scene === "审批卸载" ? 5 : 4);
    await expect(
      scene === "任务回执"
        ? area.locator(".ms-jobs")
        : area.locator(".ms-notice"),
    ).toContainText("MS-1003");
  });
}
test("MSS 仅重试超时对象，离开后安装和回执仍联动", async ({ page }) => {
  await page.goto("/?example=mss&scene=install");
  const m = page.locator(".ms");
  await m.getByRole("button", { name: /批量安装（/ }).click();
  await m.getByText("确认安装").click();
  await expect(m.locator(".ms-notice")).toContainText("失败 1");
  await m.getByText("查看回执").click();
  await m.getByText(/重试失败项/).click();
  await expect(m.locator(".ms-checks label")).toHaveCount(1);
  await m.getByText("确认安装").click();
  await expect(m.locator(".ms-results")).toContainText("JN-1017");
  await m.getByText("运行巡检").click();
  await expect(m.locator(".ms-nodes button")).toHaveCount(57);
});
test("MSS 提炼、发布、跨户隔离与撤回", async ({ page }) => {
  await page.goto("/?example=mss&scene=intel");
  const m = page.locator(".ms"),
    area = m.locator("main");
  await m.getByText("江南制造").click();
  await area.getByText("可疑下载页").click();
  await expect(area.getByText(/生成规则/)).toBeDisabled();
  await area
    .getByLabel("内部研判记录")
    .fill("样本 https://sample.example.invalid/a?token=redacted");
  await expect(area.getByRole("alert")).toBeVisible();
  await area
    .getByLabel("内部研判记录")
    .fill("内审 https://sample.example.invalid/a");
  await area.getByText(/生成规则/).click();
  await m.getByText("确认生成规则").click();
  await m.getByText("URL 防护").click();
  await expect(area).toContainText("sample.example");
  await area.getByText(/批量发布/).click();
  await m.getByText("确认发布 URL").click();
  await expect(area.locator("progress")).toHaveAttribute("value", "13");
  await m.getByText("星桥科技").click();
  await expect(area).not.toContainText("sample.example");
  await m.getByText("江南制造").click();
  await area.getByText(/撤回（/).click();
  await m.getByText("确认撤回 URL").click();
  await expect(area.locator("progress")).toHaveAttribute("value", "0");
});
test("MSS 触屏查看十个场景及取消恢复", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 780 },
    hasTouch: true,
  });
  try {
    await page.goto("/?example=mss");
    const m = page.locator(".ms");
    for (const [scene] of cases) {
      await m
        .getByRole("navigation", { name: "运营场景" })
        .getByText(scene)
        .tap();
      expect(await m.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    }
    const btn = m.getByText(/重试失败项/);
    await btn.tap();
    await page.keyboard.press("Escape");
    await expect(btn).toBeFocused();
  } finally {
    await page.close();
  }
});
test("MSS 内部补丁按客户生成，与既有门户补丁独立", async ({ page }) => {
  await page.goto("/?example=mss&scene=intel");
  const m = page.locator(".ms"),
    area = m.locator("main");
  await m.getByText("江南制造").click();
  await area.getByText("门户会话异常", { exact: true }).click();
  const submit = async (name: string) => {
    await area.getByRole("button", { name: new RegExp(name + "（") }).click();
    await m.getByText("确认" + name, { exact: true }).click();
  };
  await submit("生成补丁");
  await m.getByText("虚拟补丁", { exact: true }).first().click();
  await area.getByText("门户会话异常").click();
  await expect(area.getByText(/转为拦截（/)).toBeDisabled();
  await submit("启用观察");
  await submit("转为拦截");
  await submit("撤回补丁");
  await expect(area.getByText(/撤回补丁（/)).toBeDisabled();
  await area.getByText("门户异常访问").click();
  await expect(area.locator(".ms-stages section").nth(1)).toContainText(
    "JN-1003",
  );
  await m.getByText("星桥科技").click();
  await expect(area).not.toContainText("门户会话异常");
});
test("MSS 每户试点只选一台，回退恢复各自的原版本", async ({ page }) => {
  await page.goto("/?example=mss&scene=upgrade");
  const m = page.locator(".ms"),
    release = m.locator(".ms-release");
  const before = await release.innerText();
  await m.getByText(/发布升级（/).click();
  await expect(m.locator(".ms-checks label")).toHaveCount(3);
  await m.getByText("确认升级").click();
  expect(await release.innerText()).not.toBe(before);
  await m.getByText(/回退版本（/).click();
  await m.getByText("确认回退").click();
  await expect(release).toHaveText(before, { useInnerText: true });
  await expect(m.getByText(/回退版本（/)).toBeDisabled();
});
test("MSS 窄屏长地址从核对到入库均可换行", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/?example=mss&scene=intel");
  const m = page.locator(".ms");
  await m
    .getByLabel("内部研判记录")
    .fill("https://sample.example.invalid/" + "x".repeat(220));
  await m.getByText(/生成规则（/).click();
  expect(
    await m
      .getByRole("dialog")
      .locator(".detail-body")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0);
  await m.getByText("确认生成规则").click();
  await m.getByText("URL 防护").click();
  await expect(m.locator(".ms-url")).toContainText("sample.example");
  expect(await m.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});
