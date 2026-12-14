"use client";

import { cn } from "@/lib/utils";

/** Small segmented control used for table filters. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="clay-well inline-flex rounded-full p-1 text-xs">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          aria-pressed={value === o}
          className={cn(
            "rounded-full px-3.5 py-1.5 capitalize transition-colors",
            value === o ? "clay-raised text-fg" : "text-subtle hover:text-fg",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
