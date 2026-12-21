/**
 * All plan math lives here. Pure functions, no React, no DOM.
 * Values are clamped so the UI can never feed in an impossible plan.
 */

export const KCAL_PER_KG_FAT = 7700;

export type Sex = 'male' | 'female';
export type ActivityKey = 'sedentary' | 'light' | 'moderate' | 'high' | 'extreme';
export type GoalMode = 'weight' | 'bodyfat';
export type PaceKey = 'slow' | 'medium' | 'fast';
export type WorkoutType = 'strength' | 'bodyweight' | 'moderate_cardio' | 'hiit';
export type StepsMode = 'extra' | 'total';

export const ACTIVITY_FACTORS: Record<ActivityKey, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
  extreme: 1.9,
};

export const PACE_PRESETS: { key: PaceKey; pct: number }[] = [
  { key: 'slow', pct: 0.25 },
  { key: 'medium', pct: 0.5 },
  { key: 'fast', pct: 1.0 },
];

export const PACE_MIN = 0.1;
export const PACE_MAX = 1.5;
export const BODY_FAT_FLOOR: Record<Sex, number> = { male: 5, female: 12 };
export const MIN_CALORIES: Record<Sex, number> = { male: 1500, female: 1200 };
export const BREAK_DAYS = 14;

export interface CalculatorInput {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityKey;
  calibrationMultiplier: number;
  knowsBodyFat: boolean;
  bodyFatPct: number;
  goalMode: GoalMode;
  targetWeightKg: number;
  targetBodyFatPct: number;
  startDate: string; // ISO yyyy-mm-dd
  pacePct: number; // % of body weight per week
  extraSteps: number;
  stepsMode: StepsMode;
  workoutsPerWeek: number;
  workoutMinutes: number;
  workoutType: WorkoutType;
  muscleAdvanced: boolean;
  lateStage: boolean;
  lostOver10Pct: boolean;
}

export interface PlanStage {
  kind: 'deficit' | 'break';
  label: 'phase1' | 'phase2' | 'break';
  start: Date;
  end: Date;
  days: number;
  weeks: number;
  dailyKcal: number;
}

export type EnergyStatus = 'low' | 'moderate' | 'optimal';
export type WarningKey =
  | 'aggressive'
  | 'lowCalories'
  | 'lowBodyFat'
  | 'goalClamped'
  | 'longPlan'
  | 'stepCap';

export interface CalcResult {
  bmr: number;
  tdee: number;
  activityFactor: number;
  bodyFatPct: number;
  bodyFatEstimated: boolean;
  leanMassKg: number;
  fatMassKg: number;
  targetWeightKg: number;
  goalBodyFatPct: number;
  kgToLose: number;
  totalKcal: number;
  pacePct: number;
  kgPerWeek: number;
  dailyDeficit: number;
  dailyCalories: number;
  extraKcalPerDay: number;
  lifestyleKcal: number;
  baselineKcal: number;
  tefKcal: number;
  workoutKcal: number;
  stepsKcal: number;
  calibrationMultiplier: number;
  targetCalories: number;
  adjustedCalories: number;
  proteinG: number;
  kcalPerKg: number;
  energyStatus: EnergyStatus;
  deficitDays: number;
  breakDays: number;
  totalDays: number;
  startDate: Date;
  finishDate: Date;
  stages: PlanStage[];
  slowDownNearEnd: boolean;
  paceLimited: boolean;
  goalClamped: boolean;
  minSafeWeightKg: number;
  warnings: WarningKey[];
}

const DAY_MS = 86_400_000;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const round = (value: number, digits = 0): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  const date = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function todayIso(): string {
  const now = new Date();
  return toIsoDate(
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
  );
}

/** Mifflin-St Jeor basal metabolic rate. */
export function mifflinStJeor(input: {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
}): number {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  return base + (input.sex === 'male' ? 5 : -161);
}

/** Deurenberg body-fat estimate from BMI, age and sex. */
export function estimateBodyFat(
  bmi: number,
  age: number,
  sex: Sex,
): number {
  const value = 1.2 * bmi + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4;
  return clamp(value, 3, 65);
}

