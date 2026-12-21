import {
  MarkdownView,
  ItemView,
  moment,
  normalizePath,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  TFolder,
  WorkspaceLeaf,
} from "obsidian";
import {
  appHasDailyNotesPluginLoaded,
  createDailyNote,
  getDailyNoteSettings,
} from "obsidian-daily-notes-interface";
import {
  timeline,
  Viewport,
  initialFolds,
  defaultViewEnabled,
  dailyCandidates,
} from "./feed";

// Obsidian exports the callable Moment factory. With esModuleInterop,
// its namespace declaration loses the call signature.
type DateFactory = (
  input?: string,
  format?: string,
  strict?: boolean,
) => import("moment").Moment;
const VIEW = "continuous-daily-notes";

export default class ContinuousNotes extends Plugin {
  private opening = false;
  useDefault = true;
  private standalone!: HTMLElement;
  private binding?: {
    command: CoreCommand;
    button: HTMLElement;
    restore: () => void;
  };

  async onload() {
    this.useDefault = defaultViewEnabled(await this.loadData());
    const open = () => this.openToday();
    this.registerView(VIEW, (leaf) => new Feed(leaf, open));
    this.standalone = this.addRibbonIcon(
      "calendar-days",
      "Open continuous daily notes",
      open,
    );
    this.addCommand({
      id: "open-today",
      name: "Open at today",
      callback: open,
    });
    this.addSettingTab(new DailyViewSettings(this));
    this.register(() => this.binding?.restore());
    this.syncIntegration();
    // The core plugin can be enabled or reloaded while this plugin is running.
    this.registerInterval(
      window.setInterval(() => this.syncIntegration(), 1500),
    );
  }

  syncIntegration() {
    const app = this.app as typeof this.app & {
      commands?: { commands?: Record<string, CoreCommand> };
      workspace: {
        leftRibbon?: { items?: { id: string; buttonEl?: HTMLElement }[] };
      };
    };
    const command = app.commands?.commands?.["daily-notes"];
    const items = app.workspace.leftRibbon?.items;
    const button = Array.isArray(items)
      ? items.find((item) => item.id?.startsWith("daily-notes:"))?.buttonEl
      : undefined;
    if (
      this.useDefault &&
      this.binding &&
      this.binding.command === command &&
      this.binding.button === button
    )
      return;
    this.binding?.restore();
    this.binding = undefined;
    this.standalone.removeClass("cdn-integrated");
    if (
      !this.useDefault ||
      !button?.addEventListener ||
      typeof command?.callback !== "function"
    )
      return;

    const original = command.callback;
    const redirect = () => this.openToday();
    const intercept = (event: MouseEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      void redirect();
    };
    try {
      command.callback = redirect;
      button.addEventListener("click", intercept, true);
      this.binding = {
        command,
        button,
        restore: () => {
          button.removeEventListener("click", intercept, true);
          if (command.callback === redirect) command.callback = original;
        },
      };
      this.standalone.addClass("cdn-integrated");
    } catch (error) {
      if (command.callback === redirect) command.callback = original;
      console.warn("Daily Notes integration unavailable", error);
    }
  }

  private async openToday() {
    if (this.opening) return;
    this.opening = true;
    try {
      if (!appHasDailyNotesPluginLoaded())
        throw new Error("Enable Daily Notes or Periodic Notes first.");
      const { folder, format = "YYYY-MM-DD" } = getDailyNoteSettings();
      const now = (moment as unknown as DateFactory)();
      const path = normalizePath(
        [folder, now.format(format) + ".md"].filter(Boolean).join("/"),
      );
      const file =
        this.app.vault.getFileByPath(path) ?? (await createDailyNote(now));
      if (!file) throw new Error("Could not open today's note.");
      const ws = this.app.workspace;
      const leaf = ws.getLeavesOfType(VIEW)[0] ?? ws.getLeaf("tab");
      if (leaf.view.getViewType() !== VIEW)
        await leaf.setViewState({ type: VIEW, active: true });
      await ws.revealLeaf(leaf);
      ws.setActiveLeaf(leaf, { focus: true });
      if (leaf.view instanceof Feed) await leaf.view.top(file);
    } catch (err) {
      new Notice(String(err));
    } finally {
      this.opening = false;
    }
  }
}

type CoreCommand = { callback: () => unknown };

