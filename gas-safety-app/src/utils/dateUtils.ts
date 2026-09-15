/**
 * Date utilities for UK Gas Safety Certificates (CP12 / REGP45)
 */

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calculates the "Next Gas Safety Check Due Before" date.
 * Per UK Gas Safety Regulations (and matching the physical Regin CP12 pad, e.g. Issued 5/8/26 -> Due Before 4/8/27),
 * the due before date is standardly 1 year minus 1 day (12 months validity).
 */
export function calculateNextSafetyCheckDue(certDateStr: string, mode: 'minusOneDay' | 'exactYear' = 'minusOneDay'): string {
  if (!certDateStr) return '';
  const parts = certDateStr.split('-');
  if (parts.length !== 3) return '';

  const year = parseInt(parts[0], 10);
  const monthIndex = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(monthIndex) || isNaN(day)) return '';

  const date = new Date(year, monthIndex, day);
  // Add 1 year
  date.setFullYear(date.getFullYear() + 1);

  if (mode === 'minusOneDay') {
    date.setDate(date.getDate() - 1);
  }

  const resYear = date.getFullYear();
  const resMonth = String(date.getMonth() + 1).padStart(2, '0');
  const resDay = String(date.getDate()).padStart(2, '0');
  return `${resYear}-${resMonth}-${resDay}`;
}

/**
 * Formats a YYYY-MM-DD string into UK slash format with spacing matching official gas pads
 * e.g. "2026-08-05" -> "5 / 8 / 26" or "05/08/2026"
 */
export function formatUKPadDate(dateStr?: string, format: 'short' | 'full' = 'short'): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;

  const y = parts[0];
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);

  if (format === 'short') {
    const shortYear = y.length === 4 ? y.slice(2) : y;
    return `${d} / ${m} / ${shortYear}`;
  }

  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}
