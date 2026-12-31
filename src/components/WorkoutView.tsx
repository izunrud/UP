import { useEffect, useState } from 'react';
import {
  Check,
  FileText,
  Plus,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import type { WorkoutSet } from '../types/workout';
import {
  formatTodayLabel,
  formatTonnage,
  formatWeight,
  groupSetsByExercise,
  parseDecimalInput,
} from '../utils/workoutLogic';

interface WorkoutViewProps {
  workoutName: string;
  sets: WorkoutSet[];
  keyboardOpen?: boolean;
  onWorkoutNameChange: (name: string) => void;
  onOpenTemplates: () => void;
  onOpenAddModal: () => void;
  onSaveWorkout: () => void;
  onSaveExerciseEdit: (
    originalName: string,
    newName: string,
    updatedSets: { id: string; w: number; r: number }[]
  ) => boolean;
  onRemoveExercise: (exerciseName: string) => void;
  onRemoveSet: (setId: string) => void;
  onAddSetToExercise: (exerciseName: string) => void;
}

interface DraftSetValue {
  w: string;
  r: string;
}

export function WorkoutView({
  workoutName,
  sets,
  keyboardOpen = false,
  onWorkoutNameChange,
  onOpenTemplates,
  onOpenAddModal,
  onSaveWorkout,
  onSaveExerciseEdit,
  onRemoveExercise,
  onRemoveSet,
  onAddSetToExercise,
}: WorkoutViewProps) {
  const [editingExercise, setEditingExercise] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftSets, setDraftSets] = useState<Record<string, DraftSetValue>>({});

  const groups = groupSetsByExercise(sets);
  const hasName = workoutName.trim().length >= 2;
  const canSave = sets.length > 0;
  const todayLabel = formatTodayLabel();

  // Keep draft inputs in sync if a set is added or removed while editing an exercise
  useEffect(() => {
    if (!editingExercise) return;
    const currentGroup = groups.find((g) => g.name === editingExercise);
    if (!currentGroup) {
      setEditingExercise(null);
      return;
    }
    setDraftSets((prev) => {
      const next: Record<string, DraftSetValue> = {};
      for (const s of currentGroup.sets) {
        next[s.id] = prev[s.id] ?? { w: String(s.w), r: String(s.r) };
      }
      return next;
    });
  }, [sets, editingExercise]);

  const startEditing = (exName: string) => {
    if (editingExercise && editingExercise !== exName) {
      commitEdit(editingExercise);
    }
    const group = groups.find((g) => g.name === exName);
    if (!group) return;
    setEditingExercise(exName);
    setDraftName(group.name);
    const initialDrafts: Record<string, DraftSetValue> = {};
    for (const s of group.sets) {
      initialDrafts[s.id] = { w: String(s.w), r: String(s.r) };
    }
    setDraftSets(initialDrafts);
  };

  const commitEdit = (originalName: string) => {
    const group = groups.find((g) => g.name === originalName);
    if (!group) {
      setEditingExercise(null);
      return;
    }
    const updatedSets = group.sets.map((s) => {
      const draft = draftSets[s.id];
      const w = draft ? parseDecimalInput(draft.w) : s.w;
      const r = draft ? parseInt(draft.r, 10) : s.r;
      return {
        id: s.id,
        w: !Number.isNaN(w) && w > 0 && w <= 500 ? w : s.w,
        r: !Number.isNaN(r) && r > 0 && r <= 100 ? r : s.r,
      };
    });
    const ok = onSaveExerciseEdit(originalName, draftName, updatedSets);
    if (ok) {
      setEditingExercise(null);
    }
  };

  const handleToggleEdit = (exName: string) => {
    if (editingExercise === exName) {
      commitEdit(exName);
    } else {
      startEditing(exName);
    }
  };

  return (
    <section
      aria-label="Активная тренировка"
      className={hasName ? 'pb-36 lg:pb-10' : 'pb-24 lg:pb-10'}
    >
      {/* Top workout setup bar */}
      <div className="mb-4 flex flex-col gap-3 lg:mb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full lg:max-w-lg">
          <p className="mb-2 text-center font-mono text-xs font-medium tracking-wider text-[#A1A1AA] lg:text-left">
            {todayLabel}
          </p>
          <div className="relative flex items-center rounded-2xl border border-white/[0.08] bg-[#141414] transition-colors duration-150 focus-within:border-[#10E881]">
            <label htmlFor="workout-name-input" className="sr-only">
              Название тренировки
            </label>
            <input
              id="workout-name-input"
              type="text"
              value={workoutName}
              onChange={(e) => onWorkoutNameChange(e.target.value)}
              placeholder="Название тренировки"
              autoComplete="off"
              className="h-12 w-full bg-transparent px-14 text-center text-[15px] font-semibold tracking-wide text-[#F5F5F5] placeholder:font-normal placeholder:text-[#71717A] focus:outline-none lg:pr-14 lg:pl-4 lg:text-left"
            />
            <button
              type="button"
              onClick={onOpenTemplates}
              aria-label="Шаблоны тренировок"
              title="Шаблоны тренировок"
              className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.11] bg-[#202020] text-[#A1A1AA] transition-all duration-150 hover:border-white/[0.2] hover:bg-[#2A2A2A] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] active:scale-95 active:bg-[#10E881] active:text-[#07120C]"
            >
              <FileText className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Desktop inline action buttons (same visibility logic: shown when workout name >= 2 chars) */}
        {hasName && (
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.11] bg-[#202020] px-4 text-sm font-semibold text-[#F5F5F5] whitespace-nowrap transition-all duration-150 hover:border-white/[0.2] hover:bg-[#2A2A2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 text-[#10E881]" strokeWidth={2.5} />
              <span>Упражнение</span>
            </button>
            <button
              type="button"
              onClick={onSaveWorkout}
              disabled={!canSave}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10E881] px-5 text-sm font-bold text-[#07120C] whitespace-nowrap transition-all duration-150 hover:bg-[#0CCF72] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Завершить</span>
            </button>
          </div>
        )}
      </div>

      {/* Exercise cards list */}
      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#141414]/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#A1A1AA]">Подходов нет</p>
          <p className="mt-1.5 text-xs text-[#71717A]">
            {hasName
              ? 'Нажмите «Упражнение», чтобы добавить подходы'
              : 'Введите название тренировки или выберите шаблон'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
          {groups.map((group) => {
            const isEditing = editingExercise === group.name;
            return (
              <article
                key={group.name}
                className={`rounded-2xl border bg-[#141414] p-4 transition-colors duration-150 sm:p-4.5 ${
                  isEditing
                    ? 'border-white/[0.2]'
                    : 'border-white/[0.08]'
                }`}
              >
                {/* Card Header */}
                <div className="mb-3 flex items-center gap-2.5">
                  {isEditing ? (
                    <input
                      type="text"
                      aria-label="Название упражнения"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitEdit(group.name);
                        }
                      }}
                      className="h-10 min-w-0 flex-1 rounded-xl border border-white/[0.14] bg-[#202020] px-3 font-mono text-sm font-semibold text-[#10E881] uppercase focus:border-[#10E881] focus:outline-none"
                    />
                  ) : (
                    <h2 className="min-w-0 flex-1 truncate font-mono text-[14px] font-bold tracking-wide text-[#F5F5F5] uppercase">
                      {group.name}
                    </h2>
                  )}

                  {!isEditing && (
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#10E881]">
                      {formatTonnage(group.tonnage)}
                    </span>
                  )}

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleEdit(group.name)}
                      aria-label={
                        isEditing
                          ? `Сохранить изменения для ${group.name}`
                          : `Редактировать упражнение ${group.name}`
                      }
                      className={`flex h-9 shrink-0 items-center justify-center rounded-lg transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] active:scale-95 ${
                        isEditing
                          ? 'gap-1.5 bg-[#10E881] px-3 text-xs font-bold text-[#07120C] hover:bg-[#0CCF72]'
                          : 'w-9 border border-white/[0.12] bg-[#202020] text-[#D4D4D8] hover:border-white/[0.22] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {isEditing ? (
                        <>
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                          <span>Готово</span>
                        </>
                      ) : (
                        <SquarePen className="h-4 w-4" strokeWidth={2} />
                      )}
                    </button>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => onRemoveExercise(group.name)}
                        aria-label={`Удалить упражнение ${group.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#202020] text-[#D4D4D8] transition-colors duration-150 hover:border-[#F05252]/40 hover:bg-[#F05252]/10 hover:text-[#F05252] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05252] active:scale-95"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={2} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Sets body */}
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-[28px_1fr_1fr_40px] items-center gap-2 px-1 text-[11px] font-medium text-[#71717A]">
                      <span>#</span>
                      <span>Вес, кг</span>
                      <span>Повторы</span>
                      <span className="sr-only">Удалить</span>
                    </div>
                    {group.sets.map((set, idx) => {
                      const draft = draftSets[set.id] ?? {
                        w: String(set.w),
                        r: String(set.r),
                      };
                      return (
                        <div
                          key={set.id}
                          className="grid grid-cols-[28px_1fr_1fr_40px] items-center gap-2"
                        >
                          <span className="font-mono text-xs tabular-nums text-[#71717A]">
                            #{idx + 1}
                          </span>
                          <input
                            type="number"
                            aria-label={`Вес подхода ${idx + 1}`}
                            value={draft.w}
                            step="0.5"
                            min="0"
                            inputMode="decimal"
                            onChange={(e) =>
                              setDraftSets((prev) => ({
                                ...prev,
                                [set.id]: {
                                  w: e.target.value,
                                  r: prev[set.id]?.r ?? String(set.r),
                                },
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitEdit(group.name);
                              }
                            }}
                            className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#202020] px-2.5 text-center font-mono text-sm tabular-nums text-[#F5F5F5] focus:border-[#10E881] focus:outline-none"
                          />
                          <input
                            type="number"
                            aria-label={`Повторы подхода ${idx + 1}`}
                            value={draft.r}
                            step="1"
                            min="0"
                            inputMode="numeric"
                            onChange={(e) =>
                              setDraftSets((prev) => ({
                                ...prev,
                                [set.id]: {
                                  w: prev[set.id]?.w ?? String(set.w),
                                  r: e.target.value,
                                },
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitEdit(group.name);
                              }
                            }}
                            className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#202020] px-2.5 text-center font-mono text-sm tabular-nums text-[#F5F5F5] focus:border-[#10E881] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveSet(set.id)}
                            aria-label={`Удалить подход ${idx + 1} из ${group.name}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#71717A] transition-colors hover:bg-[#F05252]/12 hover:text-[#F05252] focus-visible:outline-2 focus-visible:outline-[#F05252] active:scale-95"
                          >
                            <X className="h-4 w-4" strokeWidth={2.2} />
                          </button>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => onAddSetToExercise(group.name)}
                      className="mt-2 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/[0.14] text-xs font-semibold text-[#A1A1AA] transition-colors hover:border-white/[0.24] hover:bg-white/[0.04] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-[#10E881] active:scale-[0.99]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                      <span>Добавить подход</span>
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {group.sets.map((set, idx) => (
                      <div
                        key={set.id}
                        className="flex items-center justify-between py-2.5 first:pt-1 last:pb-0"
                      >
                        <span className="font-mono text-xs tabular-nums text-[#71717A]">
                          #{idx + 1}
                        </span>
                        <span className="font-mono text-sm font-medium tabular-nums text-[#F5F5F5]">
                          {formatWeight(set.w)}
                          <span className="mx-1.5 text-[#71717A]">×</span>
                          {set.r}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Mobile contextual bottom bar (visible when workout name >= 2 chars and keyboard closed) */}
      {hasName && !keyboardOpen && (
        <div
          className="fixed inset-x-0 z-30 border-t border-white/[0.08] bg-[#111111]/95 px-4 py-2 backdrop-blur-xl lg:hidden"
          style={{
            bottom: 'var(--bottom-nav-height)',
          }}
        >
          <div className="mx-auto flex max-w-lg items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.11] bg-[#202020] px-3 text-sm font-semibold text-[#F5F5F5] whitespace-nowrap transition-all duration-150 active:scale-[0.98] active:bg-[#2A2A2A]"
            >
              <Plus className="h-4 w-4 text-[#10E881]" strokeWidth={2.5} />
              <span>Упражнение</span>
            </button>
            <button
              type="button"
              onClick={onSaveWorkout}
              disabled={!canSave}
              className="flex h-10 flex-1 items-center justify-center rounded-xl bg-[#10E881] px-3 text-sm font-bold text-[#07120C] whitespace-nowrap transition-all duration-150 active:scale-[0.98] active:bg-[#0CCF72] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Завершить</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
