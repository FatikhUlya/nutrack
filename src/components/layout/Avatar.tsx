import { cn } from '@/lib/utils';

const sizes = { sm: 'h-9 w-9 text-sm', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-h3' };

/** Initial-letter avatar on a soft lavender gradient. */
export function Avatar({ name, size = 'md', className }: { name?: string; size?: keyof typeof sizes; className?: string }) {
  const initial = (name?.trim()?.[0] ?? 'U').toUpperCase();
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200 font-extrabold text-primary-700',
        sizes[size],
        className,
      )}
      aria-hidden
    >
      {initial}
    </span>
  );
}
