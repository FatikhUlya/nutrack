'use client';

import { useEffect, useState } from 'react';
import { BookHeart, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Input, NumberInput } from '@/components/ui/Input';
import { ConfirmationDialog, Dialog } from '@/components/ui/Dialog';
import { ChipGroup } from '@/components/ui/SegmentedControl';
import { Stepper } from '@/components/ui/Stepper';
import { EmptyState } from '@/components/ui/EmptyState';
import { FoodIllustration } from '@/components/ui/FoodIllustration';
import { useSavedFoods } from '@/hooks/useSavedFoods';
import { useToast } from '@/hooks/useToast';
import { MACROS, MEAL_META, MEAL_ORDER, suggestMealType } from '@/lib/meals';
import { formatNumber } from '@/lib/utils';
import type { MealType, SavedFood } from '@/types';

type Num = number | '';

interface SavedFoodsManagerProps {
  onLogFood: (food: SavedFood, mealType: MealType, multiplier: number) => void;
  /** Lets the page header trigger "add new". */
  createSignal?: number;
}

export function SavedFoodsManager({ onLogFood, createSignal = 0 }: SavedFoodsManagerProps) {
  const { savedFoods, addSavedFood, updateFood, deleteFood } = useSavedFoods();
  const { showSuccess } = useToast();
  const [query, setQuery] = useState('');

  // Create / edit form
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SavedFood | null>(null);
  const [form, setForm] = useState({ name: '', qty: 100 as Num, unit: 'gram', kcal: '' as Num, p: '' as Num, c: '' as Num, f: '' as Num, notes: '' });
  const [nameError, setNameError] = useState<string>();

  // Quick log & delete
  const [logFood, setLogFood] = useState<SavedFood | null>(null);
  const [logMeal, setLogMeal] = useState<MealType>('breakfast');
  const [logMult, setLogMult] = useState(1);
  const [toDelete, setToDelete] = useState<SavedFood | null>(null);

  // Header "Tambah" button → open the empty form
  useEffect(() => {
    if (createSignal > 0) openForm(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createSignal]);

  function openForm(food: SavedFood | null) {
    setEditing(food);
    setNameError(undefined);
    setForm(
      food
        ? { name: food.foodName, qty: food.defaultQuantity, unit: food.servingUnit, kcal: food.caloriesKcal, p: food.proteinG, c: food.carbsG, f: food.fatG, notes: food.notes ?? '' }
        : { name: '', qty: 100, unit: 'gram', kcal: '', p: '', c: '', f: '', notes: '' },
    );
    setFormOpen(true);
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setNameError('Nama makanan wajib diisi');
      return;
    }
    const data = {
      foodName: form.name.trim(),
      defaultQuantity: Number(form.qty) || 1,
      servingUnit: form.unit.trim() || 'porsi',
      caloriesKcal: Number(form.kcal) || 0,
      proteinG: Number(form.p) || 0,
      carbsG: Number(form.c) || 0,
      fatG: Number(form.f) || 0,
      notes: form.notes.trim() || undefined,
    };
    if (editing) {
      updateFood(editing.id, data);
      showSuccess('Perubahan disimpan', data.foodName);
    } else {
      addSavedFood(data);
      showSuccess('Ditambahkan ke Makanan Saya', data.foodName);
    }
    setFormOpen(false);
  };

  const filtered = savedFoods.filter((f) => f.foodName.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-5">
      {savedFoods.length > 0 && (
        <Input
          type="search"
          placeholder="Cari di Makanan Saya…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search />}
          aria-label="Cari makanan tersimpan"
          wrapperClassName="max-w-md"
        />
      )}

      {savedFoods.length === 0 ? (
        <EmptyState
          icon={<BookHeart />}
          title="Simpan makanan yang sering Anda makan"
          description="Menu rutin cukup disimpan sekali, lalu dicatat dengan satu ketukan. Anda juga bisa menyimpan saat input manual."
          action={
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => openForm(null)}>
              Tambah makanan
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState compact icon={<Search />} title={`Tidak ada “${query}”`} description="Coba kata lain, atau tambahkan sebagai makanan baru." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((food) => (
            <li key={food.id}>
              <Card className="flex h-full flex-col">
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50">
                    <FoodIllustration name={food.foodName} size={38} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold leading-snug text-ink">{food.foodName}</h3>
                    <p className="text-caption text-ink-muted">
                      {food.defaultQuantity} {food.servingUnit}
                    </p>
                  </div>
                  <div className="-mr-2 -mt-1 flex">
                    <IconButton label={`Ubah ${food.foodName}`} size="sm" onClick={() => openForm(food)}>
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Hapus ${food.foodName}`} size="sm" onClick={() => setToDelete(food)} className="hover:bg-danger-soft hover:text-danger">
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <p className="tabular text-h2 font-extrabold text-ink">
                    {formatNumber(Math.round(food.caloriesKcal))}
                    <span className="ml-1 text-caption font-semibold text-ink-muted">kcal</span>
                  </p>
                  <ul className="tabular flex gap-3 text-caption text-ink-muted">
                    {MACROS.map((m) => (
                      <li key={m.key} className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: m.color }} aria-hidden />
                        <span className="sr-only">{m.label}</span>
                        {Math.round(m.key === 'protein' ? food.proteinG : m.key === 'carbs' ? food.carbsG : food.fatG)}g
                      </li>
                    ))}
                  </ul>
                </div>

                {food.notes && <p className="mt-2 line-clamp-1 text-caption text-ink-muted">{food.notes}</p>}

                <Button
                  variant="secondary"
                  className="mt-4 w-full"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setLogFood(food);
                    setLogMeal(suggestMealType());
                    setLogMult(1);
                  }}
                >
                  Catat hari ini
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {/* Create / edit */}
      <Dialog
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Ubah makanan' : 'Tambah makanan'}
        description="Nilai gizi untuk satu porsi standar"
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} className="hidden sm:inline-flex">
              Batal
            </Button>
            <Button type="submit" form="saved-food-form">
              Simpan
            </Button>
          </>
        }
      >
        <form id="saved-food-form" onSubmit={handleSave} className="space-y-4" noValidate>
          <Input
            label="Nama makanan"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="mis. Dada ayam rebus"
            error={nameError}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberInput label="Porsi standar" value={form.qty} onChange={(v) => setForm({ ...form, qty: v })} min={0.1} />
            <Input label="Satuan" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="gram, porsi, buah" />
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-surface-muted p-4 sm:grid-cols-4">
            <NumberInput label="Kalori" unit="kcal" value={form.kcal} onChange={(v) => setForm({ ...form, kcal: v })} min={0} />
            <NumberInput label="Protein" unit="g" value={form.p} onChange={(v) => setForm({ ...form, p: v })} min={0} />
            <NumberInput label="Karbo" unit="g" value={form.c} onChange={(v) => setForm({ ...form, c: v })} min={0} />
            <NumberInput label="Lemak" unit="g" value={form.f} onChange={(v) => setForm({ ...form, f: v })} min={0} />
          </div>
          <Input
            label="Catatan (opsional)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="mis. tanpa kulit, direbus"
          />
        </form>
      </Dialog>

      {/* Quick log */}
      <Dialog
        isOpen={logFood !== null}
        onClose={() => setLogFood(null)}
        title={logFood ? `Catat ${logFood.foodName}` : 'Catat'}
        description="Ke buku harian hari ini"
        size="sm"
        footer={
          <Button
            fullWidth
            size="lg"
            onClick={() => {
              if (logFood) onLogFood(logFood, logMeal, logMult);
              setLogFood(null);
            }}
          >
            Catat ke {MEAL_META[logMeal].label}
          </Button>
        }
      >
        {logFood && (
          <div className="space-y-5">
            <ChipGroup
              label="Waktu makan"
              value={logMeal}
              onChange={setLogMeal}
              columns={2}
              options={MEAL_ORDER.map((m) => ({ value: m, label: MEAL_META[m].label }))}
            />
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-muted p-3 pl-4">
              <div>
                <p className="text-label font-medium text-ink-muted">Porsi</p>
                <p className="tabular text-sm font-bold text-ink">
                  {formatNumber(Math.round(logFood.caloriesKcal * logMult))} kcal
                </p>
              </div>
              <Stepper label="porsi" value={logMult} step={0.5} min={0.5} max={20} format={(v) => `${v}×`} onChange={setLogMult} />
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmationDialog
        isOpen={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) {
            deleteFood(toDelete.id);
            showSuccess('Dihapus dari Makanan Saya', toDelete.foodName);
          }
          setToDelete(null);
        }}
        title="Hapus dari Makanan Saya?"
        message={
          <>
            <strong className="text-ink">{toDelete?.foodName}</strong> akan dihapus dari daftar. Catatan makan yang sudah ada tidak terpengaruh.
          </>
        }
        confirmText="Hapus"
        variant="danger"
      />
    </div>
  );
}
