import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "./button";

type Props = {
  title: string;
  unit?: string;
  children: ReactNode;
  index: number;
  count: number;
  onMove: (index: number) => void;
  onDismiss: () => void;
};
export function DetailDrawer({
  title,
  unit = "笔",
  children,
  index,
  count,
  onMove,
  onDismiss,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="detail-drawer"
      aria-labelledby={heading}
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div>
        <header>
          <h2 id={heading}>{title}</h2>
          <button aria-label="关闭详情" onClick={onDismiss}>
            <X size={18} />
          </button>
        </header>
        <section aria-live="polite" aria-atomic="true">
          {children}
        </section>
        <footer>
          <span>
            第 {index + 1} / {count} {unit}
          </span>
          <Button
            variant="outline"
            disabled={!index}
            onClick={() => onMove(index - 1)}
          >
            <ChevronLeft />
            上一{unit}
          </Button>
          <Button
            disabled={index >= count - 1}
            onClick={() => onMove(index + 1)}
          >
            下一{unit}
            <ChevronRight />
          </Button>
        </footer>
      </div>
    </dialog>
  );
}
