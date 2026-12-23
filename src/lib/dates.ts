const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "2025-07" -> "JUL 2025"; a missing end date is the current role. */
export function formatMonth(ym: string | null): string {
  if (!ym) return 'PRESENT';
  return `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
}

/** Fractional year for a "YYYY-MM" month; null means the given date (today). */
export function toYear(ym: string | null, today: Date): number {
  if (!ym) return today.getFullYear() + today.getMonth() / 12;
  return Number(ym.slice(0, 4)) + (Number(ym.slice(5, 7)) - 1) / 12;
}

/** Whole years between a "YYYY-MM" month and today. */
export function yearsSince(ym: string, today: Date): number {
  return Math.floor(toYear(null, today) - toYear(ym, today));
}
