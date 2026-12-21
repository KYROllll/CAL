import type { ReactNode } from 'react';

/* ------------------------------------------------------------------ */
/* Pixel UI primitives                                                 */
/* ------------------------------------------------------------------ */

export function Panel({
  title,
  sub,
  right,
  tone = 'default',
  className = '',
  children,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  tone?: 'default' | 'dark' | 'gold';
  className?: string;
  children: ReactNode;
}) {
  const toneClass =
    tone === 'dark'
      ? 'pixel-panel-dark'
      : tone === 'gold'
        ? 'pixel-panel-gold'
        : '';
  return (
    <section className={`pixel-panel ${toneClass} ${className}`}>
      {(title || right) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#262d52] px-3 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-block h-3 w-3 shrink-0 bg-gold shadow-[2px_2px_0_0_#03040a]" />
            <div className="min-w-0">
              <h2 className="font-pixel text-[10px] leading-[1.7] text-gold sm:text-[11px] rtl:text-[12px]">
                {title}
              </h2>
              {sub && (
                <p className="mt-1 font-pixel text-[7px] leading-[1.7] text-indigo-300/55 sm:text-[8px] rtl:text-[9px]">
                  {sub}
                </p>
              )}
            </div>
          </div>
          {right}
        </header>
      )}
      <div className="p-3 sm:p-5">{children}</div>
    </section>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block font-pixel text-[8px] leading-[1.7] text-indigo-300/70 sm:text-[9px]"
      >
        {label}
      </label>
      {children}
      {hint && (
        <p className="mt-1.5 text-[15px] leading-tight text-indigo-300/55">
          {hint}
        </p>
      )}
    </div>
  );
}

export function NumberField({
  id,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  ariaLabel,
  disabled,
}: {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <div className="pixel-inset flex items-stretch">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        aria-label={ariaLabel}
        className="w-full min-w-0 bg-transparent px-3 py-2.5 font-pixel text-[12px] text-amber-200 outline-none disabled:opacity-50"
        value={Number.isFinite(value) ? value : ''}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(event) => {
          const next = Number(event.target.value);
          onChange(Number.isFinite(next) ? next : 0);
        }}
      />
      {suffix && (
        <span className="flex shrink-0 items-center border-s-2 border-[#2a3159] px-2 font-pixel text-[8px] text-indigo-300/60">
          {suffix}
        </span>
      )}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  columns,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  columns?: number;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid gap-2"
      style={{
        gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          data-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className="pixel-btn min-w-0 px-2 py-2.5 font-pixel text-[9px] leading-[1.6] sm:text-[10px]"
        >
          <span className="min-w-0 break-words">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

export function PixelCheckbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="pixel-check text-[17px]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="pixel-check-box" aria-hidden="true">
        ✓
      </span>
      <span className="pt-0.5">{children}</span>
    </label>
  );
}

export function Slider({
  value,
  min,
  max,
  step,
  onChange,
  ariaLabel,
  accent = 'gold',
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  accent?: 'gold' | 'cyan';
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="relative" dir="ltr">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[6px] h-3"
        style={{
          background: `linear-gradient(90deg, ${
            accent === 'cyan' ? '#22d3ee' : '#facc15'
          } ${pct}%, transparent ${pct}%)`,
        }}
      />
      <input
        type="range"
        className="pixel-range relative"
        aria-label={ariaLabel}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export function StatCard({
  label,
  value,
  unit,
  note,
  tone = 'default',
  icon,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  note?: ReactNode;
  tone?: 'default' | 'gold' | 'danger' | 'emerald';
  icon?: ReactNode;
}) {
  const toneRing =
    tone === 'gold'
      ? 'border-[#5c4b12]'
      : tone === 'danger'
        ? 'border-[#5c1f2c]'
        : tone === 'emerald'
          ? 'border-[#1d4c3d]'
          : 'border-[#333c6b]';
  const toneValue =
    tone === 'gold'
      ? 'text-gold'
      : tone === 'danger'
        ? 'text-rose-400'
        : tone === 'emerald'
          ? 'text-emerald-300'
          : 'text-indigo-100';
  return (
    <article
      className={`pixel-panel ${toneRing} flex min-w-0 flex-col gap-2 p-3 sm:p-4`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="break-words font-pixel text-[8px] leading-[1.8] text-indigo-300/70 sm:text-[9px] rtl:text-[10px]">
          {label}
        </h3>
        {icon && (
          <span className="font-pixel text-[10px] text-indigo-300/40">
            {icon}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span
          className={`whitespace-nowrap font-pixel text-[17px] leading-[1.4] sm:text-[20px] ${toneValue}`}
        >
          {value}
        </span>
        {unit && (
          <span className="whitespace-nowrap font-pixel text-[8px] text-indigo-300/60">
            {unit}
          </span>
        )}
      </div>
      {note && (
        <p className="mt-auto text-[15px] leading-tight text-indigo-300/60">
          {note}
        </p>
      )}
    </article>
  );
}

export function Warnings({
  items,
}: {
  items: { key: string; text: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.key}
          role="status"
          className="flex items-start gap-3 border-[3px] border-[#5c1f2c] bg-[#1c0d14] px-3 py-2 shadow-[3px_3px_0_0_#03040a]"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 font-pixel text-[10px] text-rose-400"
          >
            !
          </span>
          <p className="text-[16px] leading-tight text-rose-200/90">
            {item.text}
          </p>
        </div>
      ))}
    </div>
  );
}
