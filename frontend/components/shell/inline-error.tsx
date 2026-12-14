import type { ReactNode } from "react";

export function InlineError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
    >
      <span
        aria-hidden="true"
        className="grid size-5 shrink-0 place-items-center rounded-full border border-current font-semibold"
      >
        !
      </span>
      <p className="min-w-0">{children}</p>
    </div>
  );
}
