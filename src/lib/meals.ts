import { Cookie, Moon, Sun, Sunrise, type LucideIcon } from 'lucide-react';
import type { MealType, NutritionTarget } from '@/types';
import { palette } from '@/lib/theme';

export const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const MEAL_META: Record<MealType, { label: string; short: string; icon: LucideIcon; share: number }> = {
  breakfast: { label: 'Sarapan', short: 'Sarapan', icon: Sunrise, share: 0.25 },
  lunch: { label: 'Makan Siang', short: 'Siang', icon: Sun, share: 0.35 },
  dinner: { label: 'Makan Malam', short: 'Malam', icon: Moon, share: 0.3 },
  snack: { label: 'Camilan', short: 'Camilan', icon: Cookie, share: 0.1 },
};

/** Fallback targets used only when the user hasn't completed their profile yet. */
export const DEFAULT_TARGETS = { calories: 2000, protein: 140, carbs: 220, fat: 65 };

export function resolveTargets(target: NutritionTarget | null) {
  return {
    calories: target?.calorieTargetKcal ?? DEFAULT_TARGETS.calories,
    protein: target?.proteinTargetG ?? DEFAULT_TARGETS.protein,
    carbs: target?.carbsTargetG ?? DEFAULT_TARGETS.carbs,
    fat: target?.fatTargetG ?? DEFAULT_TARGETS.fat,
    isPersonal: Boolean(target),
  };
}

/** Calorie budget for one meal, from the daily target. */
export function mealBudget(mealType: MealType, dailyCalories: number): number {
  return Math.round(dailyCalories * MEAL_META[mealType].share);
}

/** The meal a person is most likely logging right now (pre-selects the meal type). */
export function suggestMealType(now: Date = new Date()): MealType {
  const h = now.getHours() + now.getMinutes() / 60;
  if (h >= 4 && h < 10.5) return 'breakfast';
  if (h >= 10.5 && h < 15) return 'lunch';
  if (h >= 15 && h < 17.5) return 'snack';
  if (h >= 17.5 && h < 22) return 'dinner';
  return 'snack';
}

export const MACROS = [
  { key: 'protein', label: 'Protein', color: palette.protein },
  { key: 'carbs', label: 'Karbo', color: palette.carbs },
  { key: 'fat', label: 'Lemak', color: palette.fat },
] as const;

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}
