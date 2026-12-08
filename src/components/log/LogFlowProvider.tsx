'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { LogSheet } from './LogSheet';
import { WeightSheet } from './WeightSheet';
import { FoodSearchModal } from '@/components/food/FoodSearchModal';
import { FoodEntryModal } from '@/components/food/FoodEntryModal';
import { FoodScannerModal } from '@/components/scanner/FoodScannerModal';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useToast } from '@/hooks/useToast';
import * as storage from '@/lib/database/storage';
import { emit, emitDiaryChange, SAVED_FOODS_CHANGED, WEIGHT_CHANGED } from '@/lib/events';
import { MEAL_META, suggestMealType } from '@/lib/meals';
import { formatNumber, today } from '@/lib/utils';
import type { CreateFoodEntryInput, FoodEntry, MealType, UpdateFoodEntryInput } from '@/types';

type Step = 'log' | 'search' | 'scanner' | 'manual' | 'weight' | 'edit';

interface OpenOptions {
  /** Diary date to log into (default: today). */
  date?: string;
  /** Pre-selected meal (default: suggested from the time of day). */
  mealType?: MealType;
}

interface LogFlowApi {
  openLog: (opts?: OpenOptions) => void;
  openSearch: (opts?: OpenOptions) => void;
  openScanner: (opts?: OpenOptions) => void;
  openManual: (opts?: OpenOptions & { foodName?: string }) => void;
  openWeight: (opts?: { date?: string }) => void;
  openEdit: (entry: FoodEntry) => void;
  addEntries: (items: CreateFoodEntryInput[]) => FoodEntry[];
  updateEntry: (id: string, updates: UpdateFoodEntryInput) => FoodEntry | null;
  deleteEntry: (entry: FoodEntry) => void;
}

const LogFlowContext = createContext<LogFlowApi | null>(null);

export function useLogFlow(): LogFlowApi {
  const ctx = useContext(LogFlowContext);
  if (!ctx) throw new Error('useLogFlow must be used within <LogFlowProvider>');
  return ctx;
}

/**
 * Owns every "add data" interaction in the app so logging behaves the same from
 * any screen: Log sheet → Scan / Search / Manual / Weight, plus edit & delete.
 */
