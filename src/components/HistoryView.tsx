import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  SquarePen,
  Trash2,
} from 'lucide-react';
import type { Workout } from '../types/workout';
import {
  formatMonthLabel,
  formatTonnage,
  formatWeight,
  groupSetsByExercise,
  groupWorkoutsByMonthWeeks,
  pluralizeWorkouts,
} from '../utils/workoutLogic';

interface HistoryViewProps {
  workouts: Workout[];
  viewDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onEditWorkout: (workoutId: number) => void;
  onCreateTemplateFromWorkout: (workout: Workout) => void;
  onDeleteWorkout: (workoutId: number) => void;
  onClearAllHistory: () => void;
}

export function HistoryView({
  workouts,
  viewDate,
  onPrevMonth,
  onNextMonth,
  onEditWorkout,
  onCreateTemplateFromWorkout,
  onDeleteWorkout,
  onClearAllHistory,
}: HistoryViewProps) {
  const weekFolders = useMemo(
    () => groupWorkoutsByMonthWeeks(workouts, viewDate),
    [workouts, viewDate]
  );

  const [expandedWeeks, setExpandedWeeks] = useState<Record<string, boolean>>(
    {}
  );
  const [expandedWorkouts, setExpandedWorkouts] = useState<
    Record<number, boolean>
  >({});

  const toggleWeek = (weekKey: string) => {
    setExpandedWeeks((prev) => ({ ...prev, [weekKey]: !prev[weekKey] }));
  };

  const toggleWorkout = (id: number) => {
    setExpandedWorkouts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const hasWorkouts = workouts.length > 0;

  return (
    <section aria-label="История тренировок" className="pb-24 lg:pb-10">
      {/* Header row — Export & Import removed as requested; only Clean Clear action remains */}
      <div className="mb-3.5 flex items-center justify-between gap-4">
        <h1 className="text-lg font-bold tracking-tight text-[#F5F5F5]">
          История тренировок
        </h1>
        {hasWorkouts && (
          <button
            type="button"
            onClick={onClearAllHistory}
            aria-label="Очистить всю историю"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.11] bg-[#202020] px-3 text-xs font-semibold text-[#E4E4E7] whitespace-nowrap transition-colors duration-150 hover:border-white/[0.2] hover:bg-[#2A2A2A] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] active:scale-95"
          >
            <Trash2 className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={2} aria-hidden="true" />
            <span>Очистить</span>
          </button>
        )}
      </div>

      {!hasWorkouts ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#141414]/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#A1A1AA]">
            Тренировок пока нет
          </p>
          <p className="mt-1.5 text-xs text-[#71717A]">
            Завершённые тренировки появятся здесь
          </p>
        </div>
      ) : (
        <>
          {/* Month Navigator */}
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#141414] px-2 py-1.5 sm:mx-auto sm:max-w-md">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label="Предыдущий месяц"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-[#10E881] active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <span className="truncate px-3 font-mono text-sm font-semibold text-[#F5F5F5]">
              {formatMonthLabel(viewDate)}
            </span>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="Следующий месяц"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-[#10E881] active:scale-95"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
            </button>
          </div>

          {weekFolders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#141414]/60 px-6 py-10 text-center">
              <p className="text-sm font-medium text-[#A1A1AA]">
                В этом месяце нет тренировок
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {weekFolders.map((folder) => {
                const isFolderOpen = Boolean(expandedWeeks[folder.weekKey]);
                return (
                  <div key={folder.weekKey}>
                    <button
                      type="button"
                      onClick={() => toggleWeek(folder.weekKey)}
                      aria-expanded={isFolderOpen}
                      className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-[#191919] px-4 py-2.5 text-left transition-colors duration-150 hover:border-white/[0.15] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] active:scale-[0.995]"
                    >
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#F5F5F5]">
                        {folder.label}
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-xs font-medium text-[#A1A1AA]">
                          {pluralizeWorkouts(folder.workouts.length)}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-[#71717A] transition-transform duration-200 ${
                            isFolderOpen ? 'rotate-180 text-[#10E881]' : ''
                          }`}
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    {isFolderOpen && (
                      <div className="mt-2.5 grid grid-cols-1 items-start gap-2.5 lg:grid-cols-2">
                        {folder.workouts.map((w) => {
                          const isWorkoutOpen = Boolean(expandedWorkouts[w.id]);
                          const d = new Date(w.date);
                          const dateStr = d.toLocaleDateString('ru-RU', {
                            day: '2-digit',
                            month: 'short',
                          });
                          const timeStr = d.toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                          });
                          const exerciseGroups = groupSetsByExercise(w.sets);

                          return (
                            <article
                              key={w.id}
                              className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#141414] transition-colors duration-150 ${
                                isWorkoutOpen
                                  ? 'border-white/[0.15]'
                                  : 'border-white/[0.08]'
                              }`}
                            >
                              <div>
                                <button
                                  type="button"
                                  onClick={() => toggleWorkout(w.id)}
                                  aria-expanded={isWorkoutOpen}
                                  className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#10E881]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                                      <span className="text-[#71717A]">
                                        {dateStr} · {timeStr}
                                      </span>
                                      <span className="font-semibold text-[#10E881]">
                                        {formatTonnage(w.vol)}
                                      </span>
                                    </div>
                                    <div className="truncate text-[15px] font-bold tracking-wide text-[#F5F5F5] uppercase">
                                      {w.name}
                                    </div>
                                  </div>
                                  <ChevronDown
                                    className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-200 ${
                                      isWorkoutOpen ? 'rotate-180 text-[#F5F5F5]' : ''
                                    }`}
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                  />
                                </button>

                                {isWorkoutOpen && (
                                  <div className="border-t border-white/[0.06] px-4 py-3.5">
                                    <div className="space-y-4">
                                      {exerciseGroups.map((group) => (
                                        <div key={group.name}>
                                          <div className="mb-1.5 flex items-baseline justify-between gap-2">
                                            <span className="font-mono text-xs font-bold tracking-wide text-[#10E881] uppercase">
                                              {group.name}
                                            </span>
                                            <span className="font-mono text-xs tabular-nums text-[#71717A]">
                                              {formatTonnage(group.tonnage)}
                                            </span>
                                          </div>
                                          <div className="space-y-1">
                                            {group.sets.map((s, idx) => (
                                              <div
                                                key={s.id}
                                                className="flex items-center justify-between font-mono text-xs tabular-nums text-[#F5F5F5]"
                                              >
                                                <span className="text-[#71717A]">
                                                  #{idx + 1}
                                                </span>
                                                <span>
                                                  {formatWeight(s.w)}
                                                  <span className="mx-1.5 text-[#71717A]">
                                                    ×
                                                  </span>
                                                  {s.r}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Workout Actions */}
                              <div className="grid grid-cols-3 border-t border-white/[0.06] divide-x divide-white/[0.06]">
                                <button
                                  type="button"
                                  onClick={() => onEditWorkout(w.id)}
                                  aria-label={`Редактировать тренировку ${w.name}`}
                                  className="flex h-11 items-center justify-center gap-1.5 text-xs font-semibold text-[#A1A1AA] transition-colors hover:bg-white/[0.04] hover:text-[#10E881] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#10E881] active:bg-white/[0.06]"
                                >
                                  <SquarePen
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                  <span>Изменить</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCreateTemplateFromWorkout(w)}
                                  aria-label={`Сохранить тренировку ${w.name} как шаблон`}
                                  className="flex h-11 items-center justify-center gap-1.5 text-xs font-semibold text-[#A1A1AA] transition-colors hover:bg-white/[0.04] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#10E881] active:bg-white/[0.06]"
                                >
                                  <CopyPlus
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                  <span>В шаблон</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteWorkout(w.id)}
                                  aria-label={`Удалить тренировку ${w.name}`}
                                  className="flex h-11 items-center justify-center gap-1.5 text-xs font-semibold text-[#A1A1AA] transition-colors hover:bg-[#F05252]/10 hover:text-[#F05252] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#F05252] active:bg-[#F05252]/15"
                                >
                                  <Trash2
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                  <span>Удалить</span>
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
