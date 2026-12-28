import {
  Component,
  lazy,
  Suspense,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { Skeleton } from "./controls";
import { Button } from "./button";
import type { Example } from "./example-data";

// 订单和台账不必预先下载五个业务工作区及表单校验库。
const load = () =>
  lazy(() => import("./operations").then((m) => ({ default: m.Operations })));
class LoadBoundary extends Component<{
  children: ReactNode;
  retry: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="work-state" role="alert">
        工作区加载失败
        <Button variant="outline" onClick={this.props.retry}>
          重新加载
        </Button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export function Operations({ active }: { active: Example | null }) {
  const [Workspace, reload] = useState(load);
  const [message, notify] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => notify(""), 3200);
    return () => clearTimeout(id);
  }, [message]);
  const [visited, remember] = useState(false);
  if (active && !visited) remember(true);
  if (!active && !visited) return null;
  return (
    <div hidden={!active} className="work-root">
      <LoadBoundary
        key={attempt}
        retry={() => {
          reload(load);
          retry((n) => n + 1);
        }}
      >
        <Suspense
          fallback={
            <div className="work-state" role="status">
              <span className="sr-only">正在加载工作区…</span>
              <div className="grid gap-3 w-full" aria-hidden="true">
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            </div>
          }
        >
          <Workspace active={active} notify={notify} />
        </Suspense>
      </LoadBoundary>
      {message && (
        <div className="work-feedback" role="status">
          <span>{message}</span>
          <button aria-label="关闭反馈" onClick={() => notify("")}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
