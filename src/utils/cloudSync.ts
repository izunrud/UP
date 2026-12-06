import type {
  TemplateExercise,
  Workout,
  WorkoutSet,
  WorkoutTemplate,
} from '../types/workout';
import { calcWorkoutMetrics } from './workoutLogic';

// Verbatim constraints synchronized with firebase-blueprint.json & firestore.rules
export const MAX_ID_LEN = 128;
export const MAX_NAME_LEN = 100;
export const MAX_DISPLAY_NAME_LEN = 120;
export const MAX_PHOTO_URL_LEN = 500;
export const MAX_ISO_LEN = 40;
export const MAX_SET_ID_LEN = 64;
export const MAX_WORKOUT_SETS = 150;
export const MAX_TEMPLATE_EXERCISES = 50;
export const MAX_TEMPLATE_SETS = 30;
export const MAX_WEIGHT = 10000;
export const MAX_REPS = 1000;
export const MAX_VOL = 10000000;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeDocId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_ID_LEN);
  if (cleaned.length > 0 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now().toString(36)}`;
}

export function sanitizeIsoDate(raw?: string): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (ISO_PATTERN.test(trimmed) && trimmed.length <= MAX_ISO_LEN) {
      return trimmed;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return new Date().toISOString();
}

export function sanitizeText(
  raw: string | null | undefined,
  maxLen: number,
  fallback = ''
): string {
  const trimmed = (raw ?? '').trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeWorkoutSets(sets: WorkoutSet[]): WorkoutSet[] {
  const out: WorkoutSet[] = [];
  for (let i = 0; i < sets.length && out.length < MAX_WORKOUT_SETS; i++) {
    const s = sets[i];
    if (!s) continue;
    const ex = sanitizeText(s.ex, MAX_NAME_LEN, 'УПРАЖНЕНИЕ');
    const id = sanitizeDocId(String(s.id || `s${i + 1}`), 's').slice(
      0,
      MAX_SET_ID_LEN
    );
    const w = clampNumber(Number(s.w), 0, MAX_WEIGHT);
    const r = Math.round(clampNumber(Number(s.r), 1, MAX_REPS));
    out.push({ id, ex, w, r });
  }
  return out;
}

export function sanitizeTemplateExercises(
  exercises: TemplateExercise[]
): TemplateExercise[] {
  const out: TemplateExercise[] = [];
  for (
    let i = 0;
    i < exercises.length && out.length < MAX_TEMPLATE_EXERCISES;
    i++
  ) {
    const item = exercises[i];
    if (!item) continue;
    const ex = sanitizeText(item.ex, MAX_NAME_LEN, 'УПРАЖНЕНИЕ');
    const rawSets = Array.isArray(item.sets) ? item.sets : [];
    const sets = rawSets.slice(0, MAX_TEMPLATE_SETS).map((s) => ({
      w: clampNumber(Number(s.w), 0, MAX_WEIGHT),
      r: Math.round(clampNumber(Number(s.r), 1, MAX_REPS)),
    }));
    out.push({ ex, sets });
  }
  return out;
}

export interface CloudWorkoutCreatePayload {
  uid: string;
  workoutId: number;
  date: string;
  name: string;
  sets: WorkoutSet[];
  vol: number;
  max: number;
}

export interface CloudWorkoutUpdatePayload {
  name: string;
  sets: WorkoutSet[];
  vol: number;
  max: number;
}

export function buildCloudWorkoutCreate(
  uid: string,
  workout: Workout
): { docId: string; payload: CloudWorkoutCreatePayload } {
  const safeWorkoutId =
    Number.isFinite(workout.id) && workout.id > 0
      ? Math.trunc(workout.id)
      : Date.now();
  const sets = sanitizeWorkoutSets(workout.sets);
  const metrics = calcWorkoutMetrics(sets);
  return {
    docId: String(safeWorkoutId),
    payload: {
      uid: sanitizeDocId(uid, 'u'),
      workoutId: safeWorkoutId,
      date: sanitizeIsoDate(workout.date),
      name: sanitizeText(workout.name, MAX_NAME_LEN, 'ТРЕНИРОВКА'),
      sets,
      vol: clampNumber(metrics.vol, 0, MAX_VOL),
      max: clampNumber(metrics.max, 0, MAX_WEIGHT),
    },
  };
}

export function buildCloudWorkoutUpdate(
  workout: Pick<Workout, 'name' | 'sets'>
): CloudWorkoutUpdatePayload {
  const sets = sanitizeWorkoutSets(workout.sets);
  const metrics = calcWorkoutMetrics(sets);
  return {
    name: sanitizeText(workout.name, MAX_NAME_LEN, 'ТРЕНИРОВКА'),
    sets,
    vol: clampNumber(metrics.vol, 0, MAX_VOL),
    max: clampNumber(metrics.max, 0, MAX_WEIGHT),
  };
}

export interface CloudTemplateCreatePayload {
  uid: string;
  templateId: string;
  name: string;
  createdAtIso?: string;
  exercises: TemplateExercise[];
}

export interface CloudTemplateUpdatePayload {
  name: string;
  exercises: TemplateExercise[];
  createdAtIso?: string;
}

export function buildCloudTemplateCreate(
  uid: string,
  template: WorkoutTemplate
): { docId: string; payload: CloudTemplateCreatePayload } {
  const docId = sanitizeDocId(template.id, 'tpl');
  const payload: CloudTemplateCreatePayload = {
    uid: sanitizeDocId(uid, 'u'),
    templateId: docId,
    name: sanitizeText(template.name, MAX_NAME_LEN, 'ШАБЛОН'),
    exercises: sanitizeTemplateExercises(template.exercises),
  };
  if (template.createdAt) {
    payload.createdAtIso = sanitizeIsoDate(template.createdAt);
  }
  return { docId, payload };
}

export function buildCloudTemplateUpdate(
  template: WorkoutTemplate
): CloudTemplateUpdatePayload {
  const payload: CloudTemplateUpdatePayload = {
    name: sanitizeText(template.name, MAX_NAME_LEN, 'ШАБЛОН'),
    exercises: sanitizeTemplateExercises(template.exercises),
  };
  if (template.createdAt) {
    payload.createdAtIso = sanitizeIsoDate(template.createdAt);
  }
  return payload;
}

export function findUnsyncedLocalWorkouts(
  localWorkouts: Workout[],
  cloudWorkouts: Workout[]
): Workout[] {
  const cloudIds = new Set(cloudWorkouts.map((w) => Math.trunc(w.id)));
  return localWorkouts.filter((w) => !cloudIds.has(Math.trunc(w.id)));
}

export function findUnsyncedLocalTemplates(
  localTemplates: WorkoutTemplate[],
  cloudTemplates: WorkoutTemplate[]
): WorkoutTemplate[] {
  const cloudIds = new Set(cloudTemplates.map((t) => sanitizeDocId(t.id)));
  return localTemplates.filter((t) => !cloudIds.has(sanitizeDocId(t.id)));
}

export function sortWorkoutsChronologically(workouts: Workout[]): Workout[] {
  return [...workouts].sort((a, b) => {
    const timeDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (timeDiff !== 0) return timeDiff;
    return a.id - b.id;
  });
}
