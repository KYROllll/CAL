export function fmt(value: number, digits = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function signed(value: number, digits = 0): string {
  const prefix = value < 0 ? '−' : '+';
  return `${prefix}${fmt(Math.abs(value), digits)}`;
}

/** A 1-decimal, pixel-friendly month count. */
export function months(days: number): string {
  return fmt(days / 30.44, 1);
}
