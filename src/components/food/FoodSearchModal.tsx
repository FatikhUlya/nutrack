'use client';

import { useEffect, useMemo, useState } from 'react';
import { Camera, Check, Mic, PenLine, Plus, Search } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ChipGroup } from '@/components/ui/SegmentedControl';
import { Stepper } from '@/components/ui/Stepper';
import { FoodIllustration } from '@/components/ui/FoodIllustration';
import { useSavedFoods } from '@/hooks/useSavedFoods';
import { getAllFoodEntries } from '@/lib/database/storage';
import { MEAL_META, MEAL_ORDER } from '@/lib/meals';
import { cn, formatNumber } from '@/lib/utils';
import type { CreateFoodEntryInput, MealType } from '@/types';

interface FoodSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
  consumptionDate: string;
  mealType: MealType;
  onMealTypeChange: (m: MealType) => void;
  onAdd: (entries: CreateFoodEntryInput[]) => void;
  onOpenScanner: () => void;
  onOpenManual: (name?: string) => void;
}

interface FoodOption {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Base serving that "1×" means. */
  quantity: number;
  unit: string;
  group: 'recent' | 'saved' | 'popular';
}

/** Built-in quick list (same values as before the redesign). */
const POPULAR: FoodOption[] = [
  { id: 'p-nasi', name: 'Nasi Putih Pulen', kcal: 195, protein: 4, carbs: 43, fat: 0.5, quantity: 1, unit: 'mangkuk (150g)', group: 'popular' },
  { id: 'p-ayam', name: 'Ayam Panggang Dada', kcal: 240, protein: 45, carbs: 0, fat: 5, quantity: 1, unit: 'potong (150g)', group: 'popular' },
  { id: 'p-salad', name: 'Salad Sayur Segar', kcal: 95, protein: 3, carbs: 6, fat: 7, quantity: 1, unit: 'porsi (150g)', group: 'popular' },
  { id: 'p-burger', name: 'Burger Sapi Keju', kcal: 300, protein: 13, carbs: 28, fat: 11, quantity: 1, unit: 'buah (100g)', group: 'popular' },
  { id: 'p-pizza', name: 'Pizza', kcal: 200, protein: 10, carbs: 24, fat: 8, quantity: 1, unit: 'slice (100g)', group: 'popular' },
  { id: 'p-hotdog', name: 'Hotdog', kcal: 100, protein: 7, carbs: 12, fat: 8, quantity: 1, unit: 'buah (100g)', group: 'popular' },
  { id: 'p-donut', name: 'Donat', kcal: 200, protein: 4, carbs: 32, fat: 11, quantity: 1, unit: 'porsi (100g)', group: 'popular' },
  { id: 'p-cake', name: 'Kue', kcal: 200, protein: 3, carbs: 35, fat: 9, quantity: 1, unit: 'potong (100g)', group: 'popular' },
  { id: 'p-cookies', name: 'Kukis', kcal: 200, protein: 4, carbs: 30, fat: 12, quantity: 1, unit: 'porsi (100g)', group: 'popular' },
  { id: 'p-popcorn', name: 'Popcorn', kcal: 200, protein: 3, carbs: 38, fat: 7, quantity: 1, unit: 'porsi (100g)', group: 'popular' },
];

const GROUP_TITLES: Record<FoodOption['group'], string> = {
  recent: 'Terakhir dicatat',
  saved: 'Makanan Saya',
  popular: 'Populer',
};

