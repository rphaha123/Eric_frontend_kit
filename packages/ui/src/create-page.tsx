import { useMemo, useId, useLayoutEffect, useRef, useState } from "react";
import { SideDrawer } from "./detail-drawer";
import { Button } from "./button";
import type { DataColumn } from "./data-table";
import { columnInput } from "./column-filters";

export type CreateField = {
  label?: string;
  section?: string;
  stage?: string;
  required?: boolean;
  type?: "text" | "number" | "date";
  options?: readonly string[];
  defaultValue?: string;
  min?: number | string;
  minField?: string;
  max?: number | string;
  step?: number;
  maxLength?: number;
};

export function createStages<T>(
  columns: DataColumn<T>[],
  source: readonly T[],
) {
  const stages = new Map<
    string,
    Map<string, Array<CreateField & { id: string; label: string }>>
  >();
  const editable = columns.filter((c) => c.create !== false);
  editable.forEach((column, index) => {
    const spec = column.create || {};
    const stage =
      spec.stage ??
      (editable.length > 8 ? "第" + (Math.floor(index / 8) + 1) + "组" : "");
    const section = spec.section ?? "";
    if (!stages.has(stage)) stages.set(stage, new Map());
    const sections = stages.get(stage)!;
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section)!.push({
      id: column.id,
      label: column.label,
      ...(!spec.type && !spec.options && columnInput(column, source)),
      ...spec,
    });
  });
  return [...stages].map(([title, sections]) => ({
    title,
    sections: [...sections],
  }));
}

export function CreatePage<T>({
  title,
  columns,
  source,
  onCancel,
  onSave,
}: {
  title: string;
  columns: DataColumn<T>[];
  source: readonly T[];
  onCancel: () => void;
  onSave: (values: Record<string, string>) => void;
}) {
  const id = useId();
  const [step, go] = useState(0);
  const [values, set] = useState<Record<string, string>>({});
  const body = useRef<HTMLFormElement>(null);
  const stages = useMemo(
    () => createStages(columns, source),
    [columns, source],
  );
  const last = step === stages.length - 1;
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    el.scrollTop = 0;
    el.querySelector<HTMLElement>("input,select")?.focus({
      preventScroll: true,
    });
  }, [step]);
  if (!stages.length) return null;
  return (
    <SideDrawer
      className="create-drawer"
      title={
        <>
          {title}
          {stages.length > 1 && (
            <span className="create-stage" aria-live="polite">
              {stages[step].title}
            </span>
          )}
        </>
      }
      closeLabel="关闭新增"
      onDismiss={onCancel}
    >
      <form
        id={id}
        className="kit-create detail-body create-body"
        aria-label={title}
        ref={body}
        onSubmit={(e) => {
          e.preventDefault();
          const next = { ...values };
          new FormData(e.currentTarget).forEach((value, key) => {
            next[key] = String(value).trim();
          });
          if (last) onSave(next);
          else {
            set(next);
            go(step + 1);
          }
        }}
      >
        {stages[step].sections.map(([section, fields]) => (
          <section key={section}>
            {section && <h3>{section}</h3>}
            <div className="create-grid">
              {fields.map(
                ({
                  id: key,
                  label,
                  required,
                  options,
                  type = "text",
                  defaultValue,
                  min,
                  minField,
                  max,
                  step: increment,
                  maxLength,
                }) => {
                  const props = {
                    name: key,
                    required,
                    value: values[key] ?? defaultValue ?? "",
                    onChange: (
                      e: React.ChangeEvent<
                        HTMLInputElement | HTMLSelectElement
                      >,
                    ) => set({ ...values, [key]: e.target.value }),
                  };
                  return (
                    <label key={key}>
                      <span>
                        {required && <b aria-hidden="true">*</b>}
                        {label}
                      </span>
                      <span className="create-value">
                        {options ? (
                          <select {...props}>
                            <option value="">请选择</option>
                            {options.map((o) => (
                              <option key={o}>{o}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            {...props}
                            type={type}
                            pattern={
                              type === "text" && required
                                ? ".*\\S.*"
                                : undefined
                            }
                            maxLength={maxLength}
                            min={(minField && values[minField]) || min}
                            max={max}
                            step={
                              increment ??
                              (type === "number" ? "any" : undefined)
                            }
                          />
                        )}
                      </span>
                    </label>
                  );
                },
              )}
            </div>
          </section>
        ))}
      </form>
      <footer className="create-actions">
        {stages.length > 1 && (
          <span aria-label="填写进度">
            第 {step + 1} / {stages.length} 步
          </span>
        )}
        <Button type="button" variant="outline" onClick={onCancel}>
          取消
        </Button>
        {step > 0 && (
          <Button type="button" variant="outline" onClick={() => go(step - 1)}>
            上一步
          </Button>
        )}
        <Button form={id} type="submit">
          {last ? "保存" : "下一步"}
        </Button>
      </footer>
    </SideDrawer>
  );
}

export function useCreatePage() {
  const [creating, show] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (!creating && trigger.current) {
      trigger.current.focus();
      trigger.current = null;
    }
  }, [creating]);
  return {
    creating,
    startCreate: (button: HTMLButtonElement) => {
      trigger.current = button;
      show(true);
    },
    closeCreate: () => show(false),
  };
}
