import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const orbSize = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-14 w-14' };

/** NUTRACK mark: a soft gradient orb (also used as the AI "thinking" visual). */
export function Logo({ size = 'md', showWordmark = true, className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className={cn('orb shrink-0', orbSize[size])} aria-hidden />
      {showWordmark && (
        <span className={cn('font-extrabold tracking-tight text-ink', size === 'lg' ? 'text-h1' : 'text-h3')}>
          nutrack
        </span>
      )}
    </span>
  );
}
