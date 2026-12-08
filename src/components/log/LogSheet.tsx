'use client';

import { Camera, ChevronRight, PenLine, Scale, Search } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { ChipGroup } from '@/components/ui/SegmentedControl';
import { MEAL_META, MEAL_ORDER } from '@/lib/meals';
import { formatDisplayDate, today } from '@/lib/utils';
import type { MealType } from '@/types';

interface LogSheetProps {
  isOpen: boolean;
  onClose: () => void;
  date: string;
  mealType: MealType;
  onMealTypeChange: (m: MealType) => void;
  onScan: () => void;
  onSearch: () => void;
  onManual: () => void;
  onWeight: () => void;
}

/**
 * The single entry point for logging. One decision (what meal), then one choice
 * (how) — with the fastest method, AI scan, visually first.
 */
export function LogSheet({ isOpen, onClose, date, mealType, onMealTypeChange, onScan, onSearch, onManual, onWeight }: LogSheetProps) {
  const isToday = date === today();
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Catat makanan"
      description={isToday ? 'Untuk hari ini' : `Untuk ${formatDisplayDate(date)}`}
      size="md"
    >
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-label font-semibold text-ink-soft">Waktu makan</legend>
          <ChipGroup
            label="Waktu makan"
            value={mealType}
            onChange={onMealTypeChange}
            columns={2}
            options={MEAL_ORDER.map((m) => {
              const Icon = MEAL_META[m].icon;
              return { value: m, label: MEAL_META[m].label, icon: <Icon className="h-4 w-4" /> };
            })}
          />
        </fieldset>

        <div className="space-y-2.5">
          <p className="text-label font-semibold text-ink-soft">Pilih cara mencatat</p>

          <button
            type="button"
            onClick={onScan}
            className="grain group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-400 p-4 text-left text-white shadow-glow transition active:scale-[0.99]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Camera className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body font-bold">Scan foto</span>
              <span className="block text-caption text-white/85">AI mengenali makanan & menghitung gizinya</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 opacity-80 transition group-hover:translate-x-0.5" />
          </button>

          <MethodRow icon={<Search className="h-5 w-5" />} title="Cari makanan" text="Dari riwayat, Makanan Saya, atau daftar populer" onClick={onSearch} />
          <MethodRow icon={<PenLine className="h-5 w-5" />} title="Input manual" text="Ketik sendiri nama dan nilai gizinya" onClick={onManual} />
        </div>

        <div className="border-t border-line pt-4">
          <MethodRow icon={<Scale className="h-5 w-5" />} title="Catat berat badan" text="Pantau progres di halaman Progres" onClick={onWeight} subtle />
        </div>
      </div>
    </Dialog>
  );
}

function MethodRow({
  icon,
  title,
  text,
  onClick,
  subtle,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  onClick: () => void;
  subtle?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'group flex w-full items-center gap-4 rounded-2xl p-4 text-left transition active:scale-[0.99] ' +
        (subtle ? 'hover:bg-surface-muted' : 'border border-line bg-surface hover:border-primary-200 hover:bg-primary-50/60')
      }
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-bold text-ink">{title}</span>
        <span className="block text-caption text-ink-muted">{text}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-primary" />
    </button>
  );
}
