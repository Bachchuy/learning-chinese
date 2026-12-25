import { and, eq, or } from "drizzle-orm";
import { decks } from "@/server/db/schema";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return typeof value === "string" && UUID_RE.test(value);
}

export function readableDeck(userId: string | null) {
  return userId ? or(eq(decks.isSystem, true), and(eq(decks.isSystem, false), eq(decks.userId, userId))) : eq(decks.isSystem, true);
}
export function ownedDeck(userId: string, deckId: string) {
  return and(eq(decks.id, deckId), eq(decks.isSystem, false), eq(decks.userId, userId));
}
