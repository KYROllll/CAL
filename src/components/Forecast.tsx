import type { ReactNode } from 'react';
import {
  formatDate,
  type CalcResult,
  type EnergyStatus,
  type WarningKey,
} from '../calculator';
import type { Lang, StringKey, Translate } from '../i18n';
import { fmt, ltr, signed } from '../format';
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
  const mode = result.planMode;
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
  const tagText =
    mode === 'cut'
      ? `${t('result')} · ${fmt(result.pacePct, 2)}%`
      : mode === 'bulk'
        ? `${t('modeBulk')} · +${fmt(result.pacePct, 2)}%`
        : t('modeMaintain');
  const proteinNoteKey: StringKey =
    mode === 'cut'
      ? 'proteinNoteCut'
      : mode === 'bulk'
        ? 'proteinNoteBulk'
        : 'proteinNoteMaintain';
  const totalKcalLabel =
    mode === 'cut'
      ? t('totalKcal')
      : mode === 'bulk'
        ? t('totalKcalSurplus')
        : t('totalKcalMaintain');
  const totalKcalNote =
    mode === 'cut'
      ? t('totalKcalNote')
      : mode === 'bulk'
        ? t('totalKcalSurplusNote')
        : t('totalKcalMaintainNote');
  const firstCellLabel =
    mode === 'cut'
      ? t('heroDeficitDays')
      : mode === 'bulk'
        ? t('heroBulkDays')
        : t('heroMaintainDays');

  return (
    <div className="flex flex-col gap-4">
      <section className="pixel-panel pixel-panel-dark pixel-panel-gold pixel-grid-bg @container relative overflow-hidden p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-pixel text-[8px] text-amber-300/80 sm:text-[9px]">
            <span className="pixel-blink inline-block h-2.5 w-2.5 bg-gold" />
            {t('heroTitle')}
          </span>
          <span className="pixel-tag text-emerald-300">{tagText}</span>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
          <span className="font-pixel text-[7px] leading-[1.7] text-indigo-300/60">
            {t('heroFinish')}
          </span>
        </div>
        <p className="mt-1 font-pixel text-[17px] leading-[1.6] text-gold sm:text-[23px]">
          [{formatDate(result.finishDate, lang)}]
        </p>
        {mode !== 'maintain' &&
          result.optimisticDays !== result.totalDays && (
            <p className="mt-1.5 text-[15px] leading-tight text-indigo-300/65">
              {t('optimisticFinish')}:{' '}
              <span className="font-pixel text-[9px] text-cyan-300 rtl:text-[10px]">
                <bdi>
                  {formatDate(result.optimisticFinishDate, lang)}
                </bdi>
              </span>
            </p>
          )}
        {result.freeDayEnabled && (
          <p className="mt-2 border-t-2 border-dashed border-[#2a3159] pt-2 text-[15px] leading-snug text-cyan-200/80">
            {t('freeDayForecastNote', {
              intake:
                result.freeDayIntake === 'surplus'
                  ? t('freeDayIntakeSurplus', {
                      kcal: fmt(result.freeDayOffset),
                    })
                  : t('freeDayIntakeMaintenance'),
              weekly: ltr(signed(result.weeklyAverageDelta)),
            })}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 @xl:grid-cols-4">
          <HeroCell
            label={firstCellLabel}
            value={fmt(
              mode === 'cut' ? result.deficitDays : result.totalDays,
            )}
            unit={t('days')}
            tone="text-cyan-300"
          />
          {mode === 'cut' && (
            <HeroCell
              label={t('heroBreakDays')}
              value={fmt(result.breakDays)}
              unit={t('days')}
              tone="text-emerald-300"
            />
          )}
          {mode === 'bulk' && (
            <HeroCell
              label={t('heroDailySurplus')}
              value={<bdi dir="ltr">+{fmt(result.dailySurplus)}</bdi>}
              unit={t('perDay')}
              tone="text-emerald-300"
            />
          )}
          {mode === 'maintain' && (
            <HeroCell
              label={t('heroDailyDelta')}
              value={<bdi dir="ltr">0</bdi>}
              unit={t('perDay')}
              tone="text-emerald-300"
            />
          )}
          <HeroCell
            label={t('heroDelta')}
            value={
              <bdi dir="ltr">
                {mode === 'cut'
                  ? `−${fmt(result.kgToLose, 1)}`
                  : mode === 'bulk'
                    ? `+${fmt(result.kgToGain, 1)}`
                    : '0'}
              </bdi>
            }
            unit={t('unitKg')}
            tone={
              mode === 'cut'
                ? 'text-rose-300'
                : mode === 'bulk'
                  ? 'text-emerald-300'
                  : 'text-indigo-100'
            }
          />
          <HeroCell
            label={t('heroFinal')}
            value={`${fmt(result.targetWeightKg, 1)} ${t('unitKg')}`}
            unit={`· ${fmt(result.goalBodyFatPct, 1)}%`}
            tone="text-indigo-100"
          />
        </div>

        {mode === 'bulk' && (
          <p className="mt-4 border-t-2 border-dashed border-[#2a3159] pt-3 text-[15px] leading-snug text-emerald-200/80">
            {t('bulkGuidance', {
              kg: fmt(result.kgPerWeek, 2),
              pct: fmt(result.pacePct, 2),
            })}
          </p>
        )}
        {mode === 'maintain' && (
          <p className="mt-4 border-t-2 border-dashed border-[#2a3159] pt-3 text-[15px] leading-snug text-emerald-200/80">
            {t('maintainGuidance')}
          </p>
        )}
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
          label={totalKcalLabel}
          value={fmt(result.totalKcal)}
          unit={t('kcal')}
          note={totalKcalNote}
          icon="█"
        />
        {mode === 'cut' && (
          <StatCard
            label={t('startDeficit')}
            value={<bdi dir="ltr">−{fmt(result.dailyDeficit)}</bdi>}
            unit={t('perDay')}
            note={t('startDeficitNote', { kg: fmt(result.kgPerWeek, 2) })}
            tone={result.warnings.includes('aggressive') ? 'danger' : 'default'}
            icon="▼"
          />
        )}
        {mode === 'bulk' && (
          <StatCard
            label={t('startSurplus')}
            value={<bdi dir="ltr">+{fmt(result.dailySurplus)}</bdi>}
            unit={t('perDay')}
            note={t('startSurplusNote', { kg: fmt(result.kgPerWeek, 2) })}
            tone={result.warnings.includes('bulkFast') ? 'danger' : 'emerald'}
            icon="▲"
          />
        )}
        {mode === 'maintain' && (
          <StatCard
            label={t('startMaintain')}
            value={<bdi dir="ltr">0</bdi>}
            unit={t('perDay')}
            note={t('startMaintainNote', { tdee: fmt(result.tdee) })}
            tone="emerald"
            icon="="
          />
        )}
        <StatCard
          label={t('startCalories')}
          value={fmt(result.adjustedCalories)}
          unit={t('perDay')}
          note={
            extra > 0
              ? t('startCaloriesNote', { extra: ltr(`+${fmt(extra)}`) })
              : mode === 'bulk'
                ? t('startCaloriesBulkNotePlain', { tdee: fmt(result.tdee) })
                : t('startCaloriesNotePlain', { tdee: fmt(result.tdee) })
          }
          tone="gold"
          icon="♥"
        />
        <StatCard
          label={t('protein')}
          value={fmt(result.proteinG)}
          unit={t('gramsPerDay')}
          note={t(proteinNoteKey)}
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
  value: ReactNode;
  unit?: string;
  tone: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 border-2 border-[#2a2a1a] bg-[#0a0b12]/80 px-2.5 py-2">
      <p className="break-words font-pixel text-[6.5px] leading-[1.8] text-indigo-300/55 rtl:text-[8px]">
        {label}
      </p>
      <p className={`whitespace-nowrap font-pixel text-[10px] leading-[1.6] rtl:text-[12px] ${tone}`}>
        {value}
      </p>
      {unit && (
        <p className="break-words font-pixel text-[6.5px] leading-[1.8] text-indigo-300/45 rtl:text-[8px]">
          {unit}
        </p>
      )}
    </div>
  );
}
