import { useState } from 'react';
import {
  BODY_FAT_FLOOR,
  BULK_PACE_MAX,
  BULK_PACE_MIN,
  calculate,
  clamp,
  type CalcResult,
  type CalculatorInput,
  type GoalMode,
  type PlanMode,
  type Sex,
  type WorkoutType,
} from '../calculator';
import type { StringKey, Translate } from '../i18n';
import { fmt } from '../format';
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

        <div className="grid grid-cols-3 gap-2">
          <Field label={t('workoutsPerWeek')} htmlFor="workoutsPerWeek">
            <NumberField
              id="workoutsPerWeek"
              ariaLabel={t('workoutsPerWeek')}
              value={input.workoutsPerWeek}
              min={0}
              max={14}
              onChange={(workoutsPerWeek) =>
                onChange({ workoutsPerWeek: clamp(workoutsPerWeek, 0, 14) })
              }
            />
          </Field>
          <Field label={t('workoutMinutes')} htmlFor="workoutMinutes">
            <NumberField
              id="workoutMinutes"
              ariaLabel={t('workoutMinutes')}
              value={input.workoutMinutes}
              min={15}
              max={180}
              onChange={(workoutMinutes) =>
                onChange({ workoutMinutes: clamp(workoutMinutes, 15, 180) })
              }
            />
          </Field>
          <Field label={t('workoutType')} htmlFor="workoutType">
            <select
              id="workoutType"
              className="pixel-input text-[10px] leading-[1.6]"
              value={input.workoutType}
              onChange={(event) =>
                onChange({ workoutType: event.target.value as WorkoutType })
              }
            >
              {(['strength', 'bodyweight', 'moderate_cardio', 'hiit'] as WorkoutType[]).map((key) => (
                <option key={key} value={key}>
                  {t(`workout_${key}` as StringKey)}
                </option>
              ))}
            </select>
          </Field>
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
