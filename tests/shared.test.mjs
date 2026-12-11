import test from "node:test";
import assert from "node:assert";
import { DEFAULTS, fileName, makePdf } from "../extension/shared.js";
test("filenames are safe", () => assert.match(fileName({ ...DEFAULTS, filenameTemplate: "../{type}" }, "a:b", "png"), /^Charlie-MJ-Captures\/[^/:]+\.png$/));
test("PDF has a page per image", async () => {
  const image = { jpeg: new Uint8Array([1]), width: 2, height: 2 };
  assert.match(await makePdf([image, image]).text(), /\/Count 2/);
});
