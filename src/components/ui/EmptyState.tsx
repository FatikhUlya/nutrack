import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

/** Never leave a blank area: say what's missing and what to do next. */
export function EmptyState({ icon, title, description, action, className, compact }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary-200 bg-primary-50/50 text-center',
        compact ? 'gap-2 px-5 py-6' : 'gap-3 px-6 py-10',
        className,
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-full bg-surface text-primary shadow-card',
          compact ? 'h-10 w-10 [&>svg]:h-5 [&>svg]:w-5' : 'h-14 w-14 [&>svg]:h-6 [&>svg]:w-6',
        )}
        aria-hidden
      >
        {icon}
      </span>
      <div className="max-w-xs">
        <p className={cn('font-bold text-ink', compact ? 'text-sm' : 'text-h3')}>{title}</p>
        {description && <p className="mt-1 text-caption text-ink-muted">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
