'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatDistanceToNowStrict, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { Scale } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getWeightLog } from '@/lib/database/storage';
import { on, WEIGHT_CHANGED } from '@/lib/events';
import { today } from '@/lib/utils';
import type { WeightEntry } from '@/types';

export function WeightCard({ profileWeight, onLog }: { profileWeight?: number; onLog: () => void }) {
  const [latest, setLatest] = useState<WeightEntry | null>(null);

  useEffect(() => {
    const load = () => {
      const log = getWeightLog();
      setLatest(log.length ? log[log.length - 1] : null);
    };
    load();
    const off = on(WEIGHT_CHANGED, load);
    window.addEventListener('nutrack:hydrated', load);
    return () => {
      off();
      window.removeEventListener('nutrack:hydrated', load);
    };
  }, []);

  const weight = latest?.weightKg ?? profileWeight;
  const when = latest
    ? latest.date === today()
      ? 'Dicatat hari ini'
      : `Dicatat ${formatDistanceToNowStrict(parseISO(latest.date), { locale: id, addSuffix: true })}`
    : 'Belum ada catatan berat';

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-soft text-blue">
          <Scale className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-label font-medium text-ink-muted">Berat badan</p>
          <p className="tabular text-h2 font-extrabold text-ink">{weight ? `${weight.toFixed(1)} kg` : '—'}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={onLog}>
          Catat
        </Button>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-caption">
        <span className="text-ink-muted">{when}</span>
        <Link href="/stats?tab=berat" className="font-semibold text-primary hover:underline">
          Lihat tren
        </Link>
      </div>
    </Card>
  );
}
