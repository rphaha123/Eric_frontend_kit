import { test, expect } from "vitest";
import { directory, byId, byOrg } from "../packages/ui/src/mss-directory";
import {
  initial,
  activate,
  summary,
  run,
  planTargets,
  installed,
} from "../packages/ui/src/mss-model";
test("一万条租户索引唯一，按需展开后的席位、异常数与汇总一致", () => {
  expect(byId.size).toBe(10000);
  expect(byOrg.size).toBe(10000);
  const store = initial();
  expect(store.hosts).toHaveLength(60);
  const drift = directory.filter((t) => {
    const { hosts } = activate(store, [t.org]);
    return (
      t.used !== hosts.filter(installed).length ||
      t.abnormal !==
        hosts.filter((h) => h.state === "异常" || h.state === "离线").length
    );
  });
  expect(drift).toEqual([]);
});
test("跨户安装不能借用席位，重进该租户仍保留执行结果", () => {
  const a = directory.find((t) => t.days && t.quota - t.used === 1)!,
    b = directory.find((t) => t.i > 3 && t.days && t.quota - t.used > 4)!;
  const store = activate(initial(), [a.org, b.org]);
  const targets = store.hosts.filter((h) => h.state === "未安装");
  const cmd = { type: "安装" } as const;
  const allowed = planTargets(store, targets, cmd).filter((t) => !t.why);
  expect(allowed.filter((t) => t.org === a.org)).toHaveLength(1);
  expect(allowed.filter((t) => t.org === b.org)).toHaveLength(3);
  const next = run(store, targets, cmd);
  expect(summary(next, a.org).used).toBe(a.quota);
  expect(summary(next, b.org).used).toBe(b.used + 3);
  expect(activate(next, [a.org]).hosts.filter(installed)).toHaveLength(a.quota);
  expect(summary(store, a.org).used).toBe(a.used);
});
test("过期租户只能续期，续期不改变其他客户", () => {
  const t = directory.find((t) => !t.days)!,
    target = [{ id: t.org, org: t.org }];
  const store = initial();
  expect(
    run(store, target, { type: "扩容", amount: 10 }).jobs[0].results[0].error,
  ).toBe("服务已到期");
  const next = run(store, target, { type: "续期", amount: 30 });
  expect(summary(next, t.org).days).toBe(30);
  expect(summary(next, directory[0].org)).toEqual(directory[0]);
});
