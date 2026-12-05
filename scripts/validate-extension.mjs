import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const extensionRoot = resolve("src/extension/chrome");
const manifestPath = resolve(extensionRoot, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

if (manifest.manifest_version !== 3) {
  throw new Error("The Chrome extension must use Manifest V3.");
}

const requiredFiles = [
  "popup.html",
  "popup.css",
  "popup.js",
  "options.html",
  "options.css",
  "options.js",
  "background.js",
  "offscreen.html",
  "offscreen.js",
  "assets/icons/icon16.png",
  "assets/icons/icon32.png",
  "assets/icons/icon48.png",
  "assets/icons/icon128.png"
];

for (const relativePath of requiredFiles) {
  if (!existsSync(resolve(extensionRoot, relativePath))) {
    throw new Error(`Required extension asset is missing: ${relativePath}`);
  }
}

const html = readFileSync(resolve(extensionRoot, "popup.html"), "utf8");
if (!html.includes('src="popup.js"') || html.includes("onclick=")) {
  throw new Error("Popup scripts must be external; inline event handlers are not allowed.");
}

console.log(`Validated ${manifest.name} v${manifest.version}.`);
