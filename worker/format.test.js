import test from "node:test";
import assert from "node:assert/strict";
import { count, dateOf, initials, numberOrNull, textOf, times } from "../src/lib/format.ts";

test("count formats real numbers and hides missing or broken ones", () => {
  assert.equal(count(0), "0");
  assert.equal(count(1234567), "1,234,567");
  assert.equal(count(-42), "-42");
  assert.equal(count(1e21), (1e21).toLocaleString("en"));
  assert.equal(count(NaN), "—");
  assert.equal(count(Infinity), "—");
  assert.equal(count(null), "—");
  assert.equal(count(undefined), "—");
});

test("numberOrNull turns numeric strings into numbers and refuses everything else", () => {
  assert.equal(numberOrNull(0), 0);
  assert.equal(numberOrNull(-3.5), -3.5);
  assert.equal(numberOrNull("12"), 12);
  assert.equal(numberOrNull("  -4.5 "), -4.5);
  assert.equal(numberOrNull(""), null);
  assert.equal(numberOrNull("   "), null);
  assert.equal(numberOrNull("abc"), null);
  assert.equal(numberOrNull("12px"), null);
  assert.equal(numberOrNull(NaN), null);
  assert.equal(numberOrNull(Infinity), null);
  assert.equal(numberOrNull(true), null);
  assert.equal(numberOrNull(null), null);
  assert.equal(numberOrNull(undefined), null);
  assert.equal(numberOrNull({}), null);
});

test("dateOf reads timestamps, plain dates and SQL timestamps, and never gives an invalid date", () => {
  assert.equal(dateOf(null), null);
  assert.equal(dateOf(undefined), null);
  assert.equal(dateOf(""), null);
  assert.equal(dateOf("   "), null);
  assert.equal(dateOf("not a date"), null);
  assert.equal(dateOf(NaN), null);
  assert.equal(dateOf(Infinity), null);
  assert.equal(dateOf(1e20), null);
  assert.equal(dateOf(0).toISOString(), "1970-01-01T00:00:00.000Z");
  assert.equal(dateOf("2026-12-29").toISOString(), "2026-12-29T00:00:00.000Z");
  assert.equal(dateOf("2026-12-29 10:00:00").toISOString(), "2026-12-29T10:00:00.000Z");
  assert.equal(dateOf("2026-12-29T10:00:00+02:00").toISOString(), "2026-12-29T08:00:00.000Z");
  assert.equal(dateOf("2026-12-29T10:00:00Z").toISOString(), "2026-12-29T10:00:00.000Z");
});

test("textOf never shows raw missing values", () => {
  assert.equal(textOf("Hello"), "Hello");
  assert.equal(textOf("  Hello  "), "  Hello  ");
  assert.equal(textOf("", "nobody"), "nobody");
  assert.equal(textOf("   ", "nobody"), "nobody");
  assert.equal(textOf(0), "0");
  assert.equal(textOf(-12.5), "-12.5");
  assert.equal(textOf(NaN), "");
  assert.equal(textOf(Infinity, "nobody"), "nobody");
  assert.equal(textOf(undefined, "nobody"), "nobody");
  assert.equal(textOf(null, "nobody"), "nobody");
  assert.equal(textOf(false, "nobody"), "nobody");
  assert.equal(textOf({}, "nobody"), "nobody");
});

test("initials stay short for long, odd and missing names", () => {
  assert.equal(initials("Ada Lovelace"), "AL");
  assert.equal(initials("ada lovelace byron"), "AB");
  assert.equal(initials("d3v"), "D3");
  assert.equal(initials("d3v_c"), "DC");
  assert.equal(initials("李 小龍"), "李小");
  assert.equal(initials("x".repeat(500)), "XX");
  assert.equal(initials("   "), "");
  assert.equal(initials(null), "");
  assert.equal(initials(42), "42");
});

test("times pluralises with the same number format", () => {
  assert.equal(times(1, "file"), "1 file");
  assert.equal(times(0, "file"), "0 files");
  assert.equal(times(2, "file"), "2 files");
  assert.equal(times(1234, "person", "people"), "1,234 people");
  assert.equal(times(-1, "file"), "-1 file");
  assert.equal(times(null, "file"), "0 files");
  assert.equal(times(NaN, "file"), "0 files");
});
