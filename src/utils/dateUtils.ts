/**
 * Standard Date Utility Helpers for Azhagu POS
 */

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatToDDMMYYYY(dateStr?: string, separator = ' '): string {
  if (!dateStr) return '';
  const iso = formatDisplayToIso(dateStr);
  const parts = iso.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}${separator}${month}${separator}${year}`;
  }
  return dateStr;
}

export function formatIsoToDisplay(isoDateStr: string): string {
  if (!isoDateStr) return '';
  // Check if already in display format (e.g. "14 Aug 2026")
  if (isoDateStr.match(/^[0-9]{1,2}\s+[A-Za-z]{3}\s+[0-9]{4}$/)) {
    return isoDateStr;
  }
  const parts = isoDateStr.split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const date = new Date(year, month, day);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return isoDateStr;
}

export function formatDisplayToIso(displayDateStr: string): string {
  if (!displayDateStr) return getTodayIsoDate();
  // If already YYYY-MM-DD
  if (displayDateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return displayDateStr;
  }
  // Try parsing "14 Aug 2026" or "14-Aug-2026" or other formats
  const cleanStr = displayDateStr.replace(/-/g, ' ');
  const parts = cleanStr.trim().split(/\s+/);
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const monthName = parts[1].toLowerCase();
    const year = parseInt(parts[2], 10);
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const monthIdx = months.findIndex(m => monthName.startsWith(m));
    if (!isNaN(day) && monthIdx >= 0 && !isNaN(year)) {
      const mm = String(monthIdx + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return `${year}-${mm}-${dd}`;
    }
  }

  const parsed = new Date(displayDateStr);
  if (!isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return getTodayIsoDate();
}

/**
 * Checks if a given date string matches today's date
 */
export function isDateToday(dateStr?: string): boolean {
  if (!dateStr) return false;
  const iso = formatDisplayToIso(dateStr);
  const todayIso = getTodayIsoDate();
  return iso === todayIso;
}

/**
 * Checks if a given date string falls in the current month & year
 */
export function isDateCurrentMonth(dateStr?: string): boolean {
  if (!dateStr) return false;
  const iso = formatDisplayToIso(dateStr);
  const todayIso = getTodayIsoDate();
  return iso.substring(0, 7) === todayIso.substring(0, 7);
}

/**
 * Checks if a given date string falls in the current year
 */
export function isDateCurrentYear(dateStr?: string): boolean {
  if (!dateStr) return false;
  const iso = formatDisplayToIso(dateStr);
  const todayIso = getTodayIsoDate();
  return iso.substring(0, 4) === todayIso.substring(0, 4);
}

/**
 * Checks if two date strings represent the same calendar day
 */
export function isSameDay(dateStr1?: string, dateStr2?: string): boolean {
  if (!dateStr1 || !dateStr2) return false;
  return formatDisplayToIso(dateStr1) === formatDisplayToIso(dateStr2);
}

/**
 * Checks if a given date string falls within a start and end ISO date range (inclusive)
 */
export function isDateInRange(dateStr?: string, startIso?: string, endIso?: string): boolean {
  if (!dateStr) return false;
  const iso = formatDisplayToIso(dateStr);
  if (startIso && iso < startIso) return false;
  if (endIso && iso > endIso) return false;
  return true;
}

