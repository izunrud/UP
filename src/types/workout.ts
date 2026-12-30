export interface WorkoutSet {
  id: string;
  ex: string;
  w: number;
  r: number;
}

export interface Workout {
  id: number;
  date: string;
  name: string;
  sets: WorkoutSet[];
  vol: number;
  max: number;
}

export interface TemplateSet {
  w: number;
  r: number;
}

export interface TemplateExercise {
  ex: string;
  sets: TemplateSet[];
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  createdAt?: string;
  exercises: TemplateExercise[];
}

export interface StoredWorkoutData {
  workouts: Workout[];
  templates: WorkoutTemplate[];
}

export type ActiveTab = 'workout' | 'history' | 'progress';

export type PeriodType = 'week' | 'month' | 'year';

export interface ExerciseGroup {
  name: string;
  sets: WorkoutSet[];
  tonnage: number;
}

export interface WeekFolder {
  weekKey: string;
  start: Date;
  end: Date;
  label: string;
  workouts: Workout[];
}

export interface ChartBarDatum {
  label: string;
  value: number;
  count: number;
  heightPercent: number;
  dateIso: string;
  tooltipDate: string;
  filterStart: Date;
  filterEnd: Date;
}

export interface PeriodStats {
  bars: ChartBarDatum[];
  total: number;
  workoutCount: number;
  periodLabel: string;
  periodStart: Date;
  periodEnd: Date;
}

export interface ExerciseBreakdownItem {
  name: string;
  tonnage: number;
  percent: number;
  maxWeight: number;
  maxWeightReps: number;
}

export interface ExerciseRecordItem {
  name: string;
  maxWeight: number;
  maxWeightReps: number;
  achievedAt: string;
}

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  destructive?: boolean;
  confirmLabel?: string;
  onConfirm: (() => void) | null;
}
