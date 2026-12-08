'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { PageHeader } from '@/components/layout/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { useNutritionTargets } from '@/hooks/useNutritionTargets';
import { today } from '@/lib/utils';
import type { StatsTab } from '@/components/stats/StatsView';

// Recharts is heavy and browser-only: load it on demand.
const StatsView = dynamic(() => import('@/components/stats/StatsView').then((m) => m.StatsView), {
  ssr: false,
  loading: () => (
    <div className="space-y-5">
      <Skeleton className="h-11 w-full max-w-sm rounded-full" />
      <Skeleton className="h-14 w-full rounded-full" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  ),
});

export default function StatsPage() {
  const { activeTarget } = useNutritionTargets(today());
  const [tab, setTab] = useState<StatsTab>('nutrisi');

  // Deep link from Beranda's weight card: /stats?tab=berat
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'berat') setTab('berat');
  }, []);

  return (
    <>
      <PageHeader title="Progres" description="Lihat pola makan dan berat badan dari waktu ke waktu." />
      <StatsView activeTarget={activeTarget} initialTab={tab} />
    </>
  );
}
