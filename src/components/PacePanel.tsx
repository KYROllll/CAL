import {
  BULK_PACE_MAX,
  BULK_PACE_MIN,
  BULK_PACE_PRESETS,
  PACE_MAX,
  PACE_MIN,
  PACE_PRESETS,
  calculate,
  clamp,
  type CalcResult,
  type CalculatorInput,
  type PaceKey,
} from '../calculator';
import type { StringKey, Translate } from '../i18n';
import { fmt, ltr, months } from '../format';
import { Panel, Slider } from './ui';

const PACE_LABEL: Record<PaceKey, StringKey> = {
  slow: 'paceSlow',
  medium: 'paceMedium',
  fast: 'paceFast',
};

const BULK_PACE_LABEL: Record<PaceKey, StringKey> = {
  slow: 'bulkPaceLean',
  medium: 'bulkPaceSteady',
  fast: 'bulkPaceBrisk',
};

export function PacePanel({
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
  if (input.planMode === 'maintain') {
    return (
      <Panel title={t('paceTitle')} sub={t('modeMaintain')}>
        <p className="text-[16px] leading-snug text-indigo-200/80">
          {t('maintainPaceNote')}
        </p>
      </Panel>
    );
  }

  const bulk = input.planMode === 'bulk';
  const min = bulk ? BULK_PACE_MIN : PACE_MIN;
  const max = bulk ? BULK_PACE_MAX : PACE_MAX;
  const presets = bulk ? BULK_PACE_PRESETS : PACE_PRESETS;
  const labels = bulk ? BULK_PACE_LABEL : PACE_LABEL;

  return (
    <Panel title={t('paceTitle')} sub={`${fmt(min, 2)}% – ${fmt(max, 2)}%`}>
      <div className="@container flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-2 @lg:grid-cols-3">
          {presets.map((preset) => {
            const presetResult = calculate({ ...input, pacePct: preset.pct });
            const selected = Math.abs(result.pacePct - preset.pct) < 0.001;
            const detail = bulk
              ? t('paceBulkDetail', {
                  days: fmt(presetResult.totalDays),
                  months: months(presetResult.totalDays),
                  kcal: fmt(presetResult.dailySurplus),
                })
              : t('paceDetail', {
                  days: fmt(presetResult.totalDays),
                  months: months(presetResult.totalDays),
                  kcal: ltr(`−${fmt(presetResult.dailyDeficit)}`),
                });
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={selected}
                data-selected={selected}
                onClick={() => onChange({ pacePct: preset.pct })}
                className="pixel-btn flex-col items-stretch gap-1.5 px-2 py-3 text-start"
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <span className="font-pixel text-[9px] rtl:text-[10px]">
                    {t(labels[preset.key])}
                  </span>
                  <span
                    className={`whitespace-nowrap font-pixel text-[8px] rtl:text-[9px] ${
                      selected ? 'text-[#3f3200]' : 'text-gold'
                    }`}
                  >
                    {fmt(preset.pct, 2)}%
                  </span>
                </span>
                <span
                  className={`font-pixel text-[7px] leading-[1.7] rtl:text-[8px] ${
                    selected ? 'text-[#3f3200]' : 'text-indigo-300/60'
                  }`}
                >
                  {fmt(preset.pct, 2)}% {t('perWeekShort')}
                </span>
                <span
                  className={`font-body text-[15px] leading-tight [overflow-wrap:anywhere] ${
                    selected ? 'text-[#231c00]' : 'text-indigo-200/80'
                  }`}
                >
                  {detail}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pixel-inset flex flex-col gap-2.5 p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-pixel text-[8px] leading-[1.7] text-indigo-300/70">
              {t('paceCustom')}
            </span>
            <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="whitespace-nowrap font-pixel text-[16px] text-gold">
                {fmt(result.pacePct, 2)}
                <span className="ms-0.5 text-[8px] text-indigo-300/60 rtl:text-[9px]">
                  {t('pacePerWeek')}
                </span>
              </span>
              <span className="whitespace-nowrap font-body text-[16px] text-cyan-300">
                {bulk ? '+' : ''}
                {fmt(result.kgPerWeek, 2)} {t('unitKg')} {t('perWeekShort')}
              </span>
            </span>
          </div>
          <Slider
            ariaLabel={t('paceCustom')}
            value={result.pacePct}
            min={min}
            max={max}
            step={0.05}
            onChange={(pacePct) => onChange({ pacePct: clamp(pacePct, min, max) })}
          />
          <div
            dir="ltr"
            className="flex justify-between font-pixel text-[7px] text-indigo-300/50 rtl:text-[8px]"
          >
            <span>{fmt(min, 2)}%</span>
            <span>{fmt(max, 2)}%</span>
          </div>
          <p className="text-[15px] leading-tight text-indigo-300/55">
            <bdi dir="ltr">
              {bulk ? '+' : '−'}
              {fmt(bulk ? result.dailySurplus : result.dailyDeficit)}
            </bdi>{' '}
            {t('perDay')} · {bulk ? '+' : ''}
            {fmt(result.kgPerWeek, 2)} {t('unitKg')} {t('perWeekShort')}
          </p>
        </div>
      </div>
    </Panel>
  );
}
