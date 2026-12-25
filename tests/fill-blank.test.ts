import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateFillBlankAnswer,
  fillBlankFeedback,
} from "../src/core/practice/fill-blank";

test("evaluateFillBlankAnswer returns idle, correct, or wrong", () => {
  assert.equal(evaluateFillBlankAnswer(2, null), "idle");
  assert.equal(evaluateFillBlankAnswer(2, 2), "correct");
  assert.equal(evaluateFillBlankAnswer(2, 1), "wrong");
});

test("fillBlankFeedback keeps exact score bands and handles zero total", () => {
  assert.match(fillBlankFeedback(10, 10), /Tuyệt đối chính xác/);
  assert.match(fillBlankFeedback(7, 10), /Rất tốt/);
  assert.match(fillBlankFeedback(6, 10), /luyện tập thêm/);
  assert.match(fillBlankFeedback(0, 0), /luyện tập thêm/);
});
