import assert from "node:assert/strict";
import { test } from "node:test";

import { TOO_SLOW, giveUp, openGl, smooth } from "./gl.js";

test("a browser that blocks graphics gives null, not an error", () => {
  const cv = {
    getContext() {
      throw new Error("blocked");
    },
  };
  assert.equal(openGl(cv, {}), null);
});

test("software drawing is refused and the caller's options are kept", () => {
  let got: unknown;
  openGl({ getContext: (_: string, o: unknown) => void (got = o) }, { alpha: true });
  assert.deepEqual(got, { alpha: true, failIfMajorPerformanceCaveat: true });
});

test("steady slow frames count as too slow, one hitch does not", () => {
  let slow = 0;
  for (let i = 0; i < 12; i++) slow = smooth(slow, 0.25);
  assert.ok(slow > TOO_SLOW);
  let quick = 0;
  for (let i = 0; i < 30; i++) quick = smooth(quick, 1 / 60);
  assert.ok(smooth(quick, 9) < TOO_SLOW);
});

test("giving up frees the graphics and hides the canvas", () => {
  let freed = false;
  const film = { dead: false, cv: { style: { visibility: "" } }, free: () => void (freed = true) };
  giveUp(film);
  assert.ok(freed && film.dead);
  assert.equal(film.cv.style.visibility, "hidden");
});
