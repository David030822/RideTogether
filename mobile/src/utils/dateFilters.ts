import type { Ride } from '@/src/types/ride';

export type DateFilterKey = 'today' | 'tomorrow' | 'week' | 'custom';
export type DateFilterValue = DateFilterKey | null;

export const DATE_FILTER_OPTIONS: { key: DateFilterKey; label: string }[] = [
  { key: 'today', label: 'TODAY' },
  { key: 'tomorrow', label: 'TOMORROW' },
  { key: 'week', label: 'LATER THIS WEEK' },
  { key: 'custom', label: 'CUSTOM' },
];

export function parseDateFilter(value?: string): DateFilterValue {
  return value === 'today' || value === 'tomorrow' || value === 'week' || value === 'custom' ? value : null;
}

export function parseCustomDate(value?: string): string | undefined {
  if (!value) return undefined;
  const date = parseLocalDate(value);
  if (!date) return undefined;
  if (startOfDay(date) < startOfDay(addDays(new Date(), 1))) return undefined;
  return toLocalDateString(date);
}

export function defaultCustomDate(): string {
  return toLocalDateString(addDays(new Date(), 2));
}

export function dateFilterRange(filter: DateFilterValue, customDate?: string, now = new Date()) {
  switch (filter) {
    case 'tomorrow': {
      const day = addDays(now, 1);
      return { startDate: toLocalDateString(day), endDate: toLocalDateString(day) };
    }
    case 'week':
      return {
        startDate: toLocalDateString(addDays(now, 2)),
        endDate: toLocalDateString(addDays(now, 7)),
      };
    case 'custom': {
      const day = parseLocalDate(customDate) ?? parseLocalDate(defaultCustomDate())!;
      return { startDate: toLocalDateString(day), endDate: toLocalDateString(day) };
    }
    case 'today':
      return { startDate: toLocalDateString(now), endDate: toLocalDateString(now) };
    case null:
    default:
      return { startDate: toLocalDateString(now), endDate: toLocalDateString(addDays(now, 7)) };
  }
}

export function rideMatchesDateFilter(ride: Ride, filter: DateFilterValue, customDate?: string, now = new Date()): boolean {
  const rideDate = new Date(ride.date);
  const { startDate, endDate } = dateFilterRange(filter, customDate, now);
  const start = startOfDay(parseLocalDate(startDate)!);
  const end = endOfDay(parseLocalDate(endDate)!);
  return rideDate >= start && rideDate <= end;
}

export function dateFilterHeroLabel(filter: DateFilterValue, customDate?: string): string {
  switch (filter) {
    case 'tomorrow':
      return 'tomorrow';
    case 'week':
      return 'later this week';
    case 'custom': {
      const date = parseLocalDate(customDate);
      return date ? `on ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'on a date';
    }
    case 'today':
      return 'today';
    case null:
    default:
      return 'this week';
  }
}

export function parseLocalDate(value?: string): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function endOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}
