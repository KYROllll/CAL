import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ACTIVITY_FACTORS,
  calculate,
  clamp,
  CONSISTENCY_DEFAULT,
  CONSISTENCY_MAX,
  CONSISTENCY_MIN,
  FREE_DAY_OFFSET_DEFAULT,
  FREE_DAY_OFFSET_MAX,
  FREE_DAY_OFFSET_MIN,
  LOW_STEP_DAYS_DEFAULT,
  LOW_STEP_DAYS_MAX,
  todayIso,
  WORKOUT_MINUTES_MAX,
  WORKOUT_MINUTES_MIN,
  WORKOUT_SESSIONS_MAX,
  WORKOUT_SESSIONS_MIN,
  WORKOUT_TYPES,
  type ActivityKey,
  type CalculatorInput,
  type WorkoutSlot,
  type WorkoutType,
} from './calculator';
import { translate, type Lang, type StringKey } from './i18n';
import { fmt } from './format';
import { StatsPanel } from './components/StatsPanel';
import { PacePanel } from './components/PacePanel';
import { Forecast } from './components/Forecast';
import { StepsPanel } from './components/StepsPanel';
import { Timeline } from './components/Timeline';
import { MacroPanel } from './components/MacroPanel';

const STORAGE_KEY = 'shred-quest.save.v1';

interface Save {
  input: CalculatorInput;
  lang: Lang;
  scanlines: boolean;
}

const DEFAULT_INPUT: CalculatorInput = {
  sex: 'male',
  age: 30,
  heightCm: 178,
  weightKg: 92,
  activity: 'moderate',
  calibrationMultiplier: 1,
  knowsBodyFat: false,
  bodyFatPct: 22,
  planMode: 'cut',
  goalMode: 'weight',
  macroPref: 'balanced',
  targetWeightKg: 80,
  targetBodyFatPct: 15,
  startDate: '',
  pacePct: 0.5,
  extraSteps: 0,
  stepsMode: 'total',
  consistencyPct: CONSISTENCY_DEFAULT,
  lowStepDays: LOW_STEP_DAYS_DEFAULT,
  freeDayEnabled: false,
  freeDayIntake: 'maintenance',
  freeDayOffset: FREE_DAY_OFFSET_DEFAULT,
  workoutSlots: [
    {
      id: 'slot-1',
      type: 'walking',
      sessionsPerWeek: 3,
      minutesPerSession: 45,
    },
  ],
  muscleAdvanced: false,
  lateStage: false,
  lostOver10Pct: false,
};

const ACTIVITIES = Object.keys(ACTIVITY_FACTORS) as ActivityKey[];

const LEGACY_WORKOUT_TYPES: Record<string, WorkoutType> = {
  strength: 'strength',
  bodyweight: 'bodyweight',
  moderate_cardio: 'walking',
  hiit: 'hiit',
};

function sanitizeWorkoutSlots(value: unknown): WorkoutSlot[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .map((raw, index) => {
      const rawType = raw.type;
      const type: WorkoutType =
        typeof rawType === 'string' &&
        WORKOUT_TYPES.includes(rawType as WorkoutType)
          ? (rawType as WorkoutType)
          : 'bodyweight';
      const sessionsRaw =
        typeof raw.sessionsPerWeek === 'number' &&
        Number.isFinite(raw.sessionsPerWeek)
          ? raw.sessionsPerWeek
          : WORKOUT_SESSIONS_MIN;
      const minutesRaw =
        typeof raw.minutesPerSession === 'number' &&
        Number.isFinite(raw.minutesPerSession)
          ? raw.minutesPerSession
          : 30;
      return {
        id:
          typeof raw.id === 'string' && raw.id.length > 0
            ? raw.id
            : `slot-${index + 1}`,
        type,
        sessionsPerWeek: clamp(
          Math.round(sessionsRaw),
          WORKOUT_SESSIONS_MIN,
          WORKOUT_SESSIONS_MAX,
        ),
        minutesPerSession: clamp(
          Math.round(minutesRaw),
          WORKOUT_MINUTES_MIN,
          WORKOUT_MINUTES_MAX,
        ),
      };
    });
}

function migrateLegacyWorkoutSlots(
  stored: Record<string, unknown>,
  fallbackSlot: WorkoutSlot,
): WorkoutSlot[] {
  const hasLegacy = ['workoutType', 'workoutsPerWeek', 'workoutMinutes'].some(
    (key) => key in stored,
  );
  if (!hasLegacy) return [fallbackSlot];
  const legacySessions =
    typeof stored.workoutsPerWeek === 'number' &&
    Number.isFinite(stored.workoutsPerWeek)
      ? stored.workoutsPerWeek
      : fallbackSlot.sessionsPerWeek;
  if (legacySessions <= 0) return [];
  const legacyType =
    typeof stored.workoutType === 'string'
      ? LEGACY_WORKOUT_TYPES[stored.workoutType]
      : undefined;
  const legacyMinutes =
    typeof stored.workoutMinutes === 'number' &&
    Number.isFinite(stored.workoutMinutes)
      ? stored.workoutMinutes
      : fallbackSlot.minutesPerSession;
  return [
    {
      id: fallbackSlot.id,
      type: legacyType ?? fallbackSlot.type,
      sessionsPerWeek: clamp(
        Math.round(legacySessions),
        WORKOUT_SESSIONS_MIN,
        WORKOUT_SESSIONS_MAX,
      ),
      minutesPerSession: clamp(
        Math.round(legacyMinutes),
        WORKOUT_MINUTES_MIN,
        WORKOUT_MINUTES_MAX,
      ),
    },
  ];
}

