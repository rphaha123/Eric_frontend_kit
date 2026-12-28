// 源自 shadcn/ui new-york-v4 的 Input 与 Skeleton，沿用项目令牌。许可见 LICENSE.shadcn.md。
import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={twMerge(
        "min-w-0 rounded-(--radius) border border-(--border) bg-(--background) px-3 min-h-(--afk-control) disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--foreground)",
        className,
      )}
      {...props}
    />
  );
}
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={twMerge(
        "motion-safe:animate-pulse rounded-(--radius) bg-(--muted)",
        className,
      )}
      {...props}
    />
  );
}
