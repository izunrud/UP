import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { ModalShell } from './ModalShell';
import type { Workout } from '../types/workout';
import {
  formatWeight,
  groupSetsByExercise,
  parseDecimalInput,
} from '../utils/workoutLogic';

interface EditWorkoutModalProps {
  workout: Workout | null;
  onClose: () => void;
  onSave: (
    workoutId: number,
    newName: string,
    updatedSet?: { id: string; w: number; r: number }
  ) => void;
  onRequestDeleteSet: (workoutId: number, setId: string) => void;
  onNotify: (msg: string) => void;
}

export function EditWorkoutModal({
  workout,
  onClose,
  onSave,
  onRequestDeleteSet,
  onNotify,
}: EditWorkoutModalProps) {
  const [name, setName] = useState('');
  const [selectedEx, setSelectedEx] = useState<string | null>(null);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [editW, setEditW] = useState('');
  const [editR, setEditR] = useState('');

  const groups = useMemo(
    () => (workout ? groupSetsByExercise(workout.sets) : []),
    [workout]
  );

  // Initialize when opening a new workout
  useEffect(() => {
    if (workout) {
      setName(workout.name);
      setSelectedEx(null);
      setSelectedSetId(null);
      setEditW('');
      setEditR('');
    }
  }, [workout?.id]);

  // Keep selected exercise/set consistent if a set was deleted while modal is open
  useEffect(() => {
    if (!workout) return;
    if (selectedEx && !groups.some((g) => g.name === selectedEx)) {
      setSelectedEx(null);
      setSelectedSetId(null);
    }
    if (selectedSetId && !workout.sets.some((s) => s.id === selectedSetId)) {
      setSelectedSetId(null);
      setEditW('');
      setEditR('');
    }
  }, [workout, groups, selectedEx, selectedSetId]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.name === selectedEx) ?? null,
    [groups, selectedEx]
  );

  const handleSelectSet = (setId: string, w: number, r: number) => {
    setSelectedSetId(setId);
    setEditW(String(w));
    setEditR(String(r));
  };

  const handleSave = () => {
    if (!workout) return;
    const cleanedName = name.trim().toUpperCase();
    if (cleanedName.length < 2) {
      onNotify('Название должно содержать от 2 символов');
      return;
    }

    if (selectedSetId) {
      const wNum = parseDecimalInput(editW);
      const rNum = parseInt(editR, 10);
      if (
        Number.isNaN(wNum) ||
        Number.isNaN(rNum) ||
        wNum <= 0 ||
        rNum <= 0 ||
        wNum > 500 ||
        rNum > 100
      ) {
        onNotify('Проверьте значения веса и повторов');
        return;
      }
      onSave(workout.id, cleanedName, { id: selectedSetId, w: wNum, r: rNum });
    } else {
      onSave(workout.id, cleanedName);
    }
  };

  return (
    <ModalShell open={Boolean(workout)} title="Редактирование" onClose={onClose}>
      {workout && (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="edit-workout-name"
              className="mb-1.5 block text-xs font-medium text-[#9BA1AE]"
            >
              Название тренировки
            </label>
            <input
              id="edit-workout-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Название тренировки"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-white/[0.1] bg-[#0D0F12] px-3.5 text-sm font-semibold text-[#F4F5F7] focus:border-[#10E881] focus:outline-none"
            />
          </div>

          {groups.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-[#9BA1AE]">
                Выберите упражнение
              </p>
              <div className="grid grid-cols-2 gap-2">
                {groups.map((g) => {
                  const active = selectedEx === g.name;
                  return (
                    <button
                      key={g.name}
                      type="button"
                      onClick={() => {
                        setSelectedEx(g.name);
                        setSelectedSetId(null);
                      }}
                      className={`min-h-[44px] truncate rounded-xl border px-3 py-2 text-center font-mono text-xs font-semibold uppercase transition-colors ${
                        active
                          ? 'border-[#10E881] bg-[#10E881] text-[#07120C]'
                          : 'border-white/[0.08] bg-[#0D0F12] text-[#9BA1AE] hover:border-white/[0.16] hover:text-[#F4F5F7]'
                      }`}
                    >
                      {g.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeGroup && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#9BA1AE]">
                Выберите подход
              </p>
              {activeGroup.sets.map((s, idx) => {
                const active = selectedSetId === s.id;
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between rounded-xl border transition-colors ${
                      active
                        ? 'border-[#10E881] bg-[#10E881] text-[#07120C]'
                        : 'border-white/[0.08] bg-[#0D0F12] text-[#F4F5F7]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectSet(s.id, s.w, s.r)}
                      className="flex min-h-[44px] flex-1 items-center justify-between px-3.5 text-left font-mono text-sm tabular-nums"
                    >
                      <span
                        className={`text-xs ${
                          active ? 'text-[#07120C]/70' : 'text-[#6E7685]'
                        }`}
                      >
                        Подход #{idx + 1}
                      </span>
                      <span className="font-bold">
                        {formatWeight(s.w)} × {s.r}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteSet(workout.id, s.id)}
                      aria-label={`Удалить подход #${idx + 1}`}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-r-xl transition-colors ${
                        active
                          ? 'text-[#07120C]/70 hover:text-[#07120C]'
                          : 'text-[#6E7685] hover:text-[#F05252]'
                      }`}
                    >
                      <X className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {selectedSetId && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="edit-set-weight"
                  className="mb-1.5 block text-xs font-medium text-[#9BA1AE]"
                >
                  Вес (кг)
                </label>
                <input
                  id="edit-set-weight"
                  type="number"
                  step="0.5"
                  min="0"
                  inputMode="decimal"
                  value={editW}
                  onChange={(e) => setEditW(e.target.value)}
                  className="h-12 w-full rounded-xl border border-white/[0.1] bg-[#0D0F12] px-3.5 font-mono text-sm tabular-nums text-[#F4F5F7] focus:border-[#10E881] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-set-reps"
                  className="mb-1.5 block text-xs font-medium text-[#9BA1AE]"
                >
                  Повторы
                </label>
                <input
                  id="edit-set-reps"
                  type="number"
                  step="1"
                  min="0"
                  inputMode="numeric"
                  value={editR}
                  onChange={(e) => setEditR(e.target.value)}
                  className="h-12 w-full rounded-xl border border-white/[0.1] bg-[#0D0F12] px-3.5 font-mono text-sm tabular-nums text-[#F4F5F7] focus:border-[#10E881] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-xl border border-white/[0.11] bg-[#1D2128] text-sm font-semibold text-[#F4F5F7] transition-colors hover:bg-[#252A33] active:scale-[0.98]"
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
        </div>
      )}
    </ModalShell>
  );
}
