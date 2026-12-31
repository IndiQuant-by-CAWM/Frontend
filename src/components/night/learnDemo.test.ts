import assert from "node:assert/strict";
import { test } from "node:test";

import { added, exposure, record, spread, tail, turnover } from "./learnDemo.js";
import { DETAIL } from "./learnDetail.ts";
import { GUIDES } from "./learnGuides.js";

const near = (a: number, b: number, by: number) =>
  assert.ok(Math.abs(a - b) < by, `${a} is not near ${b}`);

test("removing the shared part ends at zero exposure and keeps some of the ranking", () => {
  near(exposure(0).kept, 1, 1e-9);
  near(exposure(1).shared, 0, 0.01);
  assert.ok(exposure(1).kept > 0.5 && exposure(1).kept < 0.95);
});

test("luck is 0.045 in one round of 500 names and a tenth of that in 100", () => {
  near(record(0).luck, 0.045, 0.001);
  near(record(1).luck, 0.0045, 0.0001);
});

test("a copy of the common signal adds exactly nothing", () => {
  assert.equal(added(1).mmc, 0);
  near(added(1).points, 22.5, 1e-9);
  near(added(0).points, 90, 1e-9);
});

test("turnover starts at zero, only rises, and needs the published breakeven", () => {
  assert.equal(turnover(0).moved, 0);
  let last = 0;
  for (let p = 0.1; p <= 1; p += 0.1) {
    const { moved, needed } = turnover(p);
    assert.ok(moved >= last && moved < 1);
    near(needed, moved * 0.7, 1e-12);
    last = moved;
  }
});

test("the middle name pulls almost nothing and the top one several times the average", () => {
  assert.ok(tail(0).times < 0.01);
  assert.equal(tail(1).place, 1);
  assert.ok(tail(1).times > 5 && tail(1).times < 6.5);
});

test("the day's label changes at the platform's edges", () => {
  assert.deepEqual(
    [0, 0.19, 0.21, 0.59, 0.6].map((p) => spread(p).kind),
    ["calm", "calm", "normal", "normal", "wild"],
  );
});

test("every guide has its full text, and only uses words the rules allow", () => {
  assert.deepEqual(GUIDES.map((g) => g.slug).sort(), DETAIL.map((d) => d.slug).sort());
  assert.doesNotMatch(
    JSON.stringify([GUIDES, DETAIL]),
    /\b(games?|play(s|ed|ing)?|wins?|winning|bets?|betting|stakes?|staking)\b/i,
  );
});
