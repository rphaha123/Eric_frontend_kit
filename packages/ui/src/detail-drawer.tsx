import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { RecordFacts, type RecordFact } from "./records";
import { Button } from "./button";

type Props = {
  title: string;
  unit?: string;
  facts?: readonly RecordFact[];
  children?: ReactNode;
  index: number;
  count: number;
  onMove: (index: number) => void;
  onDismiss: () => void;
};
export function DetailDrawer({
  title,
  unit = "笔",
  facts,
  children,
  index,
  count,
  onMove,
  onDismiss,
}: Props) {
  const body = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [index]);
  return (
    <SideDrawer title={title} closeLabel="关闭详情" onDismiss={onDismiss}>
      <section
        ref={body}
        className="detail-body"
        aria-live="polite"
        aria-atomic="true"
      >
        {facts && facts.length > 0 && <RecordFacts items={facts} />}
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
        <Button disabled={index >= count - 1} onClick={() => onMove(index + 1)}>
          下一{unit}
          <ChevronRight />
        </Button>
      </footer>
    </SideDrawer>
  );
}

export function SideDrawer({
  title,
  closeLabel,
  onDismiss,
  children,
  className = "",
}: {
  title: ReactNode;
  closeLabel: string;
  onDismiss: () => void;
  children: ReactNode;
  className?: string;
}) {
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
      className={"detail-drawer " + className}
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
          <button type="button" aria-label={closeLabel} onClick={onDismiss}>
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
