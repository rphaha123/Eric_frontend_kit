import { useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import { CircleHelp } from "lucide-react";
import {
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
} from "@floating-ui/react";

export function HelpTip({ label, text }: { label: string; text: string }) {
  return (
    <TooltipButton className="kit-help" label={label + "说明"} text={text}>
      <CircleHelp size={14} strokeWidth={1.7} aria-hidden="true" />
    </TooltipButton>
  );
}
export function TooltipButton({
  label,
  text,
  className,
  children,
  ...buttonProps
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  text: string;
  className: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    strategy: "fixed",
    placement: "top",
    middleware: [offset(6), flip(), shift({ padding: 10 })],
    whileElementsMounted(reference, floating, update) {
      // Keep local theme variables while escaping sticky headers and scroll clips.
      floating.showPopover?.();
      return autoUpdate(reference, floating, update);
    },
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, {
      mouseOnly: true,
      delay: { open: 180 },
      handleClose: safePolygon(),
    }),
    useFocus(context),
    useClick(context, { ignoreMouse: true }),
    useDismiss(context),
    useRole(context, { role: "tooltip" }),
  ]);
  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        className={className}
        aria-label={label}
        {...getReferenceProps(buttonProps)}
      >
        {children}
      </button>
      {open && (
        <span
          ref={refs.setFloating}
          className="kit-tip"
          popover="manual"
          style={floatingStyles}
          {...getFloatingProps()}
        >
          {text}
        </span>
      )}
    </>
  );
}
