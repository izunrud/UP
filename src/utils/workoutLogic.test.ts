import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTemplateFromWorkout,
  calcWorkoutMetrics,
  calculateExerciseBreakdown,
  calculateExerciseRecords,
  calculatePeriodStats,
  filterExerciseSuggestions,
  formatTemplateExerciseSummary,
  formatTonnage,
  getUniqueExercises,
  getWeekKey,
  groupSetsByExercise,
  groupWorkoutsByMonthWeeks,
  moveArrayItem,
  parseDecimalInput,
  parseStoredData,
  pluralizeSets,
  pluralizeWorkouts,
  shiftPeriodDate,
  validateSetInput,
} from './workoutLogic';
import type { Workout, WorkoutTemplate } from '../types/workout';

test('formatTonnage formats kilograms and tons cleanly in Russian', () => {
  assert.equal(formatTonnage(0), '0 кг');
  assert.equal(formatTonnage(-10), '0 кг');
  assert.equal(formatTonnage(650), '650 кг');
  assert.equal(formatTonnage(1000), '1 т');
  assert.equal(formatTonnage(2450), '2,5 т');
  assert.equal(formatTonnage(3200), '3,2 т');
});

test('validateSetInput enforces exercise name, weight, and rep bounds', () => {
  const ok = validateSetInput('Жим лежа', 80, 10);
  assert.equal(ok.valid, true);
  assert.equal(ok.messages.length, 0);

  const badAll = validateSetInput('Ж', 0, 150);
  assert.equal(badAll.valid, false);
  assert.equal(badAll.exError, true);
  assert.equal(badAll.wError, true);
  assert.equal(badAll.rError, true);
  assert.equal(badAll.messages.length, 3);

  const overWeight = validateSetInput('Присед', 501, 5);
  assert.equal(overWeight.valid, false);
  assert.equal(overWeight.wError, true);
});

test('calcWorkoutMetrics and groupSetsByExercise preserve insertion order and sum tonnage', () => {
  const sets = [
    { id: '1', ex: 'ЖИМ ЛЕЖА', w: 80, r: 10 },
    { id: '2', ex: 'ПРИСЕД', w: 100, r: 8 },
    { id: '3', ex: 'ЖИМ ЛЕЖА', w: 85, r: 8 },
  ];

  const metrics = calcWorkoutMetrics(sets);
  assert.equal(metrics.vol, 800 + 800 + 680);
  assert.equal(metrics.max, 100);

  const groups = groupSetsByExercise(sets);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].name, 'ЖИМ ЛЕЖА');
  assert.equal(groups[0].sets.length, 2);
  assert.equal(groups[0].tonnage, 1480);
  assert.equal(groups[1].name, 'ПРИСЕД');
  assert.equal(groups[1].tonnage, 800);
});

test('autocomplete prioritizes prefix matches and limits results', () => {
  const workouts: Workout[] = [
    {
      id: 1,
      date: '2026-12-06T10:00:00.000Z',
      name: 'ГРУДЬ',
      vol: 1600,
      max: 80,
      sets: [
        { id: 'a', ex: 'ЖИМ ГАНТЕЛЕЙ', w: 30, r: 10 },
        { id: 'b', ex: 'АРМЕЙСКИЙ ЖИМ', w: 50, r: 10 },
        { id: 'c', ex: 'ЖИМ ЛЕЖА', w: 80, r: 10 },
      ],
    },
  ];
  const templates: WorkoutTemplate[] = [
    {
      id: 't1',
      name: 'НОГИ',
      exercises: [{ ex: 'ЖИМ НОГАМИ', sets: [{ w: 150, r: 12 }] }],
    },
  ];

  const all = getUniqueExercises(workouts, templates);
  assert.equal(all.length, 4);

  const matches = filterExerciseSuggestions('жим', all);
  assert.equal(matches.length, 4);
  assert.equal(matches[0], 'ЖИМ ЛЕЖА'); // shortest prefix match
  assert.equal(matches[3], 'АРМЕЙСКИЙ ЖИМ'); // substring match comes after prefix matches
  assert.deepEqual(filterExerciseSuggestions('ж', all), []);
});

test('buildTemplateFromWorkout appends (КОПИЯ) when template name already exists', () => {
  const workout: Workout = {
    id: 10,
    date: '2026-12-06T10:00:00.000Z',
    name: 'СПИНА',
    vol: 1000,
    max: 50,
    sets: [{ id: 's1', ex: 'ТЯГА БЛОКА', w: 50, r: 20 }],
  };
  const first = buildTemplateFromWorkout(workout, []);
  assert.equal(first.name, 'СПИНА');
  assert.equal(first.exercises[0].ex, 'ТЯГА БЛОКА');

  const second = buildTemplateFromWorkout(workout, [first]);
  assert.equal(second.name, 'СПИНА (КОПИЯ)');
});

