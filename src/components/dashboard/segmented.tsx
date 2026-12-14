"use client";

import { cn } from "@/lib/utils";

/** Small segmented control used for table filters. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label?: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex h-9 rounded-[8px] border border-line bg-surface p-[3px] text-[12.5px]">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          aria-pressed={value === o}
          className={cn("rounded-[6px] px-3 capitalize transition-colors", value === o ? "bg-raise text-fg" : "text-subtle hover:text-fg")}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
