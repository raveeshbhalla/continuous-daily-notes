import test from "node:test";
import assert from "node:assert/strict";
import { timeline, Viewport, initialFolds } from "../feed.ts";

test("dates descend, skipping gaps and future entries", () => {
  assert.deepEqual(
    timeline(
      [15, 19, 17, 18].map((day) => ({ day, file: String(day) })),
      18,
    ),
    ["18", "17", "15"],
  );
});

test("a fast drag skips stale rows and limits opens to two", async () => {
  const opened = [],
    closed = [];
  const gate = Promise.withResolvers();
  const viewport = new Viewport(
    async (key) => {
      opened.push(key);
      await gate.promise;
      return key;
    },
    async (key) => {
      closed.push(key);
    },
    assert.fail,
  );
  const start = viewport.update([
    [1, true],
    [2, true],
    [3, true],
  ]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(opened, [1, 2]);
  const end = viewport.update([
    [1, false],
    [2, false],
    [3, false],
    [4, true],
  ]);
  gate.resolve();
  await Promise.all([start, end]);
  assert.deepEqual(opened, [1, 2, 4]);
  assert.deepEqual(closed, [1, 2]);
  await viewport.clear();
  assert.deepEqual(closed, [1, 2, 4]);
});

test("a failed save keeps the original editor available for retry", async () => {
  const released = [];
  const editor = { draft: "text" };
  const viewport = new Viewport(
    async () => editor,
    async (_, value) => {
      released.push(value);
      if (released.length === 1) throw Error("save failed");
    },
    assert.fail,
  );
  await viewport.update([[1, true]]);
  await assert.rejects(viewport.clear(), /save failed/);
  await viewport.clear();
  assert.deepEqual(released, [editor, editor]);
});

test("nested headings fold under their parent and plain files stay visible", () => {
  const headings = [2, 3, 2].map((level, index) => ({
    level,
    position: { start: { line: index * 2 } },
  }));
  assert.deepEqual(initialFolds(headings, 6), {
    lines: 6,
    folds: [
      { from: 0, to: 3 },
      { from: 4, to: 5 },
    ],
  });
  assert.deepEqual(initialFolds([], 5).folds, []);
});

test("settings updates reach only editors still mounted", async () => {
  const viewport = new Viewport(
    async (key) => key,
    async () => {},
    assert.fail,
  );
  await viewport.update([
    [1, true],
    [2, true],
  ]);
  await viewport.update([
    [1, false],
    [3, true],
  ]);
  const updated = [];
  viewport.forEachMounted((key) => updated.push(key));
  assert.deepEqual(updated, [2, 3]);
  await viewport.clear();
  viewport.forEachMounted(() => assert.fail("editor retained after closing"));
});
