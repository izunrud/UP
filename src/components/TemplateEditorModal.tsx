import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Plus,
  SquarePen,
  X,
} from 'lucide-react';
import { ModalShell } from './ModalShell';
import type { TemplateExercise, WorkoutTemplate } from '../types/workout';
import {
  filterExerciseSuggestions,
  formatTemplateExerciseSummary,
  generateId,
  moveArrayItem,
} from '../utils/workoutLogic';

interface TemplateEditorModalProps {
  open: boolean;
  template: WorkoutTemplate | null;
  allExercises: string[];
  onClose: () => void;
  onSave: (template: WorkoutTemplate) => void;
  onNotify: (msg: string) => void;
  onRequestConfirm: (
    title: string,
    message: string,
    onConfirm: () => void
  ) => void;
}

interface EditableSet {
  uid: string;
  w: string;
  r: string;
}

interface EditableExercise {
  uid: string;
  ex: string;
  sets: EditableSet[];
}

function parseDecimal(raw: string): number {
  return parseFloat(raw.replace(',', '.'));
}

function toNumericSets(sets: EditableSet[]): { w: number; r: number }[] {
  return sets.map((s) => {
    const w = parseDecimal(s.w);
    const r = parseInt(s.r, 10);
    return {
      w: Number.isFinite(w) && w > 0 ? w : 0,
      r: Number.isFinite(r) && r > 0 ? r : 0,
    };
  });
}

