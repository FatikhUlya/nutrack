'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, Check, Image as ImageIcon, RefreshCw, RotateCcw, Sparkles, X, Zap } from 'lucide-react';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { ChipGroup } from '@/components/ui/SegmentedControl';
import { Stepper } from '@/components/ui/Stepper';
import { FoodIllustration } from '@/components/ui/FoodIllustration';
import { MEAL_META, MEAL_ORDER } from '@/lib/meals';
import { cn, formatNumber } from '@/lib/utils';
import type { CreateFoodEntryInput, FoodScanAnalysis, FoodScanItem, MealType } from '@/types';

interface FoodScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  consumptionDate: string;
  defaultMealType: MealType;
  onSaveItems: (items: CreateFoodEntryInput[]) => void;
}

type ScanState = 'camera' | 'analyzing' | 'result';

/** Rough quality hint from macro ratios — shown as guidance, not a verdict. */
function nutritionScore(item: FoodScanItem): { grade: 'A' | 'B' | 'C' | 'D'; tone: BadgeTone; text: string } {
  const proteinRatio = (item.proteinGrams * 4) / Math.max(1, item.caloriesKcal);
  const fatRatio = (item.fatGrams * 9) / Math.max(1, item.caloriesKcal);
  if (proteinRatio >= 0.3 && fatRatio <= 0.3) return { grade: 'A', tone: 'success', text: 'Kaya protein, rendah lemak' };
  if (proteinRatio >= 0.2 || (fatRatio <= 0.35 && item.caloriesKcal <= 500))
    return { grade: 'B', tone: 'success', text: 'Cukup seimbang' };
  if (fatRatio <= 0.5) return { grade: 'C', tone: 'warning', text: 'Nikmati dengan porsi wajar' };
  return { grade: 'D', tone: 'danger', text: 'Tinggi kalori/lemak' };
}

