import { readFileSync } from "node:fs";
import { build } from "esbuild";

const license = readFileSync("THIRD_PARTY_NOTICES.txt", "utf8");
await build({
  entryPoints: ["main.ts"],
  bundle: true,
  external: ["obsidian"],
  platform: "browser",
  format: "cjs",
  target: "es2020",
  outfile: "main.js",
  banner: { js: `/* obsidian-daily-notes-interface\n${license}*/` },
});
