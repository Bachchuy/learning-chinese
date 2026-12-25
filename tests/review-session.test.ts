import test from "node:test";
import assert from "node:assert/strict";
import {
  isNewReviewCard,
  reviewIntervalLabels,
  reviewProgressPercent,
} from "../src/core/review-session";

test("isNewReviewCard treats null and state 0 as new", () => {
  assert.equal(isNewReviewCard(null), true);
  assert.equal(isNewReviewCard(undefined), true);
  assert.equal(isNewReviewCard({ state: 0 } as never), true);
  assert.equal(isNewReviewCard({ state: 2 } as never), false);
});

test("reviewProgressPercent clamps progress and handles empty queue", () => {
  assert.equal(reviewProgressPercent(0, 0, 0), 0);
  assert.equal(reviewProgressPercent(0, 4, 4), 25);
  assert.equal(reviewProgressPercent(3, 4, 4), 100);
  assert.equal(reviewProgressPercent(4, 4, 4), 100);
});

test("reviewIntervalLabels formats all four FSRS grades", () => {
  const labels = reviewIntervalLabels(null);
  for (const value of [labels.again, labels.hard, labels.good, labels.easy]) {
    assert.equal(typeof value, "string");
    assert.ok(value.length > 0);
  }
});
