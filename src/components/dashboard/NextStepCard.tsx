'use client';

import Link from 'next/link';
import { ArrowRight, Camera, PartyPopper, Search, Sparkles, UserRound } from 'lucide-react';
import { Button, buttonSizes, buttonVariants } from '@/components/ui/Button';
import { MEAL_META, suggestMealType } from '@/lib/meals';
import { cn, formatNumber } from '@/lib/utils';
import type { MealType } from '@/types';

interface NextStepCardProps {
  hasProfile: boolean;
  isToday: boolean;
  loggedMeals: Set<MealType>;
  caloriesLeft: number;
  calorieTarget: number;
  onScan: (meal: MealType) => void;
  onSearch: (meal: MealType) => void;
  onLog: () => void;
  onBackToToday: () => void;
}

/** Answers "what should I do next?" with exactly one recommendation. */
export function NextStepCard(props: NextStepCardProps) {
  const { hasProfile, isToday, loggedMeals, caloriesLeft, calorieTarget, onScan, onSearch, onLog, onBackToToday } = props;

  let icon = <Sparkles className="h-5 w-5" />;
  let title: string;
  let text: string;
  let actions: React.ReactNode;

  if (!hasProfile) {
    icon = <UserRound className="h-5 w-5" />;
    title = 'Atur target pribadi Anda';
    text = 'Isi usia, tinggi, berat dan tujuan — kami hitung kebutuhan kalori dan makro yang pas untuk Anda.';
    actions = (
      <Link href="/profile" className={cn('inline-flex items-center justify-center gap-2 rounded-full font-semibold', buttonVariants.primary, buttonSizes.md)}>
        Lengkapi profil <ArrowRight className="h-4 w-4" />
      </Link>
    );
  } else if (!isToday) {
    title = 'Ada makanan yang terlewat?';
    text = 'Anda sedang melihat hari lain. Catatan baru akan masuk ke tanggal ini.';
    actions = (
      <>
        <Button onClick={onLog}>Catat untuk tanggal ini</Button>
        <Button variant="ghost" onClick={onBackToToday}>
          Kembali ke hari ini
        </Button>
      </>
    );
  } else {
    const meal = suggestMealType();
    const pctLeft = caloriesLeft / Math.max(1, calorieTarget);
    if (!loggedMeals.has(meal)) {
      title = `Waktunya ${MEAL_META[meal].label.toLowerCase()}`;
      text =
        caloriesLeft > 0
          ? `Masih ada ${formatNumber(caloriesLeft)} kcal untuk hari ini. Foto piring Anda — AI yang menghitung.`
          : 'Catat tetap penting walau target sudah tercapai — agar polanya terlihat.';
      actions = (
        <>
          <Button leftIcon={<Camera className="h-4 w-4" />} onClick={() => onScan(meal)}>
            Scan foto
          </Button>
          <Button variant="secondary" leftIcon={<Search className="h-4 w-4" />} onClick={() => onSearch(meal)}>
            Cari
          </Button>
        </>
      );
    } else if (caloriesLeft < 0) {
      title = 'Sedikit di atas target';
      text = `Lebih ${formatNumber(-caloriesLeft)} kcal hari ini. Tidak masalah — pilih yang ringan dan kaya protein untuk sisa hari.`;
      actions = null;
    } else if (pctLeft <= 0.1) {
      icon = <PartyPopper className="h-5 w-5" />;
      title = 'Target hari ini tercapai';
      text = 'Asupan Anda sudah pas di kisaran target. Konsistensi seperti ini yang membentuk kebiasaan.';
      actions = null;
    } else {
      title = `Sisa ${formatNumber(caloriesLeft)} kcal`;
      text = 'Catatan untuk waktu makan ini sudah ada. Tambahkan lagi kapan saja Anda makan.';
      actions = (
        <Button variant="secondary" onClick={onLog}>
          Catat lagi
        </Button>
      );
    }
  }

  return (
    <section
      aria-label="Langkah berikutnya"
      className="grain relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-100 via-primary-50 to-blue-soft p-5 shadow-card"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-primary shadow-card">{icon}</span>
        <div className="min-w-0">
          <p className="text-label font-bold uppercase tracking-wider text-primary-700">Langkah berikutnya</p>
          <h2 className="mt-0.5 text-h3 font-bold text-ink">{title}</h2>
          <p className="mt-1 text-caption text-ink-soft">{text}</p>
        </div>
      </div>
      {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}
