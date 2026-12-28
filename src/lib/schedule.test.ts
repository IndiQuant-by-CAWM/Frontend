import { test } from "node:test";
import assert from "node:assert/strict";

import { untilClose } from "./schedule";

const at = (ist: string) => untilClose(Date.parse(`${ist}+05:30`));

test("counts to 09:00 IST on the same session", () => {
  assert.equal(at("2026-12-29T08:15:00"), "00:45:00");
});
test("rolls to the next session at the close itself", () => {
  assert.equal(at("2026-12-29T09:00:00"), "24:00:00");
});
test("skips a holiday and the weekend behind it", () => {
  // Thursday 24 December, after the close: Friday is Christmas, so Monday.
  assert.equal(at("2026-12-24T09:00:00"), "96:00:00");
});
