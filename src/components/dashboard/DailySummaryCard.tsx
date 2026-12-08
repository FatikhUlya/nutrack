import Link from 'next/link';
import { Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { MACROS } from '@/lib/meals';
import { formatNumber } from '@/lib/utils';
import { palette } from '@/lib/theme';

interface DailySummaryCardProps {
  consumed: { calories: number; protein: number; carbs: number; fat: number };
  targets: { calories: number; protein: number; carbs: number; fat: number; isPersonal: boolean };
  isToday: boolean;
}

/** The one number that matters most (calories left), with macros as supporting detail. */
export function DailySummaryCard({ consumed, targets, isToday }: DailySummaryCardProps) {
  const left = Math.round(targets.calories - consumed.calories);
  const over = left < 0;
  const pct = (consumed.calories / Math.max(1, targets.calories)) * 100;

  return (
    <Card padding="lg" className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-primary-soft/20 blur-3xl" aria-hidden />

      <div className="relative flex items-center justify-between gap-2">
        <h2 className="text-h3 font-bold text-ink">{isToday ? 'Ringkasan hari ini' : 'Ringkasan hari itu'}</h2>
        {!targets.isPersonal && (
          <Link
            href="/profile"
            className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-1 text-label font-semibold text-warning hover:underline"
          >
            <Info className="h-3.5 w-3.5" /> Target standar
          </Link>
        )}
      </div>

      <div className="relative mt-4 flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
        <ProgressRing
          value={pct}
          size={176}
          stroke={16}
          color={over ? palette.dangerBright : palette.primary}
          label={`${formatNumber(Math.round(consumed.calories))} dari ${formatNumber(targets.calories)} kcal`}
        >
          <span className="tabular text-display font-extrabold text-ink">{formatNumber(Math.abs(left))}</span>
          <span className={over ? 'text-caption font-semibold text-danger' : 'text-caption font-medium text-ink-muted'}>
            {over ? 'kcal di atas target' : 'kcal tersisa'}
          </span>
        </ProgressRing>

        <div className="w-full flex-1 space-y-4">
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-surface-muted px-4 py-3">
              <dt className="text-label font-medium text-ink-muted">Dimakan</dt>
              <dd className="tabular text-h2 font-extrabold text-ink">
                {formatNumber(Math.round(consumed.calories))}
                <span className="ml-1 text-caption font-semibold text-ink-muted">kcal</span>
              </dd>
            </div>
            <div className="rounded-xl bg-surface-muted px-4 py-3">
              <dt className="text-label font-medium text-ink-muted">Target</dt>
              <dd className="tabular text-h2 font-extrabold text-ink">
                {formatNumber(targets.calories)}
                <span className="ml-1 text-caption font-semibold text-ink-muted">kcal</span>
              </dd>
            </div>
          </dl>

          <ul className="space-y-3">
            {MACROS.map((m) => {
              const value = consumed[m.key];
              const target = targets[m.key];
              return (
                <li key={m.key}>
                  <div className="mb-1 flex items-baseline justify-between text-caption">
                    <span className="flex items-center gap-2 font-semibold text-ink-soft">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} aria-hidden />
                      {m.label}
                    </span>
                    <span className="tabular text-ink-muted">
                      <span className="font-bold text-ink">{Math.round(value)}</span> / {target} g
                    </span>
                  </div>
                  <ProgressBar value={(value / Math.max(1, target)) * 100} color={m.color} label={`${m.label} ${Math.round(value)} dari ${target} gram`} />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Card>
  );
}
