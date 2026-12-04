type DateBounds = { min?: Date; max?: Date };

export function stripTime(date: Date): Date {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

export function validCalendarDay(date?: Date | null): Date | undefined {
  if (!date || !Number.isFinite(date.getTime())) return undefined;
  const day = stripTime(date);
  return Number.isFinite(day.getTime()) ? day : undefined;
}

export function calendarDate(year: number, month: number, day: number): Date {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, day);
  return date;
}

// Latest birth date that has reached this age. A leap birthday advances
// on March 1 in non-leap years, so February 28 never includes February 29.
function ageCutoff(today: Date, age?: number): Date | undefined {
  if (age == null || !Number.isSafeInteger(age) || age < 0) return undefined;
  const year = today.getFullYear() - age;
  const month = today.getMonth();
  const day = today.getDate();
  const cutoff = calendarDate(year, month, day);
  if (cutoff.getMonth() !== month) return validCalendarDay(calendarDate(year, month, 28));
  return validCalendarDay(cutoff);
}

export function resolveDateBounds(
  today: Date,
  minDate?: Date,
  maxDate?: Date,
  minAge?: number,
  maxAge?: number
): DateBounds {
  const dateMin = validCalendarDay(minDate);
  const dateMax = validCalendarDay(maxDate);
  const ageMax = ageCutoff(today, minAge);
  // Exclude everyone who has already reached maxAge + 1.
  const ageMin = maxAge != null && maxAge >= 0 && Number.isSafeInteger(maxAge)
    ? ageCutoff(today, maxAge + 1)
    : undefined;
  if (ageMin) ageMin.setDate(ageMin.getDate() + 1);

  return {
    min: dateMin && ageMin ? (dateMin > ageMin ? dateMin : ageMin) : dateMin ?? ageMin,
    max: dateMax && ageMax ? (dateMax < ageMax ? dateMax : ageMax) : dateMax ?? ageMax,
  };
}

export function intersectsDateBounds(first: Date, last: Date, { min, max }: DateBounds): boolean {
  const start = validCalendarDay(first);
  const end = first === last ? start : validCalendarDay(last);
  return !!start && !!end && start <= end &&
    !(min && max && min > max) &&
    (!min || end >= min) && (!max || start <= max);
}

export function allowsDate(date: Date, bounds: DateBounds): boolean {
  return intersectsDateBounds(date, date, bounds);
}

export function initialCalendarDay(
  today: Date,
  { min, max }: DateBounds,
  value?: Date | null,
  defaultValue?: Date
): Date {
  const day = validCalendarDay(value) ?? validCalendarDay(defaultValue) ?? max ?? today;
  if (min && max && min > max) return day;
  if (min && day < min) return min;
  if (max && day > max) return max;
  return day;
}