class DailyViewSettings extends PluginSettingTab {
  constructor(private notes: ContinuousNotes) {
    super(notes.app, notes);
  }
  getSettingDefinitions() {
    return [
      {
        name: "Use continuous view as default daily notes view",
        desc: "Open the timeline from the Daily Notes command, its shortcut and its ribbon icon. Clicking a file still opens that note normally.",
        render: (setting: Setting) => {
          setting.addToggle((toggle) =>
            toggle.setValue(this.notes.useDefault).onChange(async (value) => {
              this.notes.useDefault = value;
              this.notes.syncIntegration();
              await this.notes.saveData({ useDefault: value });
            }),
          );
        },
      },
    ];
  }

  // Obsidian before 1.13 renders the same controls through display().
  display() {
    this.containerEl.empty();
    for (const definition of this.getSettingDefinitions()) {
      definition.render(
        new Setting(this.containerEl)
          .setName(definition.name)
          .setDesc(definition.desc),
      );
    }
  }
}

class Feed extends ItemView {
  constructor(
    leaf: WorkspaceLeaf,
    private goToday: () => Promise<void>,
  ) {
    super(leaf);
  }
  getViewType() {
    return VIEW;
  }
  getDisplayText() {
    return "Daily notes";
  }
  getIcon() {
    return "calendar-days";
  }
  private list!: HTMLElement;
  private files = new Map<Element, TFile>();
  private viewport = new Viewport<Element, EmbeddedView>(
    (row) =>
      this.mount(
        row.querySelector<HTMLElement>(".cdn-host")!,
        this.files.get(row)!,
      ),
    async (row, view) => {
      if (
        view.file &&
        this.app.vault.getFileByPath(view.file.path) === view.file
      )
        await view.save();
      const host = row.querySelector<HTMLElement>(".cdn-host")!;
      const height = host.getBoundingClientRect().height;
      if (height)
        host.setCssProps({ "--cdn-placeholder-height": height + "px" });
      await view.close();
      host.removeClass("cdn-mounted");
      host.empty();
    },
    report,
  );
  private observer?: IntersectionObserver;
  private generation = 0;
  private visited = new WeakSet<TFile>();

  // Embedded MarkdownViews aren't separate workspace leaves, so the core
  // Backlinks plugin doesn't propagate its in-document preference to them.
  private showBacklinks() {
    const app = this.app as typeof this.app & {
      internalPlugins?: {
        plugins?: {
          backlink?: {
            enabled: boolean;
            instance?: { options?: { backlinkInDocument?: boolean } };
          };
        };
      };
    };
    const plugin = app.internalPlugins?.plugins?.backlink;
    return Boolean(
      plugin?.enabled && plugin.instance?.options?.backlinkInDocument,
    );
  }

