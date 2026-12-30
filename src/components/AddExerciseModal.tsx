import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { ModalShell } from './ModalShell';
import {
  filterExerciseSuggestions,
  parseDecimalInput,
  validateSetInput,
} from '../utils/workoutLogic';

interface AddExerciseModalProps {
  open: boolean;
  allExercises: string[];
  onClose: () => void;
  onAdd: (exercise: string, weight: number, reps: number, setsCount: number) => void;
}

export function AddExerciseModal({
  open,
  allExercises,
  onClose,
  onAdd,
}: AddExerciseModalProps) {
  const [ex, setEx] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [setsCount, setSetsCount] = useState(3);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [errors, setErrors] = useState<{
    ex: boolean;
    w: boolean;
    r: boolean;
    message: string;
  }>({ ex: false, w: false, r: false, message: '' });

  const exRef = useRef<HTMLInputElement>(null);
  const weightRef = useRef<HTMLInputElement>(null);
  const repsRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setEx('');
      setWeight('');
      setReps('');
      setSetsCount(3);
      setShowSuggestions(false);
      setErrors({ ex: false, w: false, r: false, message: '' });
      exRef.current?.focus();
    }
  }, [open]);

  const suggestions = useMemo(
    () => filterExerciseSuggestions(ex, allExercises),
    [ex, allExercises]
  );

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const wNum = parseDecimalInput(weight);
    const rNum = parseInt(reps, 10);
    const validation = validateSetInput(ex, wNum, rNum);

    if (!validation.valid) {
      setErrors({
        ex: validation.exError,
        w: validation.wError,
        r: validation.rError,
        message: validation.messages.join(' · '),
      });
      return;
    }

    const clampedSets = Math.min(10, Math.max(1, setsCount));
    onAdd(ex.trim().toUpperCase(), wNum, rNum, clampedSets);
    onClose();
  };

  return (
    <ModalShell open={open} title="Добавить упражнение" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Exercise Name + Autocomplete */}
        <div className="relative">
          <label
            htmlFor="add-ex-name"
            className="mb-1.5 block text-xs font-medium text-[#9BA1AE]"
          >
            Упражнение
          </label>
          <input
            ref={exRef}
            id="add-ex-name"
            type="text"
            value={ex}
            onChange={(e) => {
              setEx(e.target.value);
              setShowSuggestions(true);
              if (errors.ex) setErrors((prev) => ({ ...prev, ex: false, message: '' }));
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => window.setTimeout(() => setShowSuggestions(false), 120)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                setShowSuggestions(false);
                weightRef.current?.focus();
              }
            }}
            placeholder="Например, Жим лёжа"
            autoComplete="off"
            className={`h-12 w-full rounded-xl border bg-[#0D0F12] px-3.5 text-sm font-medium text-[#F4F5F7] placeholder:text-[#6E7685] focus:outline-none ${
              errors.ex
                ? 'border-[#F05252]'
                : 'border-white/[0.1] focus:border-[#10E881]'
            }`}
          />

          {showSuggestions && suggestions.length > 0 && (
            <div
              role="listbox"
              aria-label="Подсказки упражнений"
              className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-48 overflow-y-auto rounded-xl border border-white/[0.12] bg-[#1D2128] shadow-xl"
            >
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="option"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setEx(item);
                    setShowSuggestions(false);
                    weightRef.current?.focus();
                  }}
                  className="flex min-h-[42px] w-full items-center border-b border-white/[0.06] px-3.5 text-left font-mono text-xs font-medium text-[#F4F5F7] uppercase last:border-b-0 hover:bg-white/[0.05] hover:text-[#10E881]"
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Weight & Reps */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="add-ex-weight"
              className="mb-1.5 block text-xs font-medium text-[#9BA1AE]"
            >
              Вес (кг)
            </label>
            <input
              ref={weightRef}
              id="add-ex-weight"
              type="number"
              step="0.5"
              min="0"
              inputMode="decimal"
              value={weight}
              onChange={(e) => {
                setWeight(e.target.value);
                if (errors.w) setErrors((prev) => ({ ...prev, w: false, message: '' }));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  repsRef.current?.focus();
                }
              }}
              placeholder="80"
              className={`h-12 w-full rounded-xl border bg-[#0D0F12] px-3.5 font-mono text-sm tabular-nums text-[#F4F5F7] placeholder:text-[#6E7685] focus:outline-none ${
                errors.w
                  ? 'border-[#F05252]'
                  : 'border-white/[0.1] focus:border-[#10E881]'
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="add-ex-reps"
              className="mb-1.5 block text-xs font-medium text-[#9BA1AE]"
            >
              Повторы
            </label>
            <input
              ref={repsRef}
              id="add-ex-reps"
              type="number"
              step="1"
              min="0"
              inputMode="numeric"
              value={reps}
              onChange={(e) => {
                setReps(e.target.value);
                if (errors.r) setErrors((prev) => ({ ...prev, r: false, message: '' }));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="10"
              className={`h-12 w-full rounded-xl border bg-[#0D0F12] px-3.5 font-mono text-sm tabular-nums text-[#F4F5F7] placeholder:text-[#6E7685] focus:outline-none ${
                errors.r
                  ? 'border-[#F05252]'
                  : 'border-white/[0.1] focus:border-[#10E881]'
              }`}
            />
          </div>
        </div>

        {/* Sets Count Stepper (1-10) */}
        <div>
          <label
            htmlFor="add-ex-sets"
            className="mb-1.5 block text-xs font-medium text-[#9BA1AE]"
          >
            Количество подходов (1–10)
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSetsCount((c) => Math.max(1, c - 1))}
              disabled={setsCount <= 1}
              aria-label="Уменьшить количество подходов"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#0D0F12] text-[#F4F5F7] transition-colors hover:border-white/[0.2] active:scale-95 disabled:opacity-35"
            >
              <Minus className="h-4 w-4" strokeWidth={2.4} />
            </button>
            <input
              id="add-ex-sets"
              type="number"
              min={1}
              max={10}
              step={1}
              inputMode="numeric"
              value={setsCount}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (!Number.isNaN(v)) {
                  setSetsCount(Math.min(10, Math.max(1, v)));
                }
              }}
              className="h-12 w-full rounded-xl border border-white/[0.1] bg-[#0D0F12] text-center font-mono text-base font-semibold tabular-nums text-[#F4F5F7] focus:border-[#10E881] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSetsCount((c) => Math.min(10, c + 1))}
              disabled={setsCount >= 10}
              aria-label="Увеличить количество подходов"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#0D0F12] text-[#F4F5F7] transition-colors hover:border-white/[0.2] active:scale-95 disabled:opacity-35"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>

        {errors.message && (
          <p role="alert" className="text-xs font-medium text-[#F05252]">
            {errors.message}
          </p>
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
            type="submit"
            className="h-11 flex-1 rounded-xl bg-[#10E881] text-sm font-bold text-[#07120C] transition-colors hover:bg-[#0CCF72] active:scale-[0.98]"
          >
            Добавить
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
