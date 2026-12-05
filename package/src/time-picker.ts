export type TimeBounds = { hour: number; minute: number };

export const TIME_ROW_HEIGHT = 60;
export const TIME_WHEEL_HEIGHT = TIME_ROW_HEIGHT * 5;
export const TIME_WHEEL_PADDING = (TIME_WHEEL_HEIGHT - TIME_ROW_HEIGHT) / 2;

function timeInMinutes(time: TimeBounds): number {
  const { hour, minute } = time;
  if (
    !Number.isInteger(hour) || hour < 0 || hour > 23 ||
    !Number.isInteger(minute) || minute < 0 || minute > 59
  ) {
    return NaN;
  }
  return hour * 60 + minute;
}

export function normalizeMinuteInterval(interval: number): number {
  return Number.isInteger(interval) && interval >= 1 && interval < 60 &&
    60 % interval === 0 ? interval : 1;
}

export function getTimeSlots(
  minuteInterval: number,
  minTime?: TimeBounds,
  maxTime?: TimeBounds
): number[] {
  const interval = normalizeMinuteInterval(minuteInterval);
  const min = minTime ? timeInMinutes(minTime) : 0;
  const max = maxTime ? timeInMinutes(maxTime) : 1439;
  const slots: number[] = [];
  for (let slot = Math.ceil(min / interval) * interval; slot <= max; slot += interval) {
    slots.push(slot);
  }
  return slots;
}

export function getLocalTimeSlots(
  slots: number[],
  date: Date,
  disabledTime?: (date: Date) => boolean
): number[] {
  const candidate = new Date(date);
  return slots.filter((slot) => {
    const hour = Math.floor(slot / 60);
    const minute = slot % 60;
    candidate.setTime(date.getTime());
    candidate.setHours(hour, minute, 0, 0);
    return candidate.getHours() === hour && candidate.getMinutes() === minute &&
      !disabledTime?.(new Date(candidate));
  });
}

export function nearestTimeSlot(slots: readonly number[], target: number): number | null {
  let nearest: number | null = null;
  for (const slot of slots) {
    if (nearest === null || Math.abs(slot - target) < Math.abs(nearest - target)) {
      nearest = slot;
    }
  }
  return nearest;
}

export function getDisplayHour(hour: number): number {
  return hour % 12 || 12;
}

export function get24Hour(displayHour: number, period: number): number {
  return displayHour % 12 + period * 12;
}

export function getTimeWheelOptions(slots: readonly number[], selected: number, is24Hour: boolean) {
  const hour = Math.floor(selected / 60);
  const period = Math.floor(hour / 12);
  const hours = [...new Set(slots.map((slot) => Math.floor(slot / 60)))];
  return {
    hours: is24Hour ? hours : hours
      .filter((candidate) => Math.floor(candidate / 12) === period)
      .sort((a, b) => getDisplayHour(a) - getDisplayHour(b)),
    minutes: slots.filter((slot) => Math.floor(slot / 60) === hour).map((slot) => slot % 60),
    periods: [...new Set(hours.map((candidate) => Math.floor(candidate / 12)))],
  };
}

export function getWheelOffset(index: number): number {
  return index * TIME_ROW_HEIGHT;
}

export function getWheelIndex(offset: number, count: number, rowHeight = TIME_ROW_HEIGHT): number {
  if (count <= 0 || !Number.isFinite(offset)) return -1;
  return Math.max(0, Math.min(count - 1, Math.round(offset / rowHeight)));
}
