'use client';

import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, format, isToday, parseISO, startOfWeek } from 'date-fns';
import { id } from 'date-fns/locale';
import { IconButton } from '@/components/ui/Button';
import { ProgressRing } from '@/components/ui/Progress';
import { cn } from '@/lib/utils';
import { palette } from '@/lib/theme';

interface WeekStripProps {
  currentDate: string;
  onDateChange: (date: string) => void;
  /** Calories eaten per date (YYYY-MM-DD) for the visible week. */
  caloriesByDate: Record<string, number>;
  calorieTarget: number;
}

/** Seven days at a glance: each day shows how close it got to the calorie target. */
export function WeekStrip({ currentDate, onDateChange, caloriesByDate, calorieTarget }: WeekStripProps) {
  const days = useMemo(() => {
    const start = startOfWeek(parseISO(currentDate), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      return {
        date: format(d, 'yyyy-MM-dd'),
        dow: format(d, 'EEEEEE', { locale: id }),
        num: format(d, 'd'),
        today: isToday(d),
        future: d > new Date(),
      };
    });
  }, [currentDate]);

  const shift = (n: number) => onDateChange(format(addDays(parseISO(currentDate), n), 'yyyy-MM-dd'));
  const monthLabel = format(parseISO(currentDate), 'MMMM yyyy', { locale: id });

  return (
    <section aria-label="Pilih tanggal" className="rounded-2xl border border-line/70 bg-surface/80 p-3 shadow-card backdrop-blur sm:p-4">
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="text-sm font-bold capitalize text-ink">{monthLabel}</p>
        <div className="flex gap-1">
          <IconButton label="Minggu sebelumnya" size="sm" onClick={() => shift(-7)}>
            <ChevronLeft className="h-4 w-4" />
          </IconButton>
          <IconButton label="Minggu berikutnya" size="sm" onClick={() => shift(7)}>
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>
      </div>

      <ol className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((d) => {
          const selected = d.date === currentDate;
          const kcal = caloriesByDate[d.date] ?? 0;
          const pct = calorieTarget > 0 ? (kcal / calorieTarget) * 100 : 0;
          const over = pct > 110;
          return (
            <li key={d.date}>
              <button
                type="button"
                onClick={() => onDateChange(d.date)}
                aria-current={selected ? 'date' : undefined}
                aria-label={`${format(parseISO(d.date), 'EEEE d MMMM', { locale: id })}${kcal ? `, ${Math.round(kcal)} kcal` : ', belum ada catatan'}`}
                className={cn(
                  'flex w-full flex-col items-center gap-1 rounded-2xl py-2 transition-colors focus-visible:outline-none focus-visible:shadow-focus',
                  selected ? 'bg-primary-100' : 'hover:bg-surface-muted',
                )}
              >
                <span className={cn('text-micro font-semibold uppercase', selected ? 'text-primary-700' : 'text-ink-muted')}>
                  {d.dow}
                </span>
                <ProgressRing
                  value={pct}
                  size={34}
                  stroke={3.5}
                  color={over ? palette.dangerBright : palette.primary}
                  trackColor={selected ? palette.white : palette.track}
                >
                  <span
                    className={cn(
                      'tabular text-caption font-bold',
                      selected ? 'text-primary-700' : d.future ? 'text-ink-faint' : 'text-ink',
                    )}
                  >
                    {d.num}
                  </span>
                </ProgressRing>
                <span className={cn('h-1 w-1 rounded-full', d.today ? 'bg-primary' : 'bg-transparent')} aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
