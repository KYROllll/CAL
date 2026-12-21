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

/**
 * Wrap text in a left-to-right isolate (LRI ... PDI). Signed numbers such as
 * "−506" or "+460" keep the sign on the correct side inside RTL sentences.
 */
export function ltr(text: string): string {
  return `\u2066${text}\u2069`;
}
