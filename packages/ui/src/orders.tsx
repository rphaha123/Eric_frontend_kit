import { useState } from "react";
import { Button } from "./button";
const rows = [
  ["PO-24018", "江南精密制造", "待审核", "12,480"],
  ["PO-24017", "宁波恒源包装", "已完成", "6,320"],
  ["PO-24016", "苏州新程电子", "已完成", "28,100"],
  ["PO-24015", "安达物流", "待审核", "3,600"],
  ["PO-24014", "上海海成机电", "已完成", "17,800"],
  ["PO-24013", "昆山中瑞金属", "待审核", "8,240"],
];
export function Orders() {
  const [pending, filter] = useState(false);
  const visible = rows.filter((r) => !pending || r[2] === "待审核");
  return (
    <article className="orders">
      <header>
        <h2>采购订单</h2>
        <Button aria-pressed={pending} onClick={() => filter(!pending)}>
          {pending ? "显示全部" : "只看待审核"}
        </Button>
      </header>
      <section>
        <h3>订单明细</h3>
        <div className="overflow-auto">
          <table aria-label="订单明细">
            <thead>
              <tr>
                {["订单编号", "供应商", "状态", "金额（元）"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map(([id, name, state, amount]) => (
                <tr key={id}>
                  <td>{id}</td>
                  <td>{name}</td>
                  <td>
                    <span data-pending={state === "待审核"}>{state}</span>
                  </td>
                  <td>{amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer aria-live="polite">示例数据 · 共 {visible.length} 条</footer>
      </section>
    </article>
  );
}