export function FoodScannerModal({
  isOpen,
  onClose,
  consumptionDate,
  defaultMealType,
  onSaveItems,
}: FoodScannerModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const [scanState, setScanState] = useState<ScanState>('camera');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraPermissionDenied, setCameraPermissionDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<FoodScanAnalysis | null>(null);
  const [selectedMealType, setSelectedMealType] = useState<MealType>(defaultMealType);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [portions, setPortions] = useState<number[]>([]);
  const [included, setIncluded] = useState<boolean[]>([]);

  // ── Camera (unchanged behaviour) ──────────────────────────────────────────
  const stopCameraStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const applyTorch = useCallback(async (enabled: boolean) => {
    const track = mediaStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await (track as any).applyConstraints({ advanced: [{ torch: enabled }] });
    } catch {
      // Device does not support torch
    }
  }, []);

  const startCameraStream = useCallback(async () => {
    if (!isOpen) return;
    setCameraPermissionDenied(false);
    try {
      stopCameraStream();
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraPermissionDenied(true);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') setCameraPermissionDenied(true);
      setCameraActive(false);
    }
  }, [isOpen, facingMode, stopCameraStream]);

  useEffect(() => {
    if (isOpen) {
      setScanState('camera');
      setError(null);
      setCapturedImage(null);
      setAnalysisResult(null);
      setSelectedMealType(defaultMealType);
      startCameraStream();
    } else {
      stopCameraStream();
      setFlashEnabled(false);
    }
    return () => stopCameraStream();
  }, [isOpen, startCameraStream, stopCameraStream, defaultMealType]);

  useEffect(() => {
    applyTorch(flashEnabled);
  }, [flashEnabled, applyTorch]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && handleClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const analyzeCapturedImage = async (dataUrl: string) => {
    setScanState('analyzing');
    setError(null);
    try {
      const response = await fetch('/api/scan-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Gagal menganalisis foto makanan.');
      const analysis: FoodScanAnalysis = data.analysis;
      if (!analysis?.items?.length) throw new Error('Tidak ada makanan yang terdeteksi. Coba foto lebih dekat dengan cahaya cukup.');
      setAnalysisResult(analysis);
      setPortions(analysis.items.map(() => 1));
      setIncluded(analysis.items.map(() => true));
      setIsDemoMode(Boolean(data.isDemo));
      setModelUsed(data.modelUsed ?? null);
      setScanState('result');
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat memproses gambar.');
      setScanState('camera');
      startCameraStream();
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && cameraActive) {
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        setCapturedImage(dataUrl);
        stopCameraStream();
        analyzeCapturedImage(dataUrl);
        return;
      }
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Harap pilih file gambar (JPG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCapturedImage(dataUrl);
      stopCameraStream();
      analyzeCapturedImage(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRetake = () => {
    setScanState('camera');
    setCapturedImage(null);
    setAnalysisResult(null);
    setError(null);
    startCameraStream();
  };

  const handleClose = () => {
    stopCameraStream();
    onClose();
  };

  const items = analysisResult?.items ?? [];
  const chosen = items.map((item, i) => ({ item, i, mult: portions[i] ?? 1 })).filter(({ i }) => included[i]);
  const total = chosen.reduce(
    (acc, { item, mult }) => ({
      kcal: acc.kcal + item.caloriesKcal * mult,
      p: acc.p + item.proteinGrams * mult,
      c: acc.c + item.carbsGrams * mult,
      f: acc.f + item.fatGrams * mult,
    }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  );

  const handleConfirmSave = () => {
    if (!chosen.length) return;
    onSaveItems(
      chosen.map(({ item, mult }) => ({
        consumptionDate,
        mealType: selectedMealType,
        foodName: item.name,
        quantity: Math.max(0.1, Number(mult.toFixed(1))),
        servingUnit: item.servingDescription || 'porsi',
        weightGrams: item.estimatedWeightGrams ? Math.round(item.estimatedWeightGrams * mult) : undefined,
        caloriesKcal: Math.round(item.caloriesKcal * mult),
        proteinG: Number((item.proteinGrams * mult).toFixed(1)),
        carbsG: Number((item.carbsGrams * mult).toFixed(1)),
        fatG: Number((item.fatGrams * mult).toFixed(1)),
        notes: item.estimationNotes ?? 'Dianalisis dengan Gemini AI',
        source: 'scanner',
        aiEstimated: true,
        estimationNotes: item.estimationNotes,
      })),
    );
    handleClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 backdrop-blur-[3px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Scan makanan dengan AI"
    >
      <canvas ref={canvasRef} className="hidden" />
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-surface shadow-modal sm:h-[min(860px,92dvh)] sm:max-w-md sm:rounded-3xl">
        {/* ── VIEW 1: CAMERA ─────────────────────────────────────────────── */}
        {scanState === 'camera' && (
          <div className="relative flex flex-1 flex-col overflow-hidden bg-night">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-500', cameraActive ? 'opacity-100' : 'opacity-0')}
            />

            {!cameraActive && (
              <div className="ambient-strong grain absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface text-primary shadow-raised">
                  <Camera className="h-7 w-7" />
                </span>
                {cameraPermissionDenied ? (
                  <>
                    <h3 className="mt-2 text-h3 font-bold text-ink">Kamera tidak bisa diakses</h3>
                    <p className="max-w-xs text-caption text-ink-soft">
                      Izinkan kamera di pengaturan browser, atau pilih foto makanan dari galeri.
                    </p>
                    <Button className="mt-2" leftIcon={<ImageIcon className="h-4 w-4" />} onClick={() => fileInputRef.current?.click()}>
                      Pilih dari galeri
                    </Button>
                  </>
                ) : (
                  <>
                    <h3 className="mt-2 text-h3 font-bold text-ink">Menyiapkan kamera…</h3>
                    <p className="text-caption text-ink-soft">Pastikan izin kamera sudah diberikan.</p>
                  </>
                )}
              </div>
            )}

            {/* Header */}
            <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/55 to-transparent px-5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]">
              <IconButton label="Tutup" onClick={handleClose} className="bg-black/35 text-white backdrop-blur-md hover:bg-black/55 hover:text-white">
                <X className="h-5 w-5" />
              </IconButton>
              <span className="rounded-full bg-black/35 px-3 py-1.5 text-caption font-semibold text-white backdrop-blur-md">
                {MEAL_META[selectedMealType].label}
              </span>
              <IconButton
                label={flashEnabled ? 'Matikan lampu' : 'Nyalakan lampu'}
                onClick={() => setFlashEnabled((f) => !f)}
                aria-pressed={flashEnabled}
                className={cn(
                  'backdrop-blur-md',
                  flashEnabled ? 'bg-white text-primary hover:bg-white' : 'bg-black/35 text-white hover:bg-black/55 hover:text-white',
                )}
              >
                <Zap className="h-5 w-5" fill={flashEnabled ? 'currentColor' : 'none'} />
              </IconButton>
            </div>

            {/* Viewfinder */}
            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4">
                <div className="relative h-64 w-64 sm:h-72 sm:w-72">
                  {['left-0 top-0 border-l-[3px] border-t-[3px] rounded-tl-2xl', 'right-0 top-0 border-r-[3px] border-t-[3px] rounded-tr-2xl', 'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-2xl', 'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-2xl'].map((c) => (
                    <span key={c} className={cn('absolute h-9 w-9 border-primary-soft', c)} />
                  ))}
                </div>
                <p className="rounded-full bg-black/35 px-3 py-1.5 text-caption font-medium text-white backdrop-blur-md">
                  Arahkan ke piring, lalu ketuk tombol foto
                </p>
              </div>
            )}

            {error && (
              <div className="absolute inset-x-4 bottom-36 z-20 flex items-start gap-2 rounded-xl bg-surface p-3 text-caption text-danger shadow-raised" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Controls */}
            <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent px-8 pb-[max(2rem,env(safe-area-inset-bottom))] pt-10">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
                aria-label="Pilih dari galeri"
              >
                <ImageIcon className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={handleCapturePhoto}
                className="flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-white/85 p-1.5 transition active:scale-90"
                aria-label="Ambil foto"
              >
                <span className="h-full w-full rounded-full bg-white" />
              </button>
              <button
                type="button"
                onClick={() => setFacingMode((p) => (p === 'environment' ? 'user' : 'environment'))}
                className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
                aria-label="Ganti kamera"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* ── VIEW 2: ANALYZING ──────────────────────────────────────────── */}
        {scanState === 'analyzing' && (
          <div className="ambient-strong grain flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center" aria-live="polite">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <span className="absolute inset-0 animate-breathe rounded-full bg-primary-soft/30 blur-2xl" />
              {capturedImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={capturedImage} alt="" className="relative h-36 w-36 rounded-full border-4 border-white object-cover shadow-raised" />
              ) : (
                <span className="orb relative h-32 w-32 animate-breathe" />
              )}
              <span className="orb absolute -bottom-1 -right-1 h-12 w-12 animate-spin-slow border-4 border-white" />
            </div>
            <div>
              <h3 className="text-h2 font-bold text-ink">Menganalisis makanan…</h3>
              <p className="mt-1 text-caption text-ink-soft">AI sedang mengenali isi piring dan memperkirakan gizinya.</p>
            </div>
          </div>
        )}

        {/* ── VIEW 3: RESULT ─────────────────────────────────────────────── */}
        {scanState === 'result' && analysisResult && (
          <>
            <header className="flex items-center gap-3 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 sm:pt-5">
              <div className="min-w-0 flex-1">
                <h2 className="text-h2 font-bold text-ink">Hasil scan</h2>
                <p className="flex items-center gap-1 text-caption text-ink-muted">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {items.length} makanan terdeteksi{modelUsed ? ` · ${modelUsed}` : ''}
                </p>
              </div>
              <IconButton label="Tutup" size="sm" onClick={handleClose}>
                <X className="h-5 w-5" />
              </IconButton>
            </header>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-5 sm:px-6">
              {capturedImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={capturedImage} alt="Foto makanan yang dipindai" className="h-40 w-full rounded-2xl object-cover" />
              )}

              {isDemoMode && (
                <div className="flex gap-2 rounded-xl bg-warning-soft p-3 text-caption text-warning">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>Mode demo:</strong> hasil ini contoh, bukan analisis foto Anda. Tambahkan GEMINI_API_KEY di
                    .env.local untuk analisis sungguhan.
                  </span>
                </div>
              )}

              <fieldset>
                <legend className="mb-2 text-label font-semibold text-ink-soft">Catat ke</legend>
                <ChipGroup
                  label="Waktu makan"
                  value={selectedMealType}
                  onChange={setSelectedMealType}
                  columns={4}
                  options={MEAL_ORDER.map((m) => ({ value: m, label: MEAL_META[m].short }))}
                />
              </fieldset>

              <section aria-label="Makanan terdeteksi">
                <p className="mb-2 text-label font-semibold text-ink-soft">Periksa & sesuaikan porsi</p>
                <ul className="space-y-2">
                  {items.map((item, i) => {
                    const on = included[i];
                    const mult = portions[i] ?? 1;
                    const score = nutritionScore(item);
                    return (
                      <li
                        key={`${item.name}-${i}`}
                        className={cn(
                          'rounded-2xl border p-3 transition-colors',
                          on ? 'border-primary-200 bg-surface' : 'border-line bg-surface-muted opacity-70',
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            aria-label={`Sertakan ${item.name}`}
                            onClick={() => setIncluded((p) => p.map((v, j) => (j === i ? !v : v)))}
                            className={cn(
                              'mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                              on ? 'border-primary bg-primary text-white' : 'border-line-strong bg-surface',
                            )}
                          >
                            {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </button>
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-muted">
                            <FoodIllustration name={item.name} size={34} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-ink">{item.name}</p>
                            <p className="text-caption text-ink-muted">{item.servingDescription || 'Perkiraan porsi'}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <Badge tone={score.tone}>
                                {score.grade} · {score.text}
                              </Badge>
                              {item.confidence === 'low' && <Badge tone="warning">Kurang yakin</Badge>}
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 pl-9">
                          <p className="tabular text-caption text-ink-soft">
                            <span className="text-sm font-bold text-ink">{formatNumber(Math.round(item.caloriesKcal * mult))} kcal</span>
                            {' · '}P {Math.round(item.proteinGrams * mult)}g · K {Math.round(item.carbsGrams * mult)}g · L{' '}
                            {Math.round(item.fatGrams * mult)}g
                          </p>
                          <Stepper
                            size="sm"
                            label={`porsi ${item.name}`}
                            value={mult}
                            step={0.5}
                            min={0.5}
                            max={10}
                            format={(v) => `${v}×`}
                            onChange={(v) => setPortions((p) => p.map((x, j) => (j === i ? v : x)))}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {analysisResult.overallNotes?.length > 0 && (
                <div className="rounded-xl bg-surface-muted p-3 text-caption text-ink-soft">
                  {analysisResult.overallNotes.join(' ')}
                </div>
              )}
              <p className="text-label text-ink-muted">Nilai gizi adalah perkiraan AI dari foto. Ubah porsi bila perlu.</p>
            </div>

            <footer className="border-t border-line bg-surface px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
              <p className="tabular mb-3 text-center text-caption text-ink-muted">
                Total <span className="font-bold text-ink">{formatNumber(Math.round(total.kcal))} kcal</span> · P {Math.round(total.p)}g · K{' '}
                {Math.round(total.c)}g · L {Math.round(total.f)}g
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="lg" onClick={handleRetake} leftIcon={<RotateCcw className="h-4 w-4" />}>
                  Foto ulang
                </Button>
                <Button size="lg" className="flex-1" onClick={handleConfirmSave} disabled={!chosen.length}>
                  Simpan {chosen.length} item
                </Button>
              </div>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
