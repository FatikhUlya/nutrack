'use client';

import { cn } from '@/lib/utils';

interface Option<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  label: string; // accessible group name
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

/** Mutually exclusive views of the same content (tabs). */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'md',
  fullWidth,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('inline-flex rounded-full bg-surface-muted p-1', fullWidth && 'flex w-full', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all duration-150',
              'focus-visible:outline-none focus-visible:shadow-focus',
              size === 'sm' ? 'h-8 px-3 text-caption' : 'h-10 px-4 text-sm',
              fullWidth && 'flex-1',
              active ? 'bg-surface text-ink shadow-card' : 'text-ink-muted hover:text-ink',
            )}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

interface ChipGroupProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  label: string;
  className?: string;
  /** Equal-width grid instead of a wrapping row. */
  columns?: 2 | 4;
}

/** A single-choice set of pill chips (e.g. meal type). Uses radio semantics. */
export function ChipGroup<T extends string>({ value, onChange, options, label, className, columns }: ChipGroupProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        columns === 4 ? 'grid grid-cols-4 gap-2' : columns === 2 ? 'grid grid-cols-2 gap-2' : 'flex flex-wrap gap-2',
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border px-3.5 text-caption font-semibold transition-all duration-150',
              'focus-visible:outline-none focus-visible:shadow-focus',
              active
                ? 'border-primary bg-primary text-white shadow-glow'
                : 'border-line-strong bg-surface text-ink-soft hover:border-primary-200 hover:bg-primary-50',
            )}
          >
            {o.icon}
            <span className="truncate">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
