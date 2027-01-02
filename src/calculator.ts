/**
 * All plan math lives here. Pure functions, no React, no DOM.
 * Values are clamped so the UI can never feed in an impossible plan.
 */

export const KCAL_PER_KG_FAT = 7700;

export type Sex = 'male' | 'female';
export type ActivityKey = 'sedentary' | 'light' | 'moderate' | 'high' | 'extreme';
export type GoalMode = 'weight' | 'bodyfat';
export type PlanMode = 'cut' | 'maintain' | 'bulk';
export type MacroPref = 'balanced' | 'higher_carb' | 'lower_carb';
export type PaceKey = 'slow' | 'medium' | 'fast';
export type WorkoutType = 'bodyweight' | 'running' | 'strength' | 'hiit' | 'walking';
export type StepsMode = 'extra' | 'total';
export type FreeDayIntake = 'maintenance' | 'surplus';

export const WORKOUT_TYPES: WorkoutType[] = [
  'bodyweight',
  'running',
  'strength',
  'hiit',
  'walking',
];

export const WORKOUT_MET: Record<WorkoutType, number> = {
  bodyweight: 6,
  running: 9,
  strength: 5,
  hiit: 9,
  walking: 4,
};

export interface WorkoutSlot {
  id: string;
  type: WorkoutType;
  sessionsPerWeek: number;
  minutesPerSession: number;
}

export interface WorkoutSlotBreakdown {
  id: string;
  type: WorkoutType;
  sessionsPerWeek: number;
  minutesPerSession: number;
  met: number;
  kcalPerDay: number;
}

export const WORKOUT_SESSIONS_MIN = 1;
export const WORKOUT_SESSIONS_MAX = 7;
export const WORKOUT_MINUTES_MIN = 10;
export const WORKOUT_MINUTES_MAX = 180;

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

export const BULK_PACE_PRESETS: { key: PaceKey; pct: number }[] = [
  { key: 'slow', pct: 0.15 },
  { key: 'medium', pct: 0.25 },
  { key: 'fast', pct: 0.4 },
];

export const PACE_MIN = 0.1;
export const PACE_MAX = 1.5;
export const BULK_PACE_MIN = 0.15;
export const BULK_PACE_MAX = 0.5;
export const BODY_FAT_FLOOR: Record<Sex, number> = { male: 5, female: 12 };
export const MIN_CALORIES: Record<Sex, number> = { male: 1500, female: 1200 };
export const BREAK_DAYS = 14;
export const MAINTAIN_HORIZON_DAYS = 84;
export const FAT_MIN_PER_KG = 0.6;
export const FAT_MIN_KCAL_SHARE = 0.18;
/**
 * Baseline walking already covered by the automatic background/TEF buffer.
 * In total-daily-steps mode this allowance is subtracted from the user's total
 * target before computing stepsKcal so baseline movement is never counted twice.
 */
export const INCLUDED_BASELINE_STEPS = 5000;
/**
 * Real-world consistency settings. Consistency is the share of days in a week
 * that follow the plan (missed or over-target days are absorbed by the
 * timeline, never by harsher calorie cuts). Low-step days run at a lower
 * fraction of the daily step target and are averaged into weekly step burn.
 */
export const CONSISTENCY_MIN = 75;
export const CONSISTENCY_MAX = 100;
export const CONSISTENCY_DEFAULT = 90;
export const LOW_STEP_DAYS_MAX = 3;
export const LOW_STEP_DAYS_DEFAULT = 1;
export const LOW_STEP_RATIO = 0.6;
/**
 * One untracked day per week (e.g. Shabbat). The other six days keep their
 * normal calorie/macro targets; this only affects the weekly average and the
 * realistic projected finish date.
 */
export const FREE_DAY_OFFSET_MIN = 50;
export const FREE_DAY_OFFSET_MAX = 800;
export const FREE_DAY_OFFSET_DEFAULT = 300;

