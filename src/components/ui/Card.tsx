import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `plain` = white card; `tinted` = light-lavender well for secondary groupings. */
  tone?: 'plain' | 'tinted';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddings = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6 sm:p-7' };

export function Card({ tone = 'plain', padding = 'md', className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl',
        tone === 'plain' ? 'border border-line/70 bg-surface shadow-card' : 'bg-surface-muted',
        paddings[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  as?: 'h2' | 'h3';
  className?: string;
}

/** Title row for a card or page section: heading on the left, one optional action on the right. */
export function SectionHeader({ title, description, action, as: Tag = 'h2', className }: SectionHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <Tag className="text-h3 font-bold text-ink">{title}</Tag>
        {description && <p className="mt-0.5 text-caption text-ink-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