test('history week grouping and statistics period calculations aggregate accurately', () => {
  const workouts: Workout[] = [
    {
      id: 1,
      date: '2026-12-01T12:00:00.000Z', // Tuesday
      name: 'ВЕРХ',
      vol: 2400,
      max: 80,
      sets: [
        { id: '1', ex: 'ЖИМ ЛЕЖА', w: 80, r: 10 },
        { id: '2', ex: 'ЖИМ ЛЕЖА', w: 80, r: 10 },
        { id: '3', ex: 'ТЯГА В НАКЛОНЕ', w: 80, r: 10 },
      ],
    },
    {
      id: 2,
      date: '2026-12-06T12:00:00.000Z', // Sunday same week
      name: 'НИЗ',
      vol: 3000,
      max: 100,
      sets: [{ id: '4', ex: 'ПРИСЕД', w: 100, r: 30 }],
    },
  ];

  const folders = groupWorkoutsByMonthWeeks(workouts, new Date(2026, 11, 6));
  assert.equal(folders.length, 1);
  assert.equal(folders[0].workouts.length, 2);
  assert.equal(folders[0].workouts[0].id, 2); // newest first

  const weekStats = calculatePeriodStats(
    workouts,
    'week',
    new Date(2026, 11, 6)
  );
  assert.equal(weekStats.bars.length, 7);
  assert.equal(weekStats.total, 5400);
  assert.equal(weekStats.workoutCount, 2);
  assert.equal(weekStats.bars[1].value, 2400); // Tuesday
  assert.equal(weekStats.bars[1].count, 1);
  assert.equal(weekStats.bars[6].value, 3000); // Sunday
  assert.equal(weekStats.bars[6].count, 1);

  const breakdown = calculateExerciseBreakdown(
    workouts,
    weekStats.periodStart,
    weekStats.periodEnd
  );
  assert.equal(breakdown[0].name, 'ПРИСЕД');
  assert.equal(breakdown[0].tonnage, 3000);
  assert.equal(breakdown[0].percent, 100);
  assert.equal(breakdown[1].name, 'ЖИМ ЛЕЖА');
  assert.equal(breakdown[1].tonnage, 1600);

  const monthStats = calculatePeriodStats(
    workouts,
    'month',
    new Date(2026, 11, 6)
  );
  assert.equal(monthStats.bars.length, 5); // Dec 2026 has 5 calendar week slices (1-6, 7-13, 14-20, 21-27, 28-31)
  assert.equal(monthStats.periodLabel, 'Декабрь 2026');
  assert.equal(monthStats.bars[0].label, '1–6');
  assert.equal(monthStats.bars[0].value, 5400);
  assert.equal(monthStats.bars[0].count, 2);
  assert.equal(monthStats.total, 5400);
  assert.equal(monthStats.workoutCount, 2);

  const prevMonth = shiftPeriodDate(new Date(2026, 2, 31), 'month', -1); // Mar 31 -> Feb 1 (no overflow)
  assert.equal(prevMonth.getFullYear(), 2026);
  assert.equal(prevMonth.getMonth(), 1);
  assert.equal(prevMonth.getDate(), 1);

  const multiYearWorkouts: Workout[] = [
    ...workouts,
    {
      id: 3,
      date: '2026-05-10T12:00:00.000Z',
      name: 'СПИНА',
      vol: 4000,
      max: 120,
      sets: [{ id: '5', ex: 'СТАНОВАЯ', w: 120, r: 33 }],
    },
  ];
  const yearStats = calculatePeriodStats(
    multiYearWorkouts,
    'year',
    new Date(2026, 11, 6)
  );
  assert.equal(yearStats.bars.length, 12);
  assert.equal(yearStats.periodLabel, '2026');
  assert.equal(yearStats.bars[0].label, 'Янв');
  assert.equal(yearStats.bars[4].value, 4000); // May
  assert.equal(yearStats.bars[11].label, 'Дек');
  assert.equal(yearStats.bars[11].value, 5400);
  assert.equal(yearStats.bars[11].count, 2);
  assert.equal(yearStats.total, 9400);
  assert.equal(yearStats.workoutCount, 3);

  const prevYear = shiftPeriodDate(new Date(2026, 11, 30), 'year', -1);
  assert.equal(prevYear.getFullYear(), 2025);

  // ISO year-boundary week key monotonicity (Dec 29, 2025 must sort after Dec 1, 2025)
  assert.ok(
    getWeekKey(new Date(2025, 11, 29)) > getWeekKey(new Date(2025, 11, 1))
  );
  assert.equal(parseDecimalInput('82,5'), 82.5);
});

