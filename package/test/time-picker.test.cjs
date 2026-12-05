const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  get24Hour,
  getDisplayHour,
  getLocalTimeSlots,
  getTimeSlots,
  getTimeWheelOptions,
  getWheelIndex,
  getWheelOffset,
  nearestTimeSlot,
  normalizeMinuteInterval,
  TIME_ROW_HEIGHT,
  TIME_WHEEL_HEIGHT,
  TIME_WHEEL_PADDING,
} = require("../dist/time-picker.js");

test("validates minute interval props at runtime", () => {
  for (const interval of [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30]) {
    assert.equal(normalizeMinuteInterval(interval), interval);
    assert.equal(getTimeSlots(interval).length, 1440 / interval);
  }
  for (const invalid of [0, -5, 7, 2.5, 60, Infinity, NaN, "15", null]) {
    assert.equal(normalizeMinuteInterval(invalid), 1);
  }
});

test("offers boundary hours with only their selectable minutes", () => {
  const slots = getTimeSlots(15, { hour: 9, minute: 7 }, { hour: 10, minute: 15 });
  assert.deepEqual(slots, [555, 570, 585, 600, 615]);
  assert.equal(nearestTimeSlot(slots, 500), 555);
  assert.equal(nearestTimeSlot(slots, 590), 585);
  assert.equal(nearestTimeSlot(slots, 620), 615);
  assert.equal(nearestTimeSlot(slots, 10 * 60 + 45), 615);
  assert.equal(nearestTimeSlot([0, 10], 5), 0);
  assert.deepEqual(getTimeWheelOptions(slots, 555, true), {
    hours: [9, 10], minutes: [15, 30, 45], periods: [0],
  });
  assert.deepEqual(getTimeWheelOptions(slots, 615, true).minutes, [0, 15]);
});

test("handles inclusive one-sided bounds and the last slot of the day", () => {
  assert.deepEqual(getTimeSlots(15, undefined, { hour: 0, minute: 15 }), [0, 15]);
  assert.deepEqual(getTimeSlots(15, { hour: 23, minute: 45 }), [1425]);
});

test("12-hour display round trips midnight, noon and every other hour", () => {
  for (let hour = 0; hour < 24; hour++) {
    assert.equal(get24Hour(getDisplayHour(hour), Math.floor(hour / 12)), hour);
  }
  assert.equal(getDisplayHour(0), 12);
  assert.equal(getDisplayHour(12), 12);
  assert.deepEqual(getTimeWheelOptions(getTimeSlots(30), 0, false).hours,
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]);
  const slots = getTimeSlots(30, { hour: 11, minute: 30 }, { hour: 12, minute: 30 });
  assert.deepEqual(getTimeWheelOptions(slots, 720, false), {
    hours: [12], minutes: [0, 30], periods: [0, 1],
  });
  assert.deepEqual(getTimeWheelOptions([720], 720, false).periods, [1]);
});

test("returns no slot for inverted, malformed and between-grid bounds", () => {
  for (const [min, max] of [
    [{ hour: 18, minute: 0 }, { hour: 9, minute: 0 }],
    [{ hour: 9, minute: 1 }, { hour: 9, minute: 14 }],
    [{ hour: 24, minute: 0 }, undefined],
    [undefined, { hour: 9, minute: 60 }],
  ]) {
    const slots = getTimeSlots(15, min, max);
    assert.deepEqual(slots, []);
    assert.equal(nearestTimeSlot(slots, 0), null);
  }
});

test("centers first and last fixed-height rows and maps offsets deterministically", () => {
  for (const count of [1, 2, 12, 24, 60]) {
    assert.equal(TIME_WHEEL_PADDING + TIME_ROW_HEIGHT / 2, TIME_WHEEL_HEIGHT / 2);
    assert.equal(2 * TIME_WHEEL_PADDING + count * TIME_ROW_HEIGHT - TIME_WHEEL_HEIGHT,
      getWheelOffset(count - 1));
    for (let index = 0; index < count; index++) {
      assert.equal(getWheelIndex(getWheelOffset(index), count), index);
    }
    assert.equal(getWheelIndex(-90, count), 0);
    assert.equal(getWheelIndex(10000, count), count - 1);
  }
  assert.equal(getWheelIndex(29.99, 2), 0);
  assert.equal(getWheelIndex(30, 2), 1);
  assert.equal(getWheelIndex(0, 0), -1);
  assert.equal(getWheelIndex(NaN, 2), -1);
});

test("excludes nonexistent local times during a daylight saving transition", () => {
  const oldTimezone = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    const slots = [90, 120, 150, 180];
    const candidates = [];
    const available = getLocalTimeSlots(slots, new Date(2025, 2, 9), (candidate) => {
      candidates.push(candidate);
      return candidate.getHours() === 1;
    });
    assert.deepEqual(available, [180]);
    assert.deepEqual(candidates, [new Date(2025, 2, 9, 1, 30), new Date(2025, 2, 9, 3)]);
    assert.deepEqual(getLocalTimeSlots(slots, new Date(2025, 2, 10)), slots);
  } finally {
    if (oldTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = oldTimezone;
  }
});
