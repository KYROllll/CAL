import {
  formatDate,
  type CalcResult,
  type EnergyStatus,
  type WarningKey,
} from '../calculator';
import type { Lang, StringKey, Translate } from '../i18n';
import { fmt } from '../format';
import { StatCard, Warnings } from './ui';

export function Forecast({
  result,
  t,
  lang,
}: {
  result: CalcResult;
  t: Translate;
  lang: Lang;
}) {
  const extra = result.extraKcalPerDay;
  const energyKey: Record<EnergyStatus, StringKey> = {
    low: 'energyLow',
    moderate: 'energyModerate',
    optimal: 'energyOptimal',
  };
  const energyTone =
    result.energyStatus === 'low'
      ? 'text-rose-400'
      : result.energyStatus === 'moderate'
        ? 'text-amber-300'
        : 'text-emerald-300';

  return (
    <div className="flex flex-col gap-4">
      <section className="pixel-panel pixel-panel-dark pixel-panel-gold pixel-grid-bg relative overflow-hidden p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-pixel text-[8px] text-amber-300/80 sm:text-[9px]">
            <span className="pixel-blink inline-block h-2.5 w-2.5 bg-gold" />
            {t('heroTitle')}
          </span>
          <span className="pixel-tag text-emerald-300">
            {t('result')} · {fmt(result.pacePct, 2)}%
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
          <span className="font-pixel text-[7px] leading-[1.7] text-indigo-300/60">
            {t('heroFinish')}
          </span>
        </div>
        <p className="mt-1 font-pixel text-[17px] leading-[1.6] text-gold sm:text-[23px]">
          [{formatDate(result.finishDate, lang)}]
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <HeroCell
            label={t('heroDeficitDays')}
            value={fmt(result.deficitDays)}
            unit={t('days')}
            tone="text-cyan-300"
          />
          <HeroCell
            label={t('heroBreakDays')}
            value={fmt(result.breakDays)}
            unit={t('days')}
            tone="text-emerald-300"
          />
          <HeroCell
            label={t('heroDelta')}
            value={`−${fmt(result.kgToLose, 1)}`}
            unit={t('unitKg')}
            tone="text-rose-300"
          />
          <HeroCell
            label={t('heroFinal')}
            value={`${fmt(result.targetWeightKg, 1)} ${t('unitKg')}`}
            unit={`· ${fmt(result.goalBodyFatPct, 1)}%`}
            tone="text-indigo-100"
          />
        </div>
      </section>

      <Warnings
        items={result.warnings.map((key: WarningKey) => ({
          key,
          text: t(`warn_${key}` as StringKey),
        }))}
      />

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <StatCard
          label={t('fatMass')}
          value={fmt(result.fatMassKg, 1)}
          unit={t('unitKg')}
          note={t('fatMassNote', { pct: fmt(result.bodyFatPct, 1) })}
          icon="▓"
        />
        <StatCard
          label={t('totalKcal')}
          value={fmt(result.totalKcal)}
          unit={t('kcal')}
          note={t('totalKcalNote')}
          icon="█"
        />
        <StatCard
          label={t('startDeficit')}
          value={`−${fmt(result.dailyDeficit)}`}
          unit={`${t('kcal')}/day`}
          note={t('startDeficitNote', { kg: fmt(result.kgPerWeek, 2) })}
          tone={result.warnings.includes('aggressive') ? 'danger' : 'default'}
          icon="▼"
        />
        <StatCard
          label={t('startCalories')}
          value={fmt(result.adjustedCalories)}
          unit={`${t('kcal')}/day`}
          note={
            extra > 0
              ? t('startCaloriesNote', { extra: fmt(extra) })
              : t('startCaloriesNotePlain', { tdee: fmt(result.tdee) })
          }
          tone="gold"
          icon="♥"
        />
        <StatCard
          label={t('protein')}
          value={fmt(result.proteinG)}
          unit="g/day"
          note={t('proteinNote')}
          tone="emerald"
          icon="✚"
        />
        <StatCard
          label={t('energyPerKg')}
          value={fmt(result.kcalPerKg, 1)}
          unit={`${t('kcal')}/${t('unitKg')}`}
          note={
            <span className={`font-pixel text-[8px] ${energyTone}`}>
              {t(energyKey[result.energyStatus])}
            </span>
          }
          icon="≈"
        />
      </div>
    </div>
  );
}

function HeroCell({
  label,
  value,
  unit,
  tone,
}: {
  label: string;
  value: string;
  unit?: string;
  tone: string;
}) {
  return (
    <div className="min-w-0 border-2 border-[#2a2a1a] bg-[#0a0b12]/80 px-2.5 py-2">
      <p className="font-pixel text-[6.5px] leading-[1.8] text-indigo-300/55">
        {label}
      </p>
      <p className={`mt-1 whitespace-nowrap font-pixel text-[10px] leading-[1.6] ${tone}`}>
        {value}
      </p>
      {unit && (
        <p className="font-pixel text-[6.5px] leading-[1.8] text-indigo-300/45">
          {unit}
        </p>
      )}
    </div>
  );
}
