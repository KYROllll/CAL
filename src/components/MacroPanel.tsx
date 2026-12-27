import type { CalcResult, CalculatorInput, MacroPref } from '../calculator';
import type { StringKey, Translate } from '../i18n';
import { fmt, ltr } from '../format';
import { Panel, Segmented } from './ui';

export function MacroPanel({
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
  const macros = result.macros;
  const proteinNoteKey: StringKey =
    result.planMode === 'cut'
      ? 'proteinNoteCut'
      : result.planMode === 'bulk'
        ? 'proteinNoteBulk'
        : 'proteinNoteMaintain';

  return (
    <Panel title={t('macroTitle')} sub={t('macroSub')}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="font-pixel text-[8px] leading-[1.7] text-indigo-300/70 sm:text-[9px] rtl:text-[10px]">
            {t('macroPrefLabel')}
          </span>
          <Segmented<MacroPref>
            ariaLabel={t('macroPrefLabel')}
            columns={3}
            value={input.macroPref}
            onChange={(macroPref) => onChange({ macroPref })}
            options={[
              { value: 'balanced', label: t('macroPrefBalanced') },
              { value: 'higher_carb', label: t('macroPrefHigherCarb') },
              { value: 'lower_carb', label: t('macroPrefLowerCarb') },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
          <MacroCard
            label={t('macroProtein')}
            grams={macros.proteinG}
            kcal={macros.proteinKcal}
            pct={macros.proteinPct}
            energyNote={t('macroKcalPerG4')}
            t={t}
            tone="border-[#1d4c3d] text-emerald-300"
          />
          <MacroCard
            label={t('macroCarbs')}
            grams={macros.carbsG}
            kcal={macros.carbsKcal}
            pct={macros.carbsPct}
            energyNote={t('macroKcalPerG4')}
            t={t}
            tone="border-[#5c4b12] text-gold"
          />
          <MacroCard
            label={t('macroFat')}
            grams={macros.fatG}
            kcal={macros.fatKcal}
            pct={macros.fatPct}
            energyNote={t('macroKcalPerG9')}
            t={t}
            tone="border-[#3b4577] text-cyan-300"
          />
        </div>

        <div className="pixel-inset flex flex-col gap-1.5 px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="font-pixel text-[7px] leading-[1.8] text-indigo-300/60 rtl:text-[8px]">
              {t('macroReconcile')}
            </span>
            <span className="font-pixel text-[7px] leading-[1.8] text-emerald-300/80 rtl:text-[8px]">
              <bdi dir="ltr">
                {t('macroEquation', {
                  p: fmt(macros.proteinG),
                  c: fmt(macros.carbsG),
                  f: fmt(macros.fatG),
                  kcal: fmt(macros.calories),
                })}
              </bdi>
            </span>
          </div>
          <p className="text-[15px] leading-tight text-indigo-300/55">
            <bdi dir="ltr">{ltr(`${fmt(result.dailyCalories)} kcal`)}</bdi> ·{' '}
            {t(proteinNoteKey)}
          </p>
        </div>
      </div>
    </Panel>
  );
}

function MacroCard({
  label,
  grams,
  kcal,
  pct,
  energyNote,
  t,
  tone,
}: {
  label: string;
  grams: number;
  kcal: number;
  pct: number;
  energyNote: string;
  t: Translate;
  tone: string;
}) {
  return (
    <article
      className={`pixel-panel flex min-w-0 flex-col gap-1.5 border-2 p-2.5 ${tone}`}
    >
      <h3 className="break-words font-pixel text-[8px] leading-[1.8] text-indigo-300/75 sm:text-[9px] rtl:text-[10px]">
        {label}
      </h3>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="whitespace-nowrap font-pixel text-[16px] leading-[1.5] sm:text-[19px]">
          <bdi dir="ltr">{fmt(grams)}</bdi>
        </span>
        <span className="whitespace-nowrap font-pixel text-[7px] text-indigo-300/60 rtl:text-[8px]">
          {t('gramsPerDay')}
        </span>
      </p>
      <div className="flex flex-wrap items-baseline gap-x-1.5 font-pixel text-[7px] leading-[1.8] text-indigo-200/75 rtl:text-[8px]">
        <span className="whitespace-nowrap">
          <bdi dir="ltr">
            {fmt(kcal)} {t('kcal')}
          </bdi>
        </span>
        <span className="whitespace-nowrap text-indigo-300/45">·</span>
        <span className="whitespace-nowrap">
          <bdi dir="ltr">{fmt(pct, 1)}%</bdi>
        </span>
      </div>
      <p className="mt-auto text-[14px] leading-tight text-indigo-300/50">
        {energyNote}
      </p>
    </article>
  );
}
