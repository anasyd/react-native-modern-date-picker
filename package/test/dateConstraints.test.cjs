const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  allowsDate,
  calendarDate,
  initialCalendarDay,
  intersectsDateBounds,
  resolveDateBounds,
  validCalendarDay,
} = require("../dist/dateConstraints.js");

const today = calendarDate(2026, 11, 4);

test("invalid dates do not poison bounds or the initial selection", () => {
  const invalid = new Date(NaN);
  const max = calendarDate(2026, 5, 12);
  const bounds = resolveDateBounds(today, invalid, max);
  assert.deepEqual(bounds, { min: undefined, max });
  assert.equal(validCalendarDay(invalid), undefined);
  assert.equal(allowsDate(invalid, bounds), false);
  assert.deepEqual(initialCalendarDay(today, bounds, invalid, invalid), max);
  assert.deepEqual(
    initialCalendarDay(today, bounds, invalid, calendarDate(2026, 4, 10)),
    calendarDate(2026, 4, 10)
  );
  assert.deepEqual(initialCalendarDay(today, resolveDateBounds(today, invalid, invalid)), today);
});

test("inverted bounds and disjoint date and age bounds allow no days", () => {
  const june = calendarDate(2026, 5, 1);
  const july = calendarDate(2026, 6, 1);
  for (const bounds of [
    resolveDateBounds(today, july, june),
    resolveDateBounds(today, undefined, undefined, 65, 18),
    resolveDateBounds(today, june, july, 18, 65),
  ]) {
    assert.equal(allowsDate(june, bounds), false);
    assert.equal(intersectsDateBounds(calendarDate(1900, 0, 1), today, bounds), false);
    assert.deepEqual(initialCalendarDay(today, bounds, june), june);
  }
});

test("calendar days include both endpoints regardless of time of day", () => {
  const min = new Date(2026, 5, 12, 22, 30);
  const max = new Date(2026, 5, 12, 1, 15);
  const bounds = resolveDateBounds(today, min, max);
  assert.equal(allowsDate(new Date(2026, 5, 12, 23, 59), bounds), true);
  assert.equal(allowsDate(new Date(2026, 5, 12, 0, 0), bounds), true);
  assert.equal(allowsDate(calendarDate(2026, 5, 11), bounds), false);
  assert.equal(allowsDate(calendarDate(2026, 5, 13), bounds), false);
  assert.deepEqual(initialCalendarDay(today, bounds, today), calendarDate(2026, 5, 12));
  assert.equal(min.getHours(), 22);
});

test("month and year selection works when allowed days lie inside the period", () => {
  const bounds = resolveDateBounds(today, calendarDate(2026, 5, 12), calendarDate(2026, 5, 14));
  assert.equal(intersectsDateBounds(calendarDate(2026, 0, 1), calendarDate(2026, 11, 31), bounds), true);
  assert.equal(intersectsDateBounds(calendarDate(2026, 5, 1), calendarDate(2026, 5, 30), bounds), true);
  assert.equal(intersectsDateBounds(calendarDate(2026, 6, 1), calendarDate(2026, 6, 31), bounds), false);
});

test("age bounds use completed years, including the entire maximum age", () => {
  const bounds = resolveDateBounds(today, undefined, undefined, 18, 18);
  assert.deepEqual(bounds, { min: calendarDate(2007, 11, 5), max: calendarDate(2008, 11, 4) });
  assert.equal(allowsDate(calendarDate(2007, 11, 4), bounds), false);
  assert.equal(allowsDate(calendarDate(2007, 11, 5), bounds), true);
  assert.equal(allowsDate(calendarDate(2008, 11, 4), bounds), true);
  assert.equal(allowsDate(calendarDate(2008, 11, 5), bounds), false);
  assert.deepEqual(resolveDateBounds(today, undefined, undefined, 1.5, -1), {
    min: undefined, max: undefined,
  });
});

test("overlapping date and age constraints use the tighter bound on each side", () => {
  const bounds = resolveDateBounds(today, calendarDate(2008, 3, 1), calendarDate(2009, 0, 1), 18, 18);
  assert.deepEqual(bounds, { min: calendarDate(2008, 3, 1), max: calendarDate(2008, 11, 4) });
});

test("February 29 birthdays advance on March 1 in non-leap years", () => {
  const birthday = calendarDate(2004, 1, 29);
  const feb28 = calendarDate(2022, 1, 28);
  const mar1 = calendarDate(2022, 2, 1);
  assert.equal(allowsDate(birthday, resolveDateBounds(feb28, undefined, undefined, 18)), false);
  assert.equal(allowsDate(birthday, resolveDateBounds(mar1, undefined, undefined, 18)), true);
  assert.equal(allowsDate(birthday, resolveDateBounds(feb28, undefined, undefined, undefined, 17)), true);
  assert.equal(allowsDate(birthday, resolveDateBounds(mar1, undefined, undefined, undefined, 17)), false);
});

test("on February 29 the cutoff in a non-leap birth year is February 28", () => {
  const leapDay = calendarDate(2024, 1, 29);
  const bounds = resolveDateBounds(leapDay, undefined, undefined, 18, 18);
  assert.deepEqual(bounds.max, calendarDate(2006, 1, 28));
  assert.deepEqual(bounds.min, calendarDate(2005, 2, 1));
});
