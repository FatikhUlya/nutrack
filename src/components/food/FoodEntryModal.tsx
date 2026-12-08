'use client';

import { useEffect, useState } from 'react';
import { Calculator, Trash2 } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input, NumberInput } from '@/components/ui/Input';
import { ChipGroup } from '@/components/ui/SegmentedControl';
import { MEAL_META, MEAL_ORDER } from '@/lib/meals';
import type { CreateFoodEntryInput, FoodEntry, MealType } from '@/types';

interface FoodEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Back to the previous step of the log flow (create mode only). */
  onBack?: () => void;
  consumptionDate: string;
  defaultMealType: MealType;
  /** Prefill the name, e.g. from an unmatched search query. */
  initialName?: string;
  editingEntry?: FoodEntry | null;
  onSubmit: (input: CreateFoodEntryInput, opts: { saveToFavorites: boolean }) => void;
  onDelete?: (entry: FoodEntry) => void;
}

type Num = number | '';

export function FoodEntryModal({
  isOpen,
  onClose,
  onBack,
  consumptionDate,
  defaultMealType,
  initialName = '',
  editingEntry = null,
  onSubmit,
  onDelete,
}: FoodEntryModalProps) {
  const [mealType, setMealType] = useState<MealType>(defaultMealType);
  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState<Num>(1);
  const [servingUnit, setServingUnit] = useState('porsi');
  const [calories, setCalories] = useState<Num>('');
  const [protein, setProtein] = useState<Num>('');
  const [carbs, setCarbs] = useState<Num>('');
  const [fat, setFat] = useState<Num>('');
  const [saveToFavorites, setSaveToFavorites] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    const e = editingEntry;
    setMealType(e?.mealType ?? defaultMealType);
    setFoodName(e?.foodName ?? initialName);
    setQuantity(e?.quantity ?? 1);
    setServingUnit(e?.servingUnit ?? 'porsi');
    setCalories(e?.caloriesKcal ?? '');
    setProtein(e?.proteinG ?? '');
    setCarbs(e?.carbsG ?? '');
    setFat(e?.fatG ?? '');
    setSaveToFavorites(false);
    setErrors({});
  }, [isOpen, editingEntry, defaultMealType, initialName]);

  const macroKcal = Math.round((Number(protein) || 0) * 4 + (Number(carbs) || 0) * 4 + (Number(fat) || 0) * 9);

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const next: Record<string, string> = {};
    if (!foodName.trim()) next.foodName = 'Nama makanan wajib diisi';
    if (!(Number(quantity) > 0)) next.quantity = 'Harus lebih dari 0';
    if (!servingUnit.trim()) next.servingUnit = 'Satuan wajib diisi';
    if (calories === '' && macroKcal === 0) next.calories = 'Isi kalori, atau isi makro lalu hitung otomatis';
    if (Number(calories) < 0) next.calories = 'Tidak boleh negatif';
    setErrors(next);
    if (Object.keys(next).length) return;

    onSubmit(
      {
        consumptionDate: editingEntry?.consumptionDate ?? consumptionDate,
        mealType,
        foodName: foodName.trim(),
        quantity: Number(quantity),
        servingUnit: servingUnit.trim(),
        weightGrams: editingEntry?.weightGrams,
        caloriesKcal: calories === '' ? macroKcal : Math.round(Number(calories)),
        proteinG: Number(protein) || 0,
        carbsG: Number(carbs) || 0,
        fatG: Number(fat) || 0,
        source: editingEntry?.source ?? 'manual',
        aiEstimated: editingEntry?.aiEstimated ?? false,
        estimationNotes: editingEntry?.estimationNotes,
        notes: editingEntry?.notes,
      },
      { saveToFavorites },
    );
  };

  const isEdit = Boolean(editingEntry);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      onBack={isEdit ? undefined : onBack}
      title={isEdit ? 'Ubah catatan' : 'Input manual'}
      description={isEdit ? editingEntry?.foodName : 'Masukkan nama dan nilai gizi makanan'}
      size="lg"
      layer={isEdit ? 'top' : 'base'}
      footer={
        <>
          {isEdit && onDelete && editingEntry && (
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-soft hover:text-danger sm:mr-auto"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => onDelete(editingEntry)}
            >
              Hapus
            </Button>
          )}
          <Button variant="ghost" onClick={onClose} className="hidden sm:inline-flex">
            Batal
          </Button>
          <Button type="submit" form="food-entry-form">
            {isEdit ? 'Simpan perubahan' : 'Simpan catatan'}
          </Button>
        </>
      }
    >
      <form id="food-entry-form" onSubmit={handleSubmit} className="space-y-5" noValidate>
        <fieldset>
          <legend className="mb-2 text-label font-semibold text-ink-soft">Waktu makan</legend>
          <ChipGroup
            label="Waktu makan"
            value={mealType}
            onChange={setMealType}
            columns={4}
            options={MEAL_ORDER.map((m) => ({ value: m, label: MEAL_META[m].short }))}
          />
        </fieldset>

        <Input
          label="Nama makanan"
          placeholder="mis. Nasi goreng ayam"
          value={foodName}
          onChange={(e) => setFoodName(e.target.value)}
          error={errors.foodName}
          autoComplete="off"
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <NumberInput label="Jumlah" min={0.1} step={0.5} value={quantity} onChange={setQuantity} error={errors.quantity} required />
          <Input
            label="Satuan"
            placeholder="porsi, gram, butir"
            value={servingUnit}
            onChange={(e) => setServingUnit(e.target.value)}
            error={errors.servingUnit}
            required
          />
        </div>

        <section className="rounded-2xl bg-surface-muted p-4" aria-labelledby="nutri-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 id="nutri-heading" className="text-sm font-bold text-ink">
              Nilai gizi <span className="font-medium text-ink-muted">(total untuk jumlah di atas)</span>
            </h3>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <NumberInput label="Protein" unit="g" min={0} step={0.5} value={protein} onChange={setProtein} />
            <NumberInput label="Karbo" unit="g" min={0} step={0.5} value={carbs} onChange={setCarbs} />
            <NumberInput label="Lemak" unit="g" min={0} step={0.5} value={fat} onChange={setFat} />
          </div>

          <div className="mt-3 flex items-end gap-2">
            <NumberInput
              label="Kalori"
              unit="kcal"
              min={0}
              step={1}
              value={calories}
              onChange={setCalories}
              error={errors.calories}
              wrapperClassName="flex-1"
              required
            />
            <Button
              variant="outline"
              size="md"
              className="mb-[1px] h-12 shrink-0"
              onClick={() => setCalories(macroKcal)}
              disabled={macroKcal === 0}
              leftIcon={<Calculator className="h-4 w-4" />}
              title="Protein×4 + Karbo×4 + Lemak×9"
            >
              <span className="hidden sm:inline">Hitung dari makro</span>
              <span className="sm:hidden">Hitung</span>
            </Button>
          </div>
          {macroKcal > 0 && (
            <p className="mt-2 text-label text-ink-muted">
              Dari makro: <span className="tabular font-semibold text-ink-soft">{macroKcal} kcal</span>
            </p>
          )}
        </section>

        {!isEdit && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl p-1">
            <input
              type="checkbox"
              checked={saveToFavorites}
              onChange={(e) => setSaveToFavorites(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-primary"
            />
            <span className="text-sm text-ink-soft">
              <span className="font-semibold text-ink">Simpan ke Makanan Saya</span>
              <span className="block text-caption text-ink-muted">Agar bisa dicatat lagi dengan satu ketukan.</span>
            </span>
          </label>
        )}
      </form>
    </Dialog>
  );
}
