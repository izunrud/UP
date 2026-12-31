import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Trophy, X } from 'lucide-react';
import type { PeriodType, Workout } from '../types/workout';
import {
  calculateExerciseBreakdown,
  calculateExerciseRecords,
  calculatePeriodStats,
  formatShortDate,
  formatTonnage,
  formatWeight,
  pluralizeWorkouts,
  shiftPeriodDate,
} from '../utils/workoutLogic';

interface ProgressViewProps {
  workouts: Workout[];
  period: PeriodType;
  viewDate: Date;
  onChangePeriod: (period: PeriodType) => void;
  onChangeViewDate: (date: Date) => void;
}

const PERIOD_TABS: { id: PeriodType; label: string }[] = [
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
  { id: 'year', label: 'Год' },
];

export function ProgressView({
  workouts,
  period,
  viewDate,
  onChangePeriod,
  onChangeViewDate,
}: ProgressViewProps) {
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  const [recordsQuery, setRecordsQuery] = useState('');

  const stats = useMemo(
    () => calculatePeriodStats(workouts, period, viewDate),
    [workouts, period, viewDate]
  );

  const selectedBar =
    selectedBarIndex !== null && stats.bars[selectedBarIndex]
      ? stats.bars[selectedBarIndex]
      : null;

  const breakdown = useMemo(() => {
    const start = selectedBar ? selectedBar.filterStart : stats.periodStart;
    const end = selectedBar ? selectedBar.filterEnd : stats.periodEnd;
    return calculateExerciseBreakdown(workouts, start, end);
  }, [workouts, stats.periodStart, stats.periodEnd, selectedBar]);

  const records = useMemo(
    () => calculateExerciseRecords(workouts),
    [workouts]
  );

  const filteredRecords = useMemo(() => {
    const q = recordsQuery.trim().toUpperCase();
    if (!q) return records;
    return records.filter((item) => item.name.includes(q));
  }, [records, recordsQuery]);

  const handleSelectPeriod = (nextPeriod: PeriodType) => {
    setSelectedBarIndex(null);
    onChangePeriod(nextPeriod);
  };

  const handleShift = (offset: number) => {
    setSelectedBarIndex(null);
    onChangeViewDate(shiftPeriodDate(viewDate, period, offset));
  };

  const handleBarClick = (index: number) => {
    setSelectedBarIndex((prev) => (prev === index ? null : index));
  };

  if (workouts.length === 0) {
    return (
      <section aria-label="Статистика тренировок" className="pb-24 lg:pb-10">
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#141414]/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#A1A1AA]">
            Нет данных для расчёта
          </p>
          <p className="mt-1.5 text-xs text-[#71717A]">
            Сохраните хотя бы одну тренировку, чтобы увидеть статистику тоннажа и
            максимумы по упражнениям
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Статистика тренировок" className="pb-24 lg:pb-10">
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-start">
        {/* Chart Panel */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#141414] p-4 sm:p-5 lg:col-span-7">
          <div className="mb-3.5 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-sm font-semibold tracking-wide text-[#A1A1AA]">
                Общий тоннаж
              </h1>
              <p className="mt-0.5 font-mono text-xs font-medium tabular-nums text-[#71717A]">
                {pluralizeWorkouts(stats.workoutCount)}
              </p>
            </div>
            <span className="font-mono text-2xl font-extrabold tracking-tight tabular-nums text-[#10E881]">
              {formatTonnage(stats.total)}
            </span>
          </div>

          {/* Segmented Period Selector */}
          <div
            role="tablist"
            aria-label="Период статистики"
            className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-[#111111] p-1"
          >
            {PERIOD_TABS.map(({ id, label }) => {
              const active = period === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectPeriod(id)}
                  className={`h-9 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] ${
                    active
                      ? 'bg-[#10E881] text-[#07120C]'
                      : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Period Navigation */}
          <div className="mb-3.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleShift(-1)}
              aria-label="Предыдущий период"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.11] bg-[#202020] text-[#A1A1AA] transition-colors hover:border-white/[0.2] hover:bg-[#2A2A2A] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-[#10E881] active:scale-95"
            >
              <ChevronLeft className="h-4.5 w-4.5" strokeWidth={2.2} />
            </button>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F5F5F5]">
              {stats.periodLabel}
            </span>
            <button
              type="button"
              onClick={() => handleShift(1)}
              aria-label="Следующий период"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.11] bg-[#202020] text-[#A1A1AA] transition-colors hover:border-white/[0.2] hover:bg-[#2A2A2A] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-[#10E881] active:scale-95"
            >
              <ChevronRight className="h-4.5 w-4.5" strokeWidth={2.2} />
            </button>
          </div>

          {/* Selected bar info line */}
          <div className="mb-2.5 flex min-h-[24px] items-center justify-between gap-2 text-xs">
            {selectedBar ? (
              <>
                <span className="font-mono font-medium tabular-nums text-[#F5F5F5]">
                  <span className="text-[#A1A1AA]">{selectedBar.tooltipDate}</span>
                  <span className="mx-1.5 text-[#71717A]">·</span>
                  <span className="text-[#A1A1AA]">
                    {pluralizeWorkouts(selectedBar.count)}
                  </span>
                  <span className="mx-1.5 text-[#71717A]">·</span>
                  <span className="text-[#10E881]">
                    {formatTonnage(selectedBar.value)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedBarIndex(null)}
                  aria-label="Сбросить выбор столбца"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#F5F5F5]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Сбросить</span>
                </button>
              </>
            ) : (
              <span className="text-[#71717A]">
                Нажмите на столбец для детализации
              </span>
            )}
          </div>

          {/* Bar Chart */}
          <div className="rounded-xl border border-white/[0.06] bg-[#111111] px-2 pt-4 pb-2.5 sm:px-3">
            <div
              className={`relative flex h-40 items-end ${
                stats.bars.length > 7 ? 'gap-1 sm:gap-2' : 'gap-1.5 sm:gap-2'
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 bottom-0 flex flex-col justify-between"
              >
                <div className="border-t border-dashed border-white/[0.05]" />
                <div className="border-t border-dashed border-white/[0.04]" />
                <div className="border-t border-white/[0.06]" />
              </div>
              {stats.bars.map((bar, idx) => {
                const isSelected = selectedBarIndex === idx;
                const hasOtherSelection =
                  selectedBarIndex !== null && !isSelected;
                const isZero = bar.value === 0;
                return (
                  <button
                    key={`${bar.dateIso}-${idx}`}
                    type="button"
                    onClick={() => handleBarClick(idx)}
                    aria-pressed={isSelected}
                    aria-label={`${bar.tooltipDate}: ${formatTonnage(bar.value)}, ${pluralizeWorkouts(bar.count)}`}
                    className="group relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-t-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881]"
                  >
                    <span
                      className={`block w-full max-w-[30px] rounded-t-md transition-all duration-300 ${
                        isSelected
                          ? 'bg-[#FFFFFF]'
                          : isZero
                            ? 'bg-white/[0.08] group-hover:bg-white/[0.15]'
                            : hasOtherSelection
                              ? 'bg-[#2A2A2A] group-hover:bg-[#363636]'
                              : 'bg-[#10E881] group-hover:bg-[#34F097]'
                      }`}
                      style={{ height: `${bar.heightPercent}%` }}
                    />
                  </button>
                );
              })}
            </div>
            <div
              className={`mt-2.5 flex ${
                stats.bars.length > 7 ? 'gap-1 sm:gap-2' : 'gap-1.5 sm:gap-2'
              }`}
            >
              {stats.bars.map((bar, idx) => {
                const isSelected = selectedBarIndex === idx;
                return (
                  <span
                    key={`lbl-${bar.dateIso}-${idx}`}
                    className={`min-w-0 flex-1 text-center font-mono font-medium tabular-nums ${
                      stats.bars.length > 7
                        ? 'text-[9px] sm:text-[10px]'
                        : 'text-[10px] sm:text-[11px]'
                    } ${isSelected ? 'text-[#F5F5F5]' : 'text-[#71717A]'}`}
                  >
                    {bar.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Exercise Tonnage Breakdown Panel */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#141414] p-4 sm:p-5 lg:col-span-5">
          <div className="mb-3.5 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-wide text-[#A1A1AA]">
              Тоннаж по упражнениям
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#71717A]">
              {selectedBar ? selectedBar.tooltipDate : stats.periodLabel}
            </span>
          </div>

          {breakdown.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.08] px-4 py-7 text-center text-xs text-[#71717A]">
              Нет данных за выбранный период
            </div>
          ) : (
            <div className="space-y-3">
              {breakdown.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-mono text-xs font-bold tracking-wide text-[#F5F5F5] uppercase">
                      {item.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#10E881]">
                      {formatTonnage(item.tonnage)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#71717A]">
                    <span>Макс. вес</span>
                    <span className="text-[#A1A1AA]">
                      <span className="font-semibold text-[#F5F5F5]">
                        {formatWeight(item.maxWeight)} кг
                      </span>
                      <span className="mx-1 text-[#71717A]">×</span>
                      <span>{item.maxWeightReps} повт.</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-[#10E881] transition-all duration-300"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All-Time Exercise Records (Max Weight & Max Reps at Max Weight) */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#141414] p-4 sm:p-5 lg:col-span-12">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy
                className="h-4 w-4 shrink-0 text-[#10E881]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold tracking-wide text-[#A1A1AA]">
                Максимумы по упражнениям
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#71717A]">
              За всё время · {records.length}
            </span>
          </div>

          {records.length > 6 && (
            <div className="relative mb-3">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                aria-hidden="true"
              />
              <label htmlFor="records-search-input" className="sr-only">
                Поиск упражнения
              </label>
              <input
                id="records-search-input"
                type="text"
                value={recordsQuery}
                onChange={(e) => setRecordsQuery(e.target.value)}
                placeholder="Поиск упражнения..."
                autoComplete="off"
                className="h-10 w-full rounded-xl border border-white/[0.11] bg-[#111111] pr-9 pl-10 text-sm text-[#F5F5F5] placeholder:text-[#71717A] focus:border-[#10E881] focus:outline-none"
              />
              {recordsQuery && (
                <button
                  type="button"
                  onClick={() => setRecordsQuery('')}
                  aria-label="Очистить поиск"
                  className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:text-[#F5F5F5]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {filteredRecords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.08] px-4 py-7 text-center text-xs text-[#71717A]">
              {records.length === 0
                ? 'Нет данных о подходах'
                : 'Упражнения по запросу не найдены'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRecords.map((record) => {
                const dateLabel = formatShortDate(record.achievedAt);
                return (
                  <div
                    key={record.name}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#111111] px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-mono text-xs font-bold tracking-wide text-[#F5F5F5] uppercase">
                        {record.name}
                      </div>
                      {dateLabel && (
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#71717A]">
                          {dateLabel}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <div className="text-sm font-extrabold text-[#10E881]">
                        {formatWeight(record.maxWeight)} кг
                      </div>
                      <div className="text-[11px] font-medium text-[#A1A1AA]">
                        × {record.maxWeightReps} повт.
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
