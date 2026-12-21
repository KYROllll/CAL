import {
  clamp,
  type CalcResult,
  type CalculatorInput,
} from '../calculator';
import type { Translate } from '../i18n';
import { fmt } from '../format';
import { Panel, Slider } from './ui';

const STEP_PRESETS = [0, 2500, 5000, 10000, 15000];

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
  const steps = clamp(input.extraSteps, 0, 20000);

  return (
    <Panel title={t('stepsTitle')} sub={t('stepsSub')}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-pixel text-[8px] leading-[1.7] text-indigo-300/70">
              {t('extraSteps')}
            </p>
            <p className="mt-1 font-pixel text-[18px] leading-[1.5] text-gold">
              +{fmt(steps)}
              <span className="ms-1 font-pixel text-[8px] text-indigo-300/60">
                steps
              </span>
            </p>
          </div>
          <div className="text-end">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('adjustedCalories')}
            </p>
            <p className="font-pixel text-[14px] text-emerald-300">
              {fmt(result.adjustedCalories)}
              <span className="ms-1 text-[7px] text-indigo-300/60">
                {t('perDay')}
              </span>
            </p>
          </div>
        </div>

        <Slider
          ariaLabel={t('extraSteps')}
          value={steps}
          min={0}
          max={20000}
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
              className="pixel-btn px-2 py-1.5 font-pixel text-[7px]"
            >
              +{fmt(preset)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange({ extraSteps: 20000 })}
            data-selected={steps === 20000}
            aria-pressed={steps === 20000}
            className="pixel-btn px-2 py-1.5 font-pixel text-[7px]"
          >
            +20k
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="pixel-inset px-3 py-2">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('extraBurn')}
            </p>
            <p className="font-pixel text-[13px] text-cyan-300">
              +{fmt(result.extraKcalPerDay)}
              <span className="ms-1 text-[7px] text-indigo-300/60">
                {t('perDay')}
              </span>
            </p>
          </div>
          <div className="pixel-inset px-3 py-2">
            <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/55">
              {t('startCalories')}
            </p>
            <p className="font-pixel text-[13px] text-gold">
              {fmt(result.dailyCalories)}
              <span className="ms-1 text-[7px] text-indigo-300/60">
                {t('perDay')}
              </span>
            </p>
          </div>
        </div>

        <p className="text-[15px] leading-tight text-indigo-300/55">
          {t('stepsBaseline')}
        </p>
      </div>
    </Panel>
  );
}