export function FoodSearchModal({
  isOpen,
  onClose,
  onBack,
  consumptionDate,
  mealType,
  onMealTypeChange,
  onAdd,
  onOpenScanner,
  onOpenManual,
}: FoodSearchModalProps) {
  const { savedFoods } = useSavedFoods();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Record<string, number>>({}); // id → multiplier
  const [recent, setRecent] = useState<FoodOption[]>([]);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelected({});
    setVoiceSupported('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
    // Real history: the user's most recent distinct foods.
    const seen = new Set<string>();
    const items: FoodOption[] = [];
    for (const e of [...getAllFoodEntries()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
      const key = e.foodName.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        id: `r-${e.id}`,
        name: e.foodName,
        kcal: e.caloriesKcal,
        protein: e.proteinG,
        carbs: e.carbsG,
        fat: e.fatG,
        quantity: e.quantity,
        unit: e.servingUnit,
        group: 'recent',
      });
      if (items.length >= 6) break;
    }
    setRecent(items);
  }, [isOpen]);

  const saved = useMemo<FoodOption[]>(
    () =>
      savedFoods.map((s) => ({
        id: `s-${s.id}`,
        name: s.foodName,
        kcal: s.caloriesKcal,
        protein: s.proteinG,
        carbs: s.carbsG,
        fat: s.fatG,
        quantity: s.defaultQuantity,
        unit: s.servingUnit,
        group: 'saved',
      })),
    [savedFoods],
  );

  const all = useMemo(() => [...recent, ...saved, ...POPULAR], [recent, saved]);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return (['recent', 'saved', 'popular'] as const)
        .map((g) => ({ title: GROUP_TITLES[g], items: all.filter((f) => f.group === g) }))
        .filter((s) => s.items.length > 0);
    }
    const seen = new Set<string>();
    const hits = all.filter((f) => {
      const key = f.name.toLowerCase();
      if (!key.includes(q) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return [{ title: 'Hasil pencarian', items: hits }];
  }, [all, query]);

  const selectedItems = all.filter((f) => selected[f.id] !== undefined);
  const selectedKcal = selectedItems.reduce((s, f) => s + f.kcal * selected[f.id], 0);
  const noResults = query.trim() !== '' && sections[0]?.items.length === 0;

  const toggle = (f: FoodOption) =>
    setSelected((prev) => {
      const next = { ...prev };
      if (next[f.id] !== undefined) delete next[f.id];
      else next[f.id] = 1;
      return next;
    });

  const startVoice = () => {
    const w = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) return;
    const rec = new Recognition();
    rec.lang = 'id-ID';
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (event: any) => setQuery(event.results[0][0].transcript);
    rec.start();
  };

  const handleAdd = () => {
    const entries: CreateFoodEntryInput[] = selectedItems.map((f) => {
      const m = selected[f.id];
      return {
        consumptionDate,
        mealType,
        foodName: f.name,
        quantity: Math.round(f.quantity * m * 100) / 100,
        servingUnit: f.unit,
        caloriesKcal: Math.round(f.kcal * m),
        proteinG: Math.round(f.protein * m * 10) / 10,
        carbsG: Math.round(f.carbs * m * 10) / 10,
        fatG: Math.round(f.fat * m * 10) / 10,
        source: 'saved',
        aiEstimated: false,
      };
    });
    onAdd(entries);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      onBack={onBack}
      title="Cari makanan"
      description={`Untuk ${MEAL_META[mealType].label.toLowerCase()}`}
      size="lg"
      bodyClassName="px-0 sm:px-0"
      footer={
        selectedItems.length > 0 ? (
          <Button size="lg" fullWidth onClick={handleAdd} className="sm:w-auto">
            Tambahkan {selectedItems.length} item · {formatNumber(Math.round(selectedKcal))} kcal
          </Button>
        ) : undefined
      }
    >
      <div className="sticky top-0 z-10 space-y-3 bg-surface px-5 pb-3 sm:px-6">
        <Input
          type="search"
          placeholder="Cari nasi, ayam, telur…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search />}
          aria-label="Cari makanan"
          data-autofocus
          rightSlot={
            voiceSupported ? (
              <button
                type="button"
                onClick={startVoice}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                  listening ? 'animate-pulse bg-danger-soft text-danger' : 'text-ink-muted hover:bg-surface-muted hover:text-primary',
                )}
                aria-label={listening ? 'Mendengarkan…' : 'Cari dengan suara'}
              >
                <Mic className="h-4 w-4" />
              </button>
            ) : undefined
          }
        />
        <ChipGroup
          label="Waktu makan"
          value={mealType}
          onChange={onMealTypeChange}
          options={MEAL_ORDER.map((m) => ({ value: m, label: MEAL_META[m].short }))}
          className="scrollbar-none flex-nowrap overflow-x-auto"
        />
      </div>

      <div className="space-y-5 px-5 pb-2 sm:px-6">
        {!query && (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" leftIcon={<Camera className="h-4 w-4" />} onClick={onOpenScanner}>
              Scan foto
            </Button>
            <Button variant="outline" leftIcon={<PenLine className="h-4 w-4" />} onClick={() => onOpenManual()}>
              Input manual
            </Button>
          </div>
        )}

        {noResults ? (
          <div className="rounded-2xl bg-surface-muted p-5 text-center">
            <p className="font-bold text-ink">“{query}” belum ada di daftar</p>
            <p className="mt-1 text-caption text-ink-muted">Catat sendiri nilai gizinya, atau foto makanannya.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button leftIcon={<PenLine className="h-4 w-4" />} onClick={() => onOpenManual(query.trim())}>
                Input manual
              </Button>
              <Button variant="outline" leftIcon={<Camera className="h-4 w-4" />} onClick={onOpenScanner}>
                Scan foto
              </Button>
            </div>
          </div>
        ) : (
          sections.map((section) => (
            <section key={section.title} aria-label={section.title}>
              <h3 className="mb-1.5 text-label font-bold uppercase tracking-wider text-ink-muted">{section.title}</h3>
              <ul className="divide-y divide-line">
                {section.items.map((f) => {
                  const mult = selected[f.id];
                  const isSel = mult !== undefined;
                  return (
                    <li key={f.id} className="flex items-center gap-3 py-2.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-muted">
                        <FoodIllustration name={f.name} size={34} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{f.name}</p>
                        <p className="truncate text-caption text-ink-muted">
                          <span className="tabular">{formatNumber(Math.round(f.kcal * (mult ?? 1)))} kcal</span> ·{' '}
                          {formatNumber(Math.round(f.quantity * (mult ?? 1) * 100) / 100, Number.isInteger(f.quantity * (mult ?? 1)) ? 0 : 1)}{' '}
                          {f.unit}
                        </p>
                      </div>
                      {isSel && (
                        <Stepper
                          size="sm"
                          label={`porsi ${f.name}`}
                          value={mult}
                          step={0.5}
                          min={0.5}
                          max={20}
                          format={(v) => `${v}×`}
                          onChange={(v) => setSelected((p) => ({ ...p, [f.id]: v }))}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => toggle(f)}
                        aria-pressed={isSel}
                        aria-label={isSel ? `Batalkan ${f.name}` : `Pilih ${f.name}`}
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all active:scale-90',
                          isSel ? 'bg-primary text-white shadow-glow' : 'bg-primary-50 text-primary hover:bg-primary-100',
                        )}
                      >
                        {isSel ? <Check className="h-4 w-4" strokeWidth={3} /> : <Plus className="h-5 w-5" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}

        {query && !noResults && (
          <button
            type="button"
            onClick={() => onOpenManual(query.trim())}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm text-ink-soft hover:bg-surface-muted"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
              <PenLine className="h-4 w-4" />
            </span>
            Tidak ada yang cocok? <span className="font-semibold text-primary">Input manual “{query.trim()}”</span>
          </button>
        )}
      </div>
    </Dialog>
  );
}
