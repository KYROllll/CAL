import { formatDate, type CalcResult, type PlanStage } from '../calculator';
import type { Lang, StringKey, Translate } from '../i18n';
import { fmt } from '../format';
import { Panel } from './ui';

const STAGE_LABEL: Record<PlanStage['label'], StringKey> = {
  phase1: 'phase1',
  phase2: 'phase2',
  break: 'breakLabel',
};

export function Timeline({
  result,
  t,
  lang,
}: {
  result: CalcResult;
  t: Translate;
  lang: Lang;
}) {
  const total = Math.max(1, result.totalDays);

  return (
    <Panel title={t('planTitle')}>
      <div className="flex flex-col gap-5">
        <div className="relative mt-8">
          {result.slowDownNearEnd && (
            <div
              className="absolute -top-8 z-10"
              style={{ insetInlineStart: '80%', transform: 'translateX(-50%)' }}
            >
              <span className="pixel-tag whitespace-nowrap border-amber-500 bg-[#1a1206] text-amber-300">
                {t('slowMarker')}
              </span>
              <span
                aria-hidden="true"
                className="mx-auto block h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-amber-500"
              />
            </div>
          )}

          <div
            className="pixel-bar flex overflow-hidden"
            role="img"
            aria-label={`${t('planTitle')}: ${formatDate(result.startDate, lang)} — ${formatDate(result.finishDate, lang)}`}
          >
            {result.stages.map((stage, index) => {
              const width = (stage.days / total) * 100;
              const isBreak = stage.kind === 'break';
              const isLast = index === result.stages.length - 1;
              return (
                <div
                  key={`${stage.label}-${index}`}
                  className={`pixel-blocks relative h-full overflow-hidden ${
                    isBreak ? 'bg-emerald-600' : 'bg-cyan-700'
                  } ${index > 0 ? 'border-s-[3px] border-[#03040a]' : ''}`}
                  style={{ width: `${width}%` }}
                >
                  <span className="hidden truncate px-1.5 font-pixel text-[6.5px] leading-[16px] text-[#031418] min-[420px]:block">
                    {t(STAGE_LABEL[stage.label])}
                  </span>
                  {isLast && result.slowDownNearEnd && (
                    <span
                      aria-hidden="true"
                      className="taper-stripes absolute inset-y-0 end-0 w-1/5 bg-amber-500/20"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/50">
                {t('startLabel')}
              </p>
              <p className="font-body text-[16px] leading-tight text-indigo-200">
                {formatDate(result.startDate, lang)}
              </p>
            </div>
            <div className="min-w-0 text-end">
              <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/50">
                {t('finishLabel')}
              </p>
              <p className="font-body text-[16px] leading-tight text-gold">
                {formatDate(result.finishDate, lang)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Legend swatch="bg-cyan-700" label={t('legendDeficit')} />
          <Legend swatch="bg-emerald-600" label={t('legendBreak')} />
          {result.slowDownNearEnd && (
            <Legend
              swatch="bg-amber-500/30 border-amber-500"
              label={t('legendSlow')}
            />
          )}
        </div>

        <div className="flex flex-col gap-2">
          {result.stages.map((stage, index) => (
            <StageRow
              key={`${stage.label}-${index}`}
              stage={stage}
              isLast={index === result.stages.length - 1}
              t={t}
              lang={lang}
              slowDown={result.slowDownNearEnd}
              extra={result.extraKcalPerDay}
            />
          ))}
        </div>

        <div className="border-[3px] border-[#4b3f10] bg-[#171307] p-3 shadow-[inset_3px_3px_0_0_#03040a]">
          <p className="text-[16px] leading-snug text-amber-100/80">
            {t('planNote')}
          </p>
          <p className="mt-2 flex items-start gap-2 text-[15px] leading-tight text-indigo-300/60">
            <span aria-hidden="true" className="font-pixel text-[8px] text-gold">
              ▸
            </span>
            {result.slowDownNearEnd ? t('taperOn') : t('taperOff')}
          </p>
        </div>
      </div>
    </Panel>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={`pixel-blocks inline-block h-3.5 w-3.5 border-2 border-[#03040a] ${swatch}`}
      />
      <span className="font-pixel text-[7px] leading-[1.8] text-indigo-300/65">
        {label}
      </span>
    </span>
  );
}

function StageRow({
  stage,
  isLast,
  t,
  lang,
  slowDown,
  extra,
}: {
  stage: PlanStage;
  isLast: boolean;
  t: Translate;
  lang: Lang;
  slowDown: boolean;
  extra: number;
}) {
  const isBreak = stage.kind === 'break';
  return (
    <div className="pixel-inset flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 inline-block h-4 w-4 shrink-0 border-2 border-[#03040a] ${
            isBreak ? 'bg-emerald-600' : 'bg-cyan-700'
          }`}
        />
        <div className="min-w-0">
          <p className="font-pixel text-[8px] leading-[1.8] text-gold sm:text-[9px] rtl:text-[10px]">
            {t(STAGE_LABEL[stage.label])}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[16px] leading-tight text-indigo-200/85">
            <span>{formatDate(stage.start, lang)}</span>
            <span aria-hidden="true" className="text-indigo-300/50">
              {lang === 'he' ? '←' : '→'}
            </span>
            <span>{formatDate(stage.end, lang)}</span>
          </p>
          {isBreak && (
            <p className="mt-1 text-[15px] leading-tight text-emerald-300/80">
              {t('breakNote')}
            </p>
          )}
          {extra > 0 && (
            <p className="mt-1 text-[15px] leading-tight text-cyan-300/80">
              {t('stageStepsNote', { extra: fmt(extra) })}
            </p>
          )}
          {!isBreak && isLast && slowDown && (
            <p className="mt-1 text-[15px] leading-tight text-amber-300/80">
              {t('taperOn')}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 self-stretch border-t-2 border-dashed border-[#2a3159] pt-2 sm:self-auto sm:border-0 sm:ps-4 sm:pt-0">
        <div className="min-w-0">
          <p className="whitespace-nowrap font-pixel text-[6.5px] leading-[1.8] text-indigo-300/50 rtl:text-[8px]">
            {t('days')}
          </p>
          <p className="font-pixel text-[9px] leading-[1.7] text-indigo-100">
            {t('weeks', { n: fmt(stage.weeks, 1) })}
          </p>
        </div>
        <div className="min-w-0 text-end">
          <p className="whitespace-nowrap font-pixel text-[6.5px] leading-[1.8] text-indigo-300/50 rtl:text-[8px]">
            {isBreak
              ? extra > 0
                ? t('maintenanceSteps')
                : t('maintenance')
              : t('kcal')}
          </p>
          <p
            className={`font-pixel text-[9px] leading-[1.7] ${
              isBreak ? 'text-emerald-300' : 'text-gold'
            }`}
          >
            {fmt(stage.dailyKcal)}
          </p>
        </div>
      </div>
    </div>
  );
}
