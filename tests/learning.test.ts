import test from "node:test";
import assert from "node:assert/strict";
import { toFsrsCard, f, type DbCardState } from "../src/core/fsrs";
import { buildReviewQueue } from "../src/core/review-queue";
import { calculateStreak, getWeeklyStreakDays } from "../src/core/streak";
import { studyDayKey, startOfStudyDay } from "../src/core/study-day";
import { normalizeSearchQuery } from "../src/core/search-normalize";

const now = new Date("2026-12-10T12:00:00Z");
function state(overrides: Partial<DbCardState> = {}): DbCardState {
  return { wordId: 1, state: 1, due: now, stability: 1, difficulty: 5, elapsedDays: 0, scheduledDays: 0, reps: 1, lapses: 0, lastReview: now, learningSteps: 1, ...overrides };
}

test("study day changes at midnight Vietnam time", () => {
  assert.equal(studyDayKey(new Date("2026-12-10T16:59:59Z")), "2026-12-10");
  assert.equal(studyDayKey(new Date("2026-12-10T17:00:00Z")), "2026-12-11");
  assert.equal(startOfStudyDay(new Date("2026-12-10T17:00:00Z")).toISOString(), "2026-12-10T17:00:00.000Z");
});
test("streak uses Vietnam calendar, deduplicates days, allows yesterday", () => {
  const result = calculateStreak(["2026-12-08T17:01:00Z","2026-12-09T17:01:00Z","2026-12-10T01:00:00Z"], new Date("2026-12-10T17:30:00Z"));
  assert.equal(result.currentStreak, 2);
  assert.equal(result.isActiveToday, false);
  assert.equal(result.learnedDates.length, 2);
});
test("weekly calendar matches Vietnam Monday to Sunday", () => {
  const days = getWeeklyStreakDays(["2026-12-11"], new Date("2026-12-10T17:30:00Z"));
  assert.equal(days[0].dateKey, "2026-12-07");
  assert.equal(days[4].dateKey, "2026-12-11");
  assert.equal(days[4].isToday, true);
  assert.equal(days[4].isLearned, true);
});
test("FSRS round trip preserves learning steps", () => {
  assert.equal(toFsrsCard(state({ learningSteps: 2 })).learning_steps, 2);
  assert.equal(toFsrsCard().state, 0);
});
test("FSRS exposes all four scheduling grades", () => {
  const choices = f.repeat(toFsrsCard(), now);
  for (const grade of [1,2,3,4] as const) assert.ok(choices[grade].card.due instanceof Date);
});
test("due queue prioritizes oldest due, excludes future, respects limit", () => {
  const result = buildReviewQueue([
    {word:"new1",cardState:null},{word:"later",cardState:state({due:new Date(now.getTime()+1)})},
    {word:"due",cardState:state()}, {word:"oldest",cardState:state({due:new Date(now.getTime()-5000)})},
    {word:"new2",cardState:null}
  ],{now,dailyNewLimit:2,todayNewCount:1});
  assert.deepEqual(result.queue.map(x=>x.word),["oldest","due","new1"]);
  assert.equal(result.remainingPoolNew,1);
});
test("zero remaining new slots still permits due cards", () => {
  const result = buildReviewQueue([{word:"new",cardState:null},{word:"due",cardState:state()}],{now,dailyNewLimit:1,todayNewCount:2});
  assert.deepEqual(result.queue.map(x=>x.word),["due"]);
});
test("pinyin numeric query is normalized", () => {
  assert.equal(normalizeSearchQuery("ni3 hao3").cleanPinyin.replace(/\s/g,""),"nihao");
});