function loadSave(): Save {
  const fallback: Save = {
    input: { ...DEFAULT_INPUT, startDate: todayIso() },
    lang: 'en',
    scanlines: true,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as {
      input?: unknown;
      lang?: unknown;
      scanlines?: unknown;
    };
    const storedInput = (
      typeof parsed.input === 'object' && parsed.input !== null
        ? parsed.input
        : {}
    ) as Record<string, unknown>;
    const stored = storedInput as Partial<CalculatorInput>;
    const cleaned: Partial<CalculatorInput> & Record<string, unknown> = {
      ...stored,
    };
    delete cleaned.workoutType;
    delete cleaned.workoutsPerWeek;
    delete cleaned.workoutMinutes;
    const sanitizedSlots = sanitizeWorkoutSlots(storedInput.workoutSlots);
    const workoutSlots =
      sanitizedSlots !== null
        ? sanitizedSlots
        : migrateLegacyWorkoutSlots(
            storedInput,
            fallback.input.workoutSlots[0],
          );
    const input: CalculatorInput = {
      ...fallback.input,
      ...cleaned,
      workoutSlots,
      sex: stored.sex === 'female' ? 'female' : 'male',
      stepsMode: stored.stepsMode === 'extra' ? 'extra' : 'total',
      activity: ACTIVITIES.includes(stored.activity as ActivityKey)
        ? (stored.activity as ActivityKey)
        : 'moderate',
      calibrationMultiplier:
        typeof stored.calibrationMultiplier === 'number' &&
        Number.isFinite(stored.calibrationMultiplier)
          ? stored.calibrationMultiplier
          : 1,
      planMode: stored.planMode === 'maintain' || stored.planMode === 'bulk'
        ? stored.planMode
        : 'cut',
      macroPref:
        stored.macroPref === 'higher_carb' || stored.macroPref === 'lower_carb'
          ? stored.macroPref
          : 'balanced',
      goalMode: stored.goalMode === 'bodyfat' ? 'bodyfat' : 'weight',
      knowsBodyFat: Boolean(stored.knowsBodyFat),
      muscleAdvanced: Boolean(stored.muscleAdvanced),
      lateStage: Boolean(stored.lateStage),
      lostOver10Pct: Boolean(stored.lostOver10Pct),
      startDate:
        typeof stored.startDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(stored.startDate)
          ? stored.startDate
          : todayIso(),
      // Migration for older saves without the real-world consistency layer:
      // missing or invalid values fall back to safe, human defaults.
      consistencyPct: clamp(
        typeof stored.consistencyPct === 'number' &&
          Number.isFinite(stored.consistencyPct)
          ? stored.consistencyPct
          : CONSISTENCY_DEFAULT,
        CONSISTENCY_MIN,
        CONSISTENCY_MAX,
      ),
      lowStepDays: clamp(
        Math.round(
          typeof stored.lowStepDays === 'number' &&
            Number.isFinite(stored.lowStepDays)
            ? stored.lowStepDays
            : LOW_STEP_DAYS_DEFAULT,
        ),
        0,
        LOW_STEP_DAYS_MAX,
      ),
      // Shabbat / untracked day migration: old saves default to off.
      freeDayEnabled: stored.freeDayEnabled === true,
      freeDayIntake:
        stored.freeDayIntake === 'surplus' ? 'surplus' : 'maintenance',
      freeDayOffset: clamp(
        Math.round(
          typeof stored.freeDayOffset === 'number' &&
            Number.isFinite(stored.freeDayOffset)
            ? stored.freeDayOffset
            : FREE_DAY_OFFSET_DEFAULT,
        ),
        FREE_DAY_OFFSET_MIN,
        FREE_DAY_OFFSET_MAX,
      ),
    };
    for (const key of [
      'age',
      'heightCm',
      'weightKg',
      'bodyFatPct',
      'targetWeightKg',
      'targetBodyFatPct',
      'pacePct',
      'extraSteps',
      'calibrationMultiplier',
    ] as const) {
      if (!Number.isFinite(input[key])) input[key] = fallback.input[key];
    }
    if (
      input.planMode === 'bulk' &&
      input.targetWeightKg <= input.weightKg + 0.1
    ) {
      input.targetWeightKg =
        Math.round(input.weightKg * 1.05 * 10) / 10;
    }
    return {
      input,
      lang: parsed.lang === 'he' ? 'he' : 'en',
      scanlines: parsed.scanlines !== false,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [save] = useState<Save>(loadSave);
  const [input, setInput] = useState<CalculatorInput>(save.input);
  const [lang, setLang] = useState<Lang>(save.lang);
  const [scanlines, setScanlines] = useState<boolean>(save.scanlines);

  const rtl = lang === 'he';
  const t = useCallback(
    (key: StringKey, vars?: Record<string, string | number>) =>
      translate(lang, key, vars),
    [lang],
  );

  const result = useMemo(() => calculate(input), [input]);
  const onChange = useCallback((patch: Partial<CalculatorInput>) => {
    setInput((previous) => ({ ...previous, ...patch }));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  }, [lang, rtl]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ input, lang, scanlines } satisfies Save),
      );
    } catch {
      /* storage can be blocked; the app still works */
    }
  }, [input, lang, scanlines]);

  const reset = () => {
    if (!window.confirm(`${t('reset')}?`)) return;
    setInput({ ...DEFAULT_INPUT, startDate: todayIso() });
    setScanlines(true);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className={`min-h-screen w-full overflow-x-hidden ${scanlines ? 'scanlines' : ''}`}
    >
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-3 py-6 sm:px-5 sm:py-8">
        <header className="pixel-panel relative overflow-hidden px-4 py-5 sm:px-6">
          <div className="pixel-grid-bg pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center border-[3px] border-[#ffe066] bg-gold font-pixel text-[11px] text-[#111318] shadow-[3px_3px_0_0_#03040a]">
                  SQ
                </div>
                <div className="min-w-0">
                  <p className="font-pixel text-[8px] leading-[1.8] text-emerald-300 sm:text-[9px]">
                    ▚ {t('brand')}
                  </p>
                  <p className="font-pixel text-[7px] leading-[1.8] text-indigo-300/50">
                    v1.0 · {t('freePlay')}
                  </p>
                </div>
              </div>

              <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
                <div
                  className="flex items-center gap-1"
                  dir="ltr"
                  role="group"
                  aria-label={t('langLabel')}
                >
                  {(['en', 'he'] as Lang[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLang(code)}
                      aria-pressed={lang === code}
                      data-selected={lang === code}
                      className="pixel-btn whitespace-nowrap px-2.5 py-2 font-pixel text-[8px]"
                    >
                      {code === 'en' ? 'EN' : 'עב'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setScanlines((value) => !value)}
                  aria-pressed={scanlines}
                  data-selected={scanlines}
                  className="pixel-btn whitespace-nowrap px-2.5 py-2 font-pixel text-[7px] rtl:text-[8px]"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2.5 w-2.5 ${
                      scanlines ? 'bg-[#111318]' : 'bg-gold'
                    }`}
                  />
                  {t('scanlines')}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  data-tone="danger"
                  className="pixel-btn whitespace-nowrap px-2.5 py-2 font-pixel text-[7px] rtl:text-[8px]"
                >
                  {t('reset')}
                </button>
              </div>
            </div>

            <div>
              <h1 className="font-pixel text-[19px] leading-[1.5] text-gold sm:text-[28px]">
                {t('title')}
              </h1>
              <p className="mt-2 max-w-3xl font-body text-[18px] leading-snug text-indigo-200/80 sm:text-[20px]">
                {t('subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t-2 border-dashed border-[#2a3159] pt-3">
              <span className="font-pixel text-[7px] leading-[1.8] text-indigo-300/50">
                {result.extraKcalPerDay > 0
                  ? t('tdeeOutSteps', {
                      tdee: fmt(result.tdee),
                      extra: fmt(result.extraKcalPerDay),
                    })
                  : t('tdeeOut', { tdee: fmt(result.tdee) })}
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap font-pixel text-[7px] leading-[1.8] text-emerald-300/70">
                <span className="inline-block h-2 w-2 bg-emerald-400" />
                {t('saved')}
              </span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <StatsPanel
              input={input}
              result={result}
              t={t}
              onChange={onChange}
            />
            <PacePanel
              input={input}
              result={result}
              t={t}
              onChange={onChange}
            />
          </div>
          <div className="flex flex-col gap-5 lg:col-span-7">
            <Forecast result={result} t={t} lang={lang} />
            <MacroPanel
              input={input}
              result={result}
              t={t}
              onChange={onChange}
            />
            <StepsPanel
              input={input}
              result={result}
              t={t}
              onChange={onChange}
            />
          </div>
        </div>

        <Timeline result={result} t={t} lang={lang} />

        <footer className="flex flex-col gap-2 px-1 pb-4">
          <div className="pixel-hr" />
          <p className="text-[15px] leading-tight text-indigo-300/45">
            {t('disclaimer')}
          </p>
        </footer>
      </main>
    </div>
  );
}
