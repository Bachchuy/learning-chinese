import test from "node:test";
import assert from "node:assert/strict";
import {
  isSentenceCorrect,
  sentenceAnswer,
  sentenceFeedback,
} from "../src/core/practice/sentence";

test("sentenceAnswer joins token texts in selected order", () => {
  assert.equal(sentenceAnswer([{ text: "我" }, { text: "是" }, { text: "学生" }]), "我是学生");
});

test("isSentenceCorrect compares assembled text against cleaned target", () => {
  assert.equal(isSentenceCorrect([{ text: "我" }, { text: "是" }], "我是"), true);
  assert.equal(isSentenceCorrect([{ text: "是" }, { text: "我" }], "我是"), false);
});

test("sentenceFeedback preserves score thresholds and zero total guard", () => {
  assert.match(sentenceFeedback(10, 10), /Xuất sắc tuyệt đối/);
  assert.match(sentenceFeedback(7, 10), /Rất tốt/);
  assert.match(sentenceFeedback(6, 10), /Cố lên/);
  assert.match(sentenceFeedback(0, 0), /Cố lên/);
});
