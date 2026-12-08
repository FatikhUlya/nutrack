'use client';

import { useEffect, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Stepper } from '@/components/ui/Stepper';
import { formatDisplayDate, today } from '@/lib/utils';

interface WeightSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
  date: string;
  initialWeight: number | null;
  onSave: (weightKg: number) => void;
}

export function WeightSheet({ isOpen, onClose, onBack, date, initialWeight, onSave }: WeightSheetProps) {
  const [weight, setWeight] = useState<number>(initialWeight ?? 70);
  const [text, setText] = useState(String(initialWeight ?? 70));

  useEffect(() => {
    if (!isOpen) return;
    const w = initialWeight ?? 70;
    setWeight(w);
    setText(w.toFixed(1));
  }, [isOpen, initialWeight]);

  const setBoth = (w: number) => {
    setWeight(w);
    setText(w.toFixed(1));
  };

  const valid = weight >= 20 && weight <= 300;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      onBack={onBack}
      title="Catat berat badan"
      description={date === today() ? 'Hari ini' : formatDisplayDate(date)}
      size="sm"
      footer={
        <Button fullWidth size="lg" disabled={!valid} onClick={() => onSave(Math.round(weight * 10) / 10)}>
          Simpan berat
        </Button>
      }
    >
      <div className="flex flex-col items-center gap-5 py-2">
        <label className="flex items-baseline gap-1">
          <span className="sr-only">Berat badan dalam kilogram</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min={20}
            max={300}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              const n = parseFloat(e.target.value);
              if (!Number.isNaN(n)) setWeight(n);
            }}
            onBlur={() => setText(weight.toFixed(1))}
            className="tabular w-40 rounded-2xl bg-surface-muted py-3 text-center text-display font-extrabold text-ink outline-none focus:shadow-focus"
          />
          <span className="text-h3 font-bold text-ink-muted">kg</span>
        </label>
        <Stepper label="berat" value={weight} step={0.1} min={20} max={300} format={(v) => v.toFixed(1)} onChange={setBoth} />
        {!valid && <p className="text-caption text-danger">Masukkan berat antara 20–300 kg.</p>}
        <p className="text-center text-caption text-ink-muted">
          Satu catatan per hari. Berat profil Anda ikut diperbarui.
        </p>
      </div>
    </Dialog>
  );
}
