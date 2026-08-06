/**
 * Formats a property's due day of the month into a clean, human-readable string.
 * Example: dueDay = 5 => "Due Date: 05 Aug"
 */
export const formatDueDate = (dueDay: number, referenceDate: Date = new Date()): string => {
  const monthShort = referenceDate.toLocaleString('default', { month: 'short' });
  const dayStr = String(dueDay).padStart(2, '0');
  return `Due Date: ${dayStr} ${monthShort}`;
};
