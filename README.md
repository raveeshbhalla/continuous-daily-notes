# Continuous Daily Notes

Open today's note in Obsidian and scroll down to yesterday, then the day before. Edit any day in Live Preview. Each note stays in its own Markdown file.

[Download the latest release](https://github.com/raveeshbhalla/continuous-daily-notes/releases/latest) · [Installation](#install) · [20-second demo](integration-demo.mp4)

![Three days of sample notes in the continuous view](preview.png)

## Install

Enable **Daily notes** under **Settings → Core plugins** and check the folder, date format and template. The plugin also reads enabled daily settings from Periodic Notes. This early release is distributed through GitHub. It has been tested on desktop Obsidian. Mobile support is experimental.

### With BRAT

1. Install and enable [BRAT](https://github.com/TfTHacker/obsidian42-brat) from **Settings → Community plugins**.
2. In BRAT settings, add a beta plugin using the repository below and select the latest release.

   ```text
   https://github.com/raveeshbhalla/continuous-daily-notes
   ```

3. Check that **Continuous Daily Notes** is enabled under **Community plugins**.

### Manual installation

1. Download [continuous-daily-notes.zip](https://github.com/raveeshbhalla/continuous-daily-notes/releases/latest/download/continuous-daily-notes.zip) from the release assets. The GitHub source archive lacks the compiled plugin.
2. Extract the folder into your vault's `.obsidian/plugins/` directory. Check that `.obsidian/plugins/continuous-daily-notes/main.js` exists alongside `manifest.json` and `styles.css`.
3. Restart Obsidian and enable **Continuous Daily Notes** under **Settings → Community plugins**. To update, replace those three files and reload the plugin.

### Mobile

Try BRAT on your phone, or use [Obsidian Sync](https://obsidian.md/help/sync/settings) with the same vault and configuration folder. On both devices, under **Settings → Sync → Vault configuration sync**, enable **Installed community plugin list** and **Active community plugin list**. These switches apply to all community plugins. Let the desktop finish syncing, then let the phone download the changes and restart Obsidian. Use the command palette to open **Continuous Daily Notes: Open at today**.

## Use the timeline

- Run **Daily notes: Open today's daily note** or use your usual shortcut or calendar button. Today's note is created if missing. Older entries appear newest first, skipping missing days. Only paths matching your configured date format are included.
- Type directly in a note to edit it. Obsidian autosaves each file. Use the chevrons to fold sections. Click a date to open the file in a regular tab.
- Enable **Backlink in document** in the core Backlinks settings to see [each day's linked and unlinked mentions](backlinks.png).
- To restore the original Daily Notes command and ribbon button, turn off **Use continuous view as default daily notes view** in this plugin's settings. Your shortcut assignments stay unchanged. The standalone **Open at today** command remains available, including Command-Control-T on macOS.

## Compatibility and memory

The timeline keeps a file reference, date link and height placeholder for each matching day. Only visible rows request editors. At most two editors load concurrently. Scrolling away saves and closes the editor, which can reset undo history and cursor position.

This plugin uses undocumented Obsidian editor, command, ribbon and backlink APIs. Future Obsidian versions may change them. If the core integration is unavailable, use the standalone command. Third-party commands that expect a normal Markdown tab may behave differently in the feed.

## Development

Use Node 24 or later. Run `npm ci`, `npm test` and `npm run build`. Copy the three plugin files into a test vault and reload the plugin.

You can download, install and use Continuous Daily Notes in your vaults. The bundled [obsidian-daily-notes-interface](https://github.com/liamcain/obsidian-daily-notes-interface) library is distributed under its [MIT license](THIRD_PARTY_NOTICES.txt).
