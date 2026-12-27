import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { Button } from "./button";

export function CreateDialog({
  title,
  children,
  onCancel,
  onSave,
}: {
  title: string;
  children: ReactNode;
  onCancel: () => void;
  onSave: (data: FormData) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="kit-create"
      ref={dialog}
      aria-labelledby={id}
      onCancel={onCancel}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(new FormData(e.currentTarget));
        }}
      >
        <h3 id={id}>{title}</h3>
        {children}
        <footer>
          <Button variant="outline" type="button" onClick={onCancel}>
            取消
          </Button>
          <Button type="submit">保存</Button>
        </footer>
      </form>
    </dialog>
  );
}
