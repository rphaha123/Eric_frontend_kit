import { useRef, useState } from "react";
import { TooltipButton } from "./help-tip";

export function DailyTrend({
  bars,
  caption,
  query,
  selectDates,
  className = "",
}: {
  bars: Array<{
    date: string;
    lower: number;
    upper: number;
    description: string;
    title: string;
  }>;
  caption: string;
  query: { start?: string; end?: string };
  selectDates: (start: string, end: string) => void;
  className?: string;
}) {
  const dates = bars.map((bar) => bar.date);
  const peak = Math.max(1, ...bars.map((bar) => bar.lower + bar.upper));
  const [drag, setDrag] = useState<{ anchor: number; target: number } | null>(
    null,
  );
  const skipClick = useRef(false);
  const start = drag ? dates[Math.min(drag.anchor, drag.target)] : query.start;
  const end = drag ? dates[Math.max(drag.anchor, drag.target)] : query.end;
  function choose(first: string, last: string) {
    const same = query.start === first && query.end === last;
    selectDates(same ? "" : first, same ? "" : last);
  }
  return (
    <figure
      aria-label={caption}
      className={"trend " + className}
      onKeyDown={(event) => {
        if (event.key === "Escape" && drag) {
          skipClick.current = true;
          setDrag(null);
        }
      }}
    >
      {bars.map(({ date, lower, upper, description, title }, index) => (
        <TooltipButton
          key={date}
          aria-pressed={
            Boolean(start || end) &&
            (!start || date >= start) &&
            (!end || date <= end)
          }
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            skipClick.current = false;
            const button = event.currentTarget;
            button.setPointerCapture(event.pointerId);
            setDrag({ anchor: index, target: index });
          }}
          onPointerMove={(event) => {
            if (
              !drag ||
              !event.currentTarget.hasPointerCapture(event.pointerId)
            )
              return;
            const box = event.currentTarget.getBoundingClientRect();
            const target = Math.max(
              0,
              Math.min(
                dates.length - 1,
                index + Math.floor((event.clientX - box.left) / box.width),
              ),
            );
            if (target !== drag.target) setDrag({ ...drag, target });
          }}
          onPointerUp={(event) => {
            if (!drag || !event.isPrimary) return;
            if (drag.target !== drag.anchor && start && end) {
              skipClick.current = true;
              choose(start, end);
            }
            setDrag(null);
          }}
          onLostPointerCapture={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onClick={(event) => {
            if (skipClick.current && event.detail !== 0) return;
            if (event.shiftKey && query.start) {
              const [from, to] = [query.start, date].sort();
              choose(from, to);
            } else choose(date, date);
          }}
          className="trend-period"
          label={title}
          text={description}
        >
          <span className="trend-plot">
            <span className="trend-sum">
              {(upper + lower).toLocaleString("en-US")}
            </span>
            <span
              className="trend-stack"
              style={{ height: ((upper + lower) / peak) * 100 + "%" }}
            >
              {upper > 0 && (
                <span className="trend-wait" style={{ flex: upper }} />
              )}
              {lower > 0 && (
                <span className="trend-done" style={{ flex: lower }} />
              )}
            </span>
          </span>
          <span className="trend-date">{date.slice(5).replace("-", "/")}</span>
        </TooltipButton>
      ))}
    </figure>
  );
}
