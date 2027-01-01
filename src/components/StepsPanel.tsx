import {
  clamp,
  type CalcResult,
  type CalculatorInput,
} from '../calculator';
import type { Translate } from '../i18n';
import { fmt, ltr } from '../format';
import { Panel, Slider } from './ui';

const STEP_PRESETS = [0, 5000, 8000, 10000, 12000, 15000, 20000];

export function StepsPanel({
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
  const steps = clamp(input.extraSteps, 0, 50000);
  const totalMode = input.stepsMode !== 'extra';
  const stepsLabel = totalMode ? t('stepsTotalLabel') : t('extraSteps');

  return (
    <Panel title={t('stepsTitle')} sub={t('stepsSub')}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-pixel text-[8px] leading-[1.7] text-indigo-300/70">
              {stepsLabel}
            </p>
            <p className="mt-1 whitespace-nowrap font-pixel text-[18px] leading-[1.5] text-gold">
              <bdi dir="ltr">
                {totalMode ? fmt(steps) : `+${fmt(steps)}`}
              </bdi>
              <span className="ms-1 font-pixel text-[8px] text-indigo-300/60 rtl:text-[9px]">
                {t('stepsUnit')}
              </span>
            </p>
          </div>
          <div className="text-end">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('adjustedCalories')}
            </p>
            <p className="whitespace-nowrap font-pixel text-[14px] text-emerald-300">
              {fmt(result.adjustedCalories)}
              <span className="ms-1 text-[7px] text-indigo-300/60 rtl:text-[8px]">
                {t('perDay')}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ stepsMode: 'extra' })}
            data-selected={!totalMode}
            aria-pressed={!totalMode}
            className="pixel-btn whitespace-nowrap px-2 py-1.5 font-pixel text-[7px] rtl:text-[8px]"
          >
            {t('stepsModeExtra')}
          </button>
          <button
            type="button"
            onClick={() => onChange({ stepsMode: 'total' })}
            data-selected={totalMode}
            aria-pressed={totalMode}
            className="pixel-btn whitespace-nowrap px-2 py-1.5 font-pixel text-[7px] rtl:text-[8px]"
          >
            {t('stepsModeTotal')}
          </button>
        </div>

        <Slider
          ariaLabel={stepsLabel}
          value={steps}
          min={0}
          max={totalMode ? 50000 : 20000}
          step={250}
          accent="cyan"
          onChange={(extraSteps) => onChange({ extraSteps })}
        />

        <div className="flex flex-wrap gap-1.5">
          {STEP_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange({ extraSteps: preset })}
              data-selected={steps === preset}
              aria-pressed={steps === preset}
              className="pixel-btn whitespace-nowrap px-2 py-1.5 font-pixel text-[7px] rtl:text-[8px]"
            >
              <bdi dir="ltr">
                {totalMode ? fmt(preset) : `+${fmt(preset)}`}
              </bdi>
            </button>
          ))}
        </div>

        <div className="pixel-inset min-w-0 px-3 py-2">
          <p className="break-words font-pixel text-[7px] leading-[1.8] text-indigo-300/55 rtl:text-[8px]">
            {t('stepsNetCounted')}
          </p>
          <p className="font-pixel text-[13px] text-cyan-300">
            <bdi dir="ltr">{fmt(result.netSteps)}</bdi>
            <span className="ms-1 text-[7px] text-indigo-300/60 rtl:text-[8px]">
              {t('stepsUnit')}
            </span>
          </p>
          <p className="mt-1 text-[14px] leading-tight text-indigo-300/55">
            {totalMode
              ? t('stepsIncludedBaseline', {
                  n: fmt(result.includedBaselineSteps),
                })
              : t('stepsExtraNoBaseline')}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="pixel-inset min-w-0 px-3 py-2">
            <p className="break-words font-pixel text-[7px] leading-[1.8] text-indigo-300/55 rtl:text-[8px]">
              {t('extraBurn')}
            </p>
            <p className="font-pixel text-[13px] text-cyan-300">
              <bdi dir="ltr">+{fmt(result.extraKcalPerDay)}</bdi>
              <span className="ms-1 text-[7px] text-indigo-300/60 rtl:text-[8px]">
                {t('perDay')}
              </span>
            </p>
          </div>
          <div className="pixel-inset min-w-0 px-3 py-2">
            <p className="break-words font-pixel text-[7px] leading-[1.8] text-indigo-300/55 rtl:text-[8px]">
              {t('startCalories')}
            </p>
            <p className="font-pixel text-[13px] text-gold">
              {fmt(result.adjustedCalories)}
              <span className="ms-1 text-[7px] text-indigo-300/60 rtl:text-[8px]">
                {t('perDay')}
              </span>
            </p>
          </div>
        </div>

        <p className="text-[15px] leading-tight text-indigo-300/55">
          {totalMode
            ? t('stepsBaselineTotal', {
                n: fmt(result.includedBaselineSteps),
              })
            : t('stepsBaseline')}
        </p>
        {result.peakStepsKcal > 0 && result.lowStepDays > 0 && (
          <p className="text-[15px] leading-tight text-cyan-300/70">
            {t('effectiveStepsNote', {
              avg: ltr(fmt(result.stepsKcal)),
              peak: ltr(fmt(result.peakStepsKcal)),
            })}
          </p>
        )}
      </div>
    </Panel>
  );
}
