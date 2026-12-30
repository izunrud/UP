import { useMemo, useState } from 'react';
import { Plus, Search, SquarePen, Trash2 } from 'lucide-react';
import { ModalShell } from './ModalShell';
import type { WorkoutTemplate } from '../types/workout';

interface TemplatesModalProps {
  open: boolean;
  templates: WorkoutTemplate[];
  onClose: () => void;
  onApply: (templateId: string) => void;
  onEdit: (templateId: string) => void;
  onDelete: (templateId: string) => void;
  onCreateNew: () => void;
}

export function TemplatesModal({
  open,
  templates,
  onClose,
  onApply,
  onEdit,
  onDelete,
  onCreateNew,
}: TemplatesModalProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toUpperCase();
    if (!q) return templates;
    return templates.filter((t) => t.name.toUpperCase().includes(q));
  }, [templates, search]);

  return (
    <ModalShell
      open={open}
      title="Шаблоны тренировок"
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-12 flex-1 rounded-xl border border-white/[0.1] bg-[#1F232A] text-sm font-semibold text-[#9BA1AE] transition-colors hover:bg-[#262B34] hover:text-[#F4F5F7] active:scale-[0.98]"
          >
            Закрыть
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#10E881] px-3 text-sm font-bold whitespace-nowrap text-[#07120C] transition-colors hover:bg-[#0CCF72] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            <span>Создать с нуля</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#68707E]"
            aria-hidden="true"
          />
          <label htmlFor="tmpl-search-input" className="sr-only">
            Поиск шаблонов
          </label>
          <input
            id="tmpl-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск шаблонов..."
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-white/[0.1] bg-[#0F1115] pr-3.5 pl-10 text-sm text-[#F4F5F7] placeholder:text-[#68707E] focus:border-[#10E881] focus:outline-none"
          />
        </div>

        {/* List */}
        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.08] px-4 py-8 text-center text-xs text-[#68707E]">
              Шаблоны не найдены
            </div>
          ) : (
            filtered.map((t) => {
              const totalSets = t.exercises.reduce(
                (sum, e) => sum + (e.sets?.length ?? 0),
                0
              );
              return (
                <div
                  key={t.id}
                  className="rounded-xl border border-white/[0.08] bg-[#101216] p-3.5"
                >
                  <div className="mb-3 flex items-baseline justify-between gap-3">
                    <h3 className="truncate font-mono text-sm font-bold text-[#F4F5F7] uppercase">
                      {t.name}
                    </h3>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#68707E]">
                      {t.exercises.length} упр. · {totalSets} под.
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onApply(t.id)}
                      className="h-10 flex-1 rounded-lg bg-[#10E881] px-3 text-xs font-bold text-[#07120C] transition-colors hover:bg-[#0CCF72] active:scale-[0.98]"
                    >
                      Применить
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(t.id)}
                      aria-label={`Редактировать шаблон ${t.name}`}
                      title="Редактировать"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#1A1D22] text-[#C5CAD4] transition-colors hover:border-white/[0.22] hover:text-[#F4F5F7] active:scale-95"
                    >
                      <SquarePen className="h-4 w-4" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(t.id)}
                      aria-label={`Удалить шаблон ${t.name}`}
                      title="Удалить"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#1A1D22] text-[#C5CAD4] transition-colors hover:border-[#F05252]/40 hover:bg-[#F05252]/10 hover:text-[#F05252] active:scale-95"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalShell>
  );
}
