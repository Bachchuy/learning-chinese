import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { decks } from "@/server/db/schema";

import { readableDeck } from "./deck-predicates";
export { readableDeck, ownedDeck } from "./deck-predicates";
export async function findReadableDeck(deckId: string, userId: string | null) {
  const [deck] = await db.select().from(decks).where(and(eq(decks.id, deckId), readableDeck(userId))).limit(1);
  return deck ?? null;
}
