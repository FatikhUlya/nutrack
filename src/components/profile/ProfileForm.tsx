'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Sparkles } from 'lucide-react';
import { Card, SectionHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, NumberInput } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ChipGroup } from '@/components/ui/SegmentedControl';
import { Badge } from '@/components/ui/Badge';
import { calculateNutritionTargets } from '@/lib/nutrition/calculator';
import { MACROS } from '@/lib/meals';
import { cn, formatNumber } from '@/lib/utils';
import type { ActivityLevel, Goal, UserProfile } from '@/types';
import { ACTIVITY_LEVEL_CONFIGS, GOAL_DESCRIPTIONS } from '@/types';

interface ProfileFormProps {
  initialProfile: UserProfile | null;
  onSave: (data: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<unknown> | void;
  isLoading?: boolean;
}

type Num = number | '';

const GOALS: { value: Goal; title: string }[] = [
  { value: 'cut', title: 'Turunkan berat' },
  { value: 'maintenance', title: 'Jaga berat' },
  { value: 'lean_bulk', title: 'Bangun otot' },
];

export function ProfileForm({ initialProfile, onSave, isLoading = false }: ProfileFormProps) {
  const [displayName, setDisplayName] = useState(initialProfile?.displayName ?? '');
  const [sex, setSex] = useState<'male' | 'female'>(initialProfile?.sex ?? 'male');
  const [age, setAge] = useState<Num>(initialProfile?.age ?? 25);
  const [weightKg, setWeightKg] = useState<Num>(initialProfile?.weightKg ?? 70);
  const [heightCm, setHeightCm] = useState<Num>(initialProfile?.heightCm ?? 170);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(initialProfile?.activityLevel ?? 'moderate');
  const [goal, setGoal] = useState<Goal>(initialProfile?.goal ?? 'maintenance');
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Sync when the profile loads asynchronously (local cache → Supabase)
  useEffect(() => {
    if (!initialProfile) return;
    setDisplayName(initialProfile.displayName ?? '');
    setSex(initialProfile.sex);
    setAge(initialProfile.age);
    setWeightKg(initialProfile.weightKg);
    setHeightCm(initialProfile.heightCm);
    setActivityLevel(initialProfile.activityLevel);
    setGoal(initialProfile.goal);
  }, [initialProfile]);

  const calc = useMemo(() => {
    const w = Number(weightKg);
    const h = Number(heightCm);
    const a = Number(age);
    if (!(w > 0 && h > 0 && a > 0)) return null;
    return calculateNutritionTargets({ sex, age: a, weightKg: w, heightCm: h, activityLevel, goal });
  }, [sex, age, weightKg, heightCm, activityLevel, goal]);

  const validate = () => {
    const e: Record<string, string> = {};
    const a = Number(age);
    const w = Number(weightKg);
    const h = Number(heightCm);
    if (!(a >= 15 && a <= 100)) e.age = '15–100 tahun';
    if (!(w >= 20 && w <= 300)) e.weight = '20–300 kg';
    if (!(h >= 100 && h <= 250)) e.height = '100–250 cm';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSave({
        displayName: displayName.trim() || 'Pengguna',
        sex,
        age: Number(age),
        weightKg: Number(weightKg),
        heightCm: Number(heightCm),
        bodyFatPercent: initialProfile?.bodyFatPercent,
        activityLevel,
        goal,
      });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } catch {
      // The page shows the error toast
    } finally {
      setSubmitting(false);
    }
  };

  const activity = ACTIVITY_LEVEL_CONFIGS.find((c) => c.value === activityLevel);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
      <form onSubmit={handleSubmit} noValidate>
        <Card padding="lg">
          <SectionHeader title="Data tubuh & tujuan" description="Dipakai untuk menghitung kebutuhan kalori dan makro harian Anda." />

          <div className="mt-6 space-y-5">
            <Input label="Nama panggilan" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Nama Anda" autoComplete="nickname" />

            <fieldset>
              <legend className="mb-2 text-label font-semibold text-ink-soft">Jenis kelamin biologis</legend>
              <ChipGroup
                label="Jenis kelamin biologis"
                value={sex}
                onChange={setSex}
                columns={2}
                options={[
                  { value: 'male', label: 'Pria' },
                  { value: 'female', label: 'Wanita' },
                ]}
              />
            </fieldset>

            <div className="grid grid-cols-3 gap-3">
              <NumberInput label="Usia" unit="thn" min={15} max={100} value={age} onChange={setAge} error={errors.age} required />
              <NumberInput label="Berat" unit="kg" min={20} max={300} step={0.5} value={weightKg} onChange={setWeightKg} error={errors.weight} required />
              <NumberInput label="Tinggi" unit="cm" min={100} max={250} value={heightCm} onChange={setHeightCm} error={errors.height} required />
            </div>