  async onOpen() {
    this.contentEl.addClass("cdn-scroll");
    this.registerInterval(
      window.setInterval(() => {
        const enabled = this.showBacklinks();
        this.viewport.forEachMounted((view) => {
          if (view.showBacklinks === enabled || !view.updateShowBacklinks)
            return;
          view.showBacklinks = enabled;
          view.updateShowBacklinks();
        });
      }, 1000),
    );
    this.list = this.contentEl.createDiv("cdn-list");
    this.addAction("calendar-days", "Go to today", this.goToday);
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof TFile) this.removeFile(file);
      }),
    );
    this.app.workspace.onLayoutReady(() => {
      if (this.list.isConnected && !this.generation) void this.top();
    });
  }

  private removeFile(file: TFile) {
    for (const [el, target] of this.files) {
      if (target !== file) continue;
      this.observer?.unobserve(el);
      this.files.delete(el);
      void this.viewport
        .update([[el, false]])
        .then(() => el.remove())
        .catch(report);
    }
  }

  private async clearEditors() {
    this.observer?.disconnect();
    await this.viewport.clear();
    this.files.clear();
    this.list.empty();
  }

  async onClose() {
    this.generation++;
    await this.clearEditors();
  }

  async top(todayFile?: TFile) {
    const generation = ++this.generation;
    await this.clearEditors();
    if (generation !== this.generation) return;
    this.contentEl.scrollTop = 0;
    if (!appHasDailyNotesPluginLoaded()) {
      new Notice("Enable Daily Notes or Periodic Notes first.");
      return;
    }
    const { folder, format = "YYYY-MM-DD" } = getDailyNoteSettings();
    const root =
      folder && folder !== "/"
        ? this.app.vault.getFolderByPath(normalizePath(folder))
        : this.app.vault.getRoot();
    if (!root) {
      this.list.createEl("p", {
        text: "Daily notes folder not found. Check your Daily Notes settings.",
      });
      return;
    }
    const prefix = root.isRoot() ? "" : root.path + "/";
    const today = (moment as unknown as DateFactory)().startOf("day").valueOf();
    const items = [];
    for (const file of dailyCandidates(
      root,
      format,
      (entry) => entry instanceof TFolder,
    )) {
      if (
        !(file instanceof TFile) ||
        file.extension !== "md" ||
        file === todayFile
      )
        continue;
      const relative = file.path.slice(prefix.length, -3);
      const date = (moment as unknown as DateFactory)(relative, format, true);
      if (date.isValid() && date.format(format) === relative)
        items.push({ day: date.startOf("day").valueOf(), file });
    }
    const files = timeline(items, today);
    if (todayFile) files.unshift(todayFile);
    this.observer = new IntersectionObserver(
      (events) => {
        if (generation !== this.generation) return;
        void this.viewport
          .update(
            events
              .filter((e) => this.files.has(e.target))
              .map((e) => [e.target, e.isIntersecting]),
          )
          .catch(report);
      },
      { root: this.contentEl },
    );
    for (const file of files) {
      const row = this.list.createEl("article", {
        cls: "cdn-day",
        attr: { "data-path": file.path },
      });
      const title = row.createEl("a", {
        text: file.basename,
        cls: "inline-title cdn-date",
        href: "#",
      });
      title.setAttr("aria-label", "Open " + file.path + " in a new tab");
      title.onclick = (e) => {
        e.preventDefault();
        void this.app.workspace.getLeaf("tab").openFile(file);
      };
      row.createDiv("cdn-host");
      this.files.set(row, file);
      this.observer.observe(row);
    }
  }

  private async mount(host: HTMLElement, file: TFile) {
    const view = new MarkdownView(this.leaf) as EmbeddedView;
    try {
      await view.open(host);
      await view.setState(
        {
          file: file.path,
          mode: "source",
          source: false,
          backlinks: this.showBacklinks(),
        },
        { history: false },
      );
      // Keep existing Obsidian fold state. Start previously unvisited
      // outlines collapsed when no saved state exists.
      if (!this.visited.has(file)) {
        const headings = this.app.metadataCache.getFileCache(file)?.headings;
        const manager = (
          this.app as typeof this.app & {
            foldManager?: { load(file: TFile): unknown };
          }
        ).foldManager;
        if (headings?.length && manager?.load && !(await manager.load(file))) {
          view.editMode?.applyFoldInfo?.(
            initialFolds(headings, view.editor.lineCount()),
          );
        }
        this.visited.add(file);
      }
      // A standalone editor reserves inline space to scroll past the end.
      // The timeline already provides the scrolling surface.
      const content = view.contentEl.querySelector<HTMLElement>(".cm-content");
      if (content) {
        const trimPadding = () => {
          if (
            content.style.paddingBottom &&
            content.style.paddingBottom !== "0px"
          )
            content.style.removeProperty("padding-bottom");
        };
        const observer = new MutationObserver(trimPadding);
        observer.observe(content, {
          attributes: true,
          attributeFilter: ["style"],
        });
        view.register(() => observer.disconnect());
        trimPadding();
      }
      host.addClass("cdn-mounted");
      return view;
    } catch (err) {
      await view.close?.();
      host.setText(
        "Could not load this editor. Click the date to open the note.",
      );
      throw err;
    }
  }
}

// Obsidian exposes the MarkdownView constructor, but its embedded view
// lifecycle is not yet included in the public TypeScript declarations.
type EmbeddedView = MarkdownView & {
  showBacklinks?: boolean;
  updateShowBacklinks?(): void;
  editMode?: { applyFoldInfo?(info: ReturnType<typeof initialFolds>): void };
  open(parent: HTMLElement): Promise<void>;
  close(): Promise<void>;
};

function report(error: unknown) {
  console.error("Continuous Daily Notes", error);
  new Notice("Daily note editor: " + String(error));
}
