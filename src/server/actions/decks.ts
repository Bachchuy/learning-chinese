//file này chứa các hàm xử lý dữ liệu liên quan đến bộ thẻ (deck) trong ứng dụng học tiếng Trung. Nó sử dụng cơ sở dữ liệu Drizzle-ORM để thực hiện các thao tác CRUD (Create, Read, Update, Delete) trên bảng decks và deckCards. Các hàm này được sử dụng trong các component React để tạo, lấy danh sách, và xóa bộ thẻ.
"use server";

import { db } from "@/server/db";
import { decks, deckCards, words } from "@/server/db/schema";
import { eq, desc, and, inArray, sql } from "drizzle-orm";
import { getAuthenticatedUserId } from "@/server/auth/session";
import { findReadableDeck, isValidUuid, ownedDeck } from "@/server/auth/deck-access";
import { revalidatePath } from "next/cache";

let cachedSystemDeckSummary: typeof decks.$inferSelect | null = null;

// Lấy danh sách các bộ thẻ hệ thống hsk1 (Đã cache in-memory)
export async function getSystemDecks() {
    try {
        if (cachedSystemDeckSummary) {
            return cachedSystemDeckSummary;
        }

        const systemDecks = await db
            .select()
            .from(decks)
            .where(eq(decks.isSystem, true))
            .limit(1);

        cachedSystemDeckSummary = systemDecks[0] || null;
        return cachedSystemDeckSummary;
    } catch (error) {
        console.error("Lỗi lấy dữ liệu deck hệ thống:", error);
        return null;
    }
}

export async function getUserDecks() {
    try {
        const userId = await getAuthenticatedUserId();
        if (!userId) return [];
        const userDecks = await db
            .select()
            .from(decks)
            .where(and(eq(decks.userId, userId), eq(decks.isSystem, false)))
            .orderBy(desc(decks.createdAt));    
        
        if (userDecks.length === 0) {
            return [];
        }

        // Lấy số lượng thẻ cho tất cả các bộ thẻ trong 1 truy vấn duy nhất (Tránh N+1 query problem)
        const deckIds = userDecks.map((d) => d.id);
        const cardCounts = await db
            .select({
                deckId: deckCards.deckId,
                count: sql<number>`count(*)::int`,
            })
            .from(deckCards)
            .where(inArray(deckCards.deckId, deckIds))
            .groupBy(deckCards.deckId);

        const countMap = new Map(cardCounts.map((c) => [c.deckId, c.count]));

        return userDecks.map((deck) => ({
            ...deck,
            cardCount: countMap.get(deck.id) || 0,
        }));
    } catch (error) {
        console.error("Lỗi lấy dữ liệu deck người dùng:", error);
        return []; // Trả về mảng rỗng nếu có lỗi xảy ra   
    }
}

// Thêm một thẻ mới vào bộ thẻ
export async function createDeck(name: string, description?: string) {
    try {
        const userId = await getAuthenticatedUserId();
        if (!userId) {
            return { success: false, error: "Vui lòng đăng nhập để tạo bộ thẻ" };
        }
        const trimmedName = name.trim();
        if ((description?.length ?? 0) > 500) return { success: false, error: "Mô tả quá dài" };
        if (trimmedName.length === 0) {
            return { success: false, error: "Tên bộ thẻ không được để trống" };
        }

        if (trimmedName.length > 50) {
            return { success: false, error: "Tên bộ thẻ không được vượt quá 50 ký tự" };
        }

        const [newDeck] = await db
            .insert(decks)
            .values({
                name: trimmedName,
                description: description?.trim() || null,
                isSystem: false, // Bộ thẻ do người dùng tạo nên không phải là bộ thẻ hệ thống
                userId,
            })
            .returning();

        revalidatePath("/decks"); //thông báo cho Next.js biết rằng dữ liệu đã thay đổi và cần được làm mới.

        return { success: true, deck: newDeck };
    } catch (error) {
        console.error("Lỗi tạo bộ thẻ:", error);
        return { success: false, error: "Cần đăng nhập hoặc không thể tạo bộ thẻ lúc này" };
    }
}

//Xóa một bộ thẻ
export async function deleteDeck(deckId: string) {
    try {
        // Không cho xóa bộ thẻ hệ thống
        const userId = await getAuthenticatedUserId();
        if (!userId) {
            return { success: false, error: "Vui lòng đăng nhập để xóa bộ thẻ" };
        }
        if (!isValidUuid(deckId)) {
            return { success: false, error: "Bộ thẻ không tồn tại" };
        }
        const deck = await db
            .select()
            .from(decks)
            .where(ownedDeck(userId, deckId))  // Chỉ chủ sở hữu
            .limit(1);  // Limit 1 để chỉ lấy một bản ghi duy nhất vì id là duy nhất
        if (deck.length > 0 && deck[0].isSystem) {
            return { success: false, error: "Không thể xóa bộ thẻ hệ thống" };
        }
        if (deck.length === 0 ) {
            return { success: false, error: "Bộ thẻ không tồn tại" };
        }
        await db.delete(decks).where(ownedDeck(userId, deckId));
        revalidatePath("/decks");
        return { success: true };
    } catch (error) {
        console.error("Lỗi xóa bộ thẻ:", error);
        return { success: false, error: "Không thể xóa bộ thẻ lúc này" };
    }
}

