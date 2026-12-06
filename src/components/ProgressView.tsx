import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { PeriodType, Workout } from '../types/workout';
import {
  calculateExerciseBreakdown,
  calculatePeriodStats,
  formatTonnage,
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
        <div className="rounded-2xl border border-dashed border-white/[0.09] bg-[#121417]/40 px-6 py-14 text-center">
          <p className="text-sm font-medium text-[#9BA1AE]">
            Нет данных для расчёта
          </p>
          <p className="mt-1.5 text-xs text-[#68707E]">
            Сохраните хотя бы одну тренировку, чтобы увидеть статистику тоннажа
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Статистика тренировок" className="pb-24 lg:pb-10">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Chart Panel */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#121417] p-4 sm:p-6 lg:col-span-7">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h1 className="text-sm font-semibold tracking-wide text-[#9BA1AE]">
              Общий тоннаж
            </h1>
            <span className="font-mono text-2xl font-extrabold tracking-tight tabular-nums text-[#10E881]">
              {formatTonnage(stats.total)}
            </span>
          </div>

          {/* Segmented Period Selector */}
          <div
            role="tablist"
            aria-label="Период статистики"
            className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-[#090A0C] p-1"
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
                  className={`h-10 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] ${
                    active
                      ? 'bg-[#10E881] text-[#07120C]'
                      : 'text-[#9BA1AE] hover:text-[#F4F5F7]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Period Navigation */}
          <div className="mb-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleShift(-1)}
              aria-label="Предыдущий период"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.07] bg-[#1A1D22] text-[#9BA1AE] transition-colors hover:border-white/[0.15] hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-[#10E881] active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F4F5F7]">
              {stats.periodLabel}
            </span>
            <button
              type="button"
              onClick={() => handleShift(1)}
              aria-label="Следующий период"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.07] bg-[#1A1D22] text-[#9BA1AE] transition-colors hover:border-white/[0.15] hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-[#10E881] active:scale-95"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
            </button>
          </div>

          {/* Selected bar info line */}
          <div className="mb-3 flex min-h-[28px] items-center justify-between gap-2 text-xs">
            {selectedBar ? (
              <>
                <span className="font-mono font-medium tabular-nums text-[#F4F5F7]">
                  <span className="text-[#9BA1AE]">{selectedBar.tooltipDate}</span>
                  <span className="mx-1.5 text-[#68707E]">·</span>
                  <span className="text-[#10E881]">
                    {formatTonnage(selectedBar.value)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedBarIndex(null)}
                  aria-label="Сбросить выбор столбца"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#9BA1AE] transition-colors hover:text-[#F4F5F7]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Сбросить</span>
                </button>
              </>
            ) : (
              <span className="text-[#68707E]">
                Нажмите на столбец для детализации
              </span>
            )}
          </div>

          {/* Bar Chart */}
          <div className="rounded-xl border border-white/[0.05] bg-[#0B0C0F] px-2 pt-5 pb-3 sm:px-3">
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
                    aria-label={`${bar.tooltipDate}: ${formatTonnage(bar.value)}`}
                    className="group relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-t-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881]"
                  >
                    <span
                      className={`block w-full max-w-[30px] rounded-t-md transition-all duration-300 ${
                        isSelected
                          ? 'bg-[#FFFFFF]'
                          : isZero
                            ? 'bg-white/[0.08] group-hover:bg-white/[0.15]'
                            : hasOtherSelection
                              ? 'bg-[#10E881]/35 group-hover:bg-[#10E881]/70'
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
                    } ${isSelected ? 'text-[#F4F5F7]' : 'text-[#68707E]'}`}
                  >
                    {bar.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Exercise Tonnage Breakdown Panel */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#121417] p-4 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-wide text-[#9BA1AE]">
              Тоннаж по упражнениям
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#68707E]">
              {selectedBar ? selectedBar.tooltipDate : stats.periodLabel}
            </span>
          </div>

          {breakdown.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.08] px-4 py-8 text-center text-xs text-[#68707E]">
              Нет данных за выбранный период
            </div>
          ) : (
            <div className="space-y-4">
              {breakdown.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-mono text-xs font-bold tracking-wide text-[#F4F5F7] uppercase">
                      {item.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#10E881]">
                      {formatTonnage(item.tonnage)}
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
      </div>
    </section>
  );
}