export interface Macros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  proteinKcal: number;
  carbsKcal: number;
  fatKcal: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface CalculatorInput {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityKey;
  calibrationMultiplier: number;
  knowsBodyFat: boolean;
  bodyFatPct: number;
  planMode: PlanMode;
  goalMode: GoalMode;
  macroPref: MacroPref;
  targetWeightKg: number;
  targetBodyFatPct: number;
  startDate: string; // ISO yyyy-mm-dd
  pacePct: number; // % of body weight per week
  extraSteps: number;
  stepsMode: StepsMode;
  consistencyPct: number;
  lowStepDays: number;
  freeDayEnabled: boolean;
  freeDayIntake: FreeDayIntake;
  freeDayOffset: number;
  workoutSlots: WorkoutSlot[];
  muscleAdvanced: boolean;
  lateStage: boolean;
  lostOver10Pct: boolean;
}

export interface PlanStage {
  kind: 'deficit' | 'break' | 'maintain' | 'surplus';
  label: 'phase1' | 'phase2' | 'break' | 'maintainPhase' | 'bulkPhase';
  start: Date;
  end: Date;
  days: number;
  weeks: number;
  dailyKcal: number;
  macros: Macros;
}

export type EnergyStatus = 'low' | 'moderate' | 'optimal';
export type WarningKey =
  | 'aggressive'
  | 'lowCalories'
  | 'lowBodyFat'
  | 'goalClamped'
  | 'longPlan'
  | 'stepCap'
  | 'bulkFast'
  | 'surplusCapped';

