import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import postgres from "postgres";

// Explicit opt-in: never fall back to production .env.local.
const url = process.env.TEST_DATABASE_URL;
if (!url || !["localhost", "127.0.0.1", "::1"].includes(new URL(url).hostname) || new URL(url).port !== "55439") throw new Error("TEST_DATABASE_URL must point to the isolated R3.1 database on port 55439");
process.env.DATABASE_URL = url;

test("database acceptance: isolation, RLS, FSRS, concurrency, rollback", async (t) => {
  const { db } = await import("../src/server/db");
  const { decks, words, deckCards, cardStates, reviewLogs, lessonProgress } = await import("../src/server/db/schema");
  const { readableDeck, ownedDeck } = await import("../src/server/auth/deck-predicates");
  const { persistReview } = await import("../src/server/services/review-write");
  const raw = postgres(url, { max: 1, prepare: false });
  const a = randomUUID(), b = randomUUID();
  const [word] = await db.select().from(words).limit(1);
  assert.ok(word);
  const [privateDeck] = await db.insert(decks).values({ name: "R31-A", userId: a }).returning();
  await db.insert(decks).values({ name: "R31-B", userId: b });
  try {
    await db.insert(deckCards).values({ deckId: privateDeck.id, wordId: word.id });
    await t.test("guest and B cannot see A's deck; A can see it", async () => {
      for (const who of [null,b]) assert.equal((await db.select().from(decks).where(and(eq(decks.id, privateDeck.id), readableDeck(who)))).length,0);
      assert.equal((await db.select().from(decks).where(and(eq(decks.id,privateDeck.id),readableDeck(a)))).length,1);
    });
    await t.test("ownership predicate prevents update/delete by B", async () => {
      assert.equal((await db.update(decks).set({name:"wrong"}).where(ownedDeck(b,privateDeck.id)).returning()).length,0);
      assert.equal((await db.delete(decks).where(ownedDeck(b,privateDeck.id)).returning()).length,0);
    });
    await t.test("both public roles denied direct table access", async () => {
      for (const role of ["anon","authenticated"]) {
        await assert.rejects(raw.begin(async tx => { await tx.unsafe("set local role "+role); await tx.unsafe("select * from public.words limit 1"); }), (e: unknown) => (e as {code?:string}).code === "42501");
        await assert.rejects(raw.begin(async tx => { await tx.unsafe("set local role "+role); await tx.unsafe("select * from public.lesson_progress limit 1"); }), (e: unknown) => (e as {code?:string}).code === "42501");
      }
    });
    await t.test("parallel duplicate request results in one persisted review", async () => {
      const requestId=randomUUID();
      const results=await Promise.all(Array.from({length:4},()=>persistReview(a,{wordId:word.id,grade:1,deckId:privateDeck.id,requestId})));
      assert.equal(results[0].reps,1);
      const logs=await db.select().from(reviewLogs).where(eq(reviewLogs.userId,a));
      assert.equal(logs.length,1);
      assert.ok(results.every(r=>r.reps===1));
      assert.equal(results[0].learningSteps,(await db.select().from(cardStates).where(eq(cardStates.userId,a)))[0].learningSteps);
    });
    await t.test("distinct parallel requests serialize without lost update", async () => {
      await Promise.all([1,2,3].map(()=>persistReview(a,{wordId:word.id,grade:3,requestId:randomUUID()})));
      const [row]=await db.select().from(cardStates).where(eq(cardStates.userId,a));
      assert.equal(row.reps,4);
      assert.equal((await db.select().from(reviewLogs).where(eq(reviewLogs.userId,a))).length,4);
    });
    await t.test("separate user has independent card state", async () => {
      await persistReview(b,{wordId:word.id,grade:4,requestId:randomUUID()});
      const [row]=await db.select().from(cardStates).where(eq(cardStates.userId,b));
      assert.equal(row.reps,1);
      assert.equal((await db.select().from(cardStates).where(eq(cardStates.userId,a)))[0].reps,4);
    });
    await t.test("failed review log insert rolls back state update", async () => {
      const [before]=await db.select().from(cardStates).where(eq(cardStates.userId,a));
      await assert.rejects(persistReview(a,{wordId:word.id,grade:3,deckId:randomUUID(),requestId:randomUUID()}));
      const [after]=await db.select().from(cardStates).where(eq(cardStates.userId,a));
      assert.equal(after.reps,before.reps);
      assert.equal((await db.select().from(reviewLogs).where(eq(reviewLogs.userId,a))).length,4);
    });
    await t.test("lesson_progress isolates users and preserves completion on upsert", async () => {
      const lessonKey = "hanyu/v1/l1";
      const firstUpdated = new Date("2026-12-20T10:00:00.000Z");
      const completedAt = new Date("2026-12-21T10:00:00.000Z");
      await db.insert(lessonProgress).values({
        userId: a,
        lessonKey,
        fields: { visited: true, step: 2 },
        completedAt,
        updatedAt: firstUpdated,
      });
      assert.equal((await db.select().from(lessonProgress).where(eq(lessonProgress.userId, b))).length, 0);
      assert.equal((await db.select().from(lessonProgress).where(eq(lessonProgress.userId, a))).length, 1);

      const newerUpdated = new Date("2026-12-22T10:00:00.000Z");
      await db
        .insert(lessonProgress)
        .values({
          userId: a,
          lessonKey,
          fields: { step: 3, extra: "ok" },
          completedAt: null,
          updatedAt: newerUpdated,
        })
        .onConflictDoUpdate({
          target: [lessonProgress.userId, lessonProgress.lessonKey],
          set: {
            fields: sql`CASE WHEN ${lessonProgress.updatedAt} <= excluded.updated_at THEN ${lessonProgress.fields} || excluded.fields ELSE excluded.fields || ${lessonProgress.fields} END`,
            completedAt: sql`COALESCE(${lessonProgress.completedAt}, excluded.completed_at)`,
            updatedAt: sql`GREATEST(${lessonProgress.updatedAt}, excluded.updated_at)`,
          },
        });
      const [merged] = await db
        .select()
        .from(lessonProgress)
        .where(and(eq(lessonProgress.userId, a), eq(lessonProgress.lessonKey, lessonKey)));
      assert.deepEqual(merged.fields, { visited: true, step: 3, extra: "ok" });
      assert.equal(merged.completedAt?.getTime(), completedAt.getTime());
      assert.equal(merged.updatedAt.getTime(), newerUpdated.getTime());
    });
  } finally {
    for (const who of [a,b]) {
      await db.delete(lessonProgress).where(eq(lessonProgress.userId, who));
      await db.delete(reviewLogs).where(eq(reviewLogs.userId, who));
      await db.delete(cardStates).where(eq(cardStates.userId, who));
      await db.delete(decks).where(eq(decks.userId, who));
    }
    await raw.end();
    await db.$client.end();
  }
});
