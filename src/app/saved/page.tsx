'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { SavedFoodsManager } from '@/components/saved/SavedFoodsManager';
import { Button } from '@/components/ui/Button';
import { useLogFlow } from '@/components/log/LogFlowProvider';
import { today } from '@/lib/utils';
import type { MealType, SavedFood } from '@/types';

export default function SavedFoodsPage() {
  const { addEntries } = useLogFlow();
  const [createSignal, setCreateSignal] = useState(0);

  const handleLog = (food: SavedFood, mealType: MealType, m: number) => {
    addEntries([
      {
        consumptionDate: today(),
        mealType,
        foodName: food.foodName,
        quantity: Math.round(food.defaultQuantity * m * 100) / 100,
        servingUnit: food.servingUnit,
        caloriesKcal: Math.round(food.caloriesKcal * m),
        proteinG: Math.round(food.proteinG * m * 10) / 10,
        carbsG: Math.round(food.carbsG * m * 10) / 10,
        fatG: Math.round(food.fatG * m * 10) / 10,
        source: 'saved',
        aiEstimated: false,
        notes: food.notes,
      },
    ]);
  };

  return (
    <>
      <PageHeader
        title="Makanan Saya"
        description="Menu yang sering Anda makan — catat dengan satu ketukan."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateSignal((n) => n + 1)}>
            <span className="hidden sm:inline">Tambah makanan</span>
            <span className="sm:hidden">Tambah</span>
          </Button>
        }
      />
      <SavedFoodsManager onLogFood={handleLog} createSignal={createSignal} />
    </>
  );
}
