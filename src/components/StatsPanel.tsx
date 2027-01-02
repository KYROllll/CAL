import { useState } from 'react';
import {
  BODY_FAT_FLOOR,
  BULK_PACE_MAX,
  BULK_PACE_MIN,
  CONSISTENCY_MAX,
  CONSISTENCY_MIN,
  FREE_DAY_OFFSET_MAX,
  FREE_DAY_OFFSET_MIN,
  LOW_STEP_DAYS_MAX,
  LOW_STEP_RATIO,
  calculate,
  clamp,
  WORKOUT_MINUTES_MAX,
  WORKOUT_MINUTES_MIN,
  WORKOUT_SESSIONS_MAX,
  WORKOUT_SESSIONS_MIN,
  WORKOUT_TYPES,
  type CalcResult,
  type CalculatorInput,
  type GoalMode,
  type PlanMode,
  type Sex,
  type WorkoutSlot,
  type WorkoutType,
} from '../calculator';
import type { StringKey, Translate } from '../i18n';
import { fmt, ltr, signed } from '../format';
import {
  Field,
  NumberField,
  Panel,
  PixelCheckbox,
  Segmented,
  Slider,
} from './ui';

export function StatsPanel({
  input,
  result,
  t,
  onChange,
}: {
  input: CalculatorInput;
  result: CalcResult;
  t: Translate;
  onChange: (patch: Partial<CalculatorInput>) => void;
}) {
  const sexFloor = BODY_FAT_FLOOR[input.sex];
  const [avgCalories, setAvgCalories] = useState(result.dailyCalories);
  const [startWeight, setStartWeight] = useState(input.weightKg);
  const [endWeight, setEndWeight] = useState(input.weightKg);
  const [days, setDays] = useState(28);
  const baseTdee = calculate({ ...input, calibrationMultiplier: 1 }).tdee;
  const impliedTdee =
    avgCalories - ((endWeight - startWeight) * 7700) / Math.max(1, days);
  const multiplier = baseTdee > 0 ? impliedTdee / baseTdee : 1;
  const currentBf = result.bodyFatPct;
  const bfMax = Math.max(sexFloor + 0.5, currentBf - 0.5);
  const bfValue = clamp(input.targetBodyFatPct, sexFloor, bfMax);

  const changePlanMode = (planMode: PlanMode) => {
    const patch: Partial<CalculatorInput> = { planMode };
    if (planMode === 'bulk') {
      if (input.targetWeightKg <= input.weightKg + 0.1) {
        patch.targetWeightKg =
          Math.round(input.weightKg * 1.05 * 10) / 10;
      }
      patch.pacePct = clamp(input.pacePct, BULK_PACE_MIN, BULK_PACE_MAX);
    } else if (planMode === 'cut') {
      if (input.targetWeightKg >= input.weightKg - 0.1) {
        patch.targetWeightKg =
          Math.round(Math.max(30, input.weightKg * 0.9) * 10) / 10;
      }
    }
    onChange(patch);
  };

  const modeSubKey: StringKey =
    input.planMode === 'cut'
      ? 'modeCutSub'
      : input.planMode === 'bulk'
        ? 'modeBulkSub'
        : 'modeMaintainSub';

  const updateWorkoutSlot = (id: string, patch: Partial<WorkoutSlot>) => {
    onChange({
      workoutSlots: input.workoutSlots.map((slot) =>
        slot.id === id ? { ...slot, ...patch } : slot,
      ),
    });
  };

  const addWorkoutSlot = () => {
    const existingIds = new Set(input.workoutSlots.map((slot) => slot.id));
    const baseId = `slot-${Date.now().toString(36)}`;
    let id = baseId;
    let suffix = 1;
    while (existingIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    onChange({
      workoutSlots: [
        ...input.workoutSlots,
        {
          id,
          type: 'bodyweight',
          sessionsPerWeek: 3,
          minutesPerSession: 30,
        },
      ],
    });
  };

  const removeWorkoutSlot = (id: string) => {
    onChange({
      workoutSlots: input.workoutSlots.filter((slot) => slot.id !== id),
    });
  };

  return (
    <Panel title={t('aboutYou')} sub={t('aboutYouSub')}>
      <div className="flex flex-col gap-4">
        <Segmented<Sex>
          ariaLabel={t('aboutYou')}
          value={input.sex}
          onChange={(sex) => onChange({ sex })}
          options={[
            { value: 'male', label: `♂ ${t('male')}` },
            { value: 'female', label: `♀ ${t('female')}` },
          ]}
        />

        <div className="grid grid-cols-3 gap-2">
          <Field label={t('age')} htmlFor="age">
            <NumberField
              id="age"
              ariaLabel={t('age')}
              value={input.age}
              min={14}
              max={100}
              onChange={(age) => onChange({ age: clamp(age, 14, 100) })}
            />
          </Field>
          <Field label={t('height')} htmlFor="height">
            <NumberField
              id="height"
              ariaLabel={t('height')}
              value={input.heightCm}
              min={120}
              max={230}
              onChange={(heightCm) =>
                onChange({ heightCm: clamp(heightCm, 120, 230) })
              }
            />
          </Field>
          <Field label={t('weight')} htmlFor="weight">
            <NumberField
              id="weight"
              ariaLabel={t('weight')}
              value={input.weightKg}
              min={30}
              max={300}
              step={0.1}
              onChange={(weightKg) =>
                onChange({ weightKg: clamp(weightKg, 30, 300) })
              }
            />
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="min-w-0 break-words font-pixel text-[8px] leading-[1.7] text-indigo-300/70 sm:text-[9px]">
              {t('workoutBuilder')}
            </span>
            <span className="shrink-0 whitespace-nowrap font-pixel text-[8px] leading-[1.7] text-cyan-300 rtl:text-[9px]">
              {fmt(result.workoutKcal)}{' '}
              <span className="text-indigo-300/55">
                {t('kcalPerDayShort')}
              </span>
            </span>
          </div>
          {input.workoutSlots.length === 0 && (
            <p className="pixel-inset px-3 py-2.5 text-[15px] leading-tight text-indigo-300/60">
              {t('workoutEmpty')}
            </p>
          )}
          <div className="flex flex-col gap-2.5">
            {input.workoutSlots.map((slot, index) => (
              <div
                key={slot.id}
                className="pixel-inset flex min-w-0 flex-col gap-2 p-2.5"
              >
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 break-words font-pixel text-[8px] leading-[1.7] text-indigo-200 rtl:text-[9px]">
                    {t('workoutSlot', { n: index + 1 })}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="whitespace-nowrap font-pixel text-[7px] leading-[1.7] text-cyan-300 rtl:text-[8px]">
                      {t('workoutSlotKcal', {
                        kcal: fmt(
                          result.workoutBreakdown[index]?.kcalPerDay ?? 0,
                        ),
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeWorkoutSlot(slot.id)}
                      aria-label={`${t('removeWorkout')} ${index + 1}`}
                      title={t('removeWorkout')}
                      className="pixel-btn whitespace-nowrap px-2 py-1 font-pixel text-[8px] leading-none rtl:text-[9px]"
                      data-tone="danger"
                    >
                      ×
                    </button>
                  </span>
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor={`workout-type-${slot.id}`}
                    className="mb-1 block break-words font-pixel text-[7px] leading-[1.7] text-indigo-300/60 rtl:text-[8px]"
                  >
                    {t('workoutType')}
                  </label>
                  <select
                    id={`workout-type-${slot.id}`}
                    className="pixel-input text-[10px] leading-[1.6] rtl:text-[12px]"
                    value={slot.type}
                    onChange={(event) =>
                      updateWorkoutSlot(slot.id, {
                        type: event.target.value as WorkoutType,
                      })
                    }
                  >
                    {WORKOUT_TYPES.map((key) => (
                      <option key={key} value={key}>
                        {t(`workout_${key}` as StringKey)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field
                    label={t('workoutsPerWeek')}
                    htmlFor={`workout-sessions-${slot.id}`}
                  >
                    <NumberField
                      id={`workout-sessions-${slot.id}`}
                      ariaLabel={t('workoutsPerWeek')}
                      value={slot.sessionsPerWeek}
                      min={WORKOUT_SESSIONS_MIN}
                      max={WORKOUT_SESSIONS_MAX}
                      onChange={(sessionsPerWeek) =>
                        updateWorkoutSlot(slot.id, {
                          sessionsPerWeek: clamp(
                            Math.round(sessionsPerWeek),
                            WORKOUT_SESSIONS_MIN,
                            WORKOUT_SESSIONS_MAX,
                          ),
                        })
                      }
                    />
                  </Field>
                  <Field
                    label={t('workoutMinutes')}
                    htmlFor={`workout-minutes-${slot.id}`}
                  >
                    <NumberField
                      id={`workout-minutes-${slot.id}`}
                      ariaLabel={t('workoutMinutes')}
                      value={slot.minutesPerSession}
                      min={WORKOUT_MINUTES_MIN}
                      max={WORKOUT_MINUTES_MAX}
                      onChange={(minutesPerSession) =>
                        updateWorkoutSlot(slot.id, {
                          minutesPerSession: clamp(
                            Math.round(minutesPerSession),
                            WORKOUT_MINUTES_MIN,
                            WORKOUT_MINUTES_MAX,
                          ),
                        })
                      }
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addWorkoutSlot}
            className="pixel-btn w-full whitespace-nowrap px-3 py-2 font-pixel text-[8px] leading-[1.7] rtl:text-[9px]"
          >
            {t('addWorkout')}
          </button>
        </div>

        <div className="pixel-inset grid grid-cols-2 gap-2 p-2.5">
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('bmrLabel')}
            </p>
            <p className="font-pixel text-[12px] text-gold">{fmt(result.bmr)}</p>
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('lifestyleKcalLabel')}
            </p>
            <p className="font-pixel text-[12px] text-cyan-300">{fmt(result.lifestyleKcal)}</p>
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('workoutKcalLabel')}
            </p>
            <p className="font-pixel text-[12px] text-cyan-300">{fmt(result.workoutKcal)}</p>
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('stepsKcalLabel')}
            </p>
            <p className="font-pixel text-[12px] text-cyan-300">{fmt(result.stepsKcal)}</p>
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('tdeeOut').split(':')[0]}
            </p>
            <p className="font-pixel text-[12px] text-emerald-300">{fmt(result.tdee)}</p>
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('targetCaloriesLabel')}
            </p>
            <p className="font-pixel text-[12px] text-gold">{fmt(result.targetCalories)}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <PixelCheckbox
            checked={input.knowsBodyFat}
            onChange={(knowsBodyFat) => onChange({ knowsBodyFat })}
          >
            {t('knowBf')}
          </PixelCheckbox>
          {input.knowsBodyFat ? (
            <Field label={t('currentBf')} htmlFor="bodyfat">
              <NumberField
                id="bodyfat"
                ariaLabel={t('currentBf')}
                value={input.bodyFatPct}
                min={sexFloor + 1}
                max={60}
                step={0.1}
                suffix="%"
                onChange={(bodyFatPct) =>
                  onChange({ bodyFatPct: clamp(bodyFatPct, sexFloor + 1, 60) })
                }
              />
            </Field>
          ) : (
            <p className="text-[16px] leading-tight text-amber-200/70">
              {t('bfEstimated')} <span className="text-gold">{currentBf}%</span>
            </p>
          )}
        </div>

        <div className="pixel-hr" />

        <div className="flex flex-col gap-2">
          <span className="font-pixel text-[8px] leading-[1.7] text-indigo-300/70 sm:text-[9px]">
            {t('planMode')}
          </span>
          <Segmented<PlanMode>
            ariaLabel={t('planMode')}
            columns={3}
            value={input.planMode}
            onChange={changePlanMode}
            options={[
              { value: 'cut', label: t('modeCut') },
              { value: 'maintain', label: t('modeMaintain') },
              { value: 'bulk', label: t('modeBulk') },
            ]}
          />
          <p className="text-[15px] leading-tight text-indigo-300/60">
            {t(modeSubKey)}
          </p>
        </div>

        {input.planMode === 'cut' && (
          <div className="flex flex-col gap-2">
            <span className="font-pixel text-[8px] leading-[1.7] text-indigo-300/70 sm:text-[9px]">
              {t('goal')}
            </span>
            <Segmented<GoalMode>
              ariaLabel={t('goal')}
              columns={1}
              value={input.goalMode}
              onChange={(goalMode) => onChange({ goalMode })}
              options={[
                { value: 'weight', label: t('loseKg') },
                { value: 'bodyfat', label: t('reachBf') },
              ]}
            />
          </div>
        )}

        {(input.planMode === 'bulk' ||
          (input.planMode === 'cut' && input.goalMode === 'weight')) && (
          <Field label={t('targetWeight')} htmlFor="targetWeight">
            <NumberField
              id="targetWeight"
              ariaLabel={t('targetWeight')}
              value={input.targetWeightKg}
              min={30}
              max={300}
              step={0.1}
              suffix={`${t('unitKg')}`}
              onChange={(targetWeightKg) =>
                onChange({ targetWeightKg: clamp(targetWeightKg, 30, 300) })
              }
            />
          </Field>
        )}
        {input.planMode === 'cut' && input.goalMode === 'bodyfat' && (
          <Field label={t('targetBf')} htmlFor="targetBf">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[16px] text-gold">
                  {fmt(bfValue, 1)}%
                </span>
                <div className="w-24">
                  <NumberField
                    id="targetBf"
                    ariaLabel={t('targetBf')}
                    value={bfValue}
                    min={sexFloor}
                    max={bfMax}
                    step={0.5}
                    suffix="%"
                    onChange={(targetBodyFatPct) =>
                      onChange({ targetBodyFatPct })
                    }
                  />
                </div>
              </div>
              <Slider
                ariaLabel={t('targetBf')}
                value={bfValue}
                min={sexFloor}
                max={bfMax}
                step={0.5}
                onChange={(targetBodyFatPct) => onChange({ targetBodyFatPct })}
              />
              <div
                dir="ltr"
                className="flex justify-between font-pixel text-[7px] text-indigo-300/50 rtl:text-[8px]"
              >
                <span>{sexFloor}%</span>
                <span>{fmt(bfMax, 1)}%</span>
              </div>
            </div>
          </Field>
        )}

        <div className="pixel-inset grid grid-cols-2 gap-2 p-2.5">
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('targetWeightOut')}
            </p>
            <p className="font-pixel text-[14px] text-gold">
              {fmt(result.targetWeightKg, 1)}
              <span className="ms-1 text-[8px] text-indigo-300/60">
                {t('unitKg')}
              </span>
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {input.planMode === 'cut'
                ? t('toLoseOut')
                : input.planMode === 'bulk'
                  ? t('toGainOut')
                  : t('deltaOut')}
            </p>
            <p className="font-pixel text-[14px] text-cyan-300">
              {input.planMode === 'cut' && fmt(result.kgToLose, 1)}
              {input.planMode === 'bulk' && (
                <bdi dir="ltr">+{fmt(result.kgToGain, 1)}</bdi>
              )}
              {input.planMode === 'maintain' && fmt(0, 1)}
              <span className="ms-1 text-[8px] text-indigo-300/60">
                {t('unitKg')}
              </span>
            </p>
          </div>
        </div>
        <p className="text-[16px] leading-tight text-indigo-300/60">
          {input.planMode === 'maintain'
            ? t('maintainTargetNote')
            : input.planMode === 'bulk'
              ? t('bulkTargetNote', {
                  kg: fmt(result.kgToGain, 1),
                  pct: fmt(result.goalBodyFatPct, 1),
                })
              : input.goalMode === 'bodyfat'
                ? t('muscleNote', { min: fmt(result.minSafeWeightKg, 1) })
                : t('finalBfNote', { pct: fmt(result.goalBodyFatPct, 1) })}
        </p>

        <Field label={t('startDate')} htmlFor="startDate">
          <input
            id="startDate"
            type="date"
            className="pixel-input"
            value={input.startDate}
            onChange={(event) =>
              onChange({ startDate: event.target.value || input.startDate })
            }
          />
        </Field>

        <div className="pixel-inset flex flex-col gap-3 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="break-words font-pixel text-[8px] leading-[1.7] text-indigo-200 rtl:text-[9px]">
                {t('realismTitle')}
              </p>
              <p className="mt-0.5 text-[14px] leading-tight text-indigo-300/55">
                {t('realismSub')}
              </p>
            </div>
            <span className="whitespace-nowrap font-pixel text-[15px] text-emerald-300">
              <bdi dir="ltr">{fmt(result.consistencyPct)}%</bdi>
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-pixel text-[7px] leading-[1.8] text-indigo-300/60 rtl:text-[8px]">
              {t('consistencyLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={result.consistencyPct === CONSISTENCY_MAX}
                data-selected={result.consistencyPct === CONSISTENCY_MAX}
                onClick={() => onChange({ consistencyPct: CONSISTENCY_MAX })}
                className="pixel-btn whitespace-nowrap px-2 py-2 font-pixel text-[7px] rtl:text-[8px]"
              >
                {t('consistencyStrict')}
              </button>
              <button
                type="button"
                aria-pressed={result.consistencyPct === 90}
                data-selected={result.consistencyPct === 90}
                onClick={() => onChange({ consistencyPct: 90 })}
                className="pixel-btn whitespace-nowrap px-2 py-2 font-pixel text-[7px] rtl:text-[8px]"
              >
                {t('consistencyRealistic')}
              </button>
            </div>
            <Slider
              ariaLabel={t('consistencyLabel')}
              value={result.consistencyPct}
              min={CONSISTENCY_MIN}
              max={CONSISTENCY_MAX}
              step={1}
              accent="cyan"
              onChange={(consistencyPct) =>
                onChange({
                  consistencyPct: clamp(
                    consistencyPct,
                    CONSISTENCY_MIN,
                    CONSISTENCY_MAX,
                  ),
                })
              }
            />
            <div
              dir="ltr"
              className="flex justify-between font-pixel text-[7px] text-indigo-300/50 rtl:text-[8px]"
            >
              <span>{CONSISTENCY_MIN}%</span>
              <span>{CONSISTENCY_MAX}%</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-pixel text-[7px] leading-[1.8] text-indigo-300/60 rtl:text-[8px]">
              {t('lowStepDaysLabel')}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: LOW_STEP_DAYS_MAX + 1 }, (_, n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={result.lowStepDays === n}
                  data-selected={result.lowStepDays === n}
                  onClick={() => onChange({ lowStepDays: n })}
                  className="pixel-btn whitespace-nowrap px-2 py-2 font-pixel text-[8px] rtl:text-[9px]"
                >
                  {t('lowStepDaysOption', { n })}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t-2 border-dashed border-[#2a3159] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 font-pixel text-[7px] leading-[1.8] text-indigo-300/60 rtl:text-[8px]">
                {t('freeDayLabel')}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={result.freeDayEnabled}
                aria-pressed={result.freeDayEnabled}
                data-selected={result.freeDayEnabled}
                onClick={() =>
                  onChange({ freeDayEnabled: !result.freeDayEnabled })
                }
                className="pixel-btn whitespace-nowrap px-2.5 py-2 font-pixel text-[7px] rtl:text-[8px]"
              >
                {result.freeDayEnabled
                  ? t('freeDayToggleOn')
                  : t('freeDayToggleOff')}
              </button>
            </div>

            {result.freeDayEnabled && (
              <>
                <p className="text-[14px] leading-tight text-indigo-300/60">
                  {t('freeDayNote')}
                </p>
                <span className="font-pixel text-[7px] leading-[1.8] text-indigo-300/60 rtl:text-[8px]">
                  {t('freeDayIntakeLabel')}
                </span>
                <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={result.freeDayIntake === 'maintenance'}
                    data-selected={result.freeDayIntake === 'maintenance'}
                    onClick={() => onChange({ freeDayIntake: 'maintenance' })}
                    className="pixel-btn min-w-0 px-2 py-2 font-pixel text-[7px] leading-[1.6] rtl:text-[8px]"
                  >
                    <span className="min-w-0 break-words">
                      {t('freeDayIntakeMaintenance')}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={result.freeDayIntake === 'surplus'}
                    data-selected={result.freeDayIntake === 'surplus'}
                    onClick={() => onChange({ freeDayIntake: 'surplus' })}
                    className="pixel-btn min-w-0 px-2 py-2 font-pixel text-[7px] leading-[1.6] rtl:text-[8px]"
                  >
                    <span className="min-w-0 break-words">
                      {t('freeDayIntakeSurplus', {
                        kcal: fmt(result.freeDayOffset),
                      })}
                    </span>
                  </button>
                </div>
                {result.freeDayIntake === 'surplus' && (
                  <Field
                    label={t('freeDayOffsetLabel')}
                    htmlFor="freeDayOffset"
                  >
                    <NumberField
                      id="freeDayOffset"
                      ariaLabel={t('freeDayOffsetLabel')}
                      value={result.freeDayOffset}
                      min={FREE_DAY_OFFSET_MIN}
                      max={FREE_DAY_OFFSET_MAX}
                      step={50}
                      suffix={t('kcal')}
                      onChange={(freeDayOffset) =>
                        onChange({
                          freeDayOffset: clamp(
                            Math.round(freeDayOffset),
                            FREE_DAY_OFFSET_MIN,
                            FREE_DAY_OFFSET_MAX,
                          ),
                        })
                      }
                    />
                  </Field>
                )}
                <p className="text-[14px] leading-tight text-cyan-300/75">
                  {t('freeDayPanelNote', {
                    weekly: ltr(signed(result.weeklyAverageDelta)),
                  })}
                </p>
              </>
            )}
          </div>

          <p className="text-[14px] leading-tight text-indigo-300/60">
            {t('lowStepRatioNote', {
              pct: ltr(`${fmt(LOW_STEP_RATIO * 100)}%`),
              active: ltr(fmt(7 - result.lowStepDays)),
              low: ltr(fmt(result.lowStepDays)),
            })}
          </p>
          {result.peakStepsKcal > 0 && (
            <p className="text-[14px] leading-tight text-cyan-300/75">
              {t('effectiveStepsNote', {
                avg: ltr(fmt(result.stepsKcal)),
                peak: ltr(fmt(result.peakStepsKcal)),
              })}
            </p>
          )}
          <p className="text-[14px] leading-tight text-indigo-300/55">
            {t('consistencyNote')}
          </p>
        </div>

        <details className="pixel-inset group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-3 font-pixel text-[8px] leading-[1.7] text-indigo-200 hover:text-gold [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">{t('refine')}</span>
            <span className="shrink-0 text-gold group-open:hidden">+</span>
            <span className="hidden shrink-0 text-gold group-open:inline">
              −
            </span>
          </summary>
          <div className="flex flex-col gap-3 border-t-2 border-[#2a3159] p-3">
            <PixelCheckbox
              checked={input.muscleAdvanced}
              onChange={(muscleAdvanced) => onChange({ muscleAdvanced })}
            >
              {t('modMuscle')}
            </PixelCheckbox>
            <PixelCheckbox
              checked={input.lateStage}
              onChange={(lateStage) => onChange({ lateStage })}
            >
              {t('modLate')}
            </PixelCheckbox>
            <PixelCheckbox
              checked={input.lostOver10Pct}
              onChange={(lostOver10Pct) => onChange({ lostOver10Pct })}
            >
              {t('modLost')}
            </PixelCheckbox>
            <p className="border-t-2 border-[#2a3159] pt-2 text-[16px] leading-tight text-amber-200/70">
              {result.extraKcalPerDay > 0
                ? t('tdeeOutSteps', {
                    tdee: fmt(result.tdee),
                    extra: fmt(result.extraKcalPerDay),
                  })
                : t('tdeeOut', { tdee: fmt(result.tdee) })}
            </p>
          </div>
        </details>

        <details className="pixel-inset group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-3 font-pixel text-[8px] leading-[1.7] text-indigo-200 hover:text-gold [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">{t('calibrateTitle')}</span>
            <span className="shrink-0 text-gold group-open:hidden">+</span>
            <span className="hidden shrink-0 text-gold group-open:inline">
              −
            </span>
          </summary>
          <div className="flex flex-col gap-3 border-t-2 border-[#2a3159] p-3">
            <p className="text-[15px] leading-tight text-indigo-300/60">
              {t('calibrateSub')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('avgCaloriesEaten')} htmlFor="avgCalories">
                <NumberField
                  id="avgCalories"
                  ariaLabel={t('avgCaloriesEaten')}
                  value={avgCalories}
                  min={500}
                  max={6000}
                  onChange={(value) => setAvgCalories(clamp(value, 500, 6000))}
                />
              </Field>
              <Field label={t('daysElapsed')} htmlFor="daysElapsed">
                <NumberField
                  id="daysElapsed"
                  ariaLabel={t('daysElapsed')}
                  value={days}
                  min={7}
                  max={365}
                  onChange={(value) => setDays(clamp(value, 7, 365))}
                />
              </Field>
              <Field label={t('startAvgWeight')} htmlFor="startWeight">
                <NumberField
                  id="startWeight"
                  ariaLabel={t('startAvgWeight')}
                  value={startWeight}
                  min={30}
                  max={300}
                  step={0.1}
                  onChange={(value) => setStartWeight(clamp(value, 30, 300))}
                />
              </Field>
              <Field label={t('endAvgWeight')} htmlFor="endWeight">
                <NumberField
                  id="endWeight"
                  ariaLabel={t('endAvgWeight')}
                  value={endWeight}
                  min={30}
                  max={300}
                  step={0.1}
                  onChange={(value) => setEndWeight(clamp(value, 30, 300))}
                />
              </Field>
            </div>
            <div className="pixel-inset grid grid-cols-2 gap-2 p-2.5">
              <div className="min-w-0">
                <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
                  {t('impliedTdee')}
                </p>
                <p className="font-pixel text-[12px] text-cyan-300">
                  {fmt(Math.round(impliedTdee))}
                </p>
              </div>
              <div className="min-w-0">
                <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
                  {t('calibrationMultiplierLabel')}
                </p>
                <p className="font-pixel text-[12px] text-gold">
                  {fmt(clamp(multiplier, 0.5, 1.5), 3)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    calibrationMultiplier: clamp(multiplier, 0.5, 1.5),
                  })
                }
                className="pixel-btn whitespace-nowrap px-2.5 py-2 font-pixel text-[7px] rtl:text-[8px]"
              >
                {t('applyCalibration')}
              </button>
              <button
                type="button"
                onClick={() => onChange({ calibrationMultiplier: 1 })}
                className="pixel-btn whitespace-nowrap px-2.5 py-2 font-pixel text-[7px] rtl:text-[8px]"
                data-tone="danger"
              >
                {t('resetCalibration')}
              </button>
            </div>
            <p className="text-[15px] leading-tight text-indigo-300/60">
              {t('baseTdeeLabel')}: {fmt(baseTdee)} · {t('calibrationMultiplierLabel')}:{' '}
              {fmt(input.calibrationMultiplier, 3)}
            </p>
          </div>
        </details>
      </div>
    </Panel>
  );
}