export function activityFactorWithModifiers(
  input: Pick<CalculatorInput, 'activity' | 'muscleAdvanced' | 'lateStage' | 'lostOver10Pct'>,
): { factor: number; multiplier: number } {
  const base = ACTIVITY_FACTORS[input.activity] ?? ACTIVITY_FACTORS.moderate;
  let multiplier = 1;
  if (input.muscleAdvanced) multiplier += 0.05;
  if (input.lateStage) multiplier -= 0.05;
  if (input.lostOver10Pct) multiplier -= 0.03;
  multiplier = clamp(multiplier, 0.85, 1.15);
  return { factor: base, multiplier };
}

/**
 * One weight is "safe" only if it keeps both BMI and body fat above a floor.
 */
export function minSafeWeight(heightCm: number, leanMassKg: number, sex: Sex): number {
  const bmiFloor = 18.5 * (heightCm / 100) ** 2;
  const fatFloor = leanMassKg / (1 - BODY_FAT_FLOOR[sex] / 100);
  return Math.max(bmiFloor, fatFloor);
}

export function calculate(input: CalculatorInput): CalcResult {
  const sex: Sex = input.sex === 'female' ? 'female' : 'male';
  const age = clamp(Math.round(input.age || 30), 14, 100);
  const heightCm = clamp(input.heightCm || 170, 120, 230);
  const weightKg = clamp(input.weightKg || 75, 30, 300);
  const pacePct = clamp(input.pacePct || 0.5, PACE_MIN, PACE_MAX);

  const bmi = weightKg / (heightCm / 100) ** 2;
  const estimated = estimateBodyFat(bmi, age, sex);
  const maxFat = 60;
  const bodyFatPct = clamp(
    input.knowsBodyFat ? input.bodyFatPct || estimated : estimated,
    BODY_FAT_FLOOR[sex] + 1,
    maxFat,
  );
  const bodyFatEstimated = !input.knowsBodyFat;
  const leanMassKg = weightKg * (1 - bodyFatPct / 100);
  const fatMassKg = weightKg - leanMassKg;

  // Body-fat-aware BMR (Katch-McArdle) blended with Mifflin-St Jeor guardrails.
  const msjBase = mifflinStJeor({ sex, age, heightCm, weightKg });
  const msj = msjBase * (input.muscleAdvanced ? 1.03 : 1);
  const km = 370 + 21.6 * leanMassKg;
  let blendedBmr = 0.6 * km + 0.4 * msj;
  blendedBmr = clamp(blendedBmr, msj * 0.8, msj * 1.2);
  const bmr = Math.round(blendedBmr);

  // Precision activity builder inputs.
  const stepsMode: StepsMode = input.stepsMode === 'total' ? 'total' : 'extra';
  const workoutsPerWeek = clamp(Math.round(input.workoutsPerWeek || 0), 0, 14);
  const workoutMinutes = clamp(Math.round(input.workoutMinutes || 30), 15, 180);
  const workoutType: WorkoutType = (
    ['strength', 'bodyweight', 'moderate_cardio', 'hiit'] as WorkoutType[]
  ).includes(input.workoutType)
    ? input.workoutType
    : 'moderate_cardio';

  const WORKOUT_MET: Record<WorkoutType, number> = {
    strength: 5,
    bodyweight: 6,
    moderate_cardio: 7,
    hiit: 9,
  };
  // Transparent, weight/intake-aware background model (no manual NEAT tier).
  // 1) A small documented non-exercise baseline covers fidgeting, posture and
  //    other movement not captured by the workout/step plan.
  // 2) TEF (thermic effect of food) scales with energy intake and protein:
  //    ~10% of energy plus a premium for protein's higher thermic cost.
  const AUTO_BASELINE_KCAL = 150;
  const workoutKcal = Math.round(
    (WORKOUT_MET[workoutType] * 3.5 * weightKg) / 200 * workoutMinutes * workoutsPerWeek / 7,
  );
  const rawSteps = clamp(input.extraSteps || 0, 0, 50000);
  const effectiveSteps = stepsMode === 'total' ? Math.max(0, rawSteps - 5000) : rawSteps;
  const stepsKcal = Math.round((weightKg * 5 * effectiveSteps) / 10000);

  const energyForTef = bmr + workoutKcal + stepsKcal;
  const baselineKcal = AUTO_BASELINE_KCAL;
  const tefKcal = Math.round(energyForTef * 0.1 + (weightKg * 2.0 * 4) * 0.15);
  const lifestyleKcal = baselineKcal + tefKcal;

  const calibrationMultiplier = clamp(input.calibrationMultiplier ?? 1, 0.5, 1.5);

  let tdee = bmr + lifestyleKcal + workoutKcal + stepsKcal;
  if (input.lateStage) tdee = Math.round(tdee * 0.95);
  if (input.lostOver10Pct) tdee = Math.round(tdee * 0.97);
  tdee = Math.round(tdee * calibrationMultiplier);

  const safeFloor = minSafeWeight(heightCm, leanMassKg, sex);
  const goalClampedTargets = { weight: false, bodyFat: false };

  // Resolve the goal.
  let targetWeightKg: number;
  let goalBodyFatPct: number;

  if (input.goalMode === 'bodyfat') {
    const maxTargetFat = bodyFatPct - 0.5;
    const requested = clamp(
      input.targetBodyFatPct,
      BODY_FAT_FLOOR[sex],
      Math.max(BODY_FAT_FLOOR[sex], maxTargetFat),
    );
    goalClampedTargets.bodyFat = Math.abs(requested - input.targetBodyFatPct) > 0.001;
    goalBodyFatPct = requested;
    // Assumes lean mass is held constant.
    targetWeightKg = leanMassKg / (1 - goalBodyFatPct / 100);
    if (targetWeightKg < safeFloor) {
      targetWeightKg = safeFloor;
      goalBodyFatPct = (1 - leanMassKg / targetWeightKg) * 100;
      goalClampedTargets.bodyFat = true;
    }
  } else {
    const requested = input.targetWeightKg || weightKg - 8;
    targetWeightKg = clamp(requested, weightKg - weightKg * 0.45, weightKg - 0.5);
    goalClampedTargets.weight = Math.abs(requested - targetWeightKg) > 0.001;
    if (targetWeightKg < safeFloor) {
      targetWeightKg = safeFloor;
      goalClampedTargets.weight = true;
    }
    targetWeightKg = Math.min(targetWeightKg, weightKg - 0.5);
    goalBodyFatPct = (1 - leanMassKg / targetWeightKg) * 100;
  }

  const kgToLose = Math.max(0.1, weightKg - targetWeightKg);
  goalBodyFatPct = clamp(
    (1 - leanMassKg / (weightKg - kgToLose)) * 100,
    BODY_FAT_FLOOR[sex],
    60,
  );
  const totalKcal = Math.round(kgToLose * KCAL_PER_KG_FAT);

  // Pace -> deficit, limited by a sane deficit ceiling and a calorie floor.
  const kgPerWeek = (weightKg * pacePct) / 100;
  const rawDeficit = (kgPerWeek * KCAL_PER_KG_FAT) / 7;
  const floor = MIN_CALORIES[sex];
  const maxDeficit = Math.max(0, Math.min(tdee * 0.35, tdee - floor));
  const dailyDeficit = Math.round(clamp(rawDeficit, 0, maxDeficit));
  const paceLimited = rawDeficit > maxDeficit + 1;
  const dailyCalories = Math.max(floor, Math.round(tdee - dailyDeficit));

  // Steps booster (single source of truth).
  const extraKcalPerDay = stepsKcal;
  const adjustedCalories = dailyCalories;

  const proteinG = Math.round(clamp(2.0 * (weightKg - kgToLose), 50, 320));
  const kcalPerKg = dailyCalories / weightKg;
  const energyStatus: EnergyStatus =
    kcalPerKg < 18 ? 'low' : kcalPerKg < 26 ? 'moderate' : 'optimal';

  const deficitDays = dailyDeficit > 0 ? Math.max(1, Math.ceil(totalKcal / dailyDeficit)) : 1;
  const breakDays = deficitDays >= 56 ? BREAK_DAYS : 0;
  const totalDays = deficitDays + breakDays;

  const startDate = parseIsoDate(input.startDate);
  const finishDate = addDays(startDate, totalDays);

  const stages: PlanStage[] = [];
  if (breakDays > 0) {
    const firstSlice = Math.round(deficitDays * 0.5);
    const secondSlice = deficitDays - firstSlice;
    const breakStart = addDays(startDate, firstSlice);
    stages.push({
      kind: 'deficit',
      label: 'phase1',
      start: startDate,
      end: breakStart,
      days: firstSlice,
      weeks: firstSlice / 7,
      dailyKcal: adjustedCalories,
    });
    stages.push({
      kind: 'break',
      label: 'break',
      start: breakStart,
      end: addDays(breakStart, breakDays),
      days: breakDays,
      weeks: breakDays / 7,
      dailyKcal: Math.round(tdee),
    });
    stages.push({
      kind: 'deficit',
      label: 'phase2',
      start: addDays(breakStart, breakDays),
      end: finishDate,
      days: secondSlice,
      weeks: secondSlice / 7,
      dailyKcal: adjustedCalories,
    });
  } else {
    stages.push({
      kind: 'deficit',
      label: 'phase1',
      start: startDate,
      end: finishDate,
      days: deficitDays,
      weeks: deficitDays / 7,
      dailyKcal: adjustedCalories,
    });
  }

  const lowBfThreshold = sex === 'male' ? 12 : 20;
  const slowDownNearEnd = goalBodyFatPct <= lowBfThreshold;

  const warnings: WarningKey[] = [];
  if (pacePct >= 0.9 || (tdee > 0 && dailyDeficit / tdee > 0.3)) warnings.push('aggressive');
  if (dailyCalories <= floor + 50) warnings.push('lowCalories');
  if (goalBodyFatPct <= BODY_FAT_FLOOR[sex] + 3) warnings.push('lowBodyFat');
  if (goalClampedTargets.weight || goalClampedTargets.bodyFat) warnings.push('goalClamped');
  if (totalDays > 365) warnings.push('longPlan');
  if ((input.extraSteps || 0) > 20000) warnings.push('stepCap');

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    activityFactor: bmr > 0 ? round(tdee / bmr, 2) : 1,
    bodyFatPct: round(bodyFatPct, 1),
    bodyFatEstimated,
    leanMassKg: round(leanMassKg, 1),
    fatMassKg: round(fatMassKg, 1),
    targetWeightKg: round(weightKg - kgToLose, 1),
    goalBodyFatPct: round(goalBodyFatPct, 1),
    kgToLose: round(kgToLose, 1),
    totalKcal,
    pacePct: round(pacePct, 2),
    kgPerWeek: round(kgPerWeek, 2),
    dailyDeficit,
    dailyCalories,
    extraKcalPerDay,
    adjustedCalories,
    calibrationMultiplier,
    lifestyleKcal,
    baselineKcal,
    tefKcal,
    workoutKcal,
    stepsKcal,
    targetCalories: dailyCalories,
    proteinG,
    kcalPerKg: round(kcalPerKg, 1),
    energyStatus,
    deficitDays,
    breakDays,
    totalDays,
    startDate,
    finishDate,
    stages,
    slowDownNearEnd,
    paceLimited,
    goalClamped: goalClampedTargets.weight || goalClampedTargets.bodyFat,
    minSafeWeightKg: round(safeFloor, 1),
    warnings,
  };
}

export function formatDate(date: Date, lang: string): string {
  return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function paceDays(input: CalculatorInput, pct: number): number {
  const result = calculate({ ...input, pacePct: pct });
  return result.totalDays;
}
