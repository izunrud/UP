import type {
  ChartBarDatum,
  ExerciseBreakdownItem,
  ExerciseGroup,
  ExerciseRecordItem,
  PeriodStats,
  PeriodType,
  StoredWorkoutData,
  TemplateExercise,
  Workout,
  WorkoutSet,
  WorkoutTemplate,
  WeekFolder,
} from '../types/workout';

export const STORAGE_KEY = 'wd_v2';

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function formatTonnage(kg: number): string {
  if (!kg || kg < 0) return '0 кг';
  if (kg >= 1000) {
    const tons = kg / 1000;
    const formatted = Number.isInteger(tons)
      ? tons.toString()
      : tons.toFixed(1).replace('.', ',');
    return `${formatted} т`;
  }
  return `${Math.round(kg)} кг`;
}

export function formatWeight(w: number): string {
  return Number.isInteger(w) ? String(w) : String(w).replace('.', ',');
}

export function parseDecimalInput(raw: string): number {
  return parseFloat(raw.trim().replace(',', '.'));
}

export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWeekNumber(date: Date): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getWeekKey(date: Date): string {
  const start = getWeekStart(date);
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date): string {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatDateRange(start: Date, end: Date): string {
  const fmt = (dt: Date) =>
    dt.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export function formatMonthLabel(date: Date): string {
  const raw = date
    .toLocaleDateString('ru-RU', {
      month: 'long',
      year: 'numeric',
    })
    .replace(/\s*г\.?$/i, '');
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatTodayLabel(date: Date = new Date()): string {
  const raw = date.toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function calcWorkoutMetrics(sets: WorkoutSet[]): {
  vol: number;
  max: number;
} {
  let vol = 0;
  let max = 0;
  for (const s of sets) {
    vol += s.w * s.r;
    if (s.w > max) max = s.w;
  }
  return { vol, max };
}

export function groupSetsByExercise(sets: WorkoutSet[]): ExerciseGroup[] {
  const map = new Map<string, ExerciseGroup>();
  for (const s of sets) {
    let group = map.get(s.ex);
    if (!group) {
      group = { name: s.ex, sets: [], tonnage: 0 };
      map.set(s.ex, group);
    }
    group.sets.push(s);
    group.tonnage += s.w * s.r;
  }
  return Array.from(map.values());
}

export interface SetValidationResult {
  valid: boolean;
  exError: boolean;
  wError: boolean;
  rError: boolean;
  messages: string[];
}

export function validateSetInput(
  ex: string,
  w: number,
  r: number
): SetValidationResult {
  const messages: string[] = [];
  const trimmed = ex.trim();
  const exError = trimmed.length < 2;
  const wError = Number.isNaN(w) || w <= 0 || w > 500;
  const rError = Number.isNaN(r) || r <= 0 || r > 100;

  if (exError) messages.push('Укажите упражнение (от 2 символов)');
  if (wError) messages.push('Вес от 0,5 до 500 кг');
  if (rError) messages.push('Повторы от 1 до 100');

  return {
    valid: messages.length === 0,
    exError,
    wError,
    rError,
    messages,
  };
}

export function getUniqueExercises(
  workouts: Workout[],
  templates: WorkoutTemplate[]
): string[] {
  const set = new Set<string>();
  for (const w of workouts) {
    for (const s of w.sets) {
      if (s.ex && s.ex.trim()) {
        set.add(s.ex.trim().toUpperCase());
      }
    }
  }
  for (const t of templates) {
    if (t.exercises) {
      for (const e of t.exercises) {
        if (e.ex && e.ex.trim()) {
          set.add(e.ex.trim().toUpperCase());
        }
      }
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'));
}

export function filterExerciseSuggestions(
  query: string,
  allExercises: string[]
): string[] {
  const q = query.trim().toUpperCase();
  if (q.length < 2) return [];
  return allExercises
    .filter((ex) => ex.includes(q))
    .sort((a, b) => {
      const aStarts = a.startsWith(q) ? 0 : 1;
      const bStarts = b.startsWith(q) ? 0 : 1;
      return aStarts - bStarts || a.length - b.length;
    })
    .slice(0, 8);
}

export function buildTemplateFromWorkout(
  workout: Workout,
  existingTemplates: WorkoutTemplate[]
): WorkoutTemplate {
  const groups = groupSetsByExercise(workout.sets);
  const exercises: TemplateExercise[] = groups.map((g) => ({
    ex: g.name,
    sets: g.sets.map((s) => ({ w: s.w, r: s.r })),
  }));
  let name = workout.name.trim().toUpperCase() || 'ТРЕНИРОВКА';
  if (existingTemplates.some((t) => t.name === name)) {
    name = `${name} (КОПИЯ)`;
  }
  return {
    id: generateId(),
    name,
    createdAt: new Date().toISOString(),
    exercises,
  };
}

export function groupWorkoutsByMonthWeeks(
  workouts: Workout[],
  monthDate: Date
): WeekFolder[] {
  const monthKey = getMonthKey(monthDate);
  const monthWorkouts = workouts.filter(
    (w) => getMonthKey(new Date(w.date)) === monthKey
  );
  if (monthWorkouts.length === 0) return [];

  const weeksMap = new Map<string, { start: Date; workouts: Workout[] }>();
  for (const w of monthWorkouts) {
    const d = new Date(w.date);
    const key = getWeekKey(d);
    let entry = weeksMap.get(key);
    if (!entry) {
      entry = { start: getWeekStart(d), workouts: [] };
      weeksMap.set(key, entry);
    }
    entry.workouts.push(w);
  }

  return Array.from(weeksMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([weekKey, entry]) => {
      const end = new Date(entry.start);
      end.setDate(end.getDate() + 6);
      const sorted = [...entry.workouts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      return {
        weekKey,
        start: entry.start,
        end,
        label: formatDateRange(entry.start, end),
        workouts: sorted,
      };
    });
}

export const YEAR_WINDOW_SIZE = 5;

export function shiftPeriodDate(
  date: Date,
  period: PeriodType,
  offset: number
): Date {
  if (period === 'week') {
    const next = new Date(date);
    next.setDate(next.getDate() + offset * 7);
    return next;
  }
  if (period === 'month') {
    // Anchor day to 1 so 31 Jan + 1 month never overflows into March
    return new Date(date.getFullYear(), date.getMonth() + offset, 1);
  }
  return new Date(date.getFullYear() + offset, 0, 1);
}

export function calculatePeriodStats(
  workouts: Workout[],
  period: PeriodType,
  viewDate: Date
): PeriodStats {
  const view = new Date(viewDate);
  const bars: ChartBarDatum[] = [];
  let periodLabel = '';
  let periodStart: Date;
  let periodEnd: Date;

  if (period === 'week') {
    const start = getWeekStart(view);
    const endExclusive = new Date(start);
    endExclusive.setDate(start.getDate() + 7);
    periodStart = new Date(start);
    periodEnd = new Date(endExclusive.getTime() - 1);

    const dayValues = [0, 0, 0, 0, 0, 0, 0];
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    for (const w of workouts) {
      const d = new Date(w.date);
      if (d >= start && d < endExclusive) {
        const idx = (d.getDay() + 6) % 7;
        dayValues[idx] += w.vol || 0;
        dayCounts[idx] += 1;
      }
    }

    const labels = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    const maxVal = Math.max(1, ...dayValues);

    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      const filterStart = new Date(day);
      filterStart.setHours(0, 0, 0, 0);
      const filterEnd = new Date(day);
      filterEnd.setHours(23, 59, 59, 999);

      const v = dayValues[i];
      bars.push({
        label: labels[i],
        value: v,
        count: dayCounts[i],
        heightPercent: v === 0 ? 4 : Math.max((v / maxVal) * 100, 8),
        dateIso: day.toISOString(),
        tooltipDate: day.toLocaleDateString('ru-RU', {
          day: '2-digit',
          month: 'short',
        }),
        filterStart,
        filterEnd,
      });
    }

    periodLabel = formatDateRange(periodStart, periodEnd);
  } else if (period === 'month') {
    const year = view.getFullYear();
    const month = view.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    periodStart = new Date(year, month, 1, 0, 0, 0, 0);
    periodEnd = new Date(year, month, daysInMonth, 23, 59, 59, 999);

    // Split month into Mon–Sun calendar week slices clipped to [1..daysInMonth]
    const weekRanges: { startDay: number; endDay: number }[] = [];
    let dayCursor = 1;
    while (dayCursor <= daysInMonth) {
      const d = new Date(year, month, dayCursor);
      const dayOfWeekMon0 = (d.getDay() + 6) % 7; // Mon=0 .. Sun=6
      const daysUntilSunday = 6 - dayOfWeekMon0;
      const endDay = Math.min(daysInMonth, dayCursor + daysUntilSunday);
      weekRanges.push({ startDay: dayCursor, endDay });
      dayCursor = endDay + 1;
    }

    const weekValues = new Array<number>(weekRanges.length).fill(0);
    const weekCounts = new Array<number>(weekRanges.length).fill(0);
    for (const w of workouts) {
      const d = new Date(w.date);
      if (d >= periodStart && d <= periodEnd) {
        const dayNum = d.getDate();
        const idx = weekRanges.findIndex(
          (r) => dayNum >= r.startDay && dayNum <= r.endDay
        );
        if (idx !== -1) {
          weekValues[idx] += w.vol || 0;
          weekCounts[idx] += 1;
        }
      }
    }

    const maxVal = Math.max(1, ...weekValues);
    for (let i = 0; i < weekRanges.length; i++) {
      const { startDay, endDay } = weekRanges[i];
      const filterStart = new Date(year, month, startDay, 0, 0, 0, 0);
      const filterEnd = new Date(year, month, endDay, 23, 59, 59, 999);
      const v = weekValues[i];
      const label = startDay === endDay ? String(startDay) : `${startDay}–${endDay}`;
      const tooltipDate =
        startDay === endDay
          ? filterStart.toLocaleDateString('ru-RU', {
              day: '2-digit',
              month: 'short',
            })
          : formatDateRange(filterStart, filterEnd);

      bars.push({
        label,
        value: v,
        count: weekCounts[i],
        heightPercent: v === 0 ? 4 : Math.max((v / maxVal) * 100, 8),
        dateIso: filterStart.toISOString(),
        tooltipDate,
        filterStart,
        filterEnd,
      });
    }

    periodLabel = formatMonthLabel(periodStart);
  } else {
    const year = view.getFullYear();
    periodStart = new Date(year, 0, 1, 0, 0, 0, 0);
    periodEnd = new Date(year, 11, 31, 23, 59, 59, 999);

    const monthValues = new Array<number>(12).fill(0);
    const monthCounts = new Array<number>(12).fill(0);
    for (const w of workouts) {
      const d = new Date(w.date);
      if (d.getFullYear() === year) {
        const m = d.getMonth();
        monthValues[m] += w.vol || 0;
        monthCounts[m] += 1;
      }
    }

    const labels = [
      'Янв',
      'Фев',
      'Мар',
      'Апр',
      'Май',
      'Июн',
      'Июл',
      'Авг',
      'Сен',
      'Окт',
      'Ноя',
      'Дек',
    ];
    const maxVal = Math.max(1, ...monthValues);

    for (let m = 0; m < 12; m++) {
      const filterStart = new Date(year, m, 1, 0, 0, 0, 0);
      const filterEnd = new Date(year, m + 1, 0, 23, 59, 59, 999);
      const v = monthValues[m];
      bars.push({
        label: labels[m],
        value: v,
        count: monthCounts[m],
        heightPercent: v === 0 ? 4 : Math.max((v / maxVal) * 100, 8),
        dateIso: filterStart.toISOString(),
        tooltipDate: `${labels[m]} ${year}`,
        filterStart,
        filterEnd,
      });
    }

    periodLabel = String(year);
  }

  const total = bars.reduce((sum, b) => sum + b.value, 0);
  const workoutCount = bars.reduce((sum, b) => sum + b.count, 0);
  return { bars, total, workoutCount, periodLabel, periodStart, periodEnd };
}

export function formatShortDate(dateIso: string): string {
  const dt = new Date(dateIso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt
    .toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    .replace(/\s*г\.?$/i, '');
}

export function calculateExerciseBreakdown(
  workouts: Workout[],
  start: Date,
  end: Date
): ExerciseBreakdownItem[] {
  const map = new Map<
    string,
    { tonnage: number; maxWeight: number; maxWeightReps: number }
  >();

  for (const w of workouts) {
    const d = new Date(w.date);
    if (d >= start && d <= end) {
      for (const s of w.sets) {
        const name = s.ex?.trim().toUpperCase();
        if (!name || s.w <= 0 || s.r <= 0) continue;
        let entry = map.get(name);
        if (!entry) {
          entry = { tonnage: 0, maxWeight: 0, maxWeightReps: 0 };
          map.set(name, entry);
        }
        entry.tonnage += s.w * s.r;
        if (
          s.w > entry.maxWeight ||
          (s.w === entry.maxWeight && s.r > entry.maxWeightReps)
        ) {
          entry.maxWeight = s.w;
          entry.maxWeightReps = s.r;
        }
      }
    }
  }

  if (map.size === 0) return [];

  const sorted = Array.from(map.entries()).sort(
    (a, b) => b[1].tonnage - a[1].tonnage
  );
  const maxTonnage = sorted[0][1].tonnage || 1;

  return sorted.map(([name, data]) => ({
    name,
    tonnage: data.tonnage,
    percent: (data.tonnage / maxTonnage) * 100,
    maxWeight: data.maxWeight,
    maxWeightReps: data.maxWeightReps,
  }));
}

export function calculateExerciseRecords(
  workouts: Workout[]
): ExerciseRecordItem[] {
  const map = new Map<string, ExerciseRecordItem>();

  for (const w of workouts) {
    const workoutTime = new Date(w.date).getTime();
    for (const s of w.sets) {
      const name = s.ex?.trim().toUpperCase();
      if (!name || s.w <= 0 || s.r <= 0) continue;

      const existing = map.get(name);
      if (!existing) {
        map.set(name, {
          name,
          maxWeight: s.w,
          maxWeightReps: s.r,
          achievedAt: w.date,
        });
        continue;
      }

      if (
        s.w > existing.maxWeight ||
        (s.w === existing.maxWeight && s.r > existing.maxWeightReps)
      ) {
        existing.maxWeight = s.w;
        existing.maxWeightReps = s.r;
        existing.achievedAt = w.date;
      } else if (
        s.w === existing.maxWeight &&
        s.r === existing.maxWeightReps &&
        workoutTime > new Date(existing.achievedAt).getTime()
      ) {
        existing.achievedAt = w.date;
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      b.maxWeight - a.maxWeight ||
      b.maxWeightReps - a.maxWeightReps ||
      a.name.localeCompare(b.name, 'ru')
  );
}

export function parseStoredData(raw: string | null): StoredWorkoutData {
  if (!raw) return { workouts: [], templates: [] };
  try {
    const parsed = JSON.parse(raw);
    const workouts: Workout[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.workouts)
        ? parsed.workouts
        : [];
    const templates: WorkoutTemplate[] = Array.isArray(parsed?.templates)
      ? parsed.templates
      : [];

    for (const w of workouts) {
      if (Array.isArray(w.sets)) {
        for (const s of w.sets) {
          if (!s.id) s.id = generateId();
        }
      } else {
        w.sets = [];
      }
    }
    return { workouts, templates };
  } catch {
    return { workouts: [], templates: [] };
  }
}

export function loadStoredData(): StoredWorkoutData {
  try {
    return parseStoredData(localStorage.getItem(STORAGE_KEY));
  } catch {
    return { workouts: [], templates: [] };
  }
}

export function saveStoredData(data: StoredWorkoutData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function pluralizeWorkouts(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} тренировка`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} тренировки`;
  }
  return `${count} тренировок`;
}

export function pluralizeSets(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} подход`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} подхода`;
  }
  return `${count} подходов`;
}

export function moveArrayItem<T>(
  items: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function formatTemplateExerciseSummary(
  sets: { w: number; r: number }[]
): string {
  if (sets.length === 0) return 'Нет подходов';
  const weights = sets.map((s) => s.w).filter((w) => w > 0);
  const setsLabel = pluralizeSets(sets.length);
  if (weights.length === 0) return setsLabel;
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const weightText =
    minW === maxW
      ? `${formatWeight(minW)} кг`
      : `${formatWeight(minW)}–${formatWeight(maxW)} кг`;
  return `${setsLabel} · ${weightText}`;
}
