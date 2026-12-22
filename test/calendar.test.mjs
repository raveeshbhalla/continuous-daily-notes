import test from "node:test";
import assert from "node:assert/strict";
import { dailySource, plainDayClick } from "../feed.ts";

const plus = {
  enabled: true,
  folder: "Journal",
  format: "YYYY/MM/YYYY-MM-DD",
  template: "Notes/Day",
};
const core = { folder: "Core", format: "DD-MM-YYYY" };

test("Calendar Plus alone uses its primary nested date format", () => {
  assert.deepEqual(dailySource(undefined, plus, false), {
    folder: plus.folder,
    format: plus.format,
    calendar: true,
  });
  assert.equal(
    dailySource(undefined, { daily: plus, secondDaily: plus }, false),
    undefined,
  );
});
test("existing settings keep precedence until Calendar Plus is selected", () => {
  assert.deepEqual(dailySource(core, plus, false), {
    ...core,
    calendar: false,
  });
  assert.equal(dailySource(core, plus, true).folder, plus.folder);
});
test("unavailable or disabled Calendar Plus never creates a note in a fallback folder when selected", () => {
  for (const value of [
    undefined,
    null,
    { ...plus, enabled: false },
    { ...plus, format: 42 },
  ]) {
    assert.equal(dailySource(core, value, true), undefined);
    assert.equal(dailySource(undefined, value, false), undefined);
  }
});
test("Calendar Plus modifier clicks, secondary notes and handled clicks stay native", () => {
  const plain = { button: 0 };
  assert.ok(plainDayClick(plain));
  for (const key of [
    "metaKey",
    "ctrlKey",
    "altKey",
    "shiftKey",
    "defaultPrevented",
  ])
    assert.equal(plainDayClick({ ...plain, [key]: true }), false);
  assert.equal(plainDayClick({ button: 1 }), false);
});
