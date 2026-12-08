import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

/** Answers "where am I?" — one consistent title block at the top of every screen. */
export function PageHeader({ title, description, eyebrow, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8', className)}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-caption font-semibold text-ink-muted">{eyebrow}</p>}
        <h1 className="text-h1 font-extrabold text-ink sm:text-[2rem]">{title}</h1>
        {description && <p className="mt-1 max-w-xl text-body text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
