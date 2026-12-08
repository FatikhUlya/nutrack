'use client';

import { ChevronRight, Plus } from 'lucide-react';
import { Card, SectionHeader } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/Progress';
import { FoodIllustration } from '@/components/ui/FoodIllustration';
import { MEAL_META, MEAL_ORDER, mealBudget } from '@/lib/meals';
import { cn, formatNumber } from '@/lib/utils';
import type { FoodEntry, MealType } from '@/types';
import { palette } from '@/lib/theme';

interface DailyMealsListProps {
  byMeal: Record<MealType, FoodEntry[]>;
  calorieTarget: number;
  onOpenMeal: (meal: MealType) => void;
  onAdd: (meal: MealType) => void;
}

export function DailyMealsList({ byMeal, calorieTarget, onOpenMeal, onAdd }: DailyMealsListProps) {
  return (
    <Card padding="none">
      <SectionHeader title="Makanan hari ini" description="kcal dimakan / anggaran · ketuk untuk detail" className="px-5 pb-2 pt-5 sm:px-6" />
      <ul className="divide-y divide-line px-2 pb-2 sm:px-3">
        {MEAL_ORDER.map((meal) => {
          const entries = byMeal[meal] ?? [];
          const kcal = entries.reduce((s, e) => s + e.caloriesKcal, 0);
          const budget = mealBudget(meal, calorieTarget);
          const meta = MEAL_META[meal];
          const Icon = meta.icon;
          const empty = entries.length === 0;
          const summary = empty
            ? 'Belum dicatat'
            : entries
                .slice(0, 2)
                .map((e) => e.foodName)
                .join(', ') + (entries.length > 2 ? ` +${entries.length - 2}` : '');

          return (
            <li key={meal} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => (empty ? onAdd(meal) : onOpenMeal(meal))}
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
                aria-label={`${meta.label}: ${empty ? 'belum dicatat, ketuk untuk mencatat' : `${summary}, ${Math.round(kcal)} kcal`}`}
              >
                <span
                  className={cn(
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl',
                    empty ? 'bg-surface-muted text-ink-faint' : 'bg-primary-50',
                  )}
                >
                  {empty ? <Icon className="h-5 w-5" /> : <FoodIllustration name={entries[0].foodName} size={38} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-bold text-ink">{meta.label}</span>
                    <span className="tabular shrink-0 text-caption text-ink-muted">
                      <span className={cn('font-bold', kcal > budget * 1.15 ? 'text-danger' : 'text-ink')}>{formatNumber(Math.round(kcal))}</span>
                      {' / '}
                      {formatNumber(budget)}
                      <span className="hidden sm:inline"> kcal</span>
                    </span>
                  </span>
                  <span className={cn('mt-0.5 block truncate text-caption', empty ? 'text-ink-faint' : 'text-ink-muted')}>{summary}</span>
                  <ProgressBar
                    value={(kcal / Math.max(1, budget)) * 100}
                    height="xs"
                    color={kcal > budget * 1.15 ? palette.dangerBright : palette.primarySoft}
                    className="mt-2"
                  />
                </span>
                <ChevronRight aria-hidden className={cn('h-4 w-4 shrink-0 text-ink-faint transition group-hover:text-primary', empty && 'invisible')} />
              </button>
              <button
                type="button"
                onClick={() => onAdd(meal)}
                className="mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary transition hover:bg-primary-100 focus-visible:outline-none focus-visible:shadow-focus active:scale-90"
                aria-label={`Tambah ke ${meta.label}`}
              >
                <Plus className="h-5 w-5" />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