export interface CalcResult {
  planMode: PlanMode;
  macroPref: MacroPref;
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
  kgToGain: number;
  totalKcal: number;
  pacePct: number;
  kgPerWeek: number;
  dailyDeficit: number;
  dailySurplus: number;
  dailyDelta: number;
  dailyCalories: number;
  extraKcalPerDay: number;
  lifestyleKcal: number;
  baselineKcal: number;
  tefKcal: number;
  workoutKcal: number;
  workoutBreakdown: WorkoutSlotBreakdown[];
  stepsKcal: number;
  peakStepsKcal: number;
  lowStepFactor: number;
  lowStepDays: number;
  lowStepRatio: number;
  consistencyPct: number;
  consistencyFactor: number;
  freeDayEnabled: boolean;
  freeDayIntake: FreeDayIntake;
  freeDayOffset: number;
  freeDaySurplusKcal: number;
  weeklyAverageDelta: number;
  weeklyAverageDeficit: number;
  weeklyAverageSurplus: number;
  includedBaselineSteps: number;
  netSteps: number;
  calibrationMultiplier: number;
  targetCalories: number;
  adjustedCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  proteinKcal: number;
  carbsKcal: number;
  fatKcal: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
  macros: Macros;
  kcalPerKg: number;
  energyStatus: EnergyStatus;
  deficitDays: number;
  breakDays: number;
  totalDays: number;
  optimisticDays: number;
  startDate: Date;
  finishDate: Date;
  optimisticFinishDate: Date;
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

/**
 * Exact daily macro split. Protein and fat are chosen first (mode-aware and
 * subject to a safe fat floor), then fat is nudged by at most 1g so the
 * remainder is divisible by 4. Carbs take the exact remainder. The equation
 * protein*4 + carbs*4 + fat*9 always equals the displayed calories.
 */
export function computeMacros({
  calories,
  weightKg,
  leanMassKg,
  referenceWeightKg,
  mode,
  pref,
}: {
  calories: number;
  weightKg: number;
  leanMassKg: number;
  referenceWeightKg: number;
  mode: PlanMode;
  pref: MacroPref;
}): Macros {
  const kcal = Math.max(0, Math.round(calories));
  const perKg = mode === 'cut' ? 2.2 : mode === 'bulk' ? 1.9 : 1.8;
  const refWeight = mode === 'cut' ? referenceWeightKg : weightKg;
  const leanCap = clamp(leanMassKg * 2.8 + 10, 55, 320);
  const proteinTarget = clamp(perKg * refWeight, 45, leanCap);

  const fatShare =
    pref === 'higher_carb' ? 0.22 : pref === 'lower_carb' ? 0.38 : 0.28;
  const fatFloorG = Math.max(
    FAT_MIN_PER_KG * weightKg,
    (kcal * FAT_MIN_KCAL_SHARE) / 9,
  );
  const fatFloorCeil = Math.ceil(fatFloorG);
  const fatTargetG = Math.max(fatFloorG, (kcal * fatShare) / 9);

  const maxProteinForFloor = Math.floor(
    Math.max(0, kcal - 9 * fatFloorCeil) / 4,
  );
  let proteinG = Math.min(
    Math.round(proteinTarget),
    Math.max(40, maxProteinForFloor),
  );
  let maxFat = Math.floor(Math.max(0, kcal - 4 * proteinG) / 9);
  if (maxFat < fatFloorCeil) {
    proteinG = Math.max(30, Math.floor(Math.max(0, kcal - 9 * fatFloorCeil) / 4));
    maxFat = Math.floor(Math.max(0, kcal - 4 * proteinG) / 9);
  }

  let fatG = clamp(
    Math.round(fatTargetG),
    Math.min(fatFloorCeil, maxFat),
    Math.max(fatFloorCeil, maxFat),
  );

  // Align fat grams so (calories - 9 * fat) is divisible by 4.
  const residue = ((kcal % 4) + 4) % 4;
  let diff = ((residue - (((fatG % 4) + 4) % 4)) + 4) % 4;
  if (diff === 3) diff = -1;
  fatG += diff;
  if (fatG > maxFat) fatG -= 4;
  if (fatG < fatFloorCeil) fatG += 4;

  let remaining = kcal - 9 * fatG;
  if (remaining < 0) {
    fatG = Math.max(0, Math.floor(kcal / 9));
    while ((((kcal - 9 * fatG) % 4) + 4) % 4 !== 0 && fatG > 0) fatG -= 1;
    remaining = kcal - 9 * fatG;
  }
  proteinG = Math.max(0, Math.min(proteinG, Math.floor(remaining / 4)));
  const carbsG = Math.max(0, Math.floor((remaining - 4 * proteinG) / 4));

  const proteinKcal = 4 * proteinG;
  const carbsKcal = 4 * carbsG;
  const fatKcal = 9 * fatG;
  const proteinPct = kcal > 0 ? round((proteinKcal / kcal) * 100, 1) : 0;
  const fatPct = kcal > 0 ? round((fatKcal / kcal) * 100, 1) : 0;
  const carbsPct = kcal > 0 ? round(100 - proteinPct - fatPct, 1) : 0;

  return {
    calories: proteinKcal + carbsKcal + fatKcal,
    proteinG,
    carbsG,
    fatG,
    proteinKcal,
    carbsKcal,
    fatKcal,
    proteinPct,
    carbsPct,
    fatPct,
  };
}

export function calculate(input: CalculatorInput): CalcResult {
  const sex: Sex = input.sex === 'female' ? 'female' : 'male';
  const age = clamp(Math.round(input.age || 30), 14, 100);
  const heightCm = clamp(input.heightCm || 170, 120, 230);
  const weightKg = clamp(input.weightKg || 75, 30, 300);
  const planMode: PlanMode =
    input.planMode === 'maintain' || input.planMode === 'bulk'
      ? input.planMode
      : 'cut';
  const macroPref: MacroPref =
    input.macroPref === 'higher_carb' || input.macroPref === 'lower_carb'
      ? input.macroPref
      : 'balanced';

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
  const workoutSlots: WorkoutSlot[] = (
    Array.isArray(input.workoutSlots) ? input.workoutSlots : []
  ).map((slot, index) => ({
    id:
      typeof slot?.id === 'string' && slot.id.length > 0
        ? slot.id
        : `slot-${index + 1}`,
    type: WORKOUT_TYPES.includes(slot?.type as WorkoutType)
      ? (slot.type as WorkoutType)
      : 'bodyweight',
    sessionsPerWeek: clamp(
      Math.round(
        Number.isFinite(slot?.sessionsPerWeek)
          ? slot.sessionsPerWeek
          : WORKOUT_SESSIONS_MIN,
      ),
      WORKOUT_SESSIONS_MIN,
      WORKOUT_SESSIONS_MAX,
    ),
    minutesPerSession: clamp(
      Math.round(
        Number.isFinite(slot?.minutesPerSession)
          ? slot.minutesPerSession
          : 30,
      ),
      WORKOUT_MINUTES_MIN,
      WORKOUT_MINUTES_MAX,
    ),
  }));

  // Transparent, weight/intake-aware background model (no manual NEAT tier).
  // 1) A small documented non-exercise baseline covers fidgeting, posture and
  //    other movement not captured by the workout/step plan.
  // 2) TEF (thermic effect of food) scales with energy intake and protein:
  //    ~10% of energy plus a premium for protein's higher thermic cost.
  const AUTO_BASELINE_KCAL = 150;
  const workoutSlotKcal = (slot: WorkoutSlot): number =>
    (slot.sessionsPerWeek *
      slot.minutesPerSession *
      WORKOUT_MET[slot.type] *
      weightKg) /
    60 /
    7;
  const workoutKcal = Math.round(
    workoutSlots.reduce((sum, slot) => sum + workoutSlotKcal(slot), 0),
  );
  const workoutBreakdown: WorkoutSlotBreakdown[] = workoutSlots.map((slot) => ({
    ...slot,
    met: WORKOUT_MET[slot.type],
    kcalPerDay: Math.round(workoutSlotKcal(slot)),
  }));
  const rawSteps = clamp(input.extraSteps || 0, 0, 50000);
  // In 'total' mode rawSteps is the user's full daily step target. The
  // automatic background/TEF buffer already covers INCLUDED_BASELINE_STEPS
  // walking, so subtract that allowance (clamped at zero) to avoid
  // double-counting. In explicit 'extra' mode every entered step is additional.
  const includedBaselineSteps =
    stepsMode === 'total' ? INCLUDED_BASELINE_STEPS : 0;
  const netSteps =
    stepsMode === 'total'
      ? Math.max(0, rawSteps - includedBaselineSteps)
      : rawSteps;
  const peakStepsKcal = Math.round((weightKg * 5 * netSteps) / 10000);
  const consistencyPct = clamp(
    Number.isFinite(input.consistencyPct)
      ? input.consistencyPct
      : CONSISTENCY_DEFAULT,
    CONSISTENCY_MIN,
    CONSISTENCY_MAX,
  );
  const consistencyFactor = consistencyPct / 100;
  const freeDayEnabled = input.freeDayEnabled === true;
  const freeDayIntake: FreeDayIntake =
    input.freeDayIntake === 'surplus' ? 'surplus' : 'maintenance';
  const freeDayOffset = clamp(
    Math.round(
      Number.isFinite(input.freeDayOffset)
        ? input.freeDayOffset
        : FREE_DAY_OFFSET_DEFAULT,
    ),
    FREE_DAY_OFFSET_MIN,
    FREE_DAY_OFFSET_MAX,
  );
  const freeDaySurplusKcal =
    freeDayEnabled && freeDayIntake === 'surplus' ? freeDayOffset : 0;
  const trackedDaysPerWeek = freeDayEnabled ? 6 : 7;
  const lowStepDays = clamp(
    Math.round(
      Number.isFinite(input.lowStepDays)
        ? input.lowStepDays
        : LOW_STEP_DAYS_DEFAULT,
    ),
    0,
    LOW_STEP_DAYS_MAX,
  );
  // Weekly average step burn: active target days at 100% + low-step days at
  // LOW_STEP_RATIO, instead of assuming 7 identical peak days.
  const lowStepFactor =
    (7 - lowStepDays + lowStepDays * LOW_STEP_RATIO) / 7;
  const stepsKcal = Math.round(peakStepsKcal * lowStepFactor);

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
  const floor = MIN_CALORIES[sex];

  // Resolve the goal for the active mode.
  let targetWeightKg = weightKg;
  let goalBodyFatPct = bodyFatPct;
  let kgToLose = 0;
  let kgToGain = 0;
  let totalKcal = 0;
  let pacePct = 0;
  let kgPerWeek = 0;
  let dailyDeficit = 0;
  let dailySurplus = 0;
  let dailyCalories = tdee;
  let dailyDelta = 0;
  let paceLimited = false;
  let deficitDays = 0;
  let breakDays = 0;
  let totalDays = 0;
  let optimisticDays = 0;
  let weeklyAverageDelta = 0;
  let weeklyAverageDeficit = 0;
  let weeklyAverageSurplus = 0;
  let slowDownNearEnd = false;
  let finishDate: Date;
  let optimisticFinishDate: Date;
  const startDate = parseIsoDate(input.startDate);

  if (planMode === 'maintain') {
    targetWeightKg = weightKg;
    goalBodyFatPct = bodyFatPct;
    kgToLose = 0;
    kgToGain = 0;
    totalKcal = 0;
    pacePct = 0;
    kgPerWeek = 0;
    dailyDeficit = 0;
    dailySurplus = 0;
    dailyDelta = 0;
    dailyCalories = Math.round(tdee);
    deficitDays = 0;
    breakDays = 0;
    totalDays = MAINTAIN_HORIZON_DAYS;
    optimisticDays = totalDays;
    finishDate = addDays(startDate, totalDays);
    optimisticFinishDate = finishDate;
    slowDownNearEnd = false;
    weeklyAverageDelta = freeDaySurplusKcal / 7;
    weeklyAverageDeficit = 0;
    weeklyAverageSurplus = Math.max(0, weeklyAverageDelta);
  } else if (planMode === 'bulk') {
    const defaultBulkTarget = weightKg + Math.max(2, weightKg * 0.05);
    const requested =
      (input.targetWeightKg || 0) > weightKg + 0.1
        ? input.targetWeightKg
        : defaultBulkTarget;
    targetWeightKg = clamp(
      requested,
      weightKg + 0.5,
      Math.max(weightKg + 0.5, weightKg * 1.35),
    );
    goalClampedTargets.weight = Math.abs(requested - targetWeightKg) > 0.001;
    kgToGain = targetWeightKg - weightKg;
    kgToLose = 0;
    goalBodyFatPct = clamp(
      (1 - leanMassKg / targetWeightKg) * 100,
      0,
      60,
    );

    pacePct = clamp(input.pacePct || 0.25, BULK_PACE_MIN, BULK_PACE_MAX);
    kgPerWeek = (weightKg * pacePct) / 100;
    const rawSurplus = (kgPerWeek * KCAL_PER_KG_FAT) / 7;
    const maxSurplus = Math.max(0, Math.min(tdee * 0.25, 750));
    dailySurplus = Math.round(clamp(rawSurplus, 0, maxSurplus));
    paceLimited = rawSurplus > maxSurplus + 1;
    dailyCalories = Math.round(tdee + dailySurplus);
    dailyDelta = dailyCalories - tdee;
    dailyDeficit = 0;
    totalKcal = Math.round(kgToGain * KCAL_PER_KG_FAT);
    deficitDays = 0;
    breakDays = 0;
    // Weekly average surplus: tracked days at the planned surplus, plus the
    // one untracked day at maintenance or its chosen surplus offset.
    const optimisticSurplus =
      (trackedDaysPerWeek * dailySurplus + freeDaySurplusKcal) / 7;
    const effectiveSurplus =
      (trackedDaysPerWeek * dailySurplus * consistencyFactor +
        freeDaySurplusKcal) /
      7;
    weeklyAverageDelta = effectiveSurplus;
    weeklyAverageDeficit = 0;
    weeklyAverageSurplus = effectiveSurplus;
    optimisticDays =
      optimisticSurplus > 0
        ? Math.max(1, Math.ceil(totalKcal / optimisticSurplus))
        : 1;
    totalDays =
      effectiveSurplus > 0
        ? Math.max(1, Math.ceil(totalKcal / effectiveSurplus))
        : 1;
    finishDate = addDays(startDate, totalDays);
    optimisticFinishDate = addDays(startDate, optimisticDays);
    slowDownNearEnd = false;
  } else {
    if (input.goalMode === 'bodyfat') {
      const maxTargetFat = bodyFatPct - 0.5;
      const requested = clamp(
        input.targetBodyFatPct,
        BODY_FAT_FLOOR[sex],
        Math.max(BODY_FAT_FLOOR[sex], maxTargetFat),
      );
      goalClampedTargets.bodyFat =
        Math.abs(requested - input.targetBodyFatPct) > 0.001;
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
      targetWeightKg = clamp(
        requested,
        weightKg - weightKg * 0.45,
        weightKg - 0.5,
      );
      goalClampedTargets.weight = Math.abs(requested - targetWeightKg) > 0.001;
      if (targetWeightKg < safeFloor) {
        targetWeightKg = safeFloor;
        goalClampedTargets.weight = true;
      }
      targetWeightKg = Math.min(targetWeightKg, weightKg - 0.5);
      goalBodyFatPct = (1 - leanMassKg / targetWeightKg) * 100;
    }

    kgToLose = Math.max(0.1, weightKg - targetWeightKg);
    goalBodyFatPct = clamp(
      (1 - leanMassKg / (weightKg - kgToLose)) * 100,
      BODY_FAT_FLOOR[sex],
      60,
    );
    totalKcal = Math.round(kgToLose * KCAL_PER_KG_FAT);

    // Pace -> deficit, limited by a sane deficit ceiling and a calorie floor.
    pacePct = clamp(input.pacePct || 0.5, PACE_MIN, PACE_MAX);
    kgPerWeek = (weightKg * pacePct) / 100;
    const rawDeficit = (kgPerWeek * KCAL_PER_KG_FAT) / 7;
    const maxDeficit = Math.max(0, Math.min(tdee * 0.35, tdee - floor));
    dailyDeficit = Math.round(clamp(rawDeficit, 0, maxDeficit));
    paceLimited = rawDeficit > maxDeficit + 1;
    dailyCalories = Math.max(floor, Math.round(tdee - dailyDeficit));
    dailyDelta = dailyCalories - tdee;
    dailySurplus = 0;
    // Consistency and the untracked day stretch the projected date; daily
    // calories stay untouched so missed/free days never trigger a harsh
    // rebound deficit on the six tracked days.
    const optimisticDeficit =
      (trackedDaysPerWeek * dailyDeficit - freeDaySurplusKcal) / 7;
    const effectiveDeficit =
      (trackedDaysPerWeek * dailyDeficit * consistencyFactor -
        freeDaySurplusKcal) /
      7;
    weeklyAverageDeficit = Math.max(0, effectiveDeficit);
    weeklyAverageSurplus = Math.max(0, -effectiveDeficit);
    weeklyAverageDelta = -effectiveDeficit;
    // If the free day erases the weekly deficit entirely, keep a finite but
    // very conservative positive rate instead of collapsing to one day.
    const optimisticRate =
      optimisticDeficit > 0
        ? optimisticDeficit
        : freeDayEnabled && dailyDeficit > 0
          ? 1
          : 0;
    const effectiveRate =
      effectiveDeficit > 0
        ? effectiveDeficit
        : freeDayEnabled && dailyDeficit > 0
          ? 1
          : 0;
    const optimisticDeficitDays =
      optimisticRate > 0 ? Math.max(1, Math.ceil(totalKcal / optimisticRate)) : 1;
    deficitDays =
      effectiveRate > 0
        ? Math.max(1, Math.ceil(totalKcal / effectiveRate))
        : 1;
    breakDays = deficitDays >= 56 ? BREAK_DAYS : 0;
    totalDays = deficitDays + breakDays;
    const optimisticBreakDays =
      optimisticDeficitDays >= 56 ? BREAK_DAYS : 0;
    optimisticDays = optimisticDeficitDays + optimisticBreakDays;
    finishDate = addDays(startDate, totalDays);
    optimisticFinishDate = addDays(startDate, optimisticDays);

    const lowBfThreshold = sex === 'male' ? 12 : 20;
    slowDownNearEnd = goalBodyFatPct <= lowBfThreshold;
  }

  // Steps booster (single source of truth).
  const extraKcalPerDay = stepsKcal;
  const adjustedCalories = dailyCalories;

  const macroReferenceWeight =
    planMode === 'cut' ? targetWeightKg : weightKg;
  const macros = computeMacros({
    calories: dailyCalories,
    weightKg,
    leanMassKg,
    referenceWeightKg: macroReferenceWeight,
    mode: planMode,
    pref: macroPref,
  });
  const proteinG = macros.proteinG;
  const kcalPerKg = dailyCalories / weightKg;
  const energyStatus: EnergyStatus =
    kcalPerKg < 18 ? 'low' : kcalPerKg < 26 ? 'moderate' : 'optimal';

  const stages: PlanStage[] = [];
  if (planMode === 'maintain') {
    stages.push({
      kind: 'maintain',
      label: 'maintainPhase',
      start: startDate,
      end: finishDate,
      days: totalDays,
      weeks: totalDays / 7,
      dailyKcal: adjustedCalories,
      macros,
    });
  } else if (planMode === 'bulk') {
    stages.push({
      kind: 'surplus',
      label: 'bulkPhase',
      start: startDate,
      end: finishDate,
      days: totalDays,
      weeks: totalDays / 7,
      dailyKcal: adjustedCalories,
      macros,
    });
  } else if (breakDays > 0) {
    const firstSlice = Math.round(deficitDays * 0.5);
    const secondSlice = deficitDays - firstSlice;
    const breakStart = addDays(startDate, firstSlice);
    const breakKcal = Math.round(tdee);
    const breakMacros = computeMacros({
      calories: breakKcal,
      weightKg,
      leanMassKg,
      referenceWeightKg: weightKg,
      mode: 'maintain',
      pref: macroPref,
    });
    stages.push({
      kind: 'deficit',
      label: 'phase1',
      start: startDate,
      end: breakStart,
      days: firstSlice,
      weeks: firstSlice / 7,
      dailyKcal: adjustedCalories,
      macros,
    });
    stages.push({
      kind: 'break',
      label: 'break',
      start: breakStart,
      end: addDays(breakStart, breakDays),
      days: breakDays,
      weeks: breakDays / 7,
      dailyKcal: breakKcal,
      macros: breakMacros,
    });
    stages.push({
      kind: 'deficit',
      label: 'phase2',
      start: addDays(breakStart, breakDays),
      end: finishDate,
      days: secondSlice,
      weeks: secondSlice / 7,
      dailyKcal: adjustedCalories,
      macros,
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
      macros,
    });
  }

  const warnings: WarningKey[] = [];
  if (planMode === 'cut') {
    if (pacePct >= 0.9 || (tdee > 0 && dailyDeficit / tdee > 0.3)) {
      warnings.push('aggressive');
    }
    if (dailyCalories <= floor + 50) warnings.push('lowCalories');
    if (goalBodyFatPct <= BODY_FAT_FLOOR[sex] + 3) warnings.push('lowBodyFat');
    if (goalClampedTargets.weight || goalClampedTargets.bodyFat) {
      warnings.push('goalClamped');
    }
    if (totalDays > 365) warnings.push('longPlan');
    if ((input.extraSteps || 0) > 20000) warnings.push('stepCap');
  } else if (planMode === 'bulk') {
    if (pacePct >= 0.45) warnings.push('bulkFast');
    if (paceLimited) warnings.push('surplusCapped');
    if (goalClampedTargets.weight) warnings.push('goalClamped');
    if (totalDays > 365) warnings.push('longPlan');
    if ((input.extraSteps || 0) > 20000) warnings.push('stepCap');
  } else {
    if ((input.extraSteps || 0) > 20000) warnings.push('stepCap');
  }

  return {
    planMode,
    macroPref,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    activityFactor: bmr > 0 ? round(tdee / bmr, 2) : 1,
    bodyFatPct: round(bodyFatPct, 1),
    bodyFatEstimated,
    leanMassKg: round(leanMassKg, 1),
    fatMassKg: round(fatMassKg, 1),
    targetWeightKg: round(targetWeightKg, 1),
    goalBodyFatPct: round(goalBodyFatPct, 1),
    kgToLose: round(kgToLose, 1),
    kgToGain: round(kgToGain, 1),
    totalKcal,
    pacePct: round(pacePct, 2),
    kgPerWeek: round(kgPerWeek, 2),
    dailyDeficit,
    dailySurplus,
    dailyDelta,
    dailyCalories,
    extraKcalPerDay,
    adjustedCalories,
    calibrationMultiplier,
    lifestyleKcal,
    baselineKcal,
    tefKcal,
    workoutKcal,
    workoutBreakdown,
    stepsKcal,
    peakStepsKcal,
    lowStepFactor,
    lowStepDays,
    lowStepRatio: LOW_STEP_RATIO,
    consistencyPct,
    consistencyFactor,
    freeDayEnabled,
    freeDayIntake,
    freeDayOffset,
    freeDaySurplusKcal,
    weeklyAverageDelta: round(weeklyAverageDelta, 1),
    weeklyAverageDeficit: round(weeklyAverageDeficit, 1),
    weeklyAverageSurplus: round(weeklyAverageSurplus, 1),
    includedBaselineSteps,
    netSteps,
    targetCalories: dailyCalories,
    proteinG,
    carbsG: macros.carbsG,
    fatG: macros.fatG,
    proteinKcal: macros.proteinKcal,
    carbsKcal: macros.carbsKcal,
    fatKcal: macros.fatKcal,
    proteinPct: macros.proteinPct,
    carbsPct: macros.carbsPct,
    fatPct: macros.fatPct,
    macros,
    kcalPerKg: round(kcalPerKg, 1),
    energyStatus,
    deficitDays,
    breakDays,
    totalDays,
    optimisticDays,
    startDate,
    finishDate,
    optimisticFinishDate,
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
