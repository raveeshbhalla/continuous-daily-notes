# Contributing

Open an issue with the Obsidian version, platform, theme, date format and steps to reproduce. Use fictional notes and remove private paths from screenshots and logs.

For code changes, use Node 24 and run `npm ci`, `npm test` and `npm run build`. Include a regression test for changes to timeline or editor behavior. Keep generated JavaScript and ZIP files out of commits.

Test in a separate vault. Copy `main.js`, `styles.css` and `manifest.json` into `.obsidian/plugins/continuous-daily-notes/`. Enable Daily notes and this plugin.

- Check today, gaps, nested dates, and notes without headings.
- Edit a note, immediately scroll away, then verify its contents in a normal tab.
- Check that the date, text and backlinks align in both the default theme and Minimal.
- Toggle the Daily Notes integration and verify that the original command and ribbon behavior return when it is off.

Maintainers can run **Verify release** in GitHub Actions on a release tag. Check that the asset hashes match before publishing. The workflow tests, builds and attests the plugin files. It does not publish releases.
