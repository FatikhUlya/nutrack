'use client';

import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FoodIllustration } from '@/components/ui/FoodIllustration';
import { MACROS, MEAL_META, mealBudget } from '@/lib/meals';
import { formatNumber } from '@/lib/utils';
import type { FoodEntry, MealType } from '@/types';

interface MealDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealType: MealType;
  entries: FoodEntry[];
  calorieTarget: number;
  onAdd: (meal: MealType) => void;
  onEdit: (entry: FoodEntry) => void;
  onDelete: (entry: FoodEntry) => void;
}

export function MealDetailModal({ isOpen, onClose, mealType, entries, calorieTarget, onAdd, onEdit, onDelete }: MealDetailModalProps) {
  const meta = MEAL_META[mealType];
  const budget = mealBudget(mealType, calorieTarget);
  const totals = entries.reduce(
    (a, e) => ({ calories: a.calories + e.caloriesKcal, protein: a.protein + e.proteinG, carbs: a.carbs + e.carbsG, fat: a.fat + e.fatG }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={meta.label}
      description={
        <span className="tabular">
          {formatNumber(Math.round(totals.calories))} dari ~{formatNumber(budget)} kcal yang disarankan
        </span>
      }
      size="md"
      footer={
        <Button fullWidth size="lg" leftIcon={<Plus className="h-5 w-5" />} onClick={() => onAdd(mealType)} className="sm:w-auto">
          Tambah ke {meta.label}
        </Button>
      }
    >
      <dl className="mb-4 grid grid-cols-3 gap-2">
        {MACROS.map((m) => (
          <div key={m.key} className="rounded-xl bg-surface-muted px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-label font-medium text-ink-muted">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} aria-hidden />
              {m.label}
            </dt>
            <dd className="tabular text-h3 font-bold text-ink">{Math.round(totals[m.key])} g</dd>
          </div>
        ))}
      </dl>

      {entries.length === 0 ? (
        <EmptyState
          compact
          icon={<meta.icon />}
          title="Belum ada catatan"
          description={`Tambahkan apa yang Anda makan saat ${meta.label.toLowerCase()}.`}
        />
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-2 py-1">
              <button
                type="button"
                onClick={() => onEdit(e)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-muted">
                  <FoodIllustration name={e.foodName} size={34} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-ink">{e.foodName}</span>
                    {e.aiEstimated && <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Perkiraan AI" />}
                  </span>
                  <span className="tabular block truncate text-caption text-ink-muted">
                    {formatNumber(e.caloriesKcal)} kcal · {e.quantity} {e.servingUnit}
                  </span>
                </span>
                <Pencil className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              </button>
              <IconButton label={`Hapus ${e.foodName}`} size="md" onClick={() => onDelete(e)} className="hover:bg-danger-soft hover:text-danger">
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