test('parseStoredData supports legacy array format and ensures set ids', () => {
  const legacy = JSON.stringify([
    {
      id: 1,
      date: '2026-12-06T12:00:00.000Z',
      name: 'ТЕСТ',
      vol: 100,
      max: 10,
      sets: [{ ex: 'ОТЖИМАНИЯ', w: 10, r: 10 }],
    },
  ]);
  const parsed = parseStoredData(legacy);
  assert.equal(parsed.workouts.length, 1);
  assert.ok(parsed.workouts[0].sets[0].id.length > 0);
  assert.deepEqual(parsed.templates, []);
});

test('pluralizeWorkouts formats Russian count labels accurately', () => {
  assert.equal(pluralizeWorkouts(1), '1 тренировка');
  assert.equal(pluralizeWorkouts(2), '2 тренировки');
  assert.equal(pluralizeWorkouts(5), '5 тренировок');
  assert.equal(pluralizeWorkouts(11), '11 тренировок');
  assert.equal(pluralizeWorkouts(21), '21 тренировка');
});

test('template editor helpers pluralize sets, format summary, and reorder items safely', () => {
  assert.equal(pluralizeSets(1), '1 подход');
  assert.equal(pluralizeSets(3), '3 подхода');
  assert.equal(pluralizeSets(5), '5 подходов');
  assert.equal(pluralizeSets(12), '12 подходов');

  assert.equal(formatTemplateExerciseSummary([]), 'Нет подходов');
  assert.equal(
    formatTemplateExerciseSummary([
      { w: 80, r: 10 },
      { w: 80, r: 8 },
    ]),
    '2 подхода · 80 кг'
  );
  assert.equal(
    formatTemplateExerciseSummary([
      { w: 60, r: 12 },
      { w: 82.5, r: 8 },
    ]),
    '2 подхода · 60–82,5 кг'
  );

  assert.deepEqual(moveArrayItem(['A', 'B', 'C'], 2, 0), ['C', 'A', 'B']);
  assert.deepEqual(moveArrayItem(['A', 'B', 'C'], 0, 1), ['B', 'A', 'C']);
  assert.deepEqual(moveArrayItem(['A', 'B'], 0, -1), ['A', 'B']);
});

test('calculateExerciseRecords and breakdown track max weight and max reps at that exact weight', () => {
  const workouts: Workout[] = [
    {
      id: 1,
      date: '2026-11-01T10:00:00.000Z',
      name: 'ГРУДЬ',
      vol: 1460,
      max: 100,
      sets: [
        { id: '1', ex: 'Жим лежа', w: 80, r: 12 },
        { id: '2', ex: 'ЖИМ ЛЕЖА', w: 100, r: 5 },
      ],
    },
    {
      id: 2,
      date: '2026-12-10T10:00:00.000Z',
      name: 'ГРУДЬ 2',
      vol: 1400,
      max: 100,
      sets: [
        { id: '3', ex: 'ЖИМ ЛЕЖА', w: 100, r: 8 },
        { id: '4', ex: 'ЖИМ ЛЕЖА', w: 100, r: 6 },
      ],
    },
    {
      id: 3,
      date: '2026-12-15T10:00:00.000Z',
      name: 'НОГИ',
      vol: 1250,
      max: 125,
      sets: [
        { id: '5', ex: 'ПРИСЕД', w: 125, r: 5 },
        { id: '6', ex: 'ПРИСЕД', w: 125, r: 5 },
      ],
    },
  ];

  const records = calculateExerciseRecords(workouts);
  assert.equal(records.length, 2);
  assert.equal(records[0].name, 'ПРИСЕД');
  assert.equal(records[0].maxWeight, 125);
  assert.equal(records[0].maxWeightReps, 5);
  assert.equal(records[0].achievedAt, '2026-12-15T10:00:00.000Z');

  assert.equal(records[1].name, 'ЖИМ ЛЕЖА');
  assert.equal(records[1].maxWeight, 100);
  assert.equal(records[1].maxWeightReps, 8); // max reps at 100 kg, not 12 at 80 kg
  assert.equal(records[1].achievedAt, '2026-12-10T10:00:00.000Z');

  const decBreakdown = calculateExerciseBreakdown(
    workouts,
    new Date('2026-12-01T00:00:00.000Z'),
    new Date('2026-12-31T23:59:59.999Z')
  );
  const bench = decBreakdown.find((i) => i.name === 'ЖИМ ЛЕЖА');
  assert.ok(bench);
  assert.equal(bench.maxWeight, 100);
  assert.equal(bench.maxWeightReps, 8);
});