            <Select
              label="Aktivitas harian"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              options={ACTIVITY_LEVEL_CONFIGS.map((c) => ({ value: c.value, label: c.label }))}
              hint={activity?.description}
            />

            <fieldset>
              <legend className="mb-2 text-label font-semibold text-ink-soft">Tujuan</legend>
              <div role="radiogroup" aria-label="Tujuan" className="grid gap-2 sm:grid-cols-3">
                {GOALS.map((g) => {
                  const active = goal === g.value;
                  return (
                    <button
                      key={g.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setGoal(g.value)}
                      className={cn(
                        'rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:shadow-focus',
                        active ? 'border-primary bg-primary-50 shadow-card' : 'border-line-strong bg-surface hover:border-primary-200',
                      )}
                    >
                      <span className="flex items-center justify-between">
                        <span className={cn('text-sm font-bold', active ? 'text-primary-700' : 'text-ink')}>{g.title}</span>
                        <span
                          className={cn(
                            'flex h-5 w-5 items-center justify-center rounded-full border-2',
                            active ? 'border-primary bg-primary text-white' : 'border-line-strong',
                          )}
                        >
                          {active && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </span>
                      <span className="mt-1 block text-caption text-ink-muted">{GOAL_DESCRIPTIONS[g.value]}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <div className="mt-6 flex flex-col-reverse items-stretch gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className={cn('text-caption', saved ? 'font-semibold text-success' : 'text-ink-muted')} aria-live="polite">
              {saved ? (
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4" /> Tersimpan — target harian diperbarui
                </span>
              ) : (
                'Menyimpan akan memperbarui target mulai hari ini.'
              )}
            </p>
            <Button type="submit" size="lg" isLoading={submitting} disabled={isLoading}>
              Simpan & perbarui target
            </Button>
          </div>
        </Card>
      </form>

      {/* Live preview */}
      <aside className="lg:sticky lg:top-8" aria-label="Pratinjau target">
        <Card padding="lg" className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-20 -top-24 h-60 w-60 rounded-full bg-primary-soft/25 blur-3xl" aria-hidden />
          <div className="relative">
            <p className="text-label font-bold uppercase tracking-wider text-primary-700">Target harian Anda</p>
            {calc ? (
              <>
                <p className="tabular mt-2 text-display font-extrabold text-ink">
                  {formatNumber(Math.round(calc.calorieTargetKcal))}
                  <span className="ml-1 text-body font-semibold text-ink-muted">kcal</span>
                </p>
                <p className="tabular text-caption text-ink-muted">
                  BMR {formatNumber(Math.round(calc.bmrKcal))} · TDEE {formatNumber(Math.round(calc.tdeeKcal))} kcal
                </p>

                <ul className="mt-5 space-y-2">
                  {MACROS.map((m) => {
                    const g = Math.round(m.key === 'protein' ? calc.proteinTargetG : m.key === 'carbs' ? calc.carbsTargetG : calc.fatTargetG);
                    const kcal = g * (m.key === 'fat' ? 9 : 4);
                    return (
                      <li key={m.key} className="flex items-center justify-between rounded-xl bg-surface-muted px-4 py-3">
                        <span className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} aria-hidden />
                          {m.label}
                        </span>
                        <span className="tabular text-right">
                          <span className="font-bold text-ink">{g} g</span>
                          <span className="ml-2 text-caption text-ink-muted">{formatNumber(kcal)} kcal</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {calc.bmi !== undefined && (
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-line px-4 py-3">
                    <span className="text-sm text-ink-soft">
                      IMT (BMI) <span className="text-label text-ink-muted">· standar Asia-Pasifik</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular font-bold text-ink">{calc.bmi}</span>
                      <Badge tone={calc.bmiCategory === 'Obesitas' ? 'danger' : calc.bmiCategory === 'Overweight' ? 'warning' : 'success'}>
                        {calc.bmiCategory}
                      </Badge>
                    </span>
                  </div>
                )}

                {calc.macroNotes && (
                  <p className="mt-4 flex gap-2 rounded-xl bg-primary-50 p-3 text-caption text-ink-soft">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {calc.macroNotes}
                  </p>
                )}
                {calc.warnings.length > 0 && (
                  <ul className="mt-3 space-y-1.5 rounded-xl bg-warning-soft p-3">
                    {calc.warnings.map((w) => (
                      <li key={w} className="flex gap-2 text-caption text-warning">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        {w}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 text-label text-ink-muted">Pratinjau berubah saat Anda mengisi formulir. Simpan untuk menerapkan.</p>
              </>
            ) : (
              <p className="mt-3 text-caption text-ink-muted">Isi usia, berat dan tinggi untuk melihat perhitungan.</p>
            )}
          </div>
        </Card>
      </aside>
    </div>
  );
}
