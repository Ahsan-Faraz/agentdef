"use client";

import { dismissToast, useToasts } from "@/hooks/use-ui";

/** Bottom-centre confirmations. Each lives 6 s and can carry an Undo. */
export function Toaster() {
  const toasts = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-full border border-line-strong bg-surface-2 py-1.5 pr-1.5 pl-5 text-[13.5px] text-fg shadow-[0_20px_50px_-10px_rgb(0_0_0/0.8)]">
          <span className="size-1.5 shrink-0 rounded-full bg-ok" />
          <span className="min-w-0 flex-1 truncate">{t.message}</span>
          {t.undo && (
            <button
              onClick={() => {
                t.undo?.();
                dismissToast(t.id);
              }}
              className="h-8 shrink-0 rounded-full bg-fg px-3.5 text-[12.5px] font-semibold text-bg"
            >
              Undo
            </button>
          )}
          <button onClick={() => dismissToast(t.id)} className="h-8 shrink-0 rounded-full px-2.5 text-[12.5px] text-subtle hover:text-fg" aria-label="Dismiss">
            Close
          </button>
        </div>
      ))}
    </div>
  );
}
