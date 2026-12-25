import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateListeningAnswer,
  listeningAccuracy,
} from "../src/core/practice/listening";

test("evaluateListeningAnswer returns idle, correct, or wrong", () => {
  assert.equal(evaluateListeningAnswer(7, null), "idle");
  assert.equal(evaluateListeningAnswer(7, 7), "correct");
  assert.equal(evaluateListeningAnswer(7, 2), "wrong");
});

test("listeningAccuracy computes percentage and guards zero total", () => {
  assert.equal(listeningAccuracy(8, 10), 80);
  assert.equal(listeningAccuracy(0, 0), 0);
});