export function LogFlowProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { showSuccess, showError } = useToast();

  const [stack, setStack] = useState<Step[]>([]);
  const [date, setDate] = useState<string>(today());
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [manualName, setManualName] = useState<string | undefined>();
  const [editing, setEditing] = useState<FoodEntry | null>(null);

  const step = stack[stack.length - 1] ?? null;
  const close = useCallback(() => setStack([]), []);
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const push = useCallback((s: Step) => setStack((prev) => [...prev, s]), []);

  const start = useCallback((s: Step, opts?: OpenOptions) => {
    setDate(opts?.date ?? today());
    setMealType(opts?.mealType ?? suggestMealType());
    setManualName(undefined);
    setStack([s]);
  }, []);

  // ── Data actions ───────────────────────────────────────────────────────────
  const addEntries = useCallback(
    (items: CreateFoodEntryInput[]) => {
      if (!items.length) return [];
      try {
        const uid = user?.id ?? storage.getStorageUserId();
        const created = items.map((item) => storage.createFoodEntry({ ...item, userId: uid }));
        emitDiaryChange({ type: 'added', entries: created });
        const kcal = created.reduce((s, e) => s + e.caloriesKcal, 0);
        showSuccess(
          `Tercatat di ${MEAL_META[created[0].mealType].label}`,
          `${created.length} item · ${formatNumber(Math.round(kcal))} kcal`,
        );
        return created;
      } catch {
        showError('Gagal menyimpan', 'Catatan makanan tidak tersimpan. Coba lagi.');
        return [];
      }
    },
    [user?.id, showSuccess, showError],
  );

  const updateEntry = useCallback(
    (id: string, updates: UpdateFoodEntryInput) => {
      const updated = storage.updateFoodEntry(id, updates);
      if (updated) emitDiaryChange({ type: 'updated', entry: updated });
      return updated;
    },
    [],
  );

  const deleteEntry = useCallback(
    (entry: FoodEntry) => {
      if (!storage.deleteFoodEntry(entry.id)) return;
      emitDiaryChange({ type: 'deleted', id: entry.id });
      showSuccess(`${entry.foodName} dihapus`, undefined, {
        label: 'Urungkan',
        onClick: () => {
          const { id: _id, userId, createdAt: _c, updatedAt: _u, ...input } = entry;
          const restored = storage.createFoodEntry({ ...input, userId });
          emitDiaryChange({ type: 'added', entries: [restored] });
        },
      });
    },
    [showSuccess],
  );

  const api = useMemo<LogFlowApi>(
    () => ({
      openLog: (o) => start('log', o),
      openSearch: (o) => start('search', o),
      openScanner: (o) => start('scanner', o),
      openManual: (o) => {
        start('manual', o);
        setManualName(o?.foodName);
      },
      openWeight: (o) => start('weight', o),
      openEdit: (entry) => {
        setEditing(entry);
        setStack(['edit']);
      },
      addEntries,
      updateEntry,
      deleteEntry,
    }),
    [start, addEntries, updateEntry, deleteEntry],
  );

  return (
    <LogFlowContext.Provider value={api}>
      {children}

      <LogSheet
        isOpen={step === 'log'}
        onClose={close}
        date={date}
        mealType={mealType}
        onMealTypeChange={setMealType}
        onScan={() => setStack(['scanner'])}
        onSearch={() => push('search')}
        onManual={() => push('manual')}
        onWeight={() => push('weight')}
      />

      <FoodSearchModal
        isOpen={step === 'search'}
        onClose={close}
        onBack={stack.length > 1 ? back : undefined}
        consumptionDate={date}
        mealType={mealType}
        onMealTypeChange={setMealType}
        onAdd={(items) => {
          addEntries(items);
          close();
        }}
        onOpenScanner={() => setStack(['scanner'])}
        onOpenManual={(name) => {
          setManualName(name);
          push('manual');
        }}
      />

      <FoodEntryModal
        isOpen={step === 'manual' || step === 'edit'}
        onClose={() => {
          close();
          setEditing(null);
        }}
        onBack={stack.length > 1 ? back : undefined}
        consumptionDate={date}
        defaultMealType={mealType}
        initialName={manualName}
        editingEntry={step === 'edit' ? editing : null}
        onDelete={(entry) => {
          deleteEntry(entry);
          close();
          setEditing(null);
        }}
        onSubmit={(input, { saveToFavorites }) => {
          if (step === 'edit' && editing) {
            const { consumptionDate: _d, ...updates } = input;
            if (updateEntry(editing.id, updates)) showSuccess('Perubahan disimpan', input.foodName);
            setEditing(null);
          } else {
            addEntries([input]);
            if (saveToFavorites) {
              storage.createSavedFood({
                userId: user?.id ?? storage.getStorageUserId(),
                foodName: input.foodName,
                defaultQuantity: input.quantity,
                servingUnit: input.servingUnit,
                caloriesKcal: input.caloriesKcal,
                proteinG: input.proteinG,
                carbsG: input.carbsG,
                fatG: input.fatG,
              });
              emit(SAVED_FOODS_CHANGED);
            }
          }
          close();
        }}
      />

      <FoodScannerModal
        isOpen={step === 'scanner'}
        onClose={close}
        consumptionDate={date}
        defaultMealType={mealType}
        onSaveItems={(items) => addEntries(items)}
      />

      <WeightSheet
        isOpen={step === 'weight'}
        onClose={close}
        onBack={stack.length > 1 ? back : undefined}
        date={date}
        initialWeight={profile?.weightKg ?? null}
        onSave={(w) => {
          storage.saveWeightEntry(w, date);
          emit(WEIGHT_CHANGED);
          showSuccess('Berat badan dicatat', `${w.toFixed(1)} kg`);
          close();
        }}
      />
    </LogFlowContext.Provider>
  );
}
