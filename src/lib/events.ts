import type { FoodEntry } from '@/types';

/**
 * Lightweight in-app change notifications.
 * Writes go through storage (local-first, then Supabase in the background); these
 * events let every mounted view update immediately without re-fetching.
 */
export type DiaryChange =
  | { type: 'added'; entries: FoodEntry[] }
  | { type: 'updated'; entry: FoodEntry }
  | { type: 'deleted'; id: string };

const DIARY = 'nutrack:diary_changed';
export const SAVED_FOODS_CHANGED = 'nutrack:saved_foods_changed';
export const WEIGHT_CHANGED = 'nutrack:weight_changed';

export function emitDiaryChange(change: DiaryChange) {
  window.dispatchEvent(new CustomEvent<DiaryChange>(DIARY, { detail: change }));
}

export function onDiaryChange(handler: (change: DiaryChange) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<DiaryChange>).detail);
  window.addEventListener(DIARY, listener);
  return () => window.removeEventListener(DIARY, listener);
}

export function emit(name: typeof SAVED_FOODS_CHANGED | typeof WEIGHT_CHANGED) {
  window.dispatchEvent(new Event(name));
}

export function on(name: typeof SAVED_FOODS_CHANGED | typeof WEIGHT_CHANGED, handler: () => void) {
  window.addEventListener(name, handler);
  return () => window.removeEventListener(name, handler);
}
