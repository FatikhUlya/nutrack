'use client';

import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const fieldClass =
  // 16px on phones prevents iOS zoom-on-focus; 15px from `sm` up.
  'w-full rounded-md border border-line-strong bg-surface px-4 text-[16px] text-ink placeholder:text-ink-faint sm:text-body ' +
  'transition-[border-color,box-shadow] duration-150 outline-none ' +
  'hover:border-primary-200 focus:border-primary focus:shadow-focus ' +
  'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-faint';

const errorClass = 'border-danger hover:border-danger focus:border-danger focus:shadow-[0_0_0_4px_rgba(201,53,59,0.15)]';

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

/** Label + control + hint/error. Use around any custom control so forms stay consistent. */
export function Field({ label, hint, error, required, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-label font-semibold text-ink-soft">
          {label}
          {required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} role="alert" className="flex items-center gap-1.5 text-label text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : (
        hint && <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="text-label text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

// ─── Text Input ───────────────────────────────────────────────────────────────

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  unit?: string;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightSlot, unit, id, className, wrapperClassName, required, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <Field label={label} hint={hint} error={error} required={required} htmlFor={inputId} className={wrapperClassName}>
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-4 text-ink-faint [&>svg]:h-4 [&>svg]:w-4">{leftIcon}</span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            className={cn(
              fieldClass,
              'h-12',
              error && errorClass,
              leftIcon && 'pl-11',
              (unit || rightSlot) && 'pr-14',
              className,
            )}
            {...props}
          />
          {(unit || rightSlot) && (
            <span className="absolute right-3 flex items-center gap-2 text-label font-semibold text-ink-muted">
              {unit && <span className="pointer-events-none">{unit}</span>}
              {rightSlot}
            </span>
          )}
        </div>
      </Field>
    );
  },
);
Input.displayName = 'Input';

// ─── Number Input ─────────────────────────────────────────────────────────────

interface NumberInputProps extends Omit<InputProps, 'type' | 'onChange' | 'value'> {
  value?: number | string;
  /** Receives a number, or '' while the field is empty. */
  onChange?: (value: number | '') => void;
}

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(({ value, onChange, ...props }, ref) => (
  <Input
    ref={ref}
    type="number"
    inputMode="decimal"
    value={value ?? ''}
    onChange={(e) => {
      if (!onChange) return;
      const raw = e.target.value;
      if (raw === '') return onChange('');
      const n = parseFloat(raw);
      onChange(Number.isNaN(n) ? '' : n);
    }}
    {...props}
  />
));
NumberInput.displayName = 'NumberInput';

// ─── Textarea ─────────────────────────────────────────────────────────────────

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, id, className, required, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <Field label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
        <textarea
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={!!error || undefined}
          className={cn(fieldClass, 'min-h-[88px] resize-y py-3', error && errorClass, className)}
          {...props}
        />
      </Field>
    );
  },
);
Textarea.displayName = 'Textarea';
