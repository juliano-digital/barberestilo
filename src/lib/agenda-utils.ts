export const BUSINESS_TIME_ZONE = 'America/Sao_Paulo';

type AvailabilityRow = { slot: string; start_minute: number };

export function dateInZone(date: Date, timeZone = BUSINESS_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function addDays(date: string, count: number): string {
  const parsed = new Date(`${date}T12:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + count);
  return parsed.toISOString().slice(0, 10);
}

export function minuteFromTime(time: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return Number.NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function mapAvailabilityRows(rows: AvailabilityRow[] = []): Array<{ time: string; startMinute: number }> {
  return rows.map((row) => ({
    time: row.slot,
    startMinute: row.start_minute,
  }));
}
