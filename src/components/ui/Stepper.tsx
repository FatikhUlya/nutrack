'use client';

import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  /** Formats the displayed value (default: one decimal when needed). */
  format?: (value: number) => string;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** − value + control for quantities and portions. */
export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  format = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1)),
  label,
  size = 'md',
  className,
}: StepperProps) {
  const btn = cn(
    'flex items-center justify-center rounded-full bg-surface text-ink-soft shadow-card transition-colors',
    'hover:text-primary focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-40 disabled:shadow-none',
    size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
  );
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-1 rounded-full bg-surface-muted p-1', className)}
    >
      <button
        type="button"
        className={btn}
        onClick={() => onChange(round(Math.max(min, value - step)))}
        disabled={value <= min}
        aria-label={`Kurangi ${label}`}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span
        className={cn('tabular text-center font-bold text-ink', size === 'sm' ? 'min-w-[2.5rem] text-sm' : 'min-w-[3rem] text-body')}
        aria-live="polite"
      >
        {format(value)}
      </span>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(round(Math.min(max, value + step)))}
        disabled={value >= max}
        aria-label={`Tambah ${label}`}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