export function TemplateEditorModal({
  open,
  template,
  allExercises,
  onClose,
  onSave,
  onNotify,
  onRequestConfirm,
}: TemplateEditorModalProps) {
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<EditableExercise[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [newExName, setNewExName] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setName(template?.name ?? '');
    const mapped: EditableExercise[] = template
      ? template.exercises.map((ex) => ({
          uid: generateId(),
          ex: ex.ex,
          sets: ex.sets.map((s) => ({
            uid: generateId(),
            w: String(s.w),
            r: String(s.r),
          })),
        }))
      : [];

    setExercises(mapped);
    // Keep multi-exercise templates compactly collapsed on open; expand single exercise
    if (mapped.length === 1) {
      setExpandedIds({ [mapped[0].uid]: true });
    } else {
      setExpandedIds({});
    }
    setRenamingId(null);
    setRenameDraft('');
    setNewExName('');
    setShowSuggestions(false);
    nameRef.current?.focus();
  }, [open, template]);

  const suggestions = useMemo(
    () => filterExerciseSuggestions(newExName, allExercises),
    [newExName, allExercises]
  );

  const toggleExpand = (uid: string) => {
    setExpandedIds((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  const handleAddExercise = (explicitName?: string) => {
    const cleaned = (explicitName ?? newExName).trim().toUpperCase();
    if (cleaned.length < 2) {
      onNotify('Введите название упражнения');
      return;
    }
    if (exercises.some((e) => e.ex === cleaned)) {
      onNotify('Такое упражнение уже есть');
      return;
    }
    const newUid = generateId();
    setExercises((prev) => [
      ...prev,
      {
        uid: newUid,
        ex: cleaned,
        sets: [{ uid: generateId(), w: '20', r: '10' }],
      },
    ]);
    // Open the newly added exercise immediately so weight & reps can be entered
    setExpandedIds((prev) => ({ ...prev, [newUid]: true }));
    setNewExName('');
    setShowSuggestions(false);
  };

  const handleUpdateSet = (
    exUid: string,
    setUid: string,
    field: 'w' | 'r',
    value: string
  ) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.uid !== exUid
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) =>
                s.uid !== setUid ? s : { ...s, [field]: value }
              ),
            }
      )
    );
  };

  const handleAddSet = (exUid: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.uid !== exUid) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              uid: generateId(),
              w: last?.w || '20',
              r: last?.r || '10',
            },
          ],
        };
      })
    );
  };

  const removeExerciseNow = (exUid: string) => {
    setExercises((prev) => prev.filter((e) => e.uid !== exUid));
    if (renamingId === exUid) {
      setRenamingId(null);
      setRenameDraft('');
    }
  };

  const handleRequestRemoveExercise = (ex: EditableExercise) => {
    onRequestConfirm(
      'Удалить упражнение?',
      `Упражнение «${ex.ex}» и все его подходы будут удалены из шаблона.`,
      () => removeExerciseNow(ex.uid)
    );
  };

  const handleRemoveSet = (exUid: string, setUid: string) => {
    const target = exercises.find((e) => e.uid === exUid);
    if (!target) return;
    if (target.sets.length <= 1) {
      handleRequestRemoveExercise(target);
      return;
    }
    setExercises((prev) =>
      prev.map((ex) =>
        ex.uid !== exUid
          ? ex
          : { ...ex, sets: ex.sets.filter((s) => s.uid !== setUid) }
      )
    );
  };

  const handleMoveExercise = (index: number, delta: -1 | 1) => {
    setExercises((prev) => moveArrayItem(prev, index, index + delta));
  };

  const handleStartRename = (ex: EditableExercise) => {
    setRenamingId(ex.uid);
    setRenameDraft(ex.ex);
  };

  const handleConfirmRename = (exUid: string) => {
    const cleaned = renameDraft.trim().toUpperCase();
    if (cleaned.length < 2) {
      onNotify('Название упражнения слишком короткое');
      return;
    }
    if (exercises.some((e) => e.uid !== exUid && e.ex === cleaned)) {
      onNotify('Такое упражнение уже есть');
      return;
    }
    setExercises((prev) =>
      prev.map((ex) => (ex.uid === exUid ? { ...ex, ex: cleaned } : ex))
    );
    setRenamingId(null);
    setRenameDraft('');
  };

  const handleSave = () => {
    const cleanedName = name.trim().toUpperCase();
    if (cleanedName.length < 2) {
      onNotify('Введите название шаблона');
      return;
    }

    const sanitizedExercises: TemplateExercise[] = [];
    for (const ex of exercises) {
      const parsedSets: { w: number; r: number }[] = [];
      for (const s of ex.sets) {
        const w = parseDecimal(s.w);
        const r = parseInt(s.r, 10);
        if (Number.isNaN(w) || w <= 0 || w > 500) {
          onNotify(`Проверьте вес в «${ex.ex}»`);
          setExpandedIds((prev) => ({ ...prev, [ex.uid]: true }));
          return;
        }
        if (Number.isNaN(r) || r <= 0 || r > 100) {
          onNotify(`Проверьте повторы в «${ex.ex}»`);
          setExpandedIds((prev) => ({ ...prev, [ex.uid]: true }));
          return;
        }
        parsedSets.push({ w, r });
      }
      sanitizedExercises.push({ ex: ex.ex, sets: parsedSets });
    }

    onSave({
      id: template?.id ?? generateId(),
      name: cleanedName,
      createdAt: template?.createdAt ?? new Date().toISOString(),
      exercises: sanitizedExercises,
    });
  };

  const modalTitle = template ? 'Редактировать шаблон' : 'Новый шаблон';

  return (
    <ModalShell
      open={open}
      title={modalTitle}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      footer={
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-11 flex-1 rounded-xl border border-white/[0.11] bg-[#202020] text-sm font-semibold text-[#F5F5F5] transition-colors hover:bg-[#2A2A2A] active:scale-[0.98]"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-11 flex-1 rounded-xl bg-[#10E881] text-sm font-bold text-[#07120C] transition-colors hover:bg-[#0CCF72] active:scale-[0.98]"
          >
            Сохранить
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Template Name */}
        <div>
          <label
            htmlFor="tmpl-editor-name"
            className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
          >
            Название шаблона
          </label>
          <input
            ref={nameRef}
            id="tmpl-editor-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Например, День ног"
            autoComplete="off"
            className="h-12 w-full rounded-xl border border-white/[0.1] bg-[#111111] px-3.5 text-sm font-semibold text-[#F5F5F5] placeholder:font-normal placeholder:text-[#71717A] focus:border-[#10E881] focus:outline-none"
          />
        </div>

        {/* Add Exercise Field */}
        <div>
          <label
            htmlFor="tmpl-new-ex"
            className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
          >
            Добавить упражнение
          </label>
          <div className="relative">
            <div className="flex h-12 items-center rounded-xl border border-white/[0.1] bg-[#111111] p-1.5 transition-colors focus-within:border-[#10E881]">
              <input
                id="tmpl-new-ex"
                type="text"
                value={newExName}
                onChange={(e) => {
                  setNewExName(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() =>
                  window.setTimeout(() => setShowSuggestions(false), 120)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddExercise();
                  }
                }}
                placeholder="Название упражнения"
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddExercise()}
                aria-label="Добавить упражнение в шаблон"
                className={`h-9 shrink-0 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] active:scale-95 ${
                  newExName.trim().length >= 2
                    ? 'bg-[#10E881] font-bold text-[#07120C] hover:bg-[#0CCF72]'
                    : 'bg-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.1] hover:text-[#F5F5F5]'
                }`}
              >
                Добавить
              </button>
            </div>
            {showSuggestions && suggestions.length > 0 && (
              <div
                role="listbox"
                aria-label="Подсказки упражнений"
                className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-44 overflow-y-auto rounded-xl border border-white/[0.12] bg-[#202020] shadow-xl"
              >
                {suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="option"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleAddExercise(item);
                    }}
                    className="flex min-h-[42px] w-full items-center border-b border-white/[0.06] px-3.5 text-left font-mono text-xs font-medium text-[#F5F5F5] uppercase last:border-b-0 hover:bg-white/[0.05] hover:text-[#10E881]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Exercises Section */}
        <div>
          <div className="mb-2.5 flex items-center justify-between text-xs text-[#A1A1AA]">
            <span className="font-medium">Упражнения</span>
            {exercises.length > 0 && (
              <span className="tabular-nums text-[#71717A]">
                {exercises.length}
              </span>
            )}
          </div>

          {exercises.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.09] bg-[#111111]/60 px-4 py-8 text-center">
              <p className="text-xs font-medium text-[#A1A1AA]">
                Список упражнений пуст
              </p>
              <p className="mt-1 text-[11px] text-[#71717A]">
                Введите название выше и нажмите «Добавить»
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {exercises.map((ex, exIdx) => {
                const isOpen = Boolean(expandedIds[ex.uid]);
                const isRenaming = renamingId === ex.uid;
                const summary = formatTemplateExerciseSummary(
                  toNumericSets(ex.sets)
                );

                return (
                  <div
                    key={ex.uid}
                    className={`overflow-hidden rounded-2xl border bg-[#111111] transition-colors duration-150 ${
                      isOpen ? 'border-white/[0.14]' : 'border-white/[0.07]'
                    }`}
                  >
                    {/* Accordion Header */}
                    <button
                      type="button"
                      onClick={() => toggleExpand(ex.uid)}
                      aria-expanded={isOpen}
                      className="flex min-h-[58px] w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#10E881]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="w-5 shrink-0 font-mono text-xs font-semibold tabular-nums text-[#71717A]">
                          {String(exIdx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono text-[13px] font-bold tracking-wide text-[#F5F5F5] uppercase">
                            {ex.ex}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#71717A]">
                            {summary}
                          </div>
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#10E881]' : ''
                        }`}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Expanded Editor Content */}
                    {isOpen && (
                      <div className="border-t border-white/[0.06] px-3.5 pt-3 pb-3.5">
                        {/* Rename Row or Compact Actions Toolbar */}
                        {isRenaming ? (
                          <div className="mb-3 flex items-center gap-2">
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleConfirmRename(ex.uid);
                                } else if (e.key === 'Escape') {
                                  e.stopPropagation();
                                  setRenamingId(null);
                                }
                              }}
                              aria-label="Новое название упражнения"
                              autoFocus
                              className="h-10 min-w-0 flex-1 rounded-xl border border-white/[0.14] bg-[#202020] px-3 text-xs font-semibold text-[#F5F5F5] uppercase focus:border-[#10E881] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleConfirmRename(ex.uid)}
                              aria-label="Сохранить название упражнения"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10E881] text-[#07120C] transition-colors hover:bg-[#0CCF72]"
                            >
                              <Check className="h-4 w-4" strokeWidth={2.5} />
                            </button>
                          </div>
                        ) : (
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveExercise(exIdx, -1)}
                                disabled={exIdx === 0}
                                aria-label={`Поднять ${ex.ex} выше`}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-[#191919] text-[#A1A1AA] transition-colors hover:border-white/[0.15] hover:text-[#F5F5F5] disabled:opacity-30 disabled:hover:border-white/[0.07] disabled:hover:text-[#A1A1AA]"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveExercise(exIdx, 1)}
                                disabled={exIdx === exercises.length - 1}
                                aria-label={`Опустить ${ex.ex} ниже`}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-[#191919] text-[#A1A1AA] transition-colors hover:border-white/[0.15] hover:text-[#F5F5F5] disabled:opacity-30 disabled:hover:border-white/[0.07] disabled:hover:text-[#A1A1AA]"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartRename(ex)}
                                aria-label={`Переименовать ${ex.ex}`}
                                className="flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.07] bg-[#191919] px-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/[0.15] hover:text-[#F5F5F5]"
                              >
                                <SquarePen className="h-3.5 w-3.5" strokeWidth={2} />
                                <span>Название</span>
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRequestRemoveExercise(ex)}
                              aria-label={`Удалить упражнение ${ex.ex}`}
                              className="flex h-9 items-center gap-1 rounded-lg border border-[#F05252]/20 bg-[#F05252]/[0.06] px-2.5 text-xs font-medium whitespace-nowrap text-[#F05252] transition-colors hover:bg-[#F05252]/15 active:scale-95"
                            >
                              <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                              <span>Удалить</span>
                            </button>
                          </div>
                        )}

                        {/* Set Table Headers */}
                        <div className="mb-1.5 grid grid-cols-[24px_1fr_1fr_36px] items-center gap-2 px-0.5 text-[11px] font-medium text-[#71717A]">
                          <span className="text-center">#</span>
                          <span className="text-center">Вес, кг</span>
                          <span className="text-center">Повторы</span>
                          <span aria-hidden="true" />
                        </div>

                        {/* Set Rows */}
                        <div className="space-y-2">
                          {ex.sets.map((s, setIdx) => (
                            <div
                              key={s.uid}
                              className="grid grid-cols-[24px_1fr_1fr_36px] items-center gap-2"
                            >
                              <span className="text-center font-mono text-xs font-medium tabular-nums text-[#71717A]">
                                {setIdx + 1}
                              </span>
                              <input
                                type="number"
                                aria-label={`Вес подхода ${setIdx + 1} для ${ex.ex}`}
                                value={s.w}
                                step="0.5"
                                min="0"
                                inputMode="decimal"
                                placeholder="0"
                                onChange={(e) =>
                                  handleUpdateSet(
                                    ex.uid,
                                    s.uid,
                                    'w',
                                    e.target.value
                                  )
                                }
                                className="h-11 w-full rounded-xl border border-white/[0.09] bg-[#202020] px-2.5 text-center font-mono text-sm font-medium tabular-nums text-[#F5F5F5] placeholder:text-[#71717A] focus:border-[#10E881] focus:outline-none"
                              />
                              <input
                                type="number"
                                aria-label={`Повторы подхода ${setIdx + 1} для ${ex.ex}`}
                                value={s.r}
                                step="1"
                                min="0"
                                inputMode="numeric"
                                placeholder="0"
                                onChange={(e) =>
                                  handleUpdateSet(
                                    ex.uid,
                                    s.uid,
                                    'r',
                                    e.target.value
                                  )
                                }
                                className="h-11 w-full rounded-xl border border-white/[0.09] bg-[#202020] px-2.5 text-center font-mono text-sm font-medium tabular-nums text-[#F5F5F5] placeholder:text-[#71717A] focus:border-[#10E881] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveSet(ex.uid, s.uid)}
                                aria-label={`Удалить подход ${setIdx + 1}`}
                                className="flex h-10 w-9 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F05252]/12 hover:text-[#F05252]"
                              >
                                <X className="h-4 w-4" strokeWidth={2.2} />
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAddSet(ex.uid)}
                          className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/[0.12] text-xs font-semibold text-[#A1A1AA] transition-colors hover:border-white/[0.24] hover:bg-white/[0.04] hover:text-[#F5F5F5] active:scale-[0.99]"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                          <span>Добавить подход</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
