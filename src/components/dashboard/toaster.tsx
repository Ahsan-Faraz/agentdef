"use client";

import { dismissToast, useToasts } from "@/hooks/use-ui";

/** Bottom-centre confirmations. Each lives 6 s and can carry an Undo. */
export function Toaster() {
  const toasts = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div key={t.id} className="clay animate-fade-up pointer-events-auto flex w-full max-w-md items-center gap-3 !rounded-full py-2 pr-2 pl-5 text-sm text-fg">
          <span className="size-1.5 shrink-0 rounded-full bg-ok" />
          <span className="min-w-0 flex-1 truncate">{t.message}</span>
          {t.undo && (
            <button
              onClick={() => {
                t.undo?.();
                dismissToast(t.id);
              }}
              className="clay-raised h-8 shrink-0 rounded-full px-3.5 text-xs font-medium text-brand-light"
            >
              Undo
            </button>
          )}
          <button onClick={() => dismissToast(t.id)} className="h-8 shrink-0 rounded-full px-2.5 text-xs text-subtle hover:text-fg" aria-label="Dismiss">
            Close
          </button>
        </div>
      ))}
    </div>
  );
}
