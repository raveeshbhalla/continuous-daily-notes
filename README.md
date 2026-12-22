# Continuous Daily Notes

> **Experimental Calendar Plus branch**
> This integration has passed automated tests but still needs testing in Obsidian. The Community Plugins listing and release ZIP install the stable version without these changes.
>
> To try it, clone this branch or include it when forking. With Node 24, run `npm ci`, `npm test`, then `npm run build`. Copy `main.js`, `manifest.json` and `styles.css` into `.obsidian/plugins/continuous-daily-notes/` in a test vault. Restart Obsidian, enable both plugins and follow the [Calendar Plus setup](#calendar-plus).

Open today's note in Obsidian, then scroll down to yesterday and earlier days. Edit any entry in Live Preview without leaving the timeline. Each day stays in its own Markdown file.

[**View on Obsidian Community**](https://community.obsidian.md/plugins/continuous-daily-notes) · [**Download ZIP**](https://github.com/raveeshbhalla/continuous-daily-notes/releases/latest/download/continuous-daily-notes.zip) · [Installation](#install)

![20-second demo showing the Daily Notes shortcut, scrolling through a fictional garden journal and returning to today](./integration-demo.gif)

[Watch the video](./integration-demo.mp4) · The demo and screenshots use a fictional community garden journal. Control-T is the demo vault's shortcut. Your existing Daily Notes shortcut stays the same.

## Install

Requires Obsidian 1.7.2 or later. The plugin uses your Daily Notes shortcut and assigns no shortcut of its own.

1. Open the [Obsidian Community listing](https://community.obsidian.md/plugins/continuous-daily-notes) and select **Add to Obsidian**. If the button is disabled, use the [ZIP instructions](#install-from-a-zip) below.
2. In Obsidian, select **Install**, then **Enable**.
3. Enable **Daily notes** under **Settings → Core plugins**, or use Calendar Plus as described below. Check your daily note folder, date format and optional template. If you use Periodic Notes with daily notes enabled, the timeline uses those settings.
4. Run **Continuous Daily Notes: Open at today** from the command palette.

### Install from a ZIP

1. Download [continuous-daily-notes.zip](https://github.com/raveeshbhalla/continuous-daily-notes/releases/latest/download/continuous-daily-notes.zip). Use this release asset because GitHub's source archive lacks the compiled plugin.
2. Extract the folder into your vault's `.obsidian/plugins/` directory. You should see `main.js`, `manifest.json` and `styles.css` together inside `.obsidian/plugins/continuous-daily-notes/`.
3. Restart Obsidian and enable **Continuous Daily Notes** under **Settings → Community plugins**. To update manually, replace those three files and reload the plugin.

If you already use [BRAT](https://github.com/TfTHacker/obsidian42-brat), add `raveeshbhalla/continuous-daily-notes` as a beta plugin and select the latest release.

## Use the timeline

- **Jump to today** with your usual Daily Notes shortcut, calendar button or **Daily notes: Open today's daily note** command. The plugin creates today's note if needed and skips missing dates as you scroll back.
- **Edit in place** by clicking in any note. Obsidian autosaves each file. Click a chevron to fold a heading or a date to open that file in its own tab.
- **Keep the original Daily Notes view** by turning off **Use continuous view as default daily notes view** in the plugin settings. The standalone **Open at today** command still opens the timeline.

### Calendar Plus

With primary daily notes enabled in Calendar Plus, **Open at today** uses its settings automatically when core Daily Notes and Periodic Notes daily notes are off. If you use both, turn on **Settings → Continuous Daily Notes → Prefer Calendar Plus daily notes** to use its folder and date format. Calendar Plus handles creation and templates.

With the default view enabled, a plain click on a matching Calendar Plus day starts the timeline at that date. Modifier clicks, second daily notes and other periods keep their Calendar Plus behavior. If the calendar was open when you enabled this plugin, close and reopen its panel to connect date clicks.

![Daily notes with a greenhouse update and folded headings for the seed swap and orchard](./preview.png)

### Backlinks for each day

Enable **Backlink in document** in the core Backlinks settings. Linked and unlinked mentions appear beneath the day they reference.

![The May 14 note shows a backlink from the garden's planting calendar](./backlinks.png)

## Mobile

Mobile support is experimental. To sync an installed copy through [Obsidian Sync](https://obsidian.md/help/sync/settings), use the same vault and configuration folder on both devices. Under **Settings → Sync → Vault configuration sync**, enable **Installed community plugin list** and **Active community plugin list** on both devices. These switches affect all community plugins. Let the changes sync, restart Obsidian on your phone and open the timeline from the command palette.

## Compatibility and memory

The timeline looks for filenames in your configured daily folder at the depth specified by the date format. For example, `YYYY-MM-DD` checks just that folder, while `YYYY/MM/DD` checks two levels below it.

The timeline keeps a file reference, date link and height placeholder for each matching day. Only visible rows request editors. At most two editors load concurrently. Scrolling away saves and closes the editor, which can reset undo history and cursor position.

This plugin uses undocumented Obsidian editor, command, ribbon and backlink APIs. Future Obsidian versions may change them. If the core integration is unavailable, use the standalone command. Third-party commands that expect a normal Markdown tab may behave differently in the feed.

## Development

See the [contributing guide](CONTRIBUTING.md) for test and release instructions.

Use Node 24 or later. Run `npm ci`, `npm test` and `npm run build`. Copy the three plugin files into a test vault and reload the plugin.

Continuous Daily Notes is available under the [MIT License](LICENSE). The bundled [obsidian-daily-notes-interface](https://github.com/liamcain/obsidian-daily-notes-interface) library is distributed under its [MIT license](THIRD_PARTY_NOTICES.txt).
