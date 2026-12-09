/** "$1,234.50" -> 1234.5 ; "12.30" -> 12.3 */
export function parseMoney(text: string): number {
  const cleaned = text.replace(/[^0-9.-]/g, '');
  const value = Number(cleaned);
  if (Number.isNaN(value)) throw new Error(`Cannot parse money value from "${text}"`);
  return value;
}

/** Round to cents to avoid floating point noise when comparing sums. */
export function cents(value: number): number {
  return Math.round(value * 100) / 100;
}

export function sum(values: number[]): number {
  return cents(values.reduce((total, v) => total + v, 0));
}

export function isSortedAscending<T>(values: T[], compare: (a: T, b: T) => number): boolean {
  return values.every((value, i) => i === 0 || compare(values[i - 1] as T, value) <= 0);
}

/** Case-insensitive alphabetical comparison used for "Name A -> Z". */
export function compareNames(a: string, b: string): number {
  return a.localeCompare(b, 'en', { sensitivity: 'base' });
}

/** 1234.5 -> "$1,234.50" (the format the cart uses). */
export function formatMoney(value: number): string {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
