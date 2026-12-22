export function timeline<T>(items: { day: number; file: T }[], today: number) {
  return items
    .filter((item) => item.day <= today)
    .sort((a, b) => b.day - a.day)
    .map((item) => item.file);
}

// Each pass consults the latest viewport. Never queue a file read for
// every row crossed during a scrollbar drag.
export class Viewport<K, V> {
  private visible = new Set<K>();
  private mounted = new Map<K, V>();
  private work: Promise<void> = Promise.resolve();

  private mount: (key: K) => Promise<V>;
  private release: (key: K, value: V) => Promise<void>;
  private onError: (err: unknown) => void;

  constructor(
    mount: Viewport<K, V>["mount"],
    release: Viewport<K, V>["release"],
    onError: Viewport<K, V>["onError"],
  ) {
    this.mount = mount;
    this.release = release;
    this.onError = onError;
  }

  update(changes: Iterable<[K, boolean]>) {
    for (const [key, show] of changes) {
      if (show) this.visible.add(key);
      else this.visible.delete(key);
    }
    return this.schedule();
  }

  forEachMounted(callback: (value: V) => void) {
    this.mounted.forEach(callback);
  }

  clear() {
    this.visible.clear();
    return this.schedule();
  }

  private schedule() {
    this.work = this.work.catch(() => {}).then(() => this.sync());
    return this.work;
  }

  private async sync() {
    for (;;) {
      for (const [key, value] of this.mounted) {
        if (this.visible.has(key)) continue;
        // On save failure retain the editor for retry instead of discarding it.
        await this.release(key, value);
        this.mounted.delete(key);
      }
      const batch = [...this.visible]
        .filter((key) => !this.mounted.has(key))
        .slice(0, 2);
      if (!batch.length) return;
      await Promise.all(
        batch.map(async (key) => {
          try {
            this.mounted.set(key, await this.mount(key));
          } catch (err) {
            this.visible.delete(key);
            this.onError(err);
          }
        }),
      );
    }
  }
}

type Heading = { level: number; position: { start: { line: number } } };

// Obsidian folds include the heading line and stop before the next peer.
export function initialFolds(headings: Heading[], lines: number) {
  const folds: { from: number; to: number }[] = [];
  let start: Heading | undefined;
  function finish(end: number) {
    if (start && end > start.position.start.line)
      folds.push({ from: start.position.start.line, to: end });
  }
  for (const heading of headings) {
    if (start && heading.level > start.level) continue;
    finish(heading.position.start.line - 1);
    start = heading;
  }
  finish(lines - 1);
  return { folds, lines };
}

export function defaultViewEnabled(data: unknown): boolean {
  return typeof data === "object" &&
    data !== null &&
    "useDefault" in data &&
    typeof data.useDefault === "boolean"
    ? data.useDefault
    : true;
}

// A date format such as YYYY/MM/DD needs exactly two subfolder levels.
// Don't descend into the rest of the vault for a flat filename format.
export function* dailyCandidates<T>(
  root: { children: T[] },
  format: string,
  isFolder: (entry: T) => entry is T & { children: T[] },
): Generator<T> {
  function* walk(folder: { children: T[] }, depth: number): Generator<T> {
    for (const entry of folder.children) {
      if (depth === 0) yield entry;
      else if (isFolder(entry)) yield* walk(entry, depth - 1);
    }
  }
  yield* walk(root, format.split("/").length - 1);
}

export type DailySource = { folder: string; format: string; calendar: boolean };

export function dailySource(
  standard: { folder?: string; format?: string } | undefined,
  daily: unknown,
  preferCalendar: boolean,
): DailySource | undefined {
  if (
    (!standard || preferCalendar) &&
    typeof daily === "object" &&
    daily !== null &&
    "enabled" in daily &&
    daily.enabled === true &&
    "folder" in daily &&
    typeof daily.folder === "string" &&
    "format" in daily &&
    typeof daily.format === "string"
  ) {
    return {
      folder: daily.folder,
      format: daily.format || "YYYY-MM-DD",
      calendar: true,
    };
  }
  if (preferCalendar || !standard) return;
  return {
    folder: standard.folder || "",
    format: standard.format || "YYYY-MM-DD",
    calendar: false,
  };
}

export function plainDayClick(
  event: Pick<
    MouseEvent,
    | "button"
    | "altKey"
    | "shiftKey"
    | "metaKey"
    | "ctrlKey"
    | "defaultPrevented"
  >,
) {
  return (
    event.button === 0 &&
    !event.altKey &&
    !event.shiftKey &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.defaultPrevented
  );
}
