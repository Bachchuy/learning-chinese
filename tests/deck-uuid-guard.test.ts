import test from "node:test";
import assert from "node:assert/strict";
import { isValidUuid } from "../src/server/auth/deck-predicates";

test("isValidUuid accepts valid lowercase, uppercase, and mixed-case UUIDs", () => {
  const validUuids = [
    "550e8400-e29b-41d4-a716-446655440000",
    "550E8400-E29B-41D4-A716-446655440000",
    "123e4567-e89b-12d3-a456-426614174000",
    "00000000-0000-0000-0000-000000000000",
    "AbCdEf01-2345-6789-aBcD-eF0123456789",
  ];

  for (const uuid of validUuids) {
    assert.equal(isValidUuid(uuid), true, `Expected valid UUID to pass: ${uuid}`);
  }
});

test("isValidUuid rejects non-UUID strings, truncated UUIDs, and prefix/suffix/whitespace noise", () => {
  const invalidInputs = [
    "nonexistent-id",
    "",
    "   ",
    "123",
    "550e8400-e29b-41d4-a716-44665544000",
    "550e8400-e29b-41d4-a716-4466554400000",
    "550e8400e29b41d4a716446655440000",
    "prefix-550e8400-e29b-41d4-a716-446655440000",
    "550e8400-e29b-41d4-a716-446655440000-suffix",
    " 550e8400-e29b-41d4-a716-446655440000",
    "550e8400-e29b-41d4-a716-446655440000 ",
    "550e8400-e29b-41d4-a716-44665544000g",
  ];

  for (const input of invalidInputs) {
    assert.equal(isValidUuid(input), false, `Expected invalid UUID to fail: ${JSON.stringify(input)}`);
  }
});
