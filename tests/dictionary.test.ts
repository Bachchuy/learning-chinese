import test from "node:test";
import assert from "node:assert/strict";
import {
  dictionaryPlaceholder,
  dictionarySearchUrl,
} from "../src/core/dictionary/search";

test("dictionaryPlaceholder returns mode-specific guidance", () => {
  assert.match(dictionaryPlaceholder("zh-vi"), /Pinyin/);
  assert.match(dictionaryPlaceholder("vi-zh"), /tiếng Việt/);
  assert.match(dictionaryPlaceholder("all"), /Hán Việt/);
});

test("dictionarySearchUrl trims and encodes query while preserving mode", () => {
  assert.equal(
    dictionarySearchUrl("  ni hao ", "zh-vi"),
    "/api/dictionary/search?q=ni%20hao&mode=zh-vi"
  );
  assert.equal(
    dictionarySearchUrl("你好", "all"),
    "/api/dictionary/search?q=%E4%BD%A0%E5%A5%BD&mode=all"
  );
});
