import { readFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const m = JSON.parse(readFileSync("extension/manifest.json"));
const files = [m.background.service_worker, m.options_page, m.action.default_popup, ...Object.values(m.icons)];
for (const f of files) if (!existsSync(`extension/${f}`)) throw new Error(`Missing ${f}`);
for (const f of readdirSync("extension").filter((f) => f.endsWith(".js"))) execFileSync(process.execPath, ["--check", `extension/${f}`], { stdio: "inherit" });
console.log(`Valid: v${m.version}`);
