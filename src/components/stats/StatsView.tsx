'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CalendarCheck, ChevronLeft, ChevronRight, Flame, Scale, Target, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, SectionHeader } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/Progress';
import { useLogFlow } from '@/components/log/LogFlowProvider';
import { useAuth } from '@/hooks/useAuth';
import {
  getDailyNutritionForRange,
  getDailyNutritionForRangeFromSupabase,
  getWeightLog,
  getWeightLogFromSupabase,
} from '@/lib/database/storage';
import { on, onDiaryChange, WEIGHT_CHANGED } from '@/lib/events';
import { MACROS, resolveTargets } from '@/lib/meals';
import { cn, formatNumber, formatShortDate, today, toDateString } from '@/lib/utils';
import type { NutritionTarget, WeightEntry } from '@/types';
import { palette } from '@/lib/theme';

type Scope = 'harian' | 'mingguan' | 'bulanan' | 'tahunan';
export type StatsTab = 'nutrisi' | 'berat';

interface DailySummary {
  date: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  entryCount: number;
  hasData?: boolean;
}

interface ChartRow {
  date: string;
  rawDate: string;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
  monthIndex?: number;
  year?: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const C = {
  grid: palette.line,
  axis: palette.inkMuted,
  empty: palette.track,
  under: palette.primarySoft,
  onTarget: palette.successBright,
  over: palette.dangerBright,
  target: palette.ink,
};

const tooltipStyle = {
  backgroundColor: palette.white,
  border: `1px solid ${palette.line}`,
  borderRadius: 14,
  boxShadow: '0 16px 40px -16px rgba(76,46,170,0.3)',
  fontSize: 12,
  color: palette.ink,
  fontFamily: 'var(--font-manrope)',
};

function status(kcal: number, target: number) {
  if (kcal === 0) return { color: C.empty, label: 'Tidak ada data', tone: 'neutral' as const };
  if (kcal > target * 1.1) return { color: C.over, label: 'Melebihi', tone: 'danger' as const };
  if (kcal >= target * 0.9) return { color: C.onTarget, label: 'Sesuai target', tone: 'success' as const };
  return { color: C.under, label: 'Di bawah', tone: 'primary' as const };
}

export function StatsView({ activeTarget, initialTab = 'nutrisi' }: { activeTarget: NutritionTarget | null; initialTab?: StatsTab }) {
  const router = useRouter();
  const { user } = useAuth();
  const { openWeight, openLog } = useLogFlow();
  const [tab, setTab] = useState<StatsTab>(initialTab);
  const [scope, setScope] = useState<Scope>('mingguan');
  const [offset, setOffset] = useState(0);
  const [days, setDays] = useState<DailySummary[]>([]);
  const [weightLog, setWeightLog] = useState<WeightEntry[]>([]);

  useEffect(() => setTab(initialTab), [initialTab]);

  const t = resolveTargets(activeTarget);

  // ── Period range (unchanged logic) ─────────────────────────────────────────
  const { start, end, periodLabel } = useMemo(() => {
    const now = new Date();
    if (scope === 'harian') {
      const d = new Date(now);
      d.setDate(d.getDate() + offset);
      return {
        start: toDateString(d),
        end: toDateString(d),
        periodLabel: offset === 0 ? 'Hari ini' : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }),
      };
    }
    if (scope === 'mingguan') {
      const mon = new Date(now);
      mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7) + offset * 7);
      const sun = new Date(mon);
      sun.setDate(sun.getDate() + 6);
      const fmt = (d: Date) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      return { start: toDateString(mon), end: toDateString(sun), periodLabel: `${offset === 0 ? 'Minggu ini · ' : ''}${fmt(mon)} – ${fmt(sun)}` };
    }
    if (scope === 'bulanan') {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      return { start: toDateString(d), end: toDateString(last), periodLabel: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) };
    }
    const year = now.getFullYear() + offset;
    return { start: `${year}-01-01`, end: `${year}-12-31`, periodLabel: `Tahun ${year}` };
  }, [scope, offset]);

  // ── Data ───────────────────────────────────────────────────────────────────
  const loadNutrition = useCallback(() => {
    setDays(getDailyNutritionForRange(start, end));
    if (user?.id) {
      getDailyNutritionForRangeFromSupabase(user.id, start, end).then((cloud) => cloud && setDays(cloud));
    }
  }, [user?.id, start, end]);

  useEffect(() => {
    loadNutrition();
    return onDiaryChange(() => setDays(getDailyNutritionForRange(start, end)));
  }, [loadNutrition, start, end]);

  useEffect(() => {
    const load = () => setWeightLog(getWeightLog());
    load();
    if (user?.id) getWeightLogFromSupabase(user.id).then((d) => d.length > 0 && setWeightLog(d));
    return on(WEIGHT_CHANGED, load);
  }, [user?.id]);

  // ── Aggregates ─────────────────────────────────────────────────────────────
  const tracked = days.filter((d) => d.entryCount > 0);
  const avg = (k: 'caloriesKcal' | 'proteinG' | 'carbsG' | 'fatG') =>
    tracked.length ? Math.round(tracked.reduce((s, d) => s + d[k], 0) / tracked.length) : 0;
  const daysOnTarget = tracked.filter((d) => d.caloriesKcal >= t.calories * 0.9 && d.caloriesKcal <= t.calories * 1.1).length;
  const adherence = tracked.length ? Math.round((daysOnTarget / tracked.length) * 100) : 0;
  const day = days[days.length - 1] ?? { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0, entryCount: 0, date: start };

  const rows = useMemo<ChartRow[]>(() => {
    if (scope === 'tahunan') {
      const year = parseInt(start.slice(0, 4), 10);
      return MONTHS.map((m, idx) => {
        const key = `${year}-${String(idx + 1).padStart(2, '0')}`;
        const tr = days.filter((d) => d.date.startsWith(key) && d.entryCount > 0);
        const a = (k: 'caloriesKcal' | 'proteinG' | 'carbsG' | 'fatG') => (tr.length ? Math.round(tr.reduce((s, d) => s + d[k], 0) / tr.length) : 0);
        return { date: m, rawDate: `${key}-01`, monthIndex: idx, year, kalori: a('caloriesKcal'), protein: a('proteinG'), karbo: a('carbsG'), lemak: a('fatG') };
      });
    }
    return days.map((d) => ({
      date: formatShortDate(d.date),
      rawDate: d.date,
      kalori: Math.round(d.caloriesKcal),
      protein: Math.round(d.proteinG),
      karbo: Math.round(d.carbsG),
      lemak: Math.round(d.fatG),
    }));
  }, [days, scope, start]);

  /** Days without entries are gaps in the macro chart, not zeros. */
  const macroRows = useMemo(
    () => rows.map((r) => (r.kalori > 0 ? r : { ...r, protein: null, karbo: null, lemak: null })),
    [rows],
  );

  /** Drill down one level inside Progres (year → month → day). */
  const drill = (row: ChartRow) => {
    const now = new Date();
    if (scope === 'tahunan' && row.monthIndex !== undefined) {
      setScope('bulanan');
      setOffset(((row.year ?? now.getFullYear()) - now.getFullYear()) * 12 + row.monthIndex - now.getMonth());
    } else if (scope === 'bulanan' || scope === 'mingguan') {
      const diff = Math.round((new Date(`${row.rawDate}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86_400_000);
      setScope('harian');
      setOffset(diff);
    }
  };

  const weightInRange = weightLog.filter((w) => w.date >= start && w.date <= end);
  const weightRows = weightInRange.map((w) => ({ date: formatShortDate(w.date), berat: w.weightKg }));

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl<StatsTab>
          label="Jenis data"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'nutrisi', label: 'Nutrisi', icon: <Flame className="h-4 w-4" /> },
            { value: 'berat', label: 'Berat badan', icon: <Scale className="h-4 w-4" /> },
          ]}
        />
        <SegmentedControl<Scope>
          label="Rentang waktu"
          size="sm"
          value={scope}
          onChange={(s) => {
            setScope(s);
            setOffset(0);
          }}
          options={[
            { value: 'harian', label: 'Hari' },
            { value: 'mingguan', label: 'Minggu' },
            { value: 'bulanan', label: 'Bulan' },
            { value: 'tahunan', label: 'Tahun' },
          ]}
          className="self-start sm:self-auto"
        />
      </div>

      <div className="flex items-center justify-between rounded-full bg-surface p-1.5 shadow-card">
        <IconButton label="Periode sebelumnya" onClick={() => setOffset((o) => o - 1)}>
          <ChevronLeft className="h-5 w-5" />
        </IconButton>
        <p className="text-sm font-bold capitalize text-ink" aria-live="polite">
          {periodLabel}
        </p>
        <IconButton label="Periode berikutnya" onClick={() => setOffset((o) => Math.min(o + 1, 0))} disabled={offset >= 0}>
          <ChevronRight className="h-5 w-5" />
        </IconButton>
      </div>

      {tab === 'berat' ? (
        /* ───────────────────────── WEIGHT ───────────────────────── */
        weightLog.length === 0 ? (
          <EmptyState
            icon={<Scale />}
            title="Belum ada catatan berat"
            description="Catat berat secara rutin (mis. tiap pagi) untuk melihat tren yang berarti."
            action={<Button onClick={() => openWeight()}>Catat berat sekarang</Button>}
          />
        ) : (
          <>
            {(() => {
              const latest = weightLog[weightLog.length - 1];
              const change = weightInRange.length >= 2 ? weightInRange[weightInRange.length - 1].weightKg - weightInRange[0].weightKg : null;
              return (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                  <Kpi label="Terkini" value={`${latest.weightKg.toFixed(1)} kg`} hint={formatShortDate(latest.date)} />
                  <Kpi
                    label="Perubahan periode ini"
                    value={change === null ? '—' : `${change > 0 ? '+' : ''}${change.toFixed(1)} kg`}
                    hint={change === null ? 'Butuh ≥2 catatan' : change < 0 ? 'Turun' : change > 0 ? 'Naik' : 'Stabil'}
                    icon={change !== null && change !== 0 ? change < 0 ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" /> : undefined}
                  />
                  <Kpi label="Total catatan" value={String(weightLog.length)} hint="sejak awal" className="col-span-2 sm:col-span-1" />
                </div>
              );
            })()}

            <Card padding="lg">
              <SectionHeader
                title="Tren berat badan"
                description={periodLabel}
                action={
                  <Button variant="secondary" size="sm" onClick={() => openWeight()}>
                    Catat berat
                  </Button>
                }
              />
              {weightRows.length < 2 ? (
                <p className="mt-6 rounded-xl bg-surface-muted p-6 text-center text-caption text-ink-muted">
                  Butuh minimal 2 catatan di periode ini untuk menampilkan grafik. Coba rentang yang lebih panjang.
                </p>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightRows} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
                      <XAxis dataKey="date" stroke={C.axis} fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke={C.axis} fontSize={11} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} tickFormatter={(v) => `${v}`} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} kg`, 'Berat']} />
                      <Line type="monotone" dataKey="berat" stroke={palette.blue} strokeWidth={3} dot={{ r: 4, fill: palette.blue, strokeWidth: 0 }} activeDot={{ r: 6, fill: palette.primary }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card padding="none">
              <SectionHeader title="Riwayat" className="px-5 pt-5 sm:px-6" />
              <ul className="divide-y divide-line px-5 pb-3 sm:px-6">
                {[...weightLog].reverse().slice(0, 20).map((w, i, arr) => {
                  const prev = arr[i + 1];
                  const delta = prev ? w.weightKg - prev.weightKg : null;
                  return (
                    <li key={w.id} className="flex items-center justify-between py-3 text-sm">
                      <span className="text-ink-soft">
                        {new Date(`${w.date}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <span className="flex items-center gap-3">
                        {delta !== null && delta !== 0 && (
                          <span className={cn('tabular text-caption font-semibold', delta < 0 ? 'text-success' : 'text-warning')}>
                            {delta > 0 ? '+' : ''}
                            {delta.toFixed(1)}
                          </span>
                        )}
                        <span className="tabular font-bold text-ink">{w.weightKg.toFixed(1)} kg</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </>
        )
      ) : scope === 'harian' ? (
        /* ───────────────────────── ONE DAY ───────────────────────── */
        <>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {[
              { label: 'Kalori', value: day.caloriesKcal, target: t.calories, unit: 'kcal', color: palette.primary },
              ...MACROS.map((m) => ({
                label: m.label,
                value: m.key === 'protein' ? day.proteinG : m.key === 'carbs' ? day.carbsG : day.fatG,
                target: t[m.key],
                unit: 'g',
                color: m.color,
              })),
            ].map((x) => {
              const pct = Math.round((x.value / Math.max(1, x.target)) * 100);
              return (
                <Card key={x.label}>
                  <p className="text-caption font-semibold text-ink-muted">{x.label}</p>
                  <p className="tabular mt-1 text-h2 font-extrabold text-ink">
                    {formatNumber(Math.round(x.value))}
                    <span className="ml-1 text-caption font-semibold text-ink-muted">
                      / {formatNumber(x.target)} {x.unit}
                    </span>
                  </p>
                  <ProgressBar value={pct} color={x.color} height="md" className="mt-3" />
                  <p className="tabular mt-2 text-label font-semibold text-ink-muted">{pct}% dari target</p>
                </Card>
              );
            })}
          </div>
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {day.entryCount > 0 ? `${day.entryCount} item tercatat di hari ini.` : 'Belum ada catatan di hari ini.'}
            </p>
            <div className="flex gap-2">
              {day.entryCount === 0 && (
                <Button variant="secondary" onClick={() => openLog({ date: day.date })}>
                  Catat untuk hari ini
                </Button>
              )}
              <Button variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />} onClick={() => router.push(`/?date=${day.date}`)}>
                Buka di Beranda
              </Button>
            </div>
          </Card>
        </>
      ) : (
        /* ───────────────────────── PERIOD ───────────────────────── */
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi label="Rata-rata kalori" value={formatNumber(avg('caloriesKcal'))} unit="kcal/hari" hint={`Target ${formatNumber(t.calories)}`} icon={<Flame className="h-4 w-4" />} />
            <Kpi label="Hari sesuai target" value={`${adherence}%`} hint={`${daysOnTarget} dari ${tracked.length} hari tercatat`} icon={<Target className="h-4 w-4" />} />
            <Kpi label="Rata-rata protein" value={String(avg('proteinG'))} unit="g/hari" hint={`Target ${t.protein} g`} />
            <Kpi
              label="Hari tercatat"
              value={String(tracked.length)}
              unit={`/ ${days.length}`}
              hint="Konsistensi pencatatan"
              icon={<CalendarCheck className="h-4 w-4" />}
            />
          </div>

          {tracked.length === 0 ? (
            <EmptyState
              icon={<Flame />}
              title="Belum ada catatan di periode ini"
              description="Grafik akan muncul setelah Anda mencatat makanan."
              action={<Button onClick={() => openLog()}>Catat makanan</Button>}
            />
          ) : (
            <>
              <Card padding="lg">
                <SectionHeader
                  title="Kalori vs target"
                  description={scope === 'tahunan' ? 'Rata-rata harian per bulan · ketuk batang untuk detail bulan' : 'Ketuk batang untuk melihat detail hari'}
                />
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={rows}
                      margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                      onClick={(d: any) => d?.activePayload?.[0] && drill(d.activePayload[0].payload)}
                      style={{ cursor: 'pointer' }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
                      <XAxis dataKey="date" stroke={C.axis} fontSize={11} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis stroke={C.axis} fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{ fill: 'rgba(160,133,255,0.12)' }} contentStyle={tooltipStyle} formatter={(v: number) => [`${formatNumber(v)} kcal`, 'Kalori']} />
                      <ReferenceLine y={t.calories} stroke={C.target} strokeDasharray="5 5" strokeWidth={1.5} label={{ value: 'Target', fill: C.axis, fontSize: 10, position: 'insideTopRight' }} />
                      <Bar dataKey="kalori" radius={[8, 8, 8, 8]} maxBarSize={40}>
                        {rows.map((r, i) => (
                          <Cell key={i} fill={status(r.kalori, t.calories).color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-label text-ink-muted">
                  {[
                    [C.onTarget, 'Sesuai target (±10%)'],
                    [C.under, 'Di bawah'],
                    [C.over, 'Melebihi'],
                    [C.empty, 'Tidak ada data'],
                  ].map(([c, l]) => (
                    <li key={l} className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: c }} aria-hidden />
                      {l}
                    </li>
                  ))}
                </ul>
              </Card>

              <Card padding="lg">
                <SectionHeader title="Komposisi makro" description="Gram per hari" />
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={macroRows} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
                      <XAxis dataKey="date" stroke={C.axis} fontSize={11} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis stroke={C.axis} fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area type="monotone" dataKey="protein" name="Protein (g)" stackId="1" stroke={MACROS[0].color} fill={MACROS[0].color} fillOpacity={0.35} />
                      <Area type="monotone" dataKey="karbo" name="Karbo (g)" stackId="1" stroke={MACROS[1].color} fill={MACROS[1].color} fillOpacity={0.3} />
                      <Area type="monotone" dataKey="lemak" name="Lemak (g)" stackId="1" stroke={MACROS[2].color} fill={MACROS[2].color} fillOpacity={0.3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-3 flex gap-4 text-label text-ink-muted">
                  {MACROS.map((m) => (
                    <li key={m.key} className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: m.color }} aria-hidden />
                      {m.label}
                    </li>
                  ))}
                </ul>
              </Card>

              <Card padding="none">
                <SectionHeader title="Rincian" description="Ketuk baris untuk detail" className="px-5 pt-5 sm:px-6" />
                <div className="mt-2 overflow-x-auto px-2 pb-2 sm:px-3">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                      <tr className="text-label font-semibold text-ink-muted">
                        <th className="px-3 py-2">{scope === 'tahunan' ? 'Bulan' : 'Tanggal'}</th>
                        <th className="px-3 py-2 text-right">Kalori</th>
                        <th className="px-3 py-2 text-right">Protein</th>
                        <th className="px-3 py-2 text-right">Karbo</th>
                        <th className="px-3 py-2 text-right">Lemak</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="tabular">
                      {rows.map((r) => {
                        const s = status(r.kalori, t.calories);
                        const empty = r.kalori === 0;
                        return (
                          <tr
                            key={r.rawDate}
                            onClick={() => drill(r)}
                            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && drill(r)}
                            tabIndex={0}
                            className="cursor-pointer border-t border-line transition-colors hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none"
                          >
                            <td className="px-3 py-3 font-semibold text-ink">{r.date}</td>
                            <td className="px-3 py-3 text-right font-bold text-ink">{empty ? '—' : formatNumber(r.kalori)}</td>
                            <td className="px-3 py-3 text-right text-ink-soft">{empty ? '—' : `${r.protein}g`}</td>
                            <td className="px-3 py-3 text-right text-ink-soft">{empty ? '—' : `${r.karbo}g`}</td>
                            <td className="px-3 py-3 text-right text-ink-soft">{empty ? '—' : `${r.lemak}g`}</td>
                            <td className="px-3 py-3">
                              <Badge tone={s.tone}>{s.label}</Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, unit, hint, icon, className }: { label: string; value: string; unit?: string; hint?: string; icon?: React.ReactNode; className?: string }) {
  return (
    <Card padding="sm" className={cn('sm:p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-caption font-semibold text-ink-muted">{label}</p>
        {icon && <span className="text-primary">{icon}</span>}
      </div>
      <p className="tabular mt-1 text-h2 font-extrabold text-ink">
        {value}
        {unit && <span className="ml-1 text-caption font-semibold text-ink-muted">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-label text-ink-muted">{hint}</p>}
    </Card>
  );
}
