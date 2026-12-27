import { useMemo, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { HelpTip } from "./help-tip";
import { SideDrawer } from "./detail-drawer";
import { Button } from "./button";
import type { DataColumn } from "./data-table";
import { columnInput } from "./column-filters";

export type CreateField = {
  label?: string;
  placeholder?: string;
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

function fieldError(control: HTMLInputElement | HTMLSelectElement) {
  const v = control.validity;
  if (v.badInput) return "请检查输入格式";
  if (control instanceof HTMLSelectElement) return "请选择一项";
  if (v.valueMissing || v.patternMismatch) return "请填写此项";
  if (v.rangeUnderflow)
    return (
      (control.type === "date" ? "日期不能早于 " : "最小值为 ") + control.min
    );
  if (v.rangeOverflow)
    return (
      (control.type === "date" ? "日期不能晚于 " : "最大值为 ") + control.max
    );
  if (v.stepMismatch)
    return control.step === "0.01"
      ? "最多保留两位小数"
      : "请按 " + control.step + " 的间隔填写";
  return "请检查输入格式";
}

export function CreatePage<T>({
  title,
  help,
  columns,
  source,
  onCancel,
  onSave,
}: {
  title: string;
  help?: string;
  columns: DataColumn<T>[];
  source: readonly T[];
  onCancel: () => void;
  onSave: (values: Record<string, string>) => void;
}) {
  const id = useId();
  const [step, go] = useState(0);
  const [values, set] = useState<Record<string, string>>({});
  const [error, report] = useState<{ field: string; message: string } | null>(
    null,
  );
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
        <span className="kit-with-help">
          {title}
          {help && <HelpTip label={title} text={help} />}
        </span>
      }
      closeLabel="关闭新增"
      onDismiss={onCancel}
    >
      <form
        id={id}
        className="kit-create detail-body create-body"
        aria-label={title}
        ref={body}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const invalid = e.currentTarget.querySelector<
            HTMLInputElement | HTMLSelectElement
          >(":invalid");
          if (invalid) {
            report({ field: invalid.name, message: fieldError(invalid) });
            invalid.focus();
            return;
          }
          report(null);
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
                  placeholder,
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
                  const issue = error?.field === key ? error.message : null;
                  const props = {
                    "aria-invalid": issue ? true : undefined,
                    "aria-describedby": issue ? id + "-error" : undefined,
                    name: key,
                    required,
                    value: values[key] ?? defaultValue ?? "",
                    onChange: (
                      e: React.ChangeEvent<
                        HTMLInputElement | HTMLSelectElement
                      >,
                    ) => {
                      set({ ...values, [key]: e.target.value });
                      if (issue) report(null);
                    },
                  };
                  return (
                    <label key={key}>
                      <span>
                        {label}
                        {required && <b aria-hidden="true">*</b>}
                      </span>
                      <span className="create-value">
                        {options ? (
                          <>
                            <select {...props}>
                              <option value="">请选择</option>
                              {options.map((o) => (
                                <option key={o}>{o}</option>
                              ))}
                            </select>
                            <ChevronDown size={16} aria-hidden="true" />
                          </>
                        ) : (
                          <input
                            {...props}
                            type={type}
                            placeholder={placeholder}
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
                      {issue && (
                        <span role="alert" id={id + "-error"}>
                          {issue}
                        </span>
                      )}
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
          <span className="create-progress" aria-live="polite">
            <span>
              {step + 1} / {stages.length}
            </span>
            {stages[step].title}
          </span>
        )}
        <Button type="button" variant="outline" onClick={onCancel}>
          取消
        </Button>
        {step > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              report(null);
              go(step - 1);
            }}
          >
            上一步
          </Button>
        )}
        <Button form={id} type="submit">
          {last ? (
            "保存"
          ) : (
            <>
              下一步
              <ArrowRight aria-hidden="true" />
            </>
          )}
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
