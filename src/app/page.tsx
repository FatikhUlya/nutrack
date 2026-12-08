'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { endOfWeek, format, parseISO, startOfWeek } from 'date-fns';
import { id } from 'date-fns/locale';
import { PageHeader } from '@/components/layout/PageHeader';
import { Avatar } from '@/components/layout/Avatar';
import { WeekStrip } from '@/components/dashboard/WeekStrip';
import { DailySummaryCard } from '@/components/dashboard/DailySummaryCard';
import { NextStepCard } from '@/components/dashboard/NextStepCard';
import { DailyMealsList } from '@/components/dashboard/DailyMealsList';
import { MealDetailModal } from '@/components/dashboard/MealDetailModal';
import { WeightCard } from '@/components/dashboard/WeightCard';
import { Button } from '@/components/ui/Button';
import { useLogFlow } from '@/components/log/LogFlowProvider';
import { useAuth } from '@/hooks/useAuth';
import { useFoodDiary } from '@/hooks/useFoodDiary';
import { useNutritionTargets } from '@/hooks/useNutritionTargets';
import { useProfile } from '@/hooks/useProfile';
import { getDailyNutritionForRange } from '@/lib/database/storage';
import { onDiaryChange } from '@/lib/events';
import { greeting, MEAL_ORDER, resolveTargets } from '@/lib/meals';
import { today, toDateString } from '@/lib/utils';
import type { MealType } from '@/types';

export default function HomePage() {
  const [selectedDate, setSelectedDate] = useState<string>(today());
  const [detailMeal, setDetailMeal] = useState<MealType | null>(null);
  const [weekCalories, setWeekCalories] = useState<Record<string, number>>({});

  const { user } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile();
  const { activeTarget } = useNutritionTargets(selectedDate);
  const { totals, byMeal } = useFoodDiary(selectedDate);
  const log = useLogFlow();

  // Deep link from Progres: /?date=YYYY-MM-DD
  useEffect(() => {
    const d = new URLSearchParams(window.location.search).get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) setSelectedDate(d);
  }, []);

  // Calorie totals for the visible week (drives the day rings).
  useEffect(() => {
    const load = () => {
      const base = parseISO(selectedDate);
      const start = toDateString(startOfWeek(base, { weekStartsOn: 1 }));
      const end = toDateString(endOfWeek(base, { weekStartsOn: 1 }));
      const map: Record<string, number> = {};
      getDailyNutritionForRange(start, end).forEach((d) => (map[d.date] = d.caloriesKcal));
      setWeekCalories(map);
    };
    load();
    const off = onDiaryChange(load);
    window.addEventListener('nutrack:hydrated', load);
    return () => {
      off();
      window.removeEventListener('nutrack:hydrated', load);
    };
  }, [selectedDate]);

  const targets = resolveTargets(activeTarget);
  const isToday = selectedDate === today();
  const caloriesLeft = Math.round(targets.calories - totals.caloriesKcal);
  const loggedMeals = useMemo(() => new Set(MEAL_ORDER.filter((m) => byMeal[m]?.length)), [byMeal]);
  const name = profile?.displayName || user?.displayName || '';
  const dateLabel = format(parseISO(selectedDate), 'EEEE, d MMMM', { locale: id });

  const openFor = (meal?: MealType) => log.openLog({ date: selectedDate, mealType: meal });

  const nextStep = (
    <NextStepCard
      hasProfile={profileLoading || Boolean(profile)}
      isToday={isToday}
      loggedMeals={loggedMeals}
      caloriesLeft={caloriesLeft}
      calorieTarget={targets.calories}
      onScan={(m) => log.openScanner({ date: selectedDate, mealType: m })}
      onSearch={(m) => log.openSearch({ date: selectedDate, mealType: m })}
      onLog={() => openFor()}
      onBackToToday={() => setSelectedDate(today())}
    />
  );

  return (
    <>
      <PageHeader
        eyebrow={isToday ? `Hari ini · ${dateLabel}` : dateLabel}
        title={isToday ? `${greeting()}${name ? `, ${name.split(' ')[0]}` : ''}` : 'Catatan harian'}
        actions={
          <>
            {!isToday && (
              <Button variant="secondary" size="sm" onClick={() => setSelectedDate(today())}>
                Hari ini
              </Button>
            )}
            <Link href="/profile" className="rounded-full lg:hidden" aria-label="Profil">
              <Avatar name={name || user?.email} />
            </Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
        <div className="space-y-5 lg:space-y-6">
          <WeekStrip
            currentDate={selectedDate}
            onDateChange={setSelectedDate}
            caloriesByDate={{ ...weekCalories, [selectedDate]: totals.caloriesKcal }}
            calorieTarget={targets.calories}
          />
          <DailySummaryCard
            consumed={{ calories: totals.caloriesKcal, protein: totals.proteinG, carbs: totals.carbsG, fat: totals.fatG }}
            targets={targets}
            isToday={isToday}
          />
          <div className="lg:hidden">
            {nextStep}
          </div>
          <DailyMealsList byMeal={byMeal} calorieTarget={targets.calories} onOpenMeal={setDetailMeal} onAdd={openFor} />
          <div className="lg:hidden">
            <WeightCard profileWeight={profile?.weightKg} onLog={() => log.openWeight({ date: selectedDate })} />
          </div>
        </div>

        <aside className="hidden space-y-6 lg:block">
          {nextStep}
          <WeightCard profileWeight={profile?.weightKg} onLog={() => log.openWeight({ date: selectedDate })} />
        </aside>
      </div>

      <MealDetailModal
        isOpen={detailMeal !== null}
        onClose={() => setDetailMeal(null)}
        mealType={detailMeal ?? 'breakfast'}
        entries={detailMeal ? byMeal[detailMeal] ?? [] : []}
        calorieTarget={targets.calories}
        onAdd={(m) => {
          setDetailMeal(null);
          openFor(m);
        }}
        onEdit={log.openEdit}
        onDelete={log.deleteEntry}
      />
    </>
  );
}
