'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, IconButton } from './Button';

// Nested dialogs (e.g. meal detail → edit entry) share one body scroll lock,
// and Escape only closes the top-most one.
const escapeStack: symbol[] = [];
let openCount = 0;
function lockScroll() {
  openCount += 1;
  if (openCount === 1) document.body.style.overflow = 'hidden';
}
function unlockScroll() {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) document.body.style.overflow = '';
}

const sizes = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
} as const;

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /** Sticky action area at the bottom of the sheet. */
  footer?: ReactNode;
  size?: keyof typeof sizes;
  /** Shows a back arrow instead of the close button (for step-by-step flows). */
  onBack?: () => void;
  /** Extra control rendered next to the close button. */
  headerAction?: ReactNode;
  /** Visually hide the title (still announced to screen readers). */
  hideTitle?: boolean;
  bodyClassName?: string;
  /** Raise above another open dialog. */
  layer?: 'base' | 'top';
}

/**
 * The one modal primitive: a bottom sheet on phones, a centered dialog from `sm` up.
 * Handles Escape, scroll lock, initial focus and focus restore.
 */
export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  onBack,
  headerAction,
  hideTitle,
  bodyClassName,
  layer = 'base',
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const token = Symbol('dialog');
    escapeStack.push(token);
    lockScroll();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && escapeStack[escapeStack.length - 1] === token) {
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKey);

    // Focus the first field if there is one, otherwise the panel itself.
    const t = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const field = panel.querySelector<HTMLElement>('[data-autofocus], input:not([type=hidden]):not([disabled])');
      (field && window.matchMedia('(min-width: 640px)').matches ? field : panel).focus();
    }, 30);

    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      escapeStack.splice(escapeStack.indexOf(token), 1);
      unlockScroll();
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        'fixed inset-0 flex items-end justify-center sm:items-center sm:p-6',
        layer === 'top' ? 'z-[70]' : 'z-[60]',
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
    >
      <div className="absolute inset-0 animate-fade-in bg-ink/30 backdrop-blur-[3px]" onClick={onClose} aria-hidden />

      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden bg-surface shadow-modal outline-none',
          'animate-sheet-up rounded-t-3xl sm:animate-pop-in sm:rounded-3xl',
          sizes[size],
        )}
      >
        {/* Grab handle — a visual cue that this is a sheet on mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-line-strong" />
        </div>

        <header className="flex items-start gap-3 px-5 pb-3 pt-3 sm:px-6 sm:pt-5">
          {onBack && (
            <IconButton label="Kembali" size="sm" variant="plain" onClick={onBack} className="-ml-1.5 mt-0.5">
              <ArrowLeft className="h-5 w-5" />
            </IconButton>
          )}
          <div className={cn('min-w-0 flex-1', hideTitle && 'sr-only')}>
            <h2 id={titleId} className="text-h2 font-bold text-ink">
              {title}
            </h2>
            {description && (
              <div id={descId} className="mt-0.5 text-caption text-ink-muted">
                {description}
              </div>
            )}
          </div>
          {hideTitle && <div className="flex-1" />}
          {headerAction}
          <IconButton label="Tutup" size="sm" variant="plain" onClick={onClose} className="-mr-1.5 mt-0.5">
            <X className="h-5 w-5" />
          </IconButton>
        </header>

        <div className={cn('flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6', bodyClassName)}>
          {children}
        </div>

        {footer && (
          <footer className="flex flex-col-reverse gap-2 border-t border-line bg-surface px-5 py-4 pb-safe sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

// ─── Confirmation Dialog ──────────────────────────────────────────────────────

interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
  isLoading?: boolean;
}

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Konfirmasi',
  cancelText = 'Batal',
  variant = 'primary',
  isLoading = false,
}: ConfirmationDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      layer="top"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            {cancelText}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            isLoading={isLoading}
            data-autofocus
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="text-body text-ink-soft">{message}</div>
    </Dialog>
  );
}