export async function getDeckDetails(deckId: string) {
  try {
    if (!isValidUuid(deckId)) return null;
    const userId = await getAuthenticatedUserId();
    const deck = await findReadableDeck(deckId, userId);
    if (!deck) return null;
    // Lấy danh sách từ vựng thuộc bộ thẻ này qua bảng liên kết deckCards
    const deckWords = await db
      .select({
        id: words.id,
        hanzi: words.hanzi,
        traditional: words.traditional,
        pinyin: words.pinyin,
        pinyinClean: words.pinyinClean,
        hanviet: words.hanviet,
        meaningVi: words.meaningVi,
        meaningEn: words.meaningEn,
        partsOfSpeech: words.partsOfSpeech,
        hskLevel: words.hskLevel,
        exampleHanzi: words.exampleHanzi,
        examplePinyin: words.examplePinyin,
        exampleVi: words.exampleVi,
      })
      .from(deckCards)
      .innerJoin(words, eq(deckCards.wordId, words.id))
      .where(eq(deckCards.deckId, deckId))
      .orderBy(words.id);
    return {
      deck,
      words: deckWords,
    };
  } catch (error) {
    console.error("Lỗi lấy chi tiết bộ thẻ:", error);
    return null;
  }
}

//thêm một từ vựng vào bộ thẻ
export async function addWordToDeck(deckId: string, wordId: number) {
    try{
        // Kiểm tra xem từ vựng đã có trong bộ thẻ chưa và có phải là bộ thẻ hệ thống không
        const userId = await getAuthenticatedUserId();
        if(!userId){
            return {success:false,error:"Vui lòng đăng nhập để thêm từ vựng vào bộ thẻ"};
        }
        if(!isValidUuid(deckId)){
            return {success:false,error:"Bộ thẻ không tồn tại"};
        }
        const targetDeck = await db
            .select()
            .from(decks)
            .where(ownedDeck(userId, deckId))
            .limit(1); // Lấy thông tin bộ thẻ để kiểm tra isSystem. 1 vì mỗi deckId là duy nhất nên chỉ cần lấy 1 bản ghi
        
        if(targetDeck.length === 0){
            return {success:false,error:"Bộ thẻ không tồn tại"};
        }
        if(targetDeck[0].isSystem){  // Nếu là bộ thẻ hệ thống thì không cho phép thêm từ vựng
            return {success:false,error:"Không thể thêm từ vựng vào bộ thẻ hệ thống"};
        }

        // Kiểm tra xem từ vựng đã có trong bộ thẻ chưa
        const existingCard = await db
            .select()
            .from(deckCards)
            .where(and(eq(deckCards.deckId, deckId), eq(deckCards.wordId, wordId))) //and vì cần kiểm tra cả 2 điều kiện: deckId và wordId
            .limit(1); // Lấy 1 bản ghi vì mỗi cặp deckId và wordId là duy nhất
        
        if(existingCard.length > 0){
            return {success:false,error:"Từ vựng đã có trong bộ thẻ"};
        }

        // Thêm từ vựng vào bộ thẻ
        await db.insert(deckCards).values({
            deckId,
            wordId,
        }); //chỉ cần insert 1 bản ghi mới vào bảng deckCards với deckId và wordId tương ứng

        // Sau khi thêm từ vựng vào bộ thẻ, cần revalidate lại path /decks để cập nhật danh sách bộ thẻ và số lượng từ vựng trong mỗi bộ thẻ
        revalidatePath("/decks");
        revalidatePath(`/decks/${deckId}`); //revalidate path chi tiết bộ thẻ để cập nhật danh sách từ vựng trong bộ thẻ

        return {success:true};
    } catch (error) {
        console.error("Lỗi thêm từ vựng vào bộ thẻ:", error);
        return {success:false,error:"Không thể thêm từ vựng vào bộ thẻ lúc này"};
    }
}

// Xóa một từ vựng khỏi bộ thẻ cá nhân
export async function removeWordFromDeck(deckId: string, wordId: number) {
  try {
    // 1. Kiểm tra bộ thẻ có phải là bộ hệ thống không
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return { success: false, error: "Vui lòng đăng nhập để xóa từ khỏi bộ thẻ." };
    }
    if (!isValidUuid(deckId)) {
      return { success: false, error: "Bộ thẻ không tồn tại." };
    }
        const targetDeck = await db
      .select()
      .from(decks)
      .where(ownedDeck(userId, deckId))
      .limit(1);

    if (targetDeck.length === 0) {
      return { success: false, error: "Bộ thẻ không tồn tại." };
    }

    if (targetDeck[0].isSystem) {
      return { success: false, error: "Không thể xóa từ khỏi bộ thẻ hệ thống." };
    }

    // 2. Xóa liên kết từ vựng trong bảng deckCards
    await db
      .delete(deckCards)
      .where(
        and(eq(deckCards.deckId, deckId), eq(deckCards.wordId, wordId))
      );

    // 3. Làm mới cache để cập nhật số lượng và danh sách từ
    revalidatePath("/decks");
    revalidatePath(`/decks/${deckId}`);

    return { success: true };
  } catch (error) {
    console.error("Lỗi xóa từ khỏi bộ thẻ:", error);
    return { success: false, error: "Không thể xóa từ lúc này." };
  }
}
