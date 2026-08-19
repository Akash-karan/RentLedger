/**
 * Shared Date Utilities for RentLedger
 * Standardized format: Day with ordinal suffix + full month name (e.g., "5th August", "15th August")
 */

export const getOrdinalSuffix = (day: number): string => {
  if (day > 3 && day < 21) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
};

/**
 * Formats a day number into ordinal string (e.g. 5 => "5th", 21 => "21st")
 */
export const formatOrdinalDay = (day: number): string => {
  return `${day}${getOrdinalSuffix(day)}`;
};

/**
 * Formats a date string (YYYY-MM-DD or ISO) or Date object into a readable date string.
 * Example: "2026-08-05" => "5th August"
 * Example: "2026-08-15" => "15th August"
 */
export const formatReadableDate = (dateInput?: string | Date | number | null): string => {
  if (!dateInput && dateInput !== 0) return '';
  let dateObj: Date;

  if (typeof dateInput === 'number') {
    const now = new Date();
    dateObj = new Date(now.getFullYear(), now.getMonth(), dateInput);
  } else if (typeof dateInput === 'string') {
    const parts = dateInput.split('-');
    if (parts.length === 3) {
      dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    } else {
      dateObj = new Date(dateInput);
    }
  } else {
    dateObj = dateInput;
  }

  if (isNaN(dateObj.getTime())) return String(dateInput);

  const day = dateObj.getDate();
  const monthFull = dateObj.toLocaleString('default', { month: 'long' });
  return `${formatOrdinalDay(day)} ${monthFull}`;
};

/**
 * Formats a property's due day of the month into a clean, human-readable string.
 * Example: dueDay = 5 => "Due Date: 5th August"
 */
export const formatDueDate = (dueDay: number, referenceDate: Date = new Date()): string => {
  const monthFull = referenceDate.toLocaleString('default', { month: 'long' });
  return `Due Date: ${formatOrdinalDay(dueDay)} ${monthFull}`;
};
